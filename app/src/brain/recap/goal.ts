import { goalAsOf, goalState } from '../../core/goal.ts';
import { hasGoal } from '../../core/money.ts';
import type { Ledger } from '../now.ts';
import type { When } from './look.ts';
import { thingIn } from './things.ts';
import type { GoalPage } from './types.ts';

/** This month says what is really there, as the Goals page does. Of an earlier month only their own rows are known, because the bank's number of that day isn't kept. */
export function goal(l: Ledger, { at, back }: When): GoalPage | undefined {
  if (!hasGoal(l.goal)) return undefined;
  const on = (day: Date) => goalAsOf(l.goal, l.spends, day);
  const was = on(new Date(at.getFullYear(), at.getMonth(), 0, 23, 59, 59));
  const now = back ? on(at) : goalState(l, at);
  if (now.saved <= was.saved) return undefined;
  // The skips count as far as the wallet still holds them.
  const skips = 'wallet' in now ? Math.min(now.from.skip, now.saved) : now.from.skip;
  const thing = thingIn(l.goal.name);
  return { is: 'goal', goal: l.goal.name, ...(thing && { thing }), saved: now.saved, target: l.goal.target, added: now.saved - skips, fromSkips: skips, was: was.fraction, now: now.fraction };
}
