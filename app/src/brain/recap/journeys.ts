import type { Entry } from '../../core/book.ts';
import type { Fact } from './facts.ts';
import { total } from './look.ts';

export function journeys(rows: Entry[]): Fact | undefined {
  const rides = rows.filter(e => e.kind === 'cab');
  if (rides.length < 4) return;
  const spent = total(rides);
  return { id: 'journeys', count: rides.length, spent, weight: Math.min(95, 30 + 2 * rides.length + 75 * spent / total(rows)) };
}
