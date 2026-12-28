import { countsAsSpent, placeFor, placeOf } from '../../core/merchants.ts';
import { missingStart, type Payment } from '../../core/money.ts';
import { moneyNow } from '../../core/moneyNow.ts';
import { mustPay, type Upcoming } from '../../core/repeats.ts';
import { asPaid } from '../../core/share.ts';
import { plain, serviceFor } from '../../core/subscriptions.ts';
import type { Spend } from '../../core/types.ts';
import type { Ledger } from '../now.ts';

/** What the rules share: which payments to look at, and whether enough of them are known. */

export const DAY = 86_400_000;
export const tens = (n: number) => Math.round(n / 10) * 10;
export const total = (rows: { amount: number }[]) => rows.reduce((n, r) => n + r.amount, 0);
export const ids = (rows: Spend[]) => rows.map((s) => s.id);
export const nameOf = (s: Spend) => placeFor(s)?.name ?? s.merchant;
/** A payee the bank left out can't be named in a sentence. */
export const named = (s: Spend) => nameOf(s) !== 'Unknown payee';

const money = new WeakMap<Ledger, { at: number; is: ReturnType<typeof moneyNow> }>();
/** The banks, the cards and what is free, worked out once for the rules that need them. */
export function moneyOf(l: Ledger, now: Date) {
  const known = money.get(l);
  if (known?.at === +now) return known.is;
  const is = moneyNow({ ...l, told: l.told ?? [] }, now, l.choices);
  money.set(l, { at: +now, is });
  return is;
}

const read = new WeakMap<Payment[], Map<number, Payment[]>>();
/** What counted as spent in the month of `day`, up to that moment. Remembered, because half the rules start from it. */
function spentBy({ spends }: Ledger, day: Date): Payment[] {
  let days = read.get(spends);
  if (!days) read.set(spends, (days = new Map()));
  let rows = days.get(+day);
  if (!rows) {
    const [from, to] = [+new Date(day.getFullYear(), day.getMonth(), 1), +day];
    rows = spends.filter((s) => { const at = Date.parse(s.at); return at >= from && at <= to && countsAsSpent(s); });
    // The clock moves on, and only this look at the ledger needs them.
    if (days.size > 6) days.clear();
    days.set(+day, rows);
  }
  return rows;
}

/** This month so far, or nothing while its start is missing: a count or a share of half a month would be wrong. */
export const thisMonth = (l: Ledger, now: Date) => (missingStart(l, now) ? [] : spentBy(l, now));

const ENOUGH_DAYS = 10;
const STARTS_BY = 4;
/**
 * An earlier month up to this same day of it, to hold this month against. Undefined unless that whole month was seen, which
 * one old payment from a statement doesn't prove.
 */
export function byThisDay(l: Ledger, now: Date, monthsAgo: number): Payment[] | undefined {
  const [y, m] = [now.getFullYear(), now.getMonth() - monthsAgo];
  const end = new Date(y, m + 1, 0, 23, 59, 59);
  const all = spentBy(l, end);
  const days = new Set(all.map((s) => new Date(s.at).getDate()));
  if (days.size < ENOUGH_DAYS || Math.min(...days) > STARTS_BY) return undefined;
  const until = new Date(y, m, Math.min(now.getDate(), end.getDate()), 23, 59, 59);
  return all.filter((s) => Date.parse(s.at) <= +until);
}

/** They already do less of it than last month by this day, so there is nothing to suggest. */
export const easing = (l: Ledger, now: Date, is: (s: Spend) => boolean, count: number) => (byThisDay(l, now, 1)?.filter(is).length ?? 0) > count;

/** The payments a repeat charge has made, oldest first, each as the whole sum that left. */
export const chargesOf = (u: Upcoming, spends: Spend[]): Spend[] =>
  spends.filter((s) => s.source !== 'plan' && s.amount > 0 && (u.service ? serviceFor(s.merchant) === u.service : plain(s.merchant) === plain(u.merchant)))
    .map(asPaid).sort((a, b) => Date.parse(a.at) - Date.parse(b.at));

export const planName = (u: Upcoming) => { const at = placeOf(u.merchant); return at?.sure ? at.name : u.merchant; };
/** Something they signed up for and can stop. A person paid the same sum each month, or a bill, is not. */
export const isPlan = (u: Upcoming, l: Ledger) => !mustPay(u, l.profile.rent)
  && ((!!u.service && !u.service.store) || placeOf(u.merchant)?.kind === 'subscription' || !!chargesOf(u, l.spends).at(-1)?.repeats);
