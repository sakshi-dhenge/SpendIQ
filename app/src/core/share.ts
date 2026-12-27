import { countsAsSpent } from './merchants.ts';
import type { Category, Spend } from './types.ts';

/** What left the bank, whoever it was for. Match payments on this and never on `amount`, which is only their part. */
export const paidOf = (s: Spend) => s.shared?.paid ?? s.amount + (s.refunded?.amount ?? 0);
export const asPaid = (s: Spend): Spend => (s.shared ? { ...s, amount: s.shared.paid } : s);

/** Counts only their part from now on. Leaving out `people` puts the payment back as it came. */
export function shareSpend(s: Spend, people?: number): Spend {
  const { shared: _, ...rest } = s;
  const paid = paidOf(s);
  const kept = paid - (s.refunded?.amount ?? 0);
  return people ? { ...rest, amount: Math.round(kept / people), shared: { paid, people } } : { ...rest, amount: kept };
}

const HOUR = 3_600_000;
const LOOK_BACK_DAYS = 60;
const ENOUGH_ORDERS = 4;

const middle = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

/** The newest grocery payment of the last day that is at least twice their usual one. */
export function bigOrder(spends: Spend[], categories: Category[], now: Date): { spend: Spend; usual: number } | undefined {
  const mine = new Set(categories.filter((c) => c.icon === 'groceries').map((c) => c.id));
  const age = (s: Spend, from: number) => from - new Date(s.at).getTime();
  const orders = spends.filter((s) => mine.has(s.categoryId) && countsAsSpent(s)).sort((a, b) => age(a, 0) - age(b, 0));
  for (const spend of orders) {
    const old = age(spend, now.getTime());
    if (spend.shared || old < 0 || old > 24 * HOUR) continue;
    const before = orders.filter((s) => { const gap = age(s, new Date(spend.at).getTime()); return s !== spend && gap >= 0 && gap <= LOOK_BACK_DAYS * 24 * HOUR; });
    if (before.length < ENOUGH_ORDERS) continue;
    const usual = middle(before.map(paidOf));
    if (paidOf(spend) >= usual * 2) return { spend, usual: Math.round(usual / 50) * 50 || Math.round(usual) };
  }
  return undefined;
}
