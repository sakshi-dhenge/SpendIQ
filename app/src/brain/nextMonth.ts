import { accountsNow } from '../core/accounts.ts';
import { bookOf, groupOf, isSpent, monthOf } from '../core/book.ts';
import { keptApart, placeFor, type Kind } from '../core/merchants.ts';
import { monthsOf } from '../core/months.ts';
import { canStop, monthlyTotal, running, type Choices, type Upcoming } from '../core/repeats.ts';
import type { Category, Profile, Spend, Told } from '../core/types.ts';
import { chargesOf } from './insights/look.ts';

/** What a regular payment is for, so that a loan or an investment is never called a subscription. */
export type RepeatIs = 'plan' | 'loan' | 'invest' | 'insurance' | 'bills' | 'rent' | 'person' | 'other';
type Repeats = { spends: Spend[]; choices?: Choices; profile?: Partial<Profile> };
export function repeatIs(u: Upcoming, l: Repeats): RepeatIs {
  const last = chargesOf(u, l.spends).at(-1);
  const kind: Kind | undefined = (last && keptApart(last)) ?? (last && placeFor(last)?.kind);
  if (kind === 'loan' || kind === 'invest' || kind === 'insurance' || kind === 'bills') return kind;
  if (l.profile?.rent && u.amount === l.profile.rent) return 'rent';
  if (kind === 'person') return 'person';
  return canStop(u, l.profile?.rent) ? 'plan' : 'other';
}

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

export function nextMonth(l: Repeats & { categories?: Category[] }, now: Date): NextMonth | undefined {
  const whole = monthsOf(l.spends, now).filter((m) => m.whole).slice(0, 3);
  if (!whole.length) return undefined;
  const usual = Math.round(whole.reduce((n, m) => n + m.spent, 0) / whole.length);
  const parts = new Map<string, number>();
  for (const m of whole) for (const e of bookOf(l.spends).months.get(monthOf(now) - m.back) ?? []) if (isSpent(e)) { const id = groupOf(e, l.categories ?? []); parts.set(id, (parts.get(id) ?? 0) + e.s.amount); }
  const apart = running(l.spends, now, l.choices).filter((u) => { const last = chargesOf(u, l.spends).at(-1); return !!last && !!keptApart(last); });
  const kinds = new Map<RepeatIs, Upcoming[]>();
  for (const u of apart) { const is = repeatIs(u, l); kinds.set(is, [...(kinds.get(is) ?? []), u]); }
  const pay = l.profile?.monthlyPay || undefined;
  const all = Math.round(monthlyTotal(apart));
  return {
    at: new Date(now.getFullYear(), now.getMonth() + 1, 1), usual, of: whole.length, apart: all,
    parts: [...parts].map(([id, n]) => ({ id, usual: Math.round(n / whole.length) })).sort((a, b) => b.usual - a.usual),
    apartOf: [...kinds].map(([is, list]) => ({ is, amount: monthlyTotal(list) })).sort((a, b) => b.amount - a.amount),
    ...(pay && { pay, over: pay - usual - all }),
  };
}

/** The next day they are paid, never today. "Last" is the last working day. */
export function nextPayday(payday: number | 'last', now: Date): Date {
  const inMonth = (k: number) => {
    const end = new Date(now.getFullYear(), now.getMonth() + k + 1, 0);
    if (payday !== 'last') return new Date(end.getFullYear(), end.getMonth(), Math.min(payday, end.getDate()));
    while (end.getDay() % 6 === 0) end.setDate(end.getDate() - 1);
    return end;
  };
  return [0, 1, 2].map(inMonth).find((d) => +d > +now)!;
}

/** Whether the bank reaches the next payday: what leaves before it, and what would be there that morning. */
export type TillPay = { on: Date; bank: number; repeats: Upcoming[]; bills: { account: string; left: number; due: string }[]; budgets: number; there: number };
export function tillPayday(l: Repeats & { told?: Told[]; payday?: number | 'last' }, budgetsLeft: number, now: Date): TillPay | undefined {
  const a = accountsNow(l.told ?? [], l.spends, now);
  if (!l.payday || a.inBank === undefined) return undefined;
  const on = nextPayday(l.payday, now);
  const repeats = running(l.spends, now, l.choices).filter((u) => u.on < on);
  const bills = a.cards.flatMap((c) => (c.bill && new Date(`${c.bill.due}T00:00:00`) < on ? [{ account: c.account, left: c.bill.left, due: c.bill.due }] : []));
  const budgets = Math.max(0, budgetsLeft);
  const there = a.inBank - repeats.reduce((n, u) => n + u.amount, 0) - bills.reduce((n, b) => n + b.left, 0) - budgets;
  return { on, bank: a.inBank, repeats, bills, budgets, there };
}
