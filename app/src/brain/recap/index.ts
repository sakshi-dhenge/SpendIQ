import { categoryState, dayKey } from '../../core/money.ts';
import { ahead } from './ahead.ts';
import { decide } from './decide.ts';
import { habit } from './habit.ts';
import { recorded, whenOf, type When } from './look.ts';
import { story } from './story.ts';
import type { CoverPage, Fact, Recap, RecapLedger } from './types.ts';
import { unbought } from './unbought.ts';
import { worth } from './worth.ts';

export type * from './types.ts';
export type { Thing } from './things.ts';
export { LATE_FROM } from './habit.ts';
export { answerTo } from './worth.ts';

/** With fewer strong facts there is no recap. */
const LEAST = 3;
/** A month that is still going on is told from here, as `FROM_DAY` in `brain/story.ts` has it. */
export const FROM_DAY = 25;

/** Which facts can open it, the most surprising first. */
const LEADS: Fact['is'][] = ['story', 'habit', 'unbought', 'ahead', 'worth', 'decide'];

/** Something about their month, and not only a question or a date that everybody with a goal has. */
function isStrong(f: Fact): boolean {
  if (f.is === 'worth') return f.earlier.length > 0;
  if (f.is === 'ahead') return f.end.how === 'early';
  return f.is !== 'unbought' || f.quiet.length > 0 || f.count >= LEAST;
}

function budgetsOf(l: RecapLedger, now: Date): CoverPage['budgets'] {
  const tones = l.categories.map((c) => ({ id: c.id, tone: categoryState(c, l.spends, now).tone }));
  const those = (tone: string) => tones.filter((x) => x.tone === tone).map((x) => x.id);
  return tones.length ? { count: tones.length, low: those('low'), over: those('over') } : undefined;
}

/** What comes next is only worth deciding while the month being told is this one or the last. */
const RECENT = 1;
function factsOf(l: RecapLedger, when: When): Fact[] {
  const told = [story(l, when), habit(l, when), unbought(l, when)];
  const next = when.back <= RECENT ? [worth(l, when), decide(l, when), ahead(l, when)] : [];
  return [...told, ...next].filter((f) => f !== undefined);
}

/** The recap of the month `back` months ago, or nothing when there is too little to tell. It holds facts, and no words. */
export function recapOf(ledger: RecapLedger, now: Date, back: number): Recap | undefined {
  const l = recorded(ledger);
  const when = whenOf(now, back);
  const facts = factsOf(l, when);
  if (facts.filter(isStrong).length < LEAST) return undefined;
  const lead = LEADS.flatMap((is) => facts.filter((f) => f.is === is))[0];
  const budgets = back ? undefined : budgetsOf(l, now);
  return { id: `month:${dayKey(when.at).slice(0, 7)}`, kind: 'month', back, at: when.at, soFar: !back, pages: [{ is: 'cover', lead, ...(budgets && { budgets }) }, ...facts] };
}

/** Whether to offer it: any month that is over, and this one in its last days. */
export const isDue = (now: Date, back: number) => back > 0 || now.getDate() >= FROM_DAY;
