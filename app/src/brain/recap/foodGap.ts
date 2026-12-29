import type { Entry } from '../../core/book.ts';
import type { Fact } from './facts.ts';
import { dayOf } from './look.ts';

/** Count only whole intervening dates, never unobserved time before or after the orders. */
export function foodGap(rows: Entry[]): Fact | undefined {
  const days = rows.filter(e => e.kind === 'food_app').map(dayOf);
  const [gap] = days.slice(1).map((day, i) => ({ days: day - days[i] - 1, from: days[i] + 1, to: day - 1 })).sort((a, b) => b.days - a.days);
  if (!gap || gap.days < 4) return;
  return { id: 'gap', ...gap, weight: Math.min(90, 30 + gap.days * 5 + days.length) };
}
