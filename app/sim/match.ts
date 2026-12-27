import { paidOf } from '../src/core/share.ts';
import type { Payment } from '../src/core/money.ts';
import type { Paid } from './life.ts';

const MINUTE = 60_000;
export type Matched = { pairs: { of: Paid; row: Payment }[]; missed: Paid[]; extra: Payment[] };

/** Pairs what happened with the rows in the ledger, by amount and time alone, so it knows nothing of how the app names its rows. */
export function match(paid: Paid[], rows: Payment[]): Matched {
  const free = new Set(rows.filter((s) => s.source !== 'plan').map((row) => row));
  const left = new Set(paid);
  const pairs: Matched['pairs'] = [];
  const byAmount = Map.groupBy(paid, (p) => Math.round(p.paid));
  const take = (within: number, sameAmount: boolean) => {
    const near = [...free].flatMap((row) => (sameAmount ? byAmount.get(paidOf(row)) ?? [] : paid).filter((of) => left.has(of)).map((of) => ({ of, row, gap: Math.abs(Date.parse(row.at) - of.at) })))
      .filter((x) => x.gap <= within).sort((a, b) => a.gap - b.gap);
    for (const { of, row } of near) if (left.has(of) && free.has(row)) { pairs.push({ of, row }); left.delete(of); free.delete(row); }
  };
  take(10 * MINUTE, true);
  take(36 * 60 * MINUTE, true);
  // Whatever is left at the very same minute is that payment with a wrong amount.
  take(MINUTE, false);
  return { pairs, missed: [...left], extra: [...free] };
}
