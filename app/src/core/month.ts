import { countable, dayKey, dayTotals, toGoal, type Today } from './money.ts';
import type { Category, Skip, Spend } from './types.ts';

export type Planned = { item: string; amount: number; categoryId: string };
/** One day of the month, for the drawing on Home. */
export type MonthDay = {
  day: number;
  when: 'past' | 'today' | 'ahead';
  spent: number;
  /** What the day has: today's share this morning, or what a coming day would get if today goes to plan. */
  has: number;
  planned: Planned[];
  /** They skipped something that day. */
  kept: boolean;
  /** From before they started, so nobody knows. */
  unknown: boolean;
};
export type Month = {
  days: MonthDay[];
  /** What today still has, over all budgets. The parts add up to it exactly. */
  today: { left: number; share: number; spent: number; parts: { id: string; today: Today; monthLeft: number; fraction: number }[] };
};

/** The month day by day: what was spent, what today has, and what every coming day gets, with planned days standing out. */
export function monthOf(l: { categories: Category[]; spends: Spend[]; skips: Skip[]; knownFrom?: string }, now: Date): Month {
  const last = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const date = now.getDate();
  const ids = new Set(l.categories.map((c) => c.id));
  const spent = new Array<number>(last + 1).fill(0);
  const planned: Planned[][] = Array.from({ length: last + 1 }, () => []);
  for (const s of countable(l.spends, now)) {
    if (!ids.has(s.categoryId)) continue;
    const day = new Date(s.at).getDate();
    if (s.source === 'plan') planned[day].push({ item: s.merchant, amount: s.amount, categoryId: s.categoryId });
    else spent[day] += s.amount;
  }
  const parts = l.categories.map((c) => ({ c, ...dayTotals(c, l.spends, now) }));
  const each = new Map(parts.map(({ c, month, today, shares }) => [c.id, Math.max(0, Math.floor((month.left - (today.plan ? 0 : today.left)) / Math.max(1, shares - 1)))]));
  const kept = new Set(l.skips.filter((s) => s.amount > 0).map((s) => dayKey(new Date(s.at))));
  const known = l.knownFrom ?? '';
  const sum = (f: (p: (typeof parts)[number]) => number) => parts.reduce((n, p) => n + f(p), 0);
  const today = { left: sum((p) => p.today.left), share: sum((p) => p.today.share), spent: spent[date], parts: parts.map((p) => ({ id: p.c.id, today: p.today, monthLeft: p.month.left, fraction: p.month.fraction })) };
  return {
    today,
    days: Array.from({ length: last }, (_, i): MonthDay => {
      const day = i + 1;
      const key = dayKey(new Date(now.getFullYear(), now.getMonth(), day));
      const ahead = l.categories.reduce((n, c) => {
        const own = planned[day].filter((p) => p.categoryId === c.id);
        return n + (own.length ? own.reduce((m, p) => m + p.amount, 0) : each.get(c.id)!);
      }, 0);
      return {
        day, when: day < date ? 'past' : day === date ? 'today' : 'ahead', spent: spent[day],
        has: day < date ? 0 : day === date ? today.share : ahead,
        planned: planned[day], kept: day <= date && kept.has(key), unknown: day < date && key < known && !spent[day],
      };
    }),
  };
}

/** What skipping sent to the goal this month. */
export const keptForGoal = (skips: Skip[], now: Date) =>
  skips.filter((s) => { const d = new Date(s.at); return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear(); }).reduce((n, s) => n + toGoal(s), 0);
