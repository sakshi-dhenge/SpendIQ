import { canAdd, daysCloser, goalState } from '../../core/goal.ts';
import { hasGoal, missingStart } from '../../core/money.ts';
import { moneyOf } from './look.ts';
import { short } from './short.ts';
import type { Rule } from './types.ts';

const LEAST = 500;

/** Money without a job this month, and how much sooner it would bring the goal. */
export const free: Rule = {
  kind: 'free',
  look(l, now) {
    if (!hasGoal(l.goal) || l.goal.paused || missingStart(l, now) || short.look(l, now).length) return [];
    const goal = goalState(l, now);
    const amount = Math.min(canAdd(l, now), goal.left);
    if (amount <= 0 || amount < Math.min(LEAST, goal.left)) return [];
    const of = Math.round(moneyOf(l, now).free!.free);
    return [{ id: 'free', kind: 'free', about: 'goal', facts: { amount, of, goal: l.goal.name, days: Math.round(daysCloser(amount, goal)), all: amount === goal.left ? 1 : 0 }, proof: [], go: '/holds' }];
  },
};
