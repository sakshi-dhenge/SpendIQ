import type { Entry } from '../../core/book.ts';
import type { Fact } from './facts.ts';
import { total } from './look.ts';

export function weekend(rows: Entry[]): Fact | undefined {
  const off = rows.filter(e => e.weekday === 0 || e.weekday === 6);
  const rest = rows.filter(e => e.weekday !== 0 && e.weekday !== 6);
  if (off.length < 3 || rest.length < 3) return;
  const weekends = total(off), weekdays = total(rest);
  return { id: 'weekend', weekends, weekdays, weight: Math.min(95, 36 + 120 * Math.abs(weekends / (weekends + weekdays) - 2 / 7)) };
}
