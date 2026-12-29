import { asOf } from '../../core/days.ts';
import { dayKey, type Payment } from '../../core/money.ts';
import type { Ledger } from '../now.ts';
import type { Money } from '../../core/screen.ts';
import { bookOf, groupOf, isSpent, monthOf, type Entry } from '../../core/book.ts';

export const dayOf = (e: Entry) => Number(e.day.slice(-2));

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

/** What counted as spent in the month being told. */
export const spentIn = (l: Ledger, { at }: When): Entry[] => (bookOf(l.spends).months.get(monthOf(at)) ?? []).filter((e) => isSpent(e) && e.ts <= +at);
export const total = (rows: Entry[]) => rows.reduce((n, e) => n + e.s.amount, 0);
/** Travel is left out where a page is about choices: a metro ride to work isn't one. */
export const isTravel = (e: Entry, l: Ledger) => groupOf(e, l.categories) === 'travel';
/** Payments by place, under every way its name is written. */
export function byPlace(rows: Entry[]): Entry[][] {
  const by = new Map<string, Entry[]>();
  for (const e of rows) by.set(e.key, [...(by.get(e.key) ?? []), e]);
  return [...by.values()];
}
const NOT_SHOPS = ['people', 'cash', 'health', 'unsorted'];
/** A place that can be named on a page made to be shown: never a person, a doctor or a payee nobody could place. */
export const isShop = (e: Entry) => !NOT_SHOPS.includes(e.outside);
