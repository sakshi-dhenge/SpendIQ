import { z } from 'zod';
import {
  type Answer, ASKS, BUDGET_STATES, BUDGETS, DAYS, GOAL, HABITS, HOURS, LANGS, mayUse, MONTH_PARTS, MOST, OFTEN, PLACE_KINDS, readAnswer, SHARES,
  type Sheet, TOTAL, WAY_KINDS,
} from '../../app/src/brain/forAI.ts';
import { ApiError } from './errors.ts';

/** Every word a sheet may hold is listed in `forAI.ts`. Nothing here takes free text or a free number. */
const tags = <T extends string>(list: string[]) => z.enum(list as [T, ...T[]]);
const upTo = (n: number) => Array.from({ length: n }, (_, i) => i + 1);
const share = z.literal([...SHARES]);
const amount = z.strictObject({ tag: tags<Sheet['budgets'][number]['gap']['tag']>(upTo(MOST.amounts).map((n) => `amount_${n}`)), share });
const place = tags<Sheet['places'][number]['tag']>(PLACE_KINDS.flatMap((k) => upTo(MOST.perKind).map((n) => `${k}_${n}`)));
const budget = tags<Sheet['budgets'][number]['tag']>(BUDGETS.map((b) => `${b}_budget`));
const way = tags<Sheet['ways'][number]['tag']>(upTo(MOST.ways).map((n) => `way_${n}`));

const distinct = (sheet: Sheet) => {
  const all = [...sheet.budgets.flatMap((b) => [b.tag, b.gap.tag]), ...sheet.places.flatMap((p) => [p.tag, p.spent.tag]), ...sheet.ways.flatMap((w) => [w.tag, ...(w.saves ? [w.saves.tag] : [])])];
  return new Set(all).size === all.length;
};

export const sheet: z.ZodType<Sheet> = z.strictObject({
  v: z.literal(1),
  lang: z.enum(LANGS),
  ask: z.enum(ASKS),
  month: z.strictObject({ part: z.enum(MONTH_PARTS), spent: share, saving_for_a_goal: z.boolean() }),
  budgets: z.array(z.strictObject({ tag: budget, of_month: share, state: z.enum(BUDGET_STATES), gap: amount })).max(MOST.budgets),
  places: z.array(z.strictObject({ tag: place, paid: z.enum(OFTEN), days: z.enum(DAYS), hours: z.enum(HOURS), spent: amount })).max(MOST.places),
  habits: z.array(z.enum(HABITS)).max(HABITS.length),
  ways: z.array(z.strictObject({ tag: way, kind: z.enum(WAY_KINDS), about: z.union([place, budget, z.literal(GOAL)]).optional(), saves: amount.optional() })).min(1).max(MOST.ways),
}).refine(distinct);

/** One way for the daily look, up to three when they asked where they can save. */
export const picksFor = (s: Sheet) => (s.ask === 'today' ? 1 : MOST.picks);

/** The model's reply, checked against the sheet it was given. The phone checks again, with the key. */
export function readAdvice(s: Sheet, content: string | undefined | null): Answer {
  let value: unknown;
  try { value = JSON.parse(content ?? ''); } catch { /* Falls through to the same error as a reply that breaks the rules. */ }
  const read = readAnswer(value, mayUse(s));
  if (!read) throw new ApiError(502, 'Couldn’t put that into words just now. Try again.', { retryable: true });
  const ways = read.ways.slice(0, picksFor(s));
  return { ways, plan: s.ask === 'save' && ways.length > 1 ? read.plan : '' };
}

const SAY: Record<Sheet['lang'], { both: string; saves: string; about: string; plan: string }> = {
  'en-IN': { both: 'Go easier on {about} and you keep {saves} this month.', saves: 'This change keeps {saves} this month.', about: '{about} is worth a look this month.', plan: `Together these keep {${TOTAL}} this month.` },
  'hi-IN': { both: '{about} थोड़ा कम हो, तो इस महीने {saves} बचेंगे।', saves: 'इस बदलाव से इस महीने {saves} बचेंगे।', about: '{about} इस महीने देखने लायक है।', plan: `ये सब मिलकर इस महीने {${TOTAL}} बचाते हैं।` },
  'mr-IN': { both: '{about} थोडं कमी झालं, तर या महिन्यात {saves} वाचतील.', saves: 'या बदलामुळे या महिन्यात {saves} वाचतील.', about: '{about} या महिन्यात एकदा बघण्यासारखं आहे.', plan: `हे सगळं मिळून या महिन्यात {${TOTAL}} वाचवतं.` },
};

/** Without a key: the ways that save the largest share, in set sentences. The same sheet always gives the same answer. */
export function sampleAdvice(s: Sheet): Answer {
  const words = SAY[s.lang];
  const ways = s.ways.filter((w) => w.about || w.saves)
    .map((w, i) => ({ w, i })).sort((a, b) => (b.w.saves?.share ?? 0) - (a.w.saves?.share ?? 0) || a.i - b.i).slice(0, picksFor(s))
    .map(({ w }) => ({
      way: w.tag,
      say: (w.about && w.saves ? words.both : w.saves ? words.saves : words.about).replace('{about}', `{${w.about}}`).replace('{saves}', `{${w.saves?.tag}}`),
      counts: !!w.saves,
    }));
  return { ways: ways.map(({ way, say }) => ({ way, say })), plan: s.ask === 'save' && ways.filter((w) => w.counts).length > 1 ? words.plan : '' };
}
