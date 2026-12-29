import { bookOf, groupOf, isSpent, monthOf, type Entry } from './book.ts';
import { goalState, type GoalLedger } from './goal.ts';
import { dayKey, hasGoal } from './money.ts';
import { monthsOf } from './months.ts';
import { running } from './repeats.ts';
import { matching } from './things.ts';
import type { Category, Spend } from './types.ts';

/**
 * "What if I order half as much?" A change to one habit, worked out on the phone: what it keeps in a usual month, what that
 * does to the day the goal is reached, and which of their own payments would be the ones left out. Everything a card needs
 * to work it out again when they leave out another payment is kept in the answer, so an old one still says what it said.
 */

/** Half as much, none of it, a few fewer in a month, or rupees more put by every month with no habit named. */
export type Change = { keep: 'half' | 'none' } | { fewer: number } | { extra: number };
/** Shops or things in their words, or a budget by its id. */
export type About = { names?: string[]; budget?: string };

export type WhatIf = {
  about: About;
  change: Change;
  /** "2026-12": the month the payments shown are of. This one, or the last whole one while this one has none of them. */
  month: string;
  /** Their payments of that kind in `month`, in the order they were made. None for `extra`. */
  payments: { id: string; amount: number }[];
  /** The ones left out first. */
  out: string[];
  /** What a usual month has of it: the average of the last `of` whole months, as `nextMonth` counts them. */
  usual: number; of: number;
  /** One payment that comes every month by itself, so it is no average. */
  charge?: true;
  /** What one of them usually costs. */
  each: number;
  /** Rupees kept a month. */
  keeps: number;
  /** As it was asked, once they have chosen other payments by hand. Every other choice is counted from it. */
  first?: { change: Change; out: string[]; keeps: number };
  /** The one budget all of it is in, what a usual month takes of that budget, and its limit now. */
  budget?: { id: string; usual: number; was: number };
  /** "2027-01": the month a new limit would start with. */
  next: string;
  /** The day it was asked, which every date here is counted from. */
  today: string;
  /** What is still to save, and what the plan puts by in a day. */
  goal?: { name: string; left: number; perDay: number };
  /** A usual month takes this much more than their pay. Then what is kept goes there, and no date is promised. */
  short?: number;
};

const DAY = 86_400_000;
const sum = (all: number[]) => all.reduce((n, x) => n + x, 0);
const middle = (amounts: number[]) => { const s = [...amounts].sort((a, b) => a - b); const m = s.length >> 1; return !s.length ? 0 : s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

/** The day a goal is reached when `left` is still to save and `each` is put by every day. */
export function reachedOn(left: number, each: number, today: Date) {
  // Dividing by a daily rate computed from this same date can give 13.000000000000002 days.
  const days = Math.max(0, left) / each;
  return new Date(today.getFullYear(), today.getMonth(), today.getDate() + Math.ceil(days - days * Number.EPSILON));
}
/** A day's saving with `more` rupees a month on top of it. */
export const withMore = (perDay: number, more: number) => perDay + (more * 12) / 365;

function entriesOf(about: About, l: { spends: Spend[]; categories: Category[] }): Entry[] {
  const { rows } = bookOf(l.spends);
  // A budget is what counts as spent in it. A shop they name is everything paid there, a regular charge too.
  if (!about.names?.length) return rows.filter((e) => isSpent(e) && groupOf(e, l.categories) === about.budget);
  const named = new Set(about.names.flatMap((n) => matching(n, l.spends)).map((s) => s.id));
  return rows.filter((e) => e.paid && named.has(e.s.id) && (!about.budget || groupOf(e, l.categories) === about.budget));
}

/**
 * Which payments stand for the change. Half is every second one by size, so the picture is half of the payments and close to
 * half of the money: the smallest alone would promise too little and the largest too much. A few fewer are the ones nearest
 * the usual price, because the sum counts with that price, and of two alike the later one, which they remember better.
 */
function leftOut(change: Change, payments: { id: string; amount: number }[], each: number): string[] {
  if ('extra' in change) return [];
  if ('fewer' in change) return payments.map((p, i) => ({ p, i })).sort((a, b) => Math.abs(a.p.amount - each) - Math.abs(b.p.amount - each) || b.i - a.i).slice(0, change.fewer).map((x) => x.p.id);
  if (change.keep === 'none') return payments.map((p) => p.id);
  return [...payments].sort((a, b) => b.amount - a.amount).filter((_, i) => i % 2 === 1).map((p) => p.id);
}

type World = GoalLedger;
/** Undefined when they never paid anything like it, so there is nothing to change. `over` is what a usual month leaves of their pay. */
export function whatIfOf(about: About, change: Change, l: World, now: Date, over?: number): WhatIf | undefined {
  const g = hasGoal(l.goal) ? goalState(l, now) : undefined;
  const base = {
    about, change, today: dayKey(now), next: dayKey(new Date(now.getFullYear(), now.getMonth() + 1, 1)).slice(0, 7),
    ...(g && !l.goal.paused && (g.checked === 'now' || !l.told?.length) && g.left > 0 && g.perDay > 0 && { goal: { name: l.goal.name, left: g.left, perDay: g.perDay } }),
    ...(over !== undefined && over < 0 && { short: -over }),
  };
  if ('extra' in change) return { ...base, month: dayKey(now).slice(0, 7), payments: [], out: [], usual: 0, of: 0, each: 0, keeps: Math.round(change.extra) };

  const all = entriesOf(about, l);
  const index = (e: Entry) => monthOf(new Date(e.ts));
  const whole = monthsOf(l.spends, now).filter((m) => m.whole).slice(0, 3).map((m) => monthOf(now) - m.back);
  const before = all.filter((e) => whole.includes(index(e)));
  const here = all.filter((e) => index(e) === monthOf(now) && e.ts <= +now);
  // A month with none of it yet shows nothing to leave out, so the last whole one stands for it.
  const shown = here.length ? here : all.filter((e) => index(e) === whole[0]);
  if (!shown.length) return undefined;
  const amounts = (rows: Entry[]) => rows.map((e) => e.s.amount);
  // A subscription keeps its own price. Averaged with the months before it began, ₹299 would be ₹150.
  const charge = running(l.spends, now).find((u) => u.every === 'month' && [...before, ...shown].every((e) => e.s.merchant === u.merchant));
  const usual = charge ? Math.round(charge.amount) : before.length ? Math.round(sum(amounts(before)) / whole.length) : Math.round(sum(amounts(shown)));
  const each = middle(amounts(before.length ? before : shown));
  const payments = [...shown].sort((a, b) => a.ts - b.ts).map((e) => ({ id: e.s.id, amount: e.s.amount }));
  const keeps = Math.round('fewer' in change ? Math.min(usual, change.fewer * each) : change.keep === 'half' ? usual / 2 : usual);
  const [own, ...others] = [...new Set(shown.map((e) => groupOf(e, l.categories)))];
  const category = others.length ? undefined : l.categories.find((c) => c.id === own && c.goal.kind === 'limit' && c.limit > 0);
  const inBudget = category ? bookOf(l.spends).rows.filter((e) => isSpent(e) && groupOf(e, l.categories) === category.id && whole.includes(index(e))) : [];
  return {
    ...base, month: dayKey(new Date(shown[0].ts)).slice(0, 7), payments, out: leftOut(change, payments, each), usual, of: before.length ? whole.length : 0, each, keeps, ...(charge && { charge: true as const }),
    ...(category && inBudget.length > 0 && { budget: { id: category.id, usual: Math.round(sum(amounts(inBudget)) / whole.length), was: category.limit } }),
  };
}

/**
 * Rupees kept a month with these payments left out. As they were chosen it is the answer itself. Each one more or fewer moves
 * it by that payment's share of a usual month, so that none left out is nothing kept and all of them is the whole habit.
 */
export function keptWith(w: WhatIf, out: readonly string[]): number {
  const chosen = new Set(out);
  const of = (ids: Set<string>) => sum(w.payments.filter((p) => ids.has(p.id)).map((p) => p.amount));
  const all = sum(w.payments.map((p) => p.amount));
  const asked = w.first ?? w;
  const first = new Set(asked.out);
  if (chosen.size === first.size && asked.out.every((id) => chosen.has(id))) return asked.keeps;
  if (!chosen.size || !all) return 0;
  if (w.payments.every((p) => chosen.has(p.id))) return w.usual;
  return Math.max(0, Math.min(w.usual, Math.round(asked.keeps + (w.usual / all) * (of(chosen) - of(first)))));
}
/** The same question with the payments they chose by hand left out, so that the words can say what the card shows. */
export function tried(w: WhatIf, out: string[]): WhatIf {
  const first = w.first ?? { change: w.change, out: w.out, keeps: w.keeps };
  if (out.length === first.out.length && first.out.every((id) => out.includes(id))) { const { first: _, ...rest } = w; return { ...rest, ...first }; }
  return { ...w, out, keeps: keptWith(w, out), change: out.length === w.payments.length ? { keep: 'none' } : { fewer: out.length }, first };
}

export type Outcome = {
  /** The goal's day as planned, the day with this much more a month, and how many days lie between. */
  goal?: { name: string; was: Date; on: Date; sooner: number };
  /** What a usual month is still short of afterwards. */
  short?: { was: number; now: number };
  /** With no goal and nothing missing, what it comes to in a year. */
  year: number;
  /** The budget's limit for the month to come: what a usual month takes, less what is kept, in whole hundreds. None when their limit already asks for more than that. */
  limit?: number;
};
/** What keeping `keeps` rupees a month does. A month that is short has no date: the money goes there first. */
export function outcomeOf(w: WhatIf, keeps: number): Outcome {
  const today = new Date(`${w.today}T00:00:00`);
  const limit = w.budget && keeps > 0 ? Math.floor((w.budget.usual - keeps) / 100) * 100 : 0;
  const more = { year: keeps * 12, ...(limit > 0 && limit < w.budget!.was && { limit }) };
  if (w.short) return { ...more, short: { was: w.short, now: Math.max(0, w.short - keeps) } };
  if (!w.goal) return more;
  const [was, on] = [reachedOn(w.goal.left, w.goal.perDay, today), reachedOn(w.goal.left, withMore(w.goal.perDay, keeps), today)];
  return { ...more, goal: { name: w.goal.name, was, on, sooner: Math.round((+was - +on) / DAY) } };
}
