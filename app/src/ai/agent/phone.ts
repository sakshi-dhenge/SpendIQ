import type { AskRoute } from '../../core/ask.ts';
import { bookOf, isSpent, monthOf } from '../../core/book.ts';
import { weekdayName } from '../../core/format.ts';
import { costlyDay } from '../../core/heat.ts';
import { dayKey } from '../../core/money.ts';
import { agentCopy } from '../../i18n/agent.ts';
import type { Lang } from '../../core/types.ts';
import { partName } from '../../i18n/screen.ts';
import { draw, type Look, type Money, type Screen } from '../../core/screen.ts';
import { offlineJob } from '../../core/shopJob.ts';
import { saidPrices } from '../../services/parse.ts';
import type { Made, ToolCtx, World } from './context.ts';
import { doTool } from './tools/do.ts';
import { drawnFor, lookCard, type LookArgs } from './tools/look.ts';
import { shops, type ShopArgs } from './tools/shops.ts';
import { routeCard, status, type StatusArgs } from './tools/status.ts';
import type { ToolName } from './types.ts';

/** What the phone read from a question by itself, run through the same tools, so the model sees it as a first step of its own. */

export type Read = { name: ToolName; args: object; run: (ctx: ToolCtx) => Promise<Made>; /** Looked up because of a word in the question, so it may have nothing to do with it. */ guess?: true; /** Its text is worked out for this very question, and isn't only looked up. */ worked?: true };
/** It only reads. */
export const onlyReads = (r: Read) => r.name === 'look' || r.name === 'status';

const periodOf = (of: Money, before = ''): object => (of.span ? { [`${before}period`]: 'custom', [`${before}from`]: of.span.from, [`${before}to`]: of.span.to } : { [`${before}period`]: of.period });
const filtersOf = ({ budget, names, without, above, below, days, time }: Money) => Object.fromEntries(Object.entries({ budget, names, without, above, below, days, time }).filter(([, v]) => v !== undefined));
const showOf = (l: Look): Pick<LookArgs, 'show'> => ('show' in l && l.show ? { show: l.show === 'times' ? 'count' : l.show } : {});
/** A look in the words of the tool. */
function argsOf(l: Exclude<Look, { as: 'route' | 'sum' | 'picked' }>): Partial<LookArgs> {
  if (l.as === 'repeats' || l.as === 'odd') return { as: l.as, period: 'this_month' };
  const base = { as: l.as, ...periodOf(l.of), ...filtersOf(l.of), ...showOf(l) };
  if (l.as === 'split') return { ...base, by: l.by };
  if (l.as === 'list') return { ...base, order: l.order, ...(l.top && { top: l.top }) };
  if (l.as === 'versus') return { ...base, ...(l.than !== 'last_month' && { ...periodOf(l.than, 'than_'), ...(l.than.names && { than_names: l.than.names }), ...(l.than.budget && { than_budget: l.than.budget }) }) };
  return base;
}

const STATUS: Partial<Record<AskRoute['kind'], StatusArgs['of']>> = { goal: 'goal', left: 'left', today: 'left', saved: 'saved', did: 'did', about: 'knows' };
/** `said` is their sentence once it was made plain: "lunch 180, swiggy nahi canteen" has a no that isn't about the payment. */
export const acts = (args: object, said?: string): Read => ({ name: 'do', args, run: (ctx) => doTool.run(args as never, said === undefined ? ctx : { ...ctx, heard: said }) });
/** Undefined for what it couldn't place. */
function routeRead(r: AskRoute, heard: string): Read | undefined {
  if (r.kind === 'unknown') return undefined;
  if (r.kind === 'next_debit' && !r.name) return { name: 'status', args: { of: 'bills' }, run: (ctx) => status.run({ of: 'bills' } as never, ctx) };
  if (r.kind === 'log') return acts({ what: 'log', amount: r.amount, ...(r.categoryId && { budget: r.categoryId }), ...(r.item && { item: r.item }) }, heard);
  if (r.kind === 'plan') return acts({ what: 'plan', amount: r.amount, ...(r.categoryId && { budget: r.categoryId }), ...(r.item && { item: r.item }), ...(r.on && { on: r.on }) }, heard);
  if (r.kind === 'move') return acts({ what: 'move', amount: r.amount, budget: r.from, to_budget: r.to });
  if (r.kind === 'quiet') return acts({ what: 'quiet', budget: r.about });
  if (r.kind === 'shop') {
    const { items, limit } = offlineJob(heard);
    if (!items.length) return undefined;
    const args: ShopArgs = { kind: items.length > 1 || items.some((x) => x.pack) ? 'groceries' : 'product', items: items.map(({ pack, assumedPack: _, ...x }) => ({ ...x, ...pack })), ...(limit && { limit: Math.round(limit.paise / 100) }) };
    return { name: 'shops', args, run: (ctx) => shops.run(args as never, ctx) };
  }
  if (r.kind === 'about') return { name: 'status', args: { of: 'knows' }, run: (ctx) => status.run({ of: 'knows' } as never, ctx) };
  const args: StatusArgs = r.kind === 'category_left' ? { of: 'budget', budget: r.categoryId } : r.kind === 'money' ? { of: r.of } : r.kind === 'next_debit' ? { of: 'bills' } : { of: STATUS[r.kind] ?? 'left' };
  return { name: 'status', args, run: async (ctx) => routeCard(r, ctx) };
}

/** Everything the phone would show or do for it, in order. Nothing is run yet. */
export function phoneReads({ looks }: Screen, heard: string): Read[] {
  return looks.flatMap((look, i): Read[] => {
    if (look.as === 'route') { const read = routeRead(look.route, heard); return read ? [read] : []; }
    const next = looks[i + 1];
    // A split has its total already.
    if (look.as === 'total' && next?.as === 'split' && JSON.stringify(look.of) === JSON.stringify(next.of)) return [];
    const run = async (ctx: ToolCtx): Promise<Made> => {
      const drawn = drawnFor(look, ctx);
      return drawn ? lookCard(look, drawn, ctx) : { text: 'Nothing could be drawn for it.', failed: true };
    };
    if (look.as === 'sum' || look.as === 'picked') return [{ name: 'look', args: { as: 'total', period: 'this_month' }, run }];
    return [{ name: 'look', args: argsOf(look), run }];
  });
}

/** Calendar compares typical completed days. A total by weekday answers a different question. */
export function weekdayLook(heard: string, l: World, now: Date, lang: Lang) {
  if (!/\bwhy\b|\bky[ou]+n?\b|क्यों|का होतो|का झाला/i.test(heard) || !/\bmost\b|\bsabse\b|सबसे|सर्वात|सगळ्यात/i.test(heard)) return;
  const costly = costlyDay(l.spends, now);
  if (!costly) return;
  const name = weekdayName(costly.day, lang);
  if (!heard.toLowerCase().includes(name.toLowerCase())) return;
  const rows = bookOf(l.spends).months.get(monthOf(now)) ?? [];
  const spends = rows.filter(e => isSpent(e) && e.weekday === costly.day && e.day < dayKey(now)).map(e => e.s);
  const split = draw({ as: 'split', by: 'budget', of: { period: 'this_month' } }, { ...l, spends }, now);
  if (split?.as !== 'split' || !split.parts.length) return;
  const [top] = split.parts;
  const copy = agentCopy[lang].opening;
  const look: Look = { as: 'picked', title: copy.weekday(name), ids: spends.map(s => s.id) };
  return { look, say: copy.typical(name, partName(top, 'budget', l, lang), top.amount) };
}

export function excludedPayee(heard: string, last?: Screen): Look | undefined {
  if (!/^(who|to whom|kisko|किसको|किसे|कुणाला|कोणाला)/i.test(heard) || !/\b(that|it|them)\b|उस|वह|त्य|ते/i.test(heard)) return;
  const prior = last?.looks[0];
  if (!prior || !('of' in prior) || !prior.of || prior.of.without?.length !== 1) return;
  const { without, ...of } = prior.of;
  return { as: 'list', of: { ...of, names: without }, order: 'latest' };
}

/** "That 21,000 was rent. Without rent?": the payment they point at by its amount, taken out of what is on the screen. */
export function withoutAmount(heard: string, last: Screen | undefined, l: World, now: Date): Look | undefined {
  if (!/\bwithout\b|\bexcept\b|\bexclud\w*|\bleav\w+ (?:it|that|this) out\b|छोड़|सिवाय|के बिना|हटाकर|सोडून|वगळ|शिवाय/i.test(heard)) return;
  const [amount, more] = saidPrices(heard).filter((n) => n >= 100);
  const prior = last?.looks[0];
  if (!amount || more || !prior || !('of' in prior) || !prior.of) return;
  const all = draw({ as: 'list', of: prior.of, order: 'largest' }, l, now);
  const names = new Set(all?.as === 'list' ? all.ids.flatMap((id) => { const e = bookOf(l.spends).byId.get(id); return e && Math.round(e.s.amount) === amount ? [e.name] : []; }) : []);
  return names.size === 1 ? { as: 'total', of: { ...prior.of, without: [...(prior.of.without ?? []), ...names] } } : undefined;
}
