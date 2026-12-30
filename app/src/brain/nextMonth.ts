import { bookOf, groupOf, isSpent, monthOf } from '../core/book.ts';
import { keptApart, placeFor, type Kind } from '../core/merchants.ts';
import { moneyNow, type Held } from '../core/moneyNow.ts';
import { monthsOf } from '../core/months.ts';
import { knownPay, nthPayday } from '../core/pay.ts';
import { canStop, monthlyCost, monthlyTotal, running, type Choices, type Upcoming } from '../core/repeats.ts';
import type { Category, Profile, Spend, Told } from '../core/types.ts';
import { chargesOf } from './insights/look.ts';

/** What a regular payment is for, so that a loan or an investment is never called a subscription. */
export type RepeatIs = 'plan' | 'loan' | 'invest' | 'insurance' | 'bills' | 'rent' | 'person' | 'other';
type Repeats = { spends: Spend[]; choices?: Choices; profile?: Partial<Profile> };
/** "House rent", "Sobha Rentals". Hiring a car or a chair for a day is another thing. */
const RENT = /\b(?:rent|rentals?|kiraya|bhada)\b(?! an? )/i;
/** A named paid product can be identified even without a cancellation link or a mandate. */
export const subscriptionProduct = (name: string) => /^(?:Kindle Unlimited|Adobe Creative Cloud|Aha Gold|Sun NXT)$/i.test(name.trim());
/** The one test of what a regular payment is. A plan is only what is known as one, and "other" is what nobody can tell. */
export function repeatIs(u: Upcoming, l: Repeats): RepeatIs {
  const last = chargesOf(u, l.spends).at(-1);
  const apart = last && keptApart(last);
  const kind: Kind | undefined = apart === 'goal' ? undefined : apart ?? (last && placeFor(last)?.kind);
  if (RENT.test(u.merchant)) return 'rent';
  if (subscriptionProduct(u.merchant)) return 'plan';
  if (kind === 'loan' || kind === 'invest' || kind === 'insurance' || kind === 'bills') return kind;
  if (l.profile?.rent && u.amount === l.profile.rent) return 'rent';
  if (kind === 'person') return 'person';
  return canStop(u, l.profile?.rent) ? 'plan' : 'other';
}

/** Rent, bills and the like that leave every month by themselves: each of their payments, with what it is. A plan they could stop is still their choice. */
export const goesMonthly = (l: Repeats, now: Date): Map<string, RepeatIs> => new Map(running(l.spends, now, l.choices).flatMap((u) => {
  const is = repeatIs(u, l);
  return u.every !== 'month' || is === 'plan' || is === 'other' ? [] : chargesOf(u, l.spends).map((s) => [s.id, is] as const);
}));

/** Next month, if it goes the way the last whole ones did. */
export type NextMonth = {
  at: Date;
  pay?: number;
  /** Everyday spending, the average of `of` whole months, and the parts it is made of, the largest first. `id` is a budget or a `Loose`. */
  usual: number; of: number; parts: { id: string; usual: number }[];
  /** Regular payments the budgets keep apart: plans, loans, cover, investing. */
  apart: number; apartOf: { is: RepeatIs; amount: number }[];
  /** What pay leaves over. Below 0 when it doesn't reach. */
  over?: number;
};

// Give the spare rupees to the largest fractions so the displayed parts add up to the rounded total.
function rounded<K>(parts: Map<K, number>, total: number): [K, number][] {
  const left = total - [...parts.values()].reduce((n, v) => n + Math.floor(v), 0);
  return [...parts].sort((a, b) => b[1] % 1 - a[1] % 1)
    .map(([id, n], i): [K, number] => [id, Math.floor(n) + Number(i < left)]).sort((a, b) => b[1] - a[1]);
}

export function nextMonth(l: Repeats & { categories?: Category[] }, now: Date): NextMonth | undefined {
  const whole = monthsOf(l.spends, now).filter((m) => m.whole).slice(0, 3);
  if (!whole.length) return undefined;
  const usual = Math.round(whole.reduce((n, m) => n + m.spent, 0) / whole.length);
  const parts = new Map<string, number>();
  for (const m of whole) for (const e of bookOf(l.spends).months.get(monthOf(now) - m.back) ?? []) if (isSpent(e)) { const id = groupOf(e, l.categories ?? []); parts.set(id, (parts.get(id) ?? 0) + e.s.amount); }
  const apart = running(l.spends, now, l.choices).filter((u) => { const last = chargesOf(u, l.spends).at(-1); return !!last && !!keptApart(last); });
  const kinds = new Map<RepeatIs, Upcoming[]>();
  for (const u of apart) { const is = repeatIs(u, l); kinds.set(is, [...(kinds.get(is) ?? []), u]); }
  const pay = knownPay(l.profile?.monthlyPay);
  const all = monthlyTotal(apart);
  const averages = new Map([...parts].map(([id, n]) => [id, n / whole.length]));
  const costs = new Map([...kinds].map(([is, list]) => [is, monthlyCost(list)]));
  return {
    at: new Date(now.getFullYear(), now.getMonth() + 1, 1), usual, of: whole.length, apart: all,
    parts: rounded(averages, usual).map(([id, usual]) => ({ id, usual })),
    apartOf: rounded(costs, all).map(([is, amount]) => ({ is, amount })),
    ...(pay && { pay, over: pay - usual - all }),
  };
}

/** The budget or group a regular payment is spent in, when it isn't kept apart from spending. */
export function groupIn(u: Upcoming, l: { spends: Spend[]; categories?: Category[] }): string | undefined {
  const last = chargesOf(u, l.spends).at(-1);
  const e = last && bookOf(l.spends).byId.get(last.id);
  return e && isSpent(e) ? groupOf(e, l.categories ?? []) : undefined;
}
/** Everyday spending of a usual month by its parts, the largest first, without any regular payment, also when a budget holds that. Unknown before a whole month was seen. */
export function everyday(l: Repeats & { categories?: Category[] }, now: Date): { id: string; usual: number }[] | undefined {
  const regular = running(l.spends, now, l.choices);
  const costs = (id: string) => monthlyCost(regular.filter((u) => groupIn(u, l) === id));
  return nextMonth(l, now)?.parts.map((p) => ({ id: p.id, usual: Math.round(Math.max(0, p.usual - costs(p.id))) })).filter((p) => p.usual > 0).sort((a, b) => b.usual - a.usual);
}

/** The next day they are paid, never today. "Last" is the last working day. */
export function nextPayday(payday: number | 'last', now: Date): Date {
  return nthPayday(1, { payday }, now);
}

/** Whether the bank reaches the next payday: what leaves before it, and what is free after that. `there` is the `free` of every page, below 0 when it falls short. */
export type TillPay = { on: Date; bank: number; repeats: Upcoming[]; bills: { account: string; left: number; due: string }[]; budgets: number; there: number };
export function tillPayday(l: Omit<Held, 'told'> & { told?: Told[]; choices?: Choices }, now: Date): TillPay | undefined {
  const { accounts: a, free } = moneyNow({ ...l, told: l.told ?? [] }, now, l.choices);
  if (!l.payday || !free) return undefined;
  const on = nextPayday(l.payday, now);
  const repeats = running(l.spends, now, l.choices).filter((u) => u.on < on);
  const bills = a.cards.flatMap((c) => (c.bill && new Date(`${c.bill.due}T00:00:00`) < on ? [{ account: c.account, left: c.bill.left, due: c.bill.due }] : []));
  return { on, bank: free.bank, repeats, bills, budgets: free.budgets, there: free.free };
}
