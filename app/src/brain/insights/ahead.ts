import { dayKey, goalState, hasGoal } from '../../core/money.ts';
import type { Rule } from './types.ts';

const LEAST_DAYS = 3;

/** What they skipped or put in on top of the plan brings the goal sooner. */
export const ahead: Rule = {
  kind: 'ahead',
  look(l, now) {
    if (!hasGoal(l.goal)) return [];
    const goal = goalState(l.goal, l.skips, now);
    const plain = goalState(l.goal, [], now);
    const days = plain.daysLeft - goal.daysLeft;
    if (!goal.left || days < LEAST_DAYS) return [];
    const by = dayKey(goal.arrivesOn);
    return [{ id: 'ahead', kind: 'ahead', about: 'goal', facts: { goal: l.goal.name, days, extra: Math.round(goal.fromSkips), by }, proof: [], go: '/goal' }];
  },
};
