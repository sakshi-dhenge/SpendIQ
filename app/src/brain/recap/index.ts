import { categoryState, dayKey } from '../../core/money.ts';
import { draw } from '../../core/screen.ts';
import { ahead } from './ahead.ts';
import { decide } from './decide.ts';
import { habit } from './habit.ts';
import { monthAsked, recorded, whenOf, type When } from './look.ts';
import { story } from './story.ts';
import type { Ledger } from '../now.ts';
import type { CoverPage, Fact, Recap } from './types.ts';
import { unbought } from './unbought.ts';

export type * from './types.ts';
export type { Thing } from './things.ts';
export { LATE_FROM } from './habit.ts';

/** With fewer strong facts there is no recap. */
const LEAST = 3;
/** A month that is still going on is told from here, as `FROM_DAY` in `brain/story.ts` has it. */
export const FROM_DAY = 25;

/** Which facts can open it, the most surprising first. */
const LEADS: Fact['is'][] = ['story', 'habit', 'unbought', 'ahead', 'decide'];

/** Something about their month, and not only a date that everybody with a goal has. */
function isStrong(f: Fact): boolean {
  if (f.is === 'ahead') return f.end.how === 'early';
  return f.is !== 'unbought' || f.quiet.length > 0 || f.count >= LEAST;
}

function budgetsOf(l: Ledger, now: Date): CoverPage['budgets'] {
  const tones = l.categories.map((c) => ({ id: c.id, tone: categoryState(c, l.spends, now).tone }));
  const those = (tone: string) => tones.filter((x) => x.tone === tone).map((x) => x.id);
  return tones.length ? { count: tones.length, low: those('low'), over: those('over') } : undefined;
}

/** What comes next is only worth deciding while the month being told is this one or the last. */
const RECENT = 1;
function factsOf(l: Ledger, when: When): Fact[] {
  const told = [story(l, when), habit(l, when), unbought(l, when)];
  const next = when.back <= RECENT ? [decide(l, when), ahead(l, when)] : [];
  return [...told, ...next].filter((f) => f !== undefined);
}

/** The recap of the month `back` months ago, or nothing when there is too little to tell. It holds facts, and no words. */
export function recapOf(ledger: Ledger, now: Date, back: number): Recap | undefined {
  const l = recorded(ledger);
  const when = whenOf(now, back);
  const facts = factsOf(l, when);
  if (facts.filter(isStrong).length < LEAST) return undefined;
  const all = draw({ as: 'total', of: monthAsked(when) }, l, now);
  if (all?.as !== 'total') return undefined;
  const lead = LEADS.flatMap((is) => facts.filter((f) => f.is === is))[0];
  const budgets = back ? undefined : budgetsOf(l, now);
  return { id: `month:${dayKey(when.at).slice(0, 7)}`, kind: 'month', back, at: when.at, soFar: !back, pages: [{ is: 'cover', lead, count: all.count, total: all.amount, ...(budgets && { budgets }) }, ...facts] };
}

/** Whether to offer it: any month that is over, and this one in its last days. */
export const isDue = (now: Date, back: number) => back > 0 || now.getDate() >= FROM_DAY;
