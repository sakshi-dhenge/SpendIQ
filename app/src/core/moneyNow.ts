import { accountsNow, freeToSave } from './accounts.ts';
import { goalState, hasGoal, monthlyPlan } from './money.ts';
import { paceOf } from './pace.ts';
import { running, type Choices } from './repeats.ts';
import type { Category, Goal, Skip, Spend, Told } from './types.ts';

export type Held = { told: Told[]; spends: Spend[]; categories: Category[]; goal: Goal; skips: Skip[]; goalElsewhere?: boolean };

type MoneyNow = { accounts: ReturnType<typeof accountsNow>; free: ReturnType<typeof freeToSave>; saved: number };
type Cached = { told: Told[]; categories: Category[]; goal: Goal; skips: Skip[]; goalElsewhere: boolean; choices?: Choices; at: number; result: MoneyNow };
const cache = new WeakMap<Spend[], Cached[]>();

/** What is in the bank and on the card right now, and what is left after everything that already has a job. */
export function moneyNow(s: Held, now: Date, choices?: Choices): MoneyNow {
  const at = +now;
  const elsewhere = !!s.goalElsewhere;
  const list = cache.get(s.spends);
  const hit = list?.find((c) => c.at === at && c.told === s.told && c.categories === s.categories && c.goal === s.goal && c.skips === s.skips && c.goalElsewhere === elsewhere && c.choices === choices);
  if (hit) return hit.result;
  const accounts = accountsNow(s.told, s.spends, now);
  const saved = hasGoal(s.goal) ? goalState(s.goal, s.skips, now).saved : 0;
  const free = freeToSave(accounts, running(s.spends, now, choices), paceOf(s.categories, s.spends, now).left, elsewhere ? 0 : saved, now);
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
