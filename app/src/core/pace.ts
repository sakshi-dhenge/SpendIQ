import { monthState } from './money.ts';
import type { Category, Spend } from './types.ts';

export type Pace = {
  /** Share of the money that is spent, and of the month that has passed. `spent` can pass 1. */
  spent: number; gone: number;
  state: 'on' | 'fast' | 'over';
};
export type MonthPace = Pace & { limit: number; left: number };

/** How far money may run ahead of the month and still be fine. The first days are lenient: a week's groceries on the 1st is not going fast. */
export function slackAt(gone: number) {
  return 0.03 + 0.15 * (1 - gone);
}
export const stateAt = (spent: number, gone: number): Pace['state'] => (spent > 1 ? 'over' : spent > gone + slackAt(gone) ? 'fast' : 'on');

/** Money against time, for one budget or for all of them. */
export function paceOf(categories: Category[], spends: Spend[], now: Date): MonthPace {
  const days = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const gone = Math.min(1, (now.getDate() - 1 + now.getHours() / 24 + now.getMinutes() / 1440) / days);
  const { limit, spent, left } = monthState(categories, spends, now);
  const share = (n: number) => (limit > 0 ? n / limit : 0);
  return {
    limit, left, spent: share(spent), gone, state: stateAt(share(spent), gone),
  };
}
