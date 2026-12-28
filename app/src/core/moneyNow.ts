import { accountsNow, freeToSave } from './accounts.ts';
import { goalState, hasGoal } from './money.ts';
import { paceOf } from './pace.ts';
import { running, type Choices } from './repeats.ts';
import type { Category, Goal, Skip, Spend, Told } from './types.ts';

export type Held = { told: Told[]; spends: Spend[]; categories: Category[]; goal: Goal; skips: Skip[]; goalElsewhere?: boolean };

/** What is in the bank and on the card right now, and what is left after everything that already has a job. */
export function moneyNow(s: Held, now: Date, choices?: Choices) {
  const accounts = accountsNow(s.told, s.spends, now);
  const saved = hasGoal(s.goal) ? goalState(s.goal, s.skips, now).saved : 0;
  const free = freeToSave(accounts, running(s.spends, now, choices), paceOf(s.categories, s.spends, now).left, s.goalElsewhere ? 0 : saved, now);
  return { accounts, free, saved };
}
