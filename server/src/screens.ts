import { z } from 'zod';
import { MOST_LOOKS, type Look, type Money, type Screen } from '../../app/src/core/screen.ts';
import { pastIn, spelled, wordsOf } from '../../app/src/core/when.ts';
import { saidPrices } from '../../app/src/services/parse.ts';
import { refused, routesOffline } from '../../app/src/services/route.ts';
import { readScreen } from '../../app/src/services/screenRead.ts';
import { kinds } from './places.ts';
import type { Asked, AskRoute, CategoryHint } from './provider.ts';
import { byName, GOAL, NO_BUDGET, PERIODS, ranked, readCall, type ToolCall } from './routes.ts';

export const BY = ['budget', 'place', 'day', 'weekday', 'hour'] as const;
export const ORDER = ['largest', 'latest'] as const;
const amount = z.int().positive().max(1_000_000_000);
const name = z.string().trim().min(1).max(40).regex(/^[\p{L}\p{M}\p{N} .&'’*()_/-]+$/u).regex(/\p{L}/u);
const names = z.array(name).max(4);
const selectedNames = names.min(1).optional();
const period = z.enum(PERIODS);
const span = z.strictObject({ from: z.iso.date(), to: z.iso.date(), days: z.int().min(1).max(366).optional() }).refine(s => s.from <= s.to);

// A previous screen is untrusted form data. Never forward extra fields, even on a nested route.
function shape(categories: CategoryHint[]): z.ZodType<Screen> {
  const budget = z.enum(categories.map(c => c.id));
  const categoryId = budget.optional();
  const purchase = { amount, categoryId, item: name.optional() };
  const past = { period, span: span.optional() };
  const route = z.union([
    z.strictObject({ kind: z.enum(['goal', 'today', 'did', 'left', 'saved', 'shop', 'unknown']) }),
    z.strictObject({ kind: z.literal('category_left'), categoryId: budget }),
    z.strictObject({ kind: z.literal('plan'), ...purchase, on: z.iso.date().optional() }),
    z.strictObject({ kind: z.literal('log'), ...purchase, yesterday: z.literal(true).optional(),
      loose: z.enum([...kinds, 'person', 'cash', 'loan', 'insurance', 'invest']).optional() }),
    z.strictObject({ kind: z.literal('move'), amount, from: budget, to: budget }).refine(r => r.from !== r.to),
    z.strictObject({ kind: z.literal('spent'), ...past, categoryId, names: selectedNames }),
    z.strictObject({ kind: z.literal('biggest'), ...past, categoryId }),
    z.strictObject({ kind: z.literal('money'), of: z.enum(['bank', 'card', 'free']) }),
    z.strictObject({ kind: z.literal('talk'), about: z.enum(['hi', 'thanks', 'who', 'joke', 'okay', 'save']) }),
    z.strictObject({ kind: z.literal('price'), categoryId, item: name }),
    z.strictObject({ kind: z.literal('quiet'), about: z.union([budget, z.literal(GOAL)]) }),
    z.strictObject({ kind: z.literal('top_category'), all: z.literal(true).optional() }),
    z.strictObject({ kind: z.literal('next_debit'), name: name.optional() }),
  ]);
  const of = z.strictObject({ ...past, budget: categoryId, names: selectedNames, without: selectedNames, above: amount.optional() });
  return z.strictObject({ looks: z.array(z.discriminatedUnion('as', [
    z.strictObject({ as: z.literal('total'), of }),
    z.strictObject({ as: z.literal('split'), of, by: z.enum(BY) }),
    z.strictObject({ as: z.literal('list'), of, order: z.enum(ORDER) }),
    z.strictObject({ as: z.literal('versus'), of: of.extend({ period: z.enum(['this_month', 'last_month']) }), than: z.literal('last_month') }),
    z.strictObject({ as: z.literal('route'), route }),
  ])).min(1).max(MOST_LOOKS) });
}

export function lastScreen(raw: unknown, categories: CategoryHint[]): Screen | undefined {
  if (typeof raw !== 'string' || raw.length > 4096) return undefined;
  let value: unknown;
  try { value = JSON.parse(raw); } catch { return undefined; }
  return shape(categories).safeParse(value).data;
}

/** Replace even nested ids with budget names before sending context to the model. */
export function contextForModel(last: Screen | undefined, categories: CategoryHint[]) {
  const label = (id: string) => categories.find(c => c.id === id)?.name;
  if (!last) return undefined;
  const looks = last.looks.map(look => {
    if (look.as !== 'route') return { ...look, of: { ...look.of, budget: look.of.budget && label(look.of.budget) } };
    const r = look.route;
    if (r.kind === 'move') return { ...look, route: { ...r, from: label(r.from), to: label(r.to) } };
    if (r.kind === 'quiet' && r.about !== GOAL) return { ...look, route: { ...r, about: label(r.about) } };
    if ('categoryId' in r) return { ...look, route: { ...r, categoryId: r.categoryId && label(r.categoryId) } };
    return look;
  });
  return { looks };
}

const filters = {
  period, category: z.string(), names: names.default([]), without: names.default([]), above: z.union([z.literal(0), amount]).default(0),
};
const spending = z.discriminatedUnion('tool', [
  z.strictObject({ tool: z.literal('show_spent'), ...filters }),
  z.strictObject({ tool: z.literal('split_spending'), ...filters, by: z.enum(BY) }),
  z.strictObject({ tool: z.literal('compare_spending'), ...filters }),
  z.strictObject({ tool: z.literal('list_payments'), ...filters, order: z.enum(ORDER) }),
]);

function spendingLook(call: ToolCall, heard: string, categories: CategoryHint[], last?: Screen): Look | undefined {
  let args;
  try { args = JSON.parse(call.function.arguments); } catch { return undefined; }
  const a = spending.safeParse({ ...args, tool: call.function.name }).data;
  if (!a) return undefined;
  const budget = byName(categories, a.category);
  if (!budget && a.category !== NO_BUDGET) return undefined;
  const previous = last?.looks.flatMap(l => l.as === 'route' ? [] : [l.of]) ?? [];
  const said = ' ' + wordsOf(heard).join(' ') + ' ';
  for (const key of ['names', 'without'] as const) {
    for (const n of a[key]) {
      if (!said.includes(' ' + wordsOf(n).join(' ') + ' ') && !previous.some(p => p[key]?.some(old => spelled(old) === spelled(n)))) return undefined;
    }
  }
  // Remove dates and durations before testing the threshold, including "last 7 days".
  const now = new Date();
  let rest = spelled(heard).replace(/\b\d{1,4}[-/]\d{1,2}[-/]\d{1,4}\b/g, ' ');
  // A question can name more than one date. Each pass removes one.
  for (let i = 0; i < MOST_LOOKS; i++) {
    const past = pastIn(rest, now);
    rest = past.rest;
    if (!past.span && !past.period) break;
  }
  if (a.above && !saidPrices(rest).includes(a.above) && !previous.some(p => p.above === a.above)) return undefined;
  const of: Money = { period: a.period, ...(budget && { budget }), ...(a.names.length && { names: a.names }),
    ...(a.without.length && { without: a.without }), ...(a.above && { above: a.above }) };
  switch (a.tool) {
    case 'show_spent': return { as: 'total', of };
    case 'split_spending': return { as: 'split', of, by: a.by };
    case 'compare_spending': return of.period === 'this_month' || of.period === 'last_month' ? { as: 'versus', of, than: 'last_month' } : undefined;
    case 'list_payments': return { as: 'list', of, order: a.order };
  }
}

function legacy(look: Look): AskRoute {
  if (look.as === 'route') return look.route;
  const { period, budget, names } = look.of;
  if (look.as === 'list' && look.order === 'largest') return { kind: 'biggest', period, ...(budget && { categoryId: budget }) };
  return { kind: 'spent', period, ...(budget && { categoryId: budget }), ...(names && { names }) };
}

export function modelAsk(calls: ToolCall[], heard: string, categories: CategoryHint[], last?: Screen): Asked | undefined {
  const looks: Look[] = [];
  for (const call of calls) {
    const route = readCall(call, heard, categories);
    if (route) looks.push({ as: 'route', route: refused(route, heard) ? { kind: 'unknown' } : route });
    else {
      const look = spendingLook(call, heard, categories, last);
      if (!look) return undefined;
      looks.push(look);
    }
  }
  const [route, ...more] = ranked(looks.map(legacy));
  if (!route) return undefined;
  const selected = looks.filter(l => l.as !== 'route' || [route, ...more].includes(l.route));
  const screen = shape(categories).safeParse({ looks: selected.slice(0, MOST_LOOKS) }).data;
  return screen && { heard, route, more, screen };
}

export function offlineAsk(heard: string, categories: CategoryHint[], last?: Screen): Asked {
  const [route, ...more] = routesOffline(heard, categories);
  const screen = readScreen(heard, last, { categories }, new Date());
  return { heard, route, more, screen };
}
