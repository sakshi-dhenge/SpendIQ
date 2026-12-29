import { learn } from '../brain/traits.ts';
import { current, idOf, type Book, type Fact, type Noticed, type Tell, type Values } from './about.ts';
import { countsAsSpent, dayKey, hasGoal } from './money.ts';
import { isSkip } from './skips.ts';
import type { Category, Goal, Profile, Skip, Spend } from './types.ts';

/** "Biryani, ₹500. Worth it?" and what they answered. */
export type Verdict = { subject: string; worth: boolean; at: string };
export type Seen = { spends: Spend[]; skips: Skip[]; categories: Category[]; verdicts: Verdict[]; payday?: number | 'last' };

const DAY = 86_400_000;
/** Habits come from the last two months, so an old one fades. */
const HABIT_DAYS = 60;
const VERDICT_DAYS = 90;
const SMALL = 200;

const sum = (xs: { amount: number }[]) => xs.reduce((n, x) => n + x.amount, 0);
/** Grows with each event that agrees and never reaches 1, which is kept for what the person said. */
const sureFrom = (agree: number, disagree: number) => (agree + 1) / (agree + disagree + 2);

/** The first seven days from each payday, once a whole pay cycle can be seen. */
function afterPayday(spends: Spend[], payday: number | 'last' | undefined, now: Date): Noticed | undefined {
  if (!payday || !spends.length) return undefined;
  const pays = (back: number) => {
    const end = new Date(now.getFullYear(), now.getMonth() - back + 1, 0).getDate();
    return new Date(now.getFullYear(), now.getMonth() - back, payday === 'last' ? end : Math.min(payday, end));
  };
  const back = pays(0) <= now ? 0 : 1;
  const [from, to] = [pays(back + 1), pays(back)];
  if (!spends.some((s) => new Date(s.at) <= new Date(from.getTime() + DAY))) return undefined;
  const cycle = spends.filter((s) => new Date(s.at) >= from && new Date(s.at) < to);
  const week = cycle.filter((s) => new Date(s.at).getTime() < from.getTime() + 7 * DAY);
  const share = sum(week) / Math.max(1, sum(cycle));
  if (cycle.length < 12 || share < 0.4) return undefined;
  return { key: 'habit', subject: 'after_payday', value: { amount: sum(week), share }, events: week.length, outOf: cycle.length, sure: sureFrom(week.length, cycle.length - week.length) };
}

/** The part of the payments, or of the money, each habit would have in a month like anybody's: one week of the month, two days of seven, dinner as half of what food costs. */
const USUAL: Record<string, number | undefined> = { late_orders: 0.5, weekend_shopper: 2 / 7, after_payday: 7 / 30, small_spends: 0.5 };
/** How far a habit is from what is usual, up to 1 for always. What they skip and what they said is worth it are few answers, so those come after. */
function apart(n: Noticed): number {
  const usual = n.key === 'habit' ? USUAL[n.subject] : undefined;
  return usual === undefined || n.key !== 'habit' ? -1 : ((n.value.share ?? n.events / (n.outOf ?? n.events)) - usual) / (1 - usual);
}

/** Everything the phone can work out from the person's own payments and answers, what sets them apart most first. */
export function noticedFrom({ spends, skips, categories, verdicts, payday }: Seen, now: Date): Noticed[] {
  const within = <T extends { at: string }>(xs: T[], days: number) =>
    xs.filter((x) => new Date(x.at) <= now && now.getTime() - new Date(x.at).getTime() <= days * DAY);
  const recent = within(spends, HABIT_DAYS).filter(countsAsSpent);
  const recentSkips = within(skips, HABIT_DAYS).filter(isSkip);
  const out: Noticed[] = [];

  for (const t of learn(recent, recentSkips, categories)) {
    const all: { at: string; amount: number }[] = (t.id === 'good_at_skipping' ? recentSkips : recent.filter((s) => s.categoryId === t.categoryId));
    const agree = all.filter((s) => {
      const d = new Date(s.at);
      if (t.id === 'late_orders') return d.getHours() >= (t.hour ?? 20);
      if (t.id === 'weekend_shopper') return [0, 6].includes(d.getDay());
      return (s as Skip).categoryId === t.categoryId;
    });
    out.push({
      key: 'habit', subject: t.id, events: agree.length, outOf: all.length, sure: sureFrom(agree.length, all.length - agree.length),
      value: { amount: sum(agree), ...(t.share !== undefined && { share: t.share }), ...(t.hour !== undefined && { hour: t.hour }), ...(t.categoryId && { categoryId: t.categoryId }) },
    });
  }

  const early = afterPayday(recent, payday, now);
  if (early) out.push(early);

  const month = within(recent, 30);
  const small = month.filter((s) => s.amount < SMALL);
  if (small.length >= 15 && sum(small) >= sum(month) * 0.1) {
    out.push({ key: 'habit', subject: 'small_spends', value: { amount: sum(small) }, events: small.length, outOf: month.length, sure: sureFrom(small.length, month.length - small.length) });
  }

  const bySubject = new Map<string, Verdict[]>();
  for (const v of within(verdicts, VERDICT_DAYS)) bySubject.set(v.subject, [...(bySubject.get(v.subject) ?? []), v]);
  for (const [subject, vs] of bySubject) {
    const yes = vs.filter((v) => v.worth).length;
    const agree = Math.max(yes, vs.length - yes);
    if (vs.length < 3 || agree / vs.length < 0.75) continue;
    out.push({ key: 'worth', subject, value: yes === agree ? 'yes' : 'no', events: agree, outOf: vs.length, sure: sureFrom(agree, vs.length - agree) });
  }
  return out.sort((a, b) => apart(b) - apart(a));
}

/** The payments a habit was counted from, newest first, for showing under it. */
export function paymentsBehind(f: Fact, spends: Spend[], now: Date): Spend[] {
  if (f.key !== 'habit') return [];
  const days = f.subject === 'small_spends' ? 30 : HABIT_DAYS;
  const fits = (s: Spend) => {
    const d = new Date(s.at);
    if (f.subject === 'late_orders') return s.categoryId === f.value.categoryId && d.getHours() >= (f.value.hour ?? 20);
    if (f.subject === 'weekend_shopper') return s.categoryId === f.value.categoryId && [0, 6].includes(d.getDay());
    return f.subject === 'small_spends' && s.amount < SMALL;
  };
  return spends.filter((s) => countsAsSpent(s) && new Date(s.at) <= now && now.getTime() - new Date(s.at).getTime() <= days * DAY && fits(s)).sort((a, b) => b.at.localeCompare(a.at));
}

/** The first thing worth saying once their payments are in: the habit with the most money in it, or nothing yet. */
export function firstTrueThing(book: Book, now: Date): Fact | undefined {
  const amount = (f: Fact) => (f.key === 'habit' ? f.value.amount ?? 0 : 0);
  return current(book, now).filter((f) => f.key === 'habit' && f.subject !== 'good_at_skipping').sort((a, b) => amount(b) - amount(a))[0];
}

const daysBetween = (from: string, to: string) => Math.round((new Date(`${to}T00:00:00`).getTime() - new Date(`${from}T00:00:00`).getTime()) / DAY);

/**
 * Their goal in the shape the budget screens use. A new goal starts today, and an unknown amount or date is left as it was.
 * With no goal before, an unknown date stays unknown, so the goal screen can ask for it.
 */
export function goalForStore(g: Values['goal'], was: Goal, today: Date): Partial<Goal> {
  const startedOn = g.name === was.name && hasGoal(was) ? was.startedOn : dayKey(today);
  const planDays = g.by ? daysBetween(startedOn, g.by) : 0;
  return { name: g.name, startedOn, ...(g.amount && { target: g.amount }), ...(planDays > 0 ? { planDays } : !hasGoal(was) && { planDays: 0 }) };
}

type Screens = { goal: Goal; profile: Profile };
/**
 * What those screens changed since `was`, as facts. Anything untouched is left out, so a removed fact can't slip back in,
 * and details the screens don't hold, such as the day rent is due, are kept.
 */
export function toldByScreens(is: Screens, was: Screens, book: Book): Tell[] {
  const read = ({ goal, profile }: Screens): Tell[] => {
    const by = new Date(`${goal.startedOn}T00:00:00`);
    by.setDate(by.getDate() + goal.planDays);
    return [
      { key: 'goal', value: { name: goal.name, amount: goal.target, by: dayKey(by) } },
      { key: 'pay', value: profile.monthlyPay },
      { key: 'bill', subject: 'rent', value: { amount: profile.rent ?? 0 } },
    ];
  };
  const before = read(was).map((t) => JSON.stringify(t.value));
  return read(is).flatMap((t, i): Tell[] => {
    if (before[i] === JSON.stringify(t.value) || (t.key === 'pay' ? !t.value : t.key === 'goal' ? !hasGoal(is.goal) : t.key === 'bill' && !t.value.amount)) return [];
    const old = book.facts.find((f) => idOf(f) === idOf(t));
    if (!old || t.key === 'pay') return [t];
    const [had, has] = [old.value, t.value] as Record<string, unknown>[];
    const agrees = Object.keys(had).every((k) => !(k in has) || had[k] === has[k]);
    return agrees ? [] : [{ ...t, value: { ...had, ...has } } as Tell];
  });
}
