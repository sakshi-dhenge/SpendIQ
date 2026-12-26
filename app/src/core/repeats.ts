import type { Spend } from './types.ts';

export type Upcoming = { merchant: string; amount: number; on: Date; inDays: number };

/** Next charge for each repeating payment, assuming it lands on the same day each month. */
export function upcoming(spends: Spend[], now: Date): Upcoming[] {
  const latest = new Map<string, Spend>();
  for (const s of spends) if (s.repeats && (latest.get(s.merchant)?.at ?? '') < s.at) latest.set(s.merchant, s);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return [...latest.values()]
    .map((s) => {
      const last = new Date(s.at);
      const on = new Date(last.getFullYear(), last.getMonth() + 1, 1);
      const monthEnd = new Date(on.getFullYear(), on.getMonth() + 1, 0).getDate();
      on.setDate(Math.min(last.getDate(), monthEnd));
      return { merchant: s.merchant, amount: s.amount, on, inDays: Math.round((on.getTime() - today.getTime()) / 86_400_000) };
    })
    .filter((u) => u.inDays >= 0)
    .sort((a, b) => a.inDays - b.inDays);
}
