import type { AskRoute } from '../../core/ask.ts';
import { draw, type Look, type Money, type Screen } from '../../core/screen.ts';
import { offlineJob } from '../../core/shopJob.ts';
import type { Made, ToolCtx } from './context.ts';
import { doTool } from './tools/do.ts';
import { lookCard, type LookArgs } from './tools/look.ts';
import { shops, type ShopArgs } from './tools/shops.ts';
import { routeCard, status, type StatusArgs } from './tools/status.ts';
import type { ToolName } from './types.ts';

/** What the phone read from a question by itself, run through the same tools, so the model sees it as a first step of its own. */

export type Read = { name: ToolName; args: object; run: (ctx: ToolCtx) => Promise<Made> };

const periodOf = (of: Money, before = ''): object => (of.span ? { [`${before}period`]: 'custom', [`${before}from`]: of.span.from, [`${before}to`]: of.span.to } : { [`${before}period`]: of.period });
const filtersOf = ({ budget, names, without, above, days, time }: Money) => Object.fromEntries(Object.entries({ budget, names, without, above, days, time }).filter(([, v]) => v !== undefined));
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
/** Undefined for what it couldn't place. */
function routeRead(r: AskRoute, heard: string): Read | undefined {
  const acts = (args: Parameters<typeof doTool.run>[0]): Read => ({ name: 'do', args, run: (ctx) => doTool.run(args, ctx) });
  if (r.kind === 'unknown') return undefined;
  if (r.kind === 'log') return acts({ what: 'log', amount: r.amount, ...(r.categoryId && { budget: r.categoryId }), ...(r.item && { item: r.item }) } as never);
  if (r.kind === 'plan') return acts({ what: 'plan', amount: r.amount, ...(r.categoryId && { budget: r.categoryId }), ...(r.item && { item: r.item }), ...(r.on && { on: r.on }) } as never);
  if (r.kind === 'move') return acts({ what: 'move', amount: r.amount, budget: r.from, to_budget: r.to } as never);
  if (r.kind === 'quiet') return acts({ what: 'quiet', budget: r.about } as never);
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
      const drawn = draw(look, ctx.l, ctx.now);
      return drawn ? lookCard(look, drawn, ctx) : { text: 'Nothing could be drawn for it.', failed: true };
    };
    if (look.as === 'sum' || look.as === 'picked') return [{ name: 'look', args: { as: 'total', period: 'this_month' }, run }];
    return [{ name: 'look', args: argsOf(look), run }];
  });
}
