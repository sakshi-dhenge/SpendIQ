import type { Entry } from '../../core/book.ts';
import type { Fact } from './facts.ts';
import { byPlace, total } from './look.ts';

/** Same amount at the same place. The payment doesn't tell us what they bought. */
export function repeatPrice(rows: Entry[]): Fact | undefined {
  const prices = byPlace(rows).flatMap(group => {
    const counts = new Map<number, number>();
    for (const { s } of group) counts.set(s.amount, (counts.get(s.amount) ?? 0) + 1);
    return [...counts].map(([amount, times]) => ({ amount, times, spent: amount * times, place: group[0].name }));
  });
  const [price] = prices.filter(p => p.times >= 3 && Number.isInteger(p.amount)).sort((a, b) => b.times - a.times || b.spent - a.spent);
  if (!price) return;
  return { id: 'repeat', ...price, weight: Math.min(95, 36 + 6 * price.times + 100 * price.spent / total(rows)) };
}
