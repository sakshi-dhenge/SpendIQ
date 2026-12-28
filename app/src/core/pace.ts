import { categoryState, cumulative, monthState } from './money.ts';
import type { Category, Spend } from './types.ts';

export type Pace = {
  /** Share of the money that is spent, and of the month that has passed. `spent` can pass 1. */
  spent: number; gone: number;
  state: 'on' | 'fast' | 'over';
};
/** The month so far as a line that can be read at any day. `at[i]` is a moment as a share of the month, and `spent[i]` the money gone by then. */
export type MonthPace = Pace & { days: number; limit: number; left: number; at: number[]; spent0: number[] };

/** How far money may run ahead of the month and still be fine. The first days are lenient: a week's groceries on the 1st is not going fast. */
export function slackAt(gone: number) {
  'worklet';
  return 0.03 + 0.15 * (1 - gone);
}
export const stateAt = (spent: number, gone: number): Pace['state'] => (spent > 1 ? 'over' : spent > gone + slackAt(gone) ? 'fast' : 'on');

/** Money against time, for one budget or for all of them. */
export function paceOf(categories: Category[], spends: Spend[], now: Date): MonthPace {
  const days = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const date = now.getDate();
  const gone = Math.min(1, (date - 1 + now.getHours() / 24 + now.getMinutes() / 1440) / days);
  const { limit, spent, left } = monthState(categories, spends, now);
  const share = (n: number) => (limit > 0 ? n / limit : 0);
  const byDay = cumulative(categories, spends, now);
  const past = Array.from({ length: date }, (_, i) => i);
  return {
    days, limit, left, spent: share(spent), gone, state: stateAt(share(spent), gone),
    at: [...past.map((i) => i / days), Math.max(gone, (date - 1) / days + 0.0001)],
    // Money set aside counts today, though no day has it yet.
    spent0: [...past.map((i) => share(byDay[i] ?? 0)), share(spent)],
  };
}
