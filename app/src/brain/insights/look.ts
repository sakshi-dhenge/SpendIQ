import { bookOf, isSpent, monthOf, type Entry } from '../../core/book.ts';
import { placeFor, placeOf } from '../../core/merchants.ts';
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

const EMPTY_TOLD: NonNullable<Ledger['told']> = [];

/** The banks, the cards and what is free, worked out once for the rules that need them. */
export function moneyOf(l: Ledger, now: Date) {
  return moneyNow({ ...l, told: l.told ?? EMPTY_TOLD }, now, l.choices);
}

/** All payments in the last `days` up to `now` (including non-budgeted rows), without scanning older months. */
export function recentAll(spends: Payment[], now: Date, days: number): Entry[] {
  const { months } = bookOf(spends);
  const from = +now - days * DAY;
  const out: Entry[] = [];
  for (let k = monthOf(new Date(from)); k <= monthOf(now); k++) out.push(...(months.get(k) ?? []).filter((e) => e.ts >= from && e.ts <= +now));
  return out;
}

/** What counted as spent in the month of `day`, up to that moment. */
const entriesBy = ({ spends }: Ledger, day: Date): Entry[] => (bookOf(spends).months.get(monthOf(day)) ?? []).filter((e) => isSpent(e) && e.ts <= +day);
const spentBy = (l: Ledger, day: Date): Payment[] => entriesBy(l, day).map((e) => e.s);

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
  const all = entriesBy(l, end);
  if (all.length < ENOUGH_DAYS) return undefined;
  const days = new Set(all.map((e) => Number(e.day.slice(8))));
  if (days.size < ENOUGH_DAYS || Math.min(...days) > STARTS_BY) return undefined;
  const until = +new Date(y, m, Math.min(now.getDate(), end.getDate()), 23, 59, 59);
  return all.filter((e) => e.ts <= until).map((e) => e.s);
}

/** They already do less of it than last month by this day, so there is nothing to suggest. */
export const easing = (l: Ledger, now: Date, is: (s: Spend) => boolean, count: number) => (byThisDay(l, now, 1)?.filter(is).length ?? 0) > count;

type ChargeIndex = { byService: Map<NonNullable<Upcoming['service']>, Spend[]>; byPlain: Map<string, Spend[]> };
const chargeIndex = new WeakMap<Spend[], ChargeIndex>();

function chargesIndexOf(spends: Spend[]): ChargeIndex {
  let idx = chargeIndex.get(spends);
  if (idx) return idx;
  const byService = new Map<NonNullable<Upcoming['service']>, { s: Spend; ts: number }[]>();
  const byPlain = new Map<string, { s: Spend; ts: number }[]>();
  for (const s of spends) {
    if (s.source === 'plan' || s.amount <= 0) continue;
    const item = { s: asPaid(s), ts: Date.parse(s.at) };
    const svc = serviceFor(s.merchant);
    if (svc) {
      let list = byService.get(svc);
      if (!list) byService.set(svc, (list = []));
      list.push(item);
    }
    const key = plain(s.merchant);
    let list = byPlain.get(key);
    if (!list) byPlain.set(key, (list = []));
    list.push(item);
  }
  const sortAll = <K>(m: Map<K, { s: Spend; ts: number }[]>) => {
    const out = new Map<K, Spend[]>();
    for (const [k, xs] of m) {
      xs.sort((a, b) => a.ts - b.ts);
      out.set(k, xs.map((x) => x.s));
    }
    return out;
  };
  idx = { byService: sortAll(byService), byPlain: sortAll(byPlain) };
  chargeIndex.set(spends, idx);
  return idx;
}

/** The payments a repeat charge has made, oldest first, each as the whole sum that left. */
export const chargesOf = (u: Upcoming, spends: Spend[]): Spend[] => {
  const idx = chargesIndexOf(spends);
  return (u.service ? idx.byService.get(u.service) : idx.byPlain.get(plain(u.merchant))) ?? [];
};

export const planName = (u: Upcoming) => { const at = placeOf(u.merchant); return at?.sure ? at.name : u.merchant; };
/** Something they signed up for and can stop. A person paid the same sum each month, or a bill, is not. */
export const isPlan = (u: Upcoming, l: Ledger) => !mustPay(u, l.profile.rent)
  && ((!!u.service && !u.service.store) || placeOf(u.merchant)?.kind === 'subscription' || !!chargesOf(u, l.spends).at(-1)?.repeats);
