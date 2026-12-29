import { emptyBook, idOf, tell, type Book, type Fact } from './about.ts';
import type { Verdict } from './aboutNotice.ts';
import { dayKey, monthlyPlan } from './money.ts';
import type { FirstLook } from './messageImport.ts';
import { seedGoal, seedProfile, seedSpends } from './seed.ts';
import { sampleWords } from '../i18n/sample.ts';
import { LANGS } from './langs.ts';
import type { Lang } from './types.ts';

// Made-up answers go with the made-up December. Biryani stays unknown, because it is what the sample purchase asks about.

const RENT = { amount: 12000, day: 3 };
const goalBy = () => {
  const by = new Date(`${seedGoal.startedOn}T00:00:00`);
  by.setDate(by.getDate() + seedGoal.planDays);
  return dayKey(by);
};
/** What the sample goal takes each month, as its own page says. */
export const sampleSaving = { name: seedGoal.name, amount: monthlyPlan(seedGoal) };

/** What the first look at bank messages would find for the sample person, so anyone can see it work without giving us theirs. */
export function sampleLook(): FirstLook {
  const on = (d: number) => [10, 11, 12].map((m) => `2026-${m}-${String(d).padStart(2, '0')}`);
  return {
    spends: seedSpends,
    noticed: [{ key: 'pay', value: seedProfile.monthlyPay, events: 3, sure: 1, dates: on(1) }, { key: 'payday', value: 1, events: 3, sure: 1, dates: on(1) }],
    isThisRent: [{ payee: 'Ramesh', ifYes: { key: 'bill', subject: 'rent', value: RENT }, events: 3, dates: on(RENT.day) }],
  };
}

function facts(lang: Lang): Fact[] {
  const began = new Date(`${seedGoal.startedOn}T10:00:00`);
  const start = tell(emptyBook, [
    { key: 'goal', value: { name: seedGoal.name, amount: seedGoal.target, by: goalBy() } },
    { key: 'goalWhy', value: sampleWords[lang].why },
  ], 'said', began);
  // The first look finds these in the bank messages and the person agrees, so they never typed them.
  const agreed = tell(start, [
    { key: 'payday', value: 1 },
    { key: 'pay', value: seedProfile.monthlyPay },
    { key: 'bill', subject: 'rent', value: RENT },
  ], 'chose', began);
  return tell(agreed, [{ key: 'splits', subject: 'groceries', value: 3 }], 'chose', new Date('2026-12-19T12:20:00')).facts;
}
const verdicts = (lang: Lang): Verdict[] => {
  const of = (subject: string, days: number[], but?: number): Verdict[] => days.map((d) => ({ subject, worth: (subject === sampleWords[lang].yes) !== (d === but), at: `2026-12-${String(d).padStart(2, '0')}T08:30:00` }));
  return [...of(sampleWords[lang].yes, [3, 9, 12, 19]), ...of(sampleWords[lang].no, [5, 11, 16, 24], 16)];
};

type Known = { book: Book; verdicts: Verdict[] };
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** Takes the made-up answers out, and leaves everything the person said or changed. */
export function withoutSample({ book, verdicts: said }: Known): Known {
  const [fs, vs] = [LANGS.flatMap(facts), LANGS.flatMap(verdicts)];
  return { book: { ...book, facts: book.facts.filter((f) => !fs.some((x) => same(x, f))) }, verdicts: said.filter((v) => !vs.some((x) => same(x, v))) };
}

/** The sample answers in this language, except the ones the person changed or removed. */
export function withSample(known: Known, lang: Lang): Known {
  const { book, verdicts: said } = withoutSample(known);
  const taken = new Set([...book.facts.filter((f) => f.from !== 'noticed').map(idOf), ...book.removed]);
  const removed = (which: 'yes' | 'no') => LANGS.some((l) => taken.has(idOf({ key: 'worth', subject: sampleWords[l][which] })));
  return {
    book: { ...book, facts: [...facts(lang).filter((f) => !taken.has(idOf(f))), ...book.facts] },
    verdicts: [...verdicts(lang).filter((v) => !removed(v.subject === sampleWords[lang].yes ? 'yes' : 'no')), ...said],
  };
}
