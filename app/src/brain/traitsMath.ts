import { countsAsSpent } from '../core/money.ts';
import { isSkip } from '../core/skips.ts';
import type { Skip, Spend } from '../core/types.ts';

export type RawTrait =
  | { id: 'late_orders'; categoryId: 'food'; hour: 20; share: number; lateSum: number; foodSum: number; lateCount: number; foodCount: number }
  | { id: 'weekend_shopper'; categoryId: 'shopping'; wkCount: number; shopCount: number }
  | { id: 'good_at_skipping'; categoryId: string; topCount: number; totalSkips: number };

const hour = (s: { at: string }) => new Date(s.at).getHours();
const isWeekend = (s: { at: string }) => [0, 6].includes(new Date(s.at).getDay());

/** Pure habit detection without i18n formatting so background stores never pull coachCopy into the initial web bundle. */
export function detectTraits(spends: Spend[], all: Skip[]): RawTrait[] {
  const skips = all.filter(isSkip);
  const out: RawTrait[] = [];

  const food = spends.filter((s) => s.categoryId === 'food' && countsAsSpent(s));
  const late = food.filter((s) => hour(s) >= 20);
  const sum = (l: Spend[]) => l.reduce((n, s) => n + s.amount, 0);
  const foodSum = sum(food);
  const lateSum = sum(late);
  const share = lateSum / Math.max(1, foodSum);
  if (food.length >= 8 && late.length >= 4 && share >= 0.35) {
    out.push({ id: 'late_orders', categoryId: 'food', hour: 20, share, lateSum, foodSum, lateCount: late.length, foodCount: food.length });
  }

  const shop = spends.filter((s) => s.categoryId === 'shopping' && countsAsSpent(s));
  const wk = shop.filter(isWeekend);
  if (shop.length >= 3 && wk.length / shop.length >= 0.6) {
    out.push({ id: 'weekend_shopper', categoryId: 'shopping', wkCount: wk.length, shopCount: shop.length });
  }

  if (skips.length >= 3) {
    const by = new Map<string, number>();
    for (const s of skips) by.set(s.categoryId, (by.get(s.categoryId) ?? 0) + 1);
    const [top, n] = [...by].sort((a, b) => b[1] - a[1])[0];
    out.push({ id: 'good_at_skipping', categoryId: top, topCount: n, totalSkips: skips.length });
  }
  return out;
}
