import { countsAsSpent, countable, dayKey, inMonth } from './money.ts';
import type { Spend } from './types.ts';

const DAYS = 35;
/** Where one shade ends and the next begins, as a part of the person's usual day. */
const STEPS = [0.4, 0.75, 1.15, 1.7];

const middle = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)] ?? 0;

/**
 * What a day with spending usually costs. The middle day, so one rent payment doesn't make every other day look cheap, and
 * over five weeks, so the first of the month already has something to go by.
 */
export function usualDay(spends: Spend[], now: Date): number {
  const from = now.getTime() - DAYS * 864e5;
  const days = new Map<string, number>();
  // 35 days back spans at most two earlier calendar months (e.g. March 1 -> January 25).
  for (let back = 0; back <= 2; back++) {
    const ref = back ? new Date(now.getFullYear(), now.getMonth() - back, 1) : now;
    for (const s of countable(spends, ref)) {
      if (!countsAsSpent(s)) continue;
      const at = new Date(s.at);
      if (at > now || (at.getTime() < from && back > 0)) continue;
      days.set(dayKey(at), (days.get(dayKey(at)) ?? 0) + s.amount);
    }
  }
  return middle([...days.values()].filter((n) => n > 0));
}

/** 0 for a day with nothing spent, then 1 to 5 from a light day to a heavy one. */
export const heatOf = (spent: number, usual: number): number =>
  spent <= 0 ? 0 : 1 + STEPS.filter((s) => usual > 0 && spent >= s * usual).length;

/**
 * How wide a day's bubble is, from 0 for nothing spent to 1. By area, as the eye reads circles, and against a usual day, so one
 * huge payment doesn't shrink the rest. The smallest still holds its date.
 */
export const bubbleOf = (spent: number, usual: number): number =>
  spent <= 0 ? 0 : 0.6 + 0.4 * Math.sqrt(usual > 0 ? Math.min(1, spent / (STEPS[3] * usual)) : 0.5);

/**
 * The weekday that stands out this month, once it has come three times and usually costs at least half as much again as the
 * others. Middle days again, so a single big payment on a Saturday says nothing about Saturdays. It has to lead in the sum of
 * the month as well, or "the most" isn't true.
 */
export function costlyDay(spends: Spend[], now: Date): { day: number; each: number } | undefined {
  const sums = Array<number>(now.getDate() - 1).fill(0);
  // Today isn't over, so it doesn't count as a day that cost little.
  for (const s of countable(spends, now)) if (s.source !== 'plan' && new Date(s.at).getDate() < now.getDate()) sums[new Date(s.at).getDate() - 1] += s.amount;
  const weekday = (i: number) => new Date(now.getFullYear(), now.getMonth(), i + 1).getDay();
  const each = Array.from({ length: 7 }, (_, d) => sums.filter((_, i) => weekday(i) === d)).map((days) => (days.length >= 3 ? middle(days) : 0));
  const day = each.indexOf(Math.max(...each));
  const took = (d: number) => sums.reduce((n, x, i) => n + (weekday(i) === d ? x : 0), 0);
  return each[day] > 0 && [0, 1, 2, 3, 4, 5, 6].every((d) => took(d) <= took(day)) && each[day] >= middle(sums.filter((_, i) => weekday(i) !== day)) * 1.5 ? { day, each: Math.round(each[day] / 10) * 10 } : undefined;
}
