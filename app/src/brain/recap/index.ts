import { dayKey } from '../../core/money.ts';
import type { Ledger } from '../now.ts';
import { badge } from './badge.ts';
import { danger } from './danger.ts';
import { goal } from './goal.ts';
import { headline } from './headline.ts';
import { leak } from './leak.ts';
import { moreFacts } from './facts.ts';
import { recorded, spentIn, whenOf } from './look.ts';
import { loyal } from './loyal.ts';
import type { Recap } from './types.ts';
import { veto } from './veto.ts';

export type * from './types.ts';
export type { Thing } from './things.ts';

/** With fewer facts between the first page and the last there is no recap. */
const LEAST = 3;
/** A month that is still going on is told from here. */
export const FROM_DAY = 25;

/** The recap of the month `back` months ago, or nothing when there is too little to tell. It holds facts, and no words. */
export function recapOf(ledger: Ledger, now: Date, back: number): Recap | undefined {
  const l = recorded(ledger);
  const when = whenOf(now, back);
  const no = veto(l, when);
  const facts = [danger(l, when), loyal(l, when), leak(l, when), no, goal(ledger, when)].filter((f) => f !== undefined);
  const extras = moreFacts(spentIn(l, when), when.at.getDate());
  if (facts.length + extras.length < LEAST) return undefined;
  const first = headline(l, when);
  return { id: `month:${dayKey(when.at).slice(0, 7)}`, kind: 'month', back, at: when.at, soFar: !back, extras, pages: [first, ...facts, badge(l, when, first, no)] };
}

/** Whether to offer it: any month that is over, and this one in its last days. */
export const isDue = (now: Date, back: number) => back > 0 || now.getDate() >= FROM_DAY;
