import { canAdd, goalState } from '../core/goal.ts';
import { dayKey, goalId, hasGoal } from '../core/money.ts';
import { reachedOn, withMore } from '../core/whatIf.ts';
import type { Ledger } from './now.ts';
import { waysOf, type Way } from './ways.ts';

/** One thing that brings the picked goal closer by a day or more: money that is free today, or a change that keeps some every month. */
export type Tip = { id: string; days: number; on: Date; /** Rupees to put aside today. */ put?: number; way?: Way };

const DAY = 86_400_000;
const MOST = 3;
/** Amounts people would say. Never more than half of what is free, so that nobody empties their bank for a goal. */
const ROUND = [5000, 3000, 2000, 1000, 500];
/** Of two that win as much, the one that asks less of them. */
const EASY: Way['kind'][] = ['twice', 'plan', 'card', 'habit', 'cabs'];

/** Everything that would bring it closer, the most days first and one for each budget. None while something else has to be put right. */
export function allTips(l: Ledger, now: Date): Tip[] {
  const g = goalState(l, now);
  const { arrivesOn } = g;
  if (!hasGoal(l.goal) || l.goal.paused || !g.left || !arrivesOn || g.perDay <= 0 || g.short || g.checked !== 'now') return [];
  const wins = (on: Date) => Math.round((+arrivesOn - +on) / DAY);
  const half = Math.min(canAdd(l, now), g.left) / 2;
  // When twice the rest is free, today can be the day.
  // Once a day is enough to ask for it.
  const asked = l.goal.wallet?.some((r) => r.by === 'free' && dayKey(new Date(r.at)) === dayKey(now));
  const put = asked ? undefined : canAdd(l, now) >= g.left * 2 && g.left <= ROUND[0] ? g.left : ROUND.find((n) => n <= half);
  const once = put ? reachedOn(g.left - put, g.perDay, now) : undefined;
  const ways = waysOf(l, now).map((way): Tip => { const on = reachedOn(g.left, withMore(g.perDay, way.saves), now); return { id: way.id, days: wins(on), on, way }; });
  const ease = (x: Tip) => (x.way ? EASY.indexOf(x.way.kind) : -1);
  const all = [...(put && once ? [{ id: `put:${put}`, days: wins(once), on: once, put }] : []), ...ways].filter((x) => x.days >= 1).sort((a, b) => b.days - a.days || ease(a) - ease(b));
  return onePerBudget(all);
}
const onePerBudget = (all: Tip[]) => all.filter((x, i) => !x.way?.budget || all.findIndex((y) => y.way?.budget === x.way!.budget) === i);

/** The few on the page. Chanakya's for today come in his order. One that stopped being true is gone, and with none left, or for another goal than he looked at, the phone's own stand. `but` is the one that a button of the page does already. */
export function tipsFor(l: Ledger, now: Date, but?: string): { tips: Tip[]; his: boolean } {
  const all = allTips(l, now).filter((x) => x.id !== but);
  const today = l.found?.day === dayKey(now) ? l.found.goal : undefined;
  const his = (today?.of === goalId(l.goal) ? today.tips : []).flatMap((id) => all.find((x) => x.id === id) ?? []).slice(0, MOST);
  return his.length ? { tips: his, his: true } : { tips: all.slice(0, MOST), his: false };
}
