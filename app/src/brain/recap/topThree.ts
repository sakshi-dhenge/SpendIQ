import type { Entry } from '../../core/book.ts';
import type { Fact } from './facts.ts';
import { total } from './look.ts';

export function topThree(rows: Entry[]): Fact | undefined {
  if (rows.length < 12) return;
  const largest = [...rows].sort((a, b) => b.s.amount - a.s.amount).slice(0, 3);
  const percent = Math.round(100 * total(largest) / total(rows));
  if (percent < 20 || percent === 100) return;
  return { id: 'three', amounts: largest.map(e => e.s.amount), percent, weight: Math.min(95, 10 + percent * 1.25) };
}
