import type { Entry } from '../../core/book.ts';
import type { Fact } from './facts.ts';
import { dayOf, total } from './look.ts';

export function halfway(rows: Entry[], till: number): Fact | undefined {
  if (till < 14 || rows.length < 12) return;
  const running = Array<number>(till).fill(0);
  for (const e of rows) running[dayOf(e) - 1] += e.s.amount;
  for (let i = 1; i < till; i++) running[i] += running[i - 1];
  const half = total(rows) / 2;
  const day = 1 + running.findIndex(x => x >= half);
  if (day === till) return;
  return { id: 'halfway', day, running, weight: 38 + 60 * Math.abs(day / till - 0.5) * 2 };
}
