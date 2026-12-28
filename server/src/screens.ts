import { z } from 'zod';
import type { Question } from '../../app/src/ai/wire.ts';
import { dayKey } from '../../app/src/core/money.ts';
import { edited, monthsBack, MOST_LOOKS, sameMoney, type Money, type Screen } from '../../app/src/core/screen.ts';
import { maySum } from '../../app/src/core/sum.ts';
import { dayIn, pastIn, spelled, wordsOf } from '../../app/src/core/when.ts';
import { budgetIn } from '../../app/src/services/asked.ts';
import { paidIn } from '../../app/src/services/paid.ts';
import { saidPrices } from '../../app/src/services/parse.ts';
import { refused } from '../../app/src/services/route.ts';
import { kinds } from './places.ts';
import type { AskRoute, CategoryHint } from './provider.ts';

export const kind = z.enum([...kinds, 'person', 'cash', 'loan', 'insurance', 'invest']);
const BY = ['budget', 'place', 'day', 'weekday', 'hour'] as const;
const ORDER = ['largest', 'latest'] as const;
const amount = z.int().positive().max(1_000_000_000);
const name = z.string().trim().min(1).max(40).regex(/^[\p{L}\p{M}\p{N} .&'’*()_/-]+$/u).regex(/\p{L}/u);
const names = z.array(name).max(4);
/** What a sum comes to, in a few words. The phone writes every number. */
const title = z.string().trim().min(1).max(40).regex(/\p{L}/u).regex(/^[^₹@{}\r\n]+$/u).refine(s => !/\p{N}/u.test(s.replace(/(?:person|health|payee)_\d+/g, '')));
const selectedNames = names.min(1).optional();
const period = z.enum(['today', 'yesterday', 'this_week', 'last_week', 'this_month', 'last_month']);
const span = z.strictObject({ from: z.iso.date(), to: z.iso.date(), days: z.int().min(1).max(366).optional() }).refine(s => s.from <= s.to);

export function shapes(categories: CategoryHint[]) {
  const budget = z.enum(categories.map(c => c.id));
  const categoryId = budget.optional();
  const purchase = { amount, categoryId, item: name.optional() };
  const past = { period, span: span.optional() };
  const route = z.union([
    z.strictObject({ kind: z.enum(['goal', 'today', 'did', 'about', 'left', 'saved', 'shop', 'unknown']) }),
    z.strictObject({ kind: z.literal('category_left'), categoryId: budget }),
    z.strictObject({ kind: z.literal('plan'), ...purchase, on: z.iso.date().optional() }),
    z.strictObject({ kind: z.literal('log'), ...purchase, yesterday: z.literal(true).optional(),
      loose: kind.optional() }),
    z.strictObject({ kind: z.literal('move'), amount, from: budget, to: budget }).refine(r => r.from !== r.to),
    z.strictObject({ kind: z.literal('spent'), ...past, categoryId, names: selectedNames }),
    z.strictObject({ kind: z.literal('biggest'), ...past, categoryId }),
    z.strictObject({ kind: z.literal('money'), of: z.enum(['bank', 'card', 'free']) }),
    z.strictObject({ kind: z.literal('talk'), about: z.enum(['hi', 'thanks', 'who', 'joke', 'okay', 'save']) }),
    z.strictObject({ kind: z.literal('price'), categoryId, item: name }),
    z.strictObject({ kind: z.literal('quiet'), about: z.union([budget, z.literal('goal')]) }),
    z.strictObject({ kind: z.literal('top_category'), all: z.literal(true).optional() }),
    z.strictObject({ kind: z.literal('next_debit'), name: name.optional() }),
  ]);
  const days = z.enum(['weekdays', 'weekends']);
  const time = z.enum(['morning', 'afternoon', 'evening', 'night']);
  const of = z.strictObject({ ...past, budget: categoryId, names: selectedNames, without: selectedNames,
    above: amount.optional(), days: days.optional(), time: time.optional() });
  const edit = z.strictObject({ period: period.nullish(), span: span.nullish(), budget: budget.nullish(),
    names: names.min(1).nullish(), without: names.min(1).nullish(), above: amount.nullish(), days: days.nullish(), time: time.nullish() });
  const show = z.literal('times').optional();
  const screen = z.strictObject({ looks: z.array(z.discriminatedUnion('as', [
    z.strictObject({ as: z.literal('total'), of, show }),
    z.strictObject({ as: z.literal('split'), of, show, by: z.enum(BY) }),
    z.strictObject({ as: z.literal('list'), of, order: z.enum(ORDER) }),
    z.strictObject({ as: z.literal('versus'), of, show, than: z.union([z.literal('last_month'), of]) }),
    z.strictObject({ as: z.literal('sum'), of: of.optional(), sum: z.string().min(1).max(60), title, unit: z.literal('number').optional() }),
    z.strictObject({ as: z.literal('route'), route }),
  ])).min(1).max(MOST_LOOKS) });
  return { edit, screen };
}

export function includesWords(heard: string, value: string) {
  const phrase = wordsOf(value).join(' ');
  return !!phrase && (' ' + wordsOf(heard).join(' ') + ' ').includes(' ' + phrase + ' ');
}

function safeRoute(route: AskRoute, { heard, brief }: Question, now: Date) {
  if (refused(route, heard)) return false;
  if ('amount' in route && !saidPrices(dayIn(heard, now).rest).includes(route.amount)) return false;
  if ('item' in route && route.item && !includesWords(heard, route.item)) return false;
  if (route.kind === 'next_debit' && route.name && !includesWords(heard, route.name)) return false;
  if (route.kind === 'plan' && route.on) {
    const { on } = dayIn(heard, now);
    return on && route.on === dayKey(on);
  }
  if (route.kind === 'log') {
    if (!brief.budgets.length) return false;
    const paid = paidIn(heard, brief.budgets, now);
    return paid && paid.amount === route.amount && paid.yesterday === route.yesterday;
  }
  // The phone may send these back as history. The model must use a regular look with checked filters.
  return route.kind !== 'spent' && route.kind !== 'biggest';
}

export function readPlan(looks: unknown, q: Question): Screen | undefined {
  if (!Array.isArray(looks) || !looks.length || looks.length > MOST_LOOKS) return;
  const { heard, last, brief } = q;
  const now = new Date(brief.today + 'T12:00:00');
  const previous = last?.looks.flatMap((l): Money[] => l.as === 'versus' && l.than !== 'last_month' ? [l.of, l.than] : 'of' in l && l.of ? [l.of] : []) ?? [];
  const sums = last?.looks.flatMap(l => l.as === 'sum' ? [l.sum] : []);
  // They misspell a shop, and so does a microphone, so a place they paid may be named as it is in the brief.
  const places = new Set(brief.places.map(p => p.who));
  const { edit, screen } = shapes(brief.budgets);
  const expanded = looks.map(look => {
    if (!look || typeof look !== 'object' || !('edit' in look)) return look;
    const { edit: changes, ...rest } = look;
    const patch = edit.safeParse(changes).data;
    if (!patch || !previous[0] || 'of' in rest) return;
    return { ...rest, of: edited(previous[0], patch) };
  });
  const plan = screen.safeParse({ looks: expanded }).data;
  if (!plan) return;

  // Dates and durations, even in a second question, cannot supply an amount.
  let rest = spelled(heard).replace(/\b\d{1,4}[-/]\d{1,2}[-/]\d{1,4}\b/g, ' ');
  const spans = previous.map(p => p.span);
  for (let i = 0; i < MOST_LOOKS; i++) {
    const time = pastIn(rest, now);
    if (time.span) spans.push(time.span);
    rest = time.rest;
    if (!time.span && !time.period) break;
  }
  const allowed = (of: Money) => {
    for (const field of ['names', 'without'] as const) {
      for (const n of of[field] ?? []) {
        if (field === 'names' && budgetIn(spelled(n), brief.budgets)) return false;
        if (!places.has(n) && !includesWords(heard, n) && !previous.some(p => p[field]?.some(old => spelled(old) === spelled(n)))) return false;
      }
    }
    if (of.above && !saidPrices(rest).includes(of.above) && !previous.some(p => p.above === of.above)) return false;
    if (of.span && !spans.some(s => s && s.from === of.span?.from && s.to === of.span.to && (!of.span.days || s.days === of.span.days))) return false;
    return true;
  };
  for (const look of plan.looks) {
    if (look.as === 'route') {
      if (!safeRoute(look.route, q, now)) return;
    } else if (look.as === 'sum') {
      if (!maySum(look.sum, heard, sums) || (look.of && !allowed(look.of))) return;
    } else {
      if (!allowed(look.of)) return;
      if (look.as === 'versus') {
        if (look.than === 'last_month') {
          if (monthsBack(look.of, now) === undefined) return;
        } else if (!allowed(look.than) || sameMoney(look.of, look.than)) return;
      }
    }
  }
  return plan;
}
