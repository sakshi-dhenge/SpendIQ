import { goalState, hasGoal, monthState, toGoal } from '../../core/money.ts';
import { ahead as aheadRule } from '../insights/ahead.ts';
import { orders } from '../insights/orders.ts';
import { waysOf } from '../ways.ts';
import type { Ledger } from '../now.ts';
import type { When } from './look.ts';
import { thingIn } from './things.ts';
import type { AheadPage } from './types.ts';

function endOf(l: Ledger, now: Date): AheadPage['end'] | undefined {
  const goal = hasGoal(l.goal) ? goalState(l.goal, l.skips, now) : undefined;
  if (!goal?.left) {
    const { left } = monthState(l.categories, l.spends, now);
    return left > 0 ? { how: 'left', left } : undefined;
  }
  const thing = thingIn(l.goal.name);
  const same = { goal: l.goal.name, on: goal.arrivesOn, ...(thing && { thing }) };
  const [early] = aheadRule.look(l, now);
  if (!early) return { how: 'on_track', ...same };
  const start = new Date(`${l.goal.startedOn}T00:00:00`);
  return { how: 'early', ...same, was: goalState(l.goal, [], now).arrivesOn, days: Number(early.facts.days), skips: l.skips.filter((s) => s.amount > 0 && toGoal(s) > 0 && new Date(s.at) >= start).length };
}

export function ahead(l: Ledger, { now, at }: When): AheadPage | undefined {
  const end = endOf(l, now);
  if (!end) return undefined;
  const [less] = orders.look(l, at);
  return { is: 'ahead', end, ways: waysOf(l, now).length > 0, ...(less && { fewer: { of: 'orders', count: Number(less.facts.fewer), keeps: Number(less.facts.saves) } }) };
}
