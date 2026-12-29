import { accountsNow, comingIn, FRESH_BALANCE, freeToSave } from './accounts.ts';
import { dayKey, goalState, hasGoal, monthlyPlan } from './money.ts';
import { paceOf } from './pace.ts';
import { running, type Choices } from './repeats.ts';
import type { Category, Goal, Skip, Spend, Told } from './types.ts';

export type Held = { told: Told[]; spends: Spend[]; categories: Category[]; goal: Goal; skips: Skip[]; goalElsewhere?: boolean };

type MoneyNow = { accounts: ReturnType<typeof accountsNow>; free: ReturnType<typeof freeToSave>; saved: number };
type Cached = { told: Told[]; categories: Category[]; goal: Goal; skips: Skip[]; goalElsewhere: boolean; choices?: Choices; at: number; result: MoneyNow };
const cache = new WeakMap<Spend[], Cached[]>();

/** What this month's budgets may still take, and what was set aside for a day to come. Money kept for a dinner isn't free, though its budget has let go of it. */
export function stillToSpend(s: Pick<Held, 'categories' | 'spends'>, now: Date): number {
  const from = dayKey(now).slice(0, 7);
  const aside = s.spends.reduce((n, x) => (x.source === 'plan' && x.at.slice(0, 7) >= from ? n + x.amount : n), 0);
  return Math.max(0, paceOf(s.categories, s.spends, now).left) + aside;
}

/** What is in the bank and on the card right now, and what is left after everything that already has a job. */
export function moneyNow(s: Held, now: Date, choices?: Choices): MoneyNow {
  const at = +now;
  const elsewhere = !!s.goalElsewhere;
  const list = cache.get(s.spends);
  const hit = list?.find((c) => c.at === at && c.told === s.told && c.categories === s.categories && c.goal === s.goal && c.skips === s.skips && c.goalElsewhere === elsewhere && c.choices === choices);
  if (hit) return hit.result;
  const accounts = accountsNow(s.told, s.spends, now);
  const saved = hasGoal(s.goal) ? goalState(s.goal, s.skips, now).saved : 0;
  const free = freeToSave(accounts, running(s.spends, now, choices), stillToSpend(s, now), elsewhere ? 0 : saved, now);
  const result = { accounts, free, saved };
  const entry: Cached = { told: s.told, categories: s.categories, goal: s.goal, skips: s.skips, goalElsewhere: elsewhere, choices, at, result };
  if (!list) cache.set(s.spends, [entry]);
  else {
    if (list.length >= 8) list.shift();
    list.push(entry);
  }
  return result;
}

/** How much of what is free to offer the goal: one month of its plan at most, because the rest of the month can still bring something. */
export function forGoal(goal: Goal, free: number, left: number): number {
  const most = Math.min(free, monthlyPlan(goal), left);
  return most === left ? left : Math.max(0, Math.floor(most / 100) * 100);
}

/** What needs the bank's money before anything new is bought. `bill` is the next card bill, `card` all that is on the cards, and `coming` what still leaves this month. */
export type First = { what: 'bill' | 'card' | 'coming' | 'bank'; amount: number; has: number; /** For a bill: the day it is due. */ due?: string };
const NOBODY_TOLD: Told[] = [];

/** Why the bank can't pay for this too. Undefined when it can, and when its balance is unknown or too old to say. */
export function comesFirst(amount: number, l: { told?: Told[]; spends: Spend[]; choices?: Choices }, now: Date): First | undefined {
  const a = accountsNow(l.told ?? NOBODY_TOLD, l.spends, now);
  if (a.inBank === undefined || a.banks.some((b) => +now - Date.parse(b.at) > FRESH_BALANCE)) return undefined;
  const has = Math.max(0, a.inBank);
  const coming = comingIn(running(l.spends, now, l.choices), now);
  const short = (owed: number) => a.inBank! - owed < amount;
  if (!short(a.onCards + coming)) return undefined;
  // Without enough even before the bill, the bill isn't the reason.
  if (short(0)) return { what: 'bank', amount, has };
  if (a.next && short(a.next.left)) return { what: 'bill', amount: a.next.left, has, due: a.next.due };
  if (short(a.onCards)) return { what: 'card', amount: a.onCards, has };
  return coming ? { what: 'coming', amount: coming, has } : undefined;
}
