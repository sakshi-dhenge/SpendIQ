import { rupees } from '../core/format.ts';
import type { Category, Skip, Spend } from '../core/types.ts';

/**
 * What the app has learned about the person, worked out on the phone from their own ledger.
 * Each trait carries its evidence, so the user can see why we think it and remove it.
 */
export type Trait = { id: 'late_orders' | 'weekend_shopper' | 'good_at_skipping' | 'favourite_time'; title: string; evidence: string; categoryId?: string; hour?: number; share?: number };

const hour = (s: { at: string }) => new Date(s.at).getHours();
const isWeekend = (s: { at: string }) => [0, 6].includes(new Date(s.at).getDay());

export function learn(spends: Spend[], skips: Skip[], categories: Category[]): Trait[] {
  const out: Trait[] = [];
  const nameOf = (id: string) => categories.find((c) => c.id === id)?.name.toLowerCase() ?? 'this';

  const food = spends.filter((s) => s.categoryId === 'food' && !s.repeats);
  const late = food.filter((s) => hour(s) >= 20);
  const sum = (l: Spend[]) => l.reduce((n, s) => n + s.amount, 0);
  const share = sum(late) / Math.max(1, sum(food));
  if (food.length >= 8 && late.length >= 4 && share >= 0.35) {
    out.push({
      id: 'late_orders', categoryId: 'food', hour: 20, share,
      title: share > 0.5 ? 'Most of your food money goes after 8 pm' : 'Late orders add up',
      evidence: `${rupees(sum(late))} of ${rupees(sum(food))}, across ${late.length} of ${food.length} food spends.`,
    });
  }

  const shop = spends.filter((s) => s.categoryId === 'shopping');
  const wk = shop.filter(isWeekend);
  if (shop.length >= 3 && wk.length / shop.length >= 0.6) {
    out.push({ id: 'weekend_shopper', categoryId: 'shopping', title: 'You shop mostly at weekends', evidence: `${wk.length} of ${shop.length} shopping spends were on a Saturday or Sunday.` });
  }

  if (skips.length >= 3) {
    const by = new Map<string, number>();
    for (const s of skips) by.set(s.categoryId, (by.get(s.categoryId) ?? 0) + 1);
    const [top, n] = [...by].sort((a, b) => b[1] - a[1])[0];
    out.push({ id: 'good_at_skipping', categoryId: top, title: `You’re good at skipping ${nameOf(top)}`, evidence: `${n} of your ${skips.length} skips so far.` });
  }
  return out;
}
