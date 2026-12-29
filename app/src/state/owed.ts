import { toldFor } from '../core/money.ts';
import type { Spend } from '../core/types.ts';
import { now, sampleRestarted, useStore } from './store.ts';

/** A payment already here this close to the bank's message may be the same one, told in another way. */
const SAME = 15 * 60_000;
let owed: Spend | undefined;

/** A demo order that is paid, while the bank's message about it is still on its way. It belongs to the month that is open now. */
export const owe = (row: Spend | undefined) => { owed = row; };
export const owing = () => owed;

/** Puts it in that month, once: when the message is read, or before the page, the browser or the month is left. */
export function settleOwed(): Spend | undefined {
  const row = owed;
  if (!row) return undefined;
  owed = undefined;
  const s = useStore.getState();
  const match = toldFor(row, s.spends.filter((x) => x.source !== 'sms' && now().getTime() - Date.parse(x.at) < SAME));
  s.importSpends([row]);
  if (match) s.resolvePayment(match.id, row.id, true);
  return row;
}

// A month that starts again starts without it, and it is never another month's.
useStore.subscribe((a, b) => { if (a.demo !== b.demo || sampleRestarted(a, b)) owed = undefined; });
