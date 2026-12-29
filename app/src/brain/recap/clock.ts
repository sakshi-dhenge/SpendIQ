import type { Entry } from '../../core/book.ts';
import type { Fact } from './facts.ts';
import { total } from './look.ts';

export function clock(rows: Entry[]): Fact | undefined {
  const early = rows.filter(e => e.part === 'morning');
  const late = rows.filter(e => e.part === 'night');
  if (early.length < 2 || late.length < 2) return;
  const morning = total(early), night = total(late);
  return { id: 'clock', morning, night, weight: 30 + 60 * Math.abs(morning - night) / (morning + night) };
}
