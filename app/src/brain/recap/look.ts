import { asOf } from '../../core/days.ts';
import { dayKey, type Payment } from '../../core/money.ts';
import type { Ledger } from '../now.ts';
import type { Money } from '../../core/screen.ts';
import { nameOf } from '../insights/look.ts';
import { namedAs } from './things.ts';
import type { Bought } from './types.ts';

/** What the facts share. `now` is the real moment, and `at` is the end of the month being told. */
export type When = { now: Date; at: Date; back: number };
export const whenOf = (now: Date, back: number): When => ({ now, at: asOf(back, now), back });

const TOLD = ['moment', 'voice', 'manual', 'plan'];
const isTold = (source: string) => TOLD.includes(source);
/** Typed first and then found in a message is still a recorded payment. */
const isRecorded = (s: Payment) => !isTold(s.source) || !!s.matchedIds?.some((id) => !isTold(id.split(':')[0]));

const kept = new WeakMap<Payment[], Payment[]>();
/** The ledger with only what a message, an email, a statement, a receipt or a screenshot recorded. */
export function recorded(l: Ledger): Ledger {
  let spends = kept.get(l.spends);
  if (!spends) kept.set(l.spends, (spends = l.spends.every(isRecorded) ? l.spends : l.spends.filter(isRecorded)));
  return { ...l, spends };
}

/** The month being told, in the shape `draw` takes. */
export const monthAsked = ({ at, back }: When): Money => ({
  period: 'this_month',
  ...(back && { span: { from: dayKey(new Date(at.getFullYear(), at.getMonth(), 1)), to: dayKey(at) } }),
});

export const boughtOf = (s: Payment): Bought => ({ id: s.id, shop: nameOf(s), amount: s.amount, on: new Date(s.at), ...namedAs(s.item) });
