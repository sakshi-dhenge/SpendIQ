import { idOf, tell, type Book } from '../src/core/about.ts';
import type { Verdict } from '../src/core/aboutNotice.ts';
import { withoutSample, withSample } from '../src/core/aboutSample.ts';
import { dayKey } from '../src/core/money.ts';

type Known = { book: Book; verdicts: Verdict[] };
type Main = { goal: { name: string; target: number; startedOn: string; planDays: number }; profile: { monthlyPay: number; rent?: number } };
/**
 * What the app knows about them, from their own numbers. It would add the sample month's answers to anybody on the sample's
 * clock, so those are marked as removed unless this person has an answer of their own.
 */
export function ownFacts(known: Known, { goal, profile }: Main, now: Date): Known {
  const { book, verdicts } = withoutSample(known);
  const by = new Date(`${goal.startedOn}T00:00:00`);
  by.setDate(by.getDate() + goal.planDays);
  const mine = tell(book, [
    { key: 'goal', value: { name: goal.name, amount: goal.target, by: dayKey(by) } },
    ...(profile.monthlyPay ? [{ key: 'pay' as const, value: profile.monthlyPay }] : []),
    ...(profile.rent ? [{ key: 'bill' as const, subject: 'rent', value: { amount: profile.rent } }] : []),
  ], 'chose', now);
  const sample = withSample({ book: { facts: [], removed: [], asked: [] }, verdicts: [] }, 'en-IN');
  const ids = [...sample.book.facts.map(idOf), ...sample.verdicts.map((v) => idOf({ key: 'worth', subject: v.subject }))];
  const have = new Set(mine.facts.map(idOf));
  return { book: { ...mine, removed: [...new Set([...mine.removed, ...ids.filter((x) => !have.has(x))])] }, verdicts };
}
