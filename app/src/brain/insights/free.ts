import { goalState, hasGoal, inMonth, missingStart } from '../../core/money.ts';
import { forGoal } from '../../core/moneyNow.ts';
import { running } from '../../core/repeats.ts';
import { paidOf } from '../../core/share.ts';
import type { Ledger } from '../now.ts';
import { moneyOf, total } from './look.ts';
import { FRESH, short, SOON } from './short.ts';
import type { Rule } from './types.ts';

const LEAST = 500;

/** Rent they told us about that hasn't left this month and isn't expected either, so nothing has been kept for it. */
function rentWaits(l: Ledger, now: Date) {
  const { rent } = l.profile;
  return !!rent && !l.spends.some((s) => paidOf(s) === rent && inMonth(s.at, now)) && !running(l.spends, now, l.choices).some((u) => u.amount === rent && inMonth(u.on.toISOString(), now));
}

/** Money without a job this month, and how much sooner it would bring the goal. */
export const free: Rule = {
  kind: 'free',
  look(l, now) {
    if (!hasGoal(l.goal) || missingStart(l, now) || rentWaits(l, now)) return [];
    const { accounts, free: left } = moneyOf(l, now);
    if (!left || accounts.banks.some((b) => +now - Date.parse(b.at) > FRESH) || short.look(l, now).length) return [];
    const goal = goalState(l.goal, l.skips, now);
    const amount = forGoal(l.goal, left.free, goal.left);
    // The sum ends with the month. Rent on the 2nd may leave before the next salary, so giving this away must still cover it.
    const next = running(l.spends, now, l.choices).filter((u) => u.inDays <= SOON && !inMonth(u.on.toISOString(), now));
    if (amount < Math.min(LEAST, goal.left) || amount <= 0 || left.free - amount < total(next)) return [];
    const then = goalState(l.goal, [...l.skips, { id: 'free', at: now.toISOString(), item: '', categoryId: '', amount }], now);
    return [{ id: 'free', kind: 'free', about: 'goal', facts: { amount, of: Math.round(left.free), goal: l.goal.name, days: goal.daysLeft - then.daysLeft, all: then.left ? 0 : 1 }, proof: [], go: '/money?of=free' }];
  },
};
