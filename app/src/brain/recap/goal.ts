import { goalAsOf } from '../../core/goal.ts';
import { hasGoal } from '../../core/money.ts';
import type { Ledger } from '../now.ts';
import type { When } from './look.ts';
import { thingIn } from './things.ts';
import type { GoalPage } from './types.ts';

export function goal(l: Ledger, { at }: When): GoalPage | undefined {
  if (!hasGoal(l.goal)) return undefined;
  const on = (day: Date) => goalAsOf(l.goal, l.spends, day);
  const [was, now] = [on(new Date(at.getFullYear(), at.getMonth(), 0, 23, 59, 59)), on(at)];
  if (now.saved <= was.saved) return undefined;
  const thing = thingIn(l.goal.name);
  return { is: 'goal', goal: l.goal.name, ...(thing && { thing }), saved: now.saved, target: l.goal.target, added: now.saved - now.from.skip, fromSkips: now.from.skip, was: was.fraction, now: now.fraction };
}
