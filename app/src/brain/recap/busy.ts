import type { Entry } from '../../core/book.ts';
import type { Fact } from './facts.ts';
import { dayOf } from './look.ts';

export function busy(rows: Entry[]): Fact | undefined {
  const days = new Map<number, Entry[]>();
  for (const row of rows) {
    const day = dayOf(row);
    if (!days.has(day)) days.set(day, []);
    days.get(day)!.push(row);
  }
  const [peak] = [...days.values()].sort((a, b) => b.length - a.length);
  if (!peak || peak.length < 4) return;
  const places = new Set(peak.map(e => e.key)).size;
  return { id: 'busy', day: dayOf(peak[0]), count: peak.length, places, weight: Math.min(90, 24 * peak.length * days.size / rows.length + places * 3) };
}
