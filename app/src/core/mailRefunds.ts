import { paidOf } from './share.ts';
import type { Spend } from './types.ts';

/** Ends the id of a refund an email told of. */
export const MAILED = '-mail';

export function withRefunds(s: Spend, ids: string[]): Spend {
  const amount = ids.reduce((n, id) => n + Number(id.split('-')[1]), 0);
  return { ...s, amount: Math.round((paidOf(s) - amount) / (s.shared?.people ?? 1)), refunded: amount ? { amount, ids } : undefined };
}

/** Puts back the refunds only an email told of. */
export const withoutMailRefunds = (rows: Spend[]) => rows.map((s) =>
  s.refunded?.ids.some((id) => id.endsWith(MAILED)) ? withRefunds(s, s.refunded.ids.filter((id) => !id.endsWith(MAILED))) : s);
