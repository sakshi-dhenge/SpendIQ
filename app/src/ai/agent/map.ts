import { bookOf } from '../../core/book.ts';
import { isCard } from '../../core/banks.ts';
import { cardOf } from '../../core/cards.ts';
import { goalsNow } from '../../core/goal.ts';
import { dayKey, hasGoal } from '../../core/money.ts';
import { payeeOf, type ToolCtx } from './context.ts';
import { accountName, cardName, day, groupsOf, nextPayday, partOf } from './facts.ts';

/**
 * What there is to look up, and none of the figures: he can only say an amount that he looked up for the question. The names are here so
 * that he asks for the right one, however it was misheard or spelled.
 */
const PLACES = 90;
const LONG = 860;
export function mapOf(ctx: ToolCtx): string[] {
  const { l, now } = ctx;
  const all = bookOf(l.spends).rows.filter((e) => (e.paid || e.s.refunded) && e.ts <= +now).sort((a, b) => b.ts - a.ts);
  const accounts = [...new Set(all.flatMap((e) => e.s.account ?? []))].concat((l.told ?? []).flatMap((t) => (t.account ? [t.account] : [])));
  const others = [...groupsOf(ctx)].filter(([id]) => !l.categories.some((c) => c.id === id));
  const pay = nextPayday(ctx);
  const lines = [
    all.length ? `payments seen: ${all.length}, from ${day(all.at(-1)!.day)} ${all.at(-1)!.day.slice(0, 4)} to today` : 'payments seen: none yet',
    `budgets: ${l.categories.map((c) => `${c.id} (${partOf(c.id, ctx)})`).join(', ') || 'none'}`,
    `other kinds of spending, without a budget: ${others.map(([id, name]) => `${id} (${name})`).join(', ') || 'none'}`,
    `banks and cards: ${[...new Set(accounts.map((a) => (isCard(a) ? [cardName(a), ((k) => k && `(${k.name})`)(cardOf(l, a, now))].filter(Boolean).join(' ') : accountName(a))))].join(', ') || 'none seen'}`,
    `goals: ${hasGoal(l.goal) ? goalsNow(l, now).map((x) => `${x.goal.name}, by ${dayKey(x.g.by)}`).join('; ') : 'none'}`,
    `next pay: ${pay ? `expected ${dayKey(pay)}` : 'its day isn\'t known'}`,
  ];
  const names = [...new Map(all.map((e) => [e.key, payeeOf(ctx, e.s.id)])).values()].slice(0, PLACES);
  for (const x of names) { const last = lines.length - 1; if (lines[last].startsWith('paid to') && lines[last].length + x.length + 2 < LONG) lines[last] += `, ${x}`; else lines.push(`paid to: ${x}`); }
  return lines;
}
