import { bookOf, groupOf, isSpent, monthOf, type Entry } from '../core/book.ts';
import { asOf } from '../core/days.ts';
import { placeFor, type Kind } from '../core/merchants.ts';
import { missingStart } from '../core/money.ts';
import { easing, tens } from './insights/look.ts';
import type { Ledger } from './now.ts';

/** Things decided each time. Weekly groceries, medicine and fuel are not where to save first. */
export const CHOSEN: Kind[] = ['food_app', 'eating_out', 'quick', 'online', 'store', 'cab', 'fun'];
/** The ones a smaller number of is a change. A grocery left out of one order is bought in another. */
const FEWER: Kind[] = ['food_app', 'eating_out', 'online', 'store', 'cab', 'fun'];

/** A television says nothing about a habit, and leaving one out isn't something to repeat every month. */
export const isOneOff = (e: Entry, usual: number) => e.s.amount > 2000 && e.s.amount > 4 * usual;
/** What one of them usually costs. The middle one, because a single fridge would make every purchase look dear. */
export function middleOf(amounts: number[]): number {
  if (!amounts.length) return 0;
  const s = [...amounts].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}
/** What was spent on one kind of thing in the month of `at` so far, without its one large purchase. */
export function chosenIn(l: Pick<Ledger, 'spends'>, at: Date, kind: Kind): Entry[] {
  const all = (bookOf(l.spends).months.get(monthOf(at)) ?? []).filter((e) => e.kind === kind && isSpent(e) && e.ts <= +at);
  const usual = middleOf(all.map((e) => e.s.amount));
  return all.filter((e) => !isOneOff(e, usual));
}

/** A little less of one thing they choose. `n` a week or a month, never more than half of what they do now. */
export type Habit = { of: Kind; n: 1 | 2; every: 'week' | 'month'; count: number; all: number; each: number; saves: number; budget: string; rows: Entry[] };

const WEEKS = 4;
const DEAR = 300;
const WORTH = 200;
/** How much less is easy to keep up: two a week for something they do most days, one of two or three a month for the rest. */
function easy(count: number, days: number, each: number): Pick<Habit, 'n' | 'every'> | undefined {
  const month = (count * 30) / days;
  if (month >= 17) return { n: 2, every: 'week' };
  if (month >= 8) return { n: 1, every: 'week' };
  if (month >= 4) return { n: 2, every: 'month' };
  return count >= 2 && each >= DEAR ? { n: 1, every: 'month' } : undefined;
}
export const fewerAMonth = (h: Pick<Habit, 'n' | 'every'>) => (h.every === 'week' ? h.n * WEEKS : h.n);

/** What a little less of each would keep, the largest first. Nothing is said about what already eases by itself. */
export function habitsOf(l: Ledger, at: Date): Habit[] {
  if (missingStart(l, at)) return [];
  return FEWER.flatMap((of): Habit[] => {
    const rows = chosenIn(l, at, of);
    // Rounded before it is multiplied, so whoever multiplies what they read gets the same amount.
    const each = tens(middleOf(rows.map((e) => e.s.amount)));
    const less = rows.length ? easy(rows.length, at.getDate(), each) : undefined;
    if (!less || easing(l, at, (s) => placeFor(s)?.kind === of, rows.length)) return [];
    // Two of something once is a month like any other. Two of it in both months is a habit.
    if (rows.length < 3 && chosenIn(l, asOf(1, at), of).length < 2) return [];
    const saves = each * fewerAMonth(less);
    return saves < WORTH ? [] : [{ of, ...less, count: rows.length, all: Math.round(rows.reduce((n, e) => n + e.s.amount, 0)), each, saves, budget: groupOf(rows.at(-1)!, l.categories), rows }];
  }).sort((a, b) => b.saves - a.saves);
}
