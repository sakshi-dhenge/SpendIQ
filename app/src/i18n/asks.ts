import { monthName } from '../core/format.ts';
import { isLater, type Lang } from '../core/langs.ts';
import { agentCopy } from './agent.ts';
import { cantCopy } from './cant.ts';
import { coachCopy } from './coach.ts';
import { askCopy } from './found.ts';
import { homeCopy } from './home.ts';
import { PEOPLE, peopleCopy } from './people.ts';
import { shoppingCopy } from './shopping.ts';
import { budgetWords } from './words.ts';

/** Where a name goes that isn't ours: a goal, or a shop. */
const NAME = '\u0000';
/** Every question the app itself offers to tap, in the same order for each language. */
function offered(lang: Lang): string[] {
  const today = askCopy[lang];
  const { ideas } = coachCopy[lang];
  const { tryThese, afterWord, emi, opening } = agentCopy[lang];
  return [
    ideas.left, ideas.next, ideas.most, ideas.save, ideas.paid, ideas.goal(NAME),
    ...Array.from({ length: 12 }, (_, m) => ideas.carry(monthName(new Date(2026, m, 1), lang))),
    ...tryThese, ...afterWord, emi.like, opening.keep, opening.enough, opening.less, opening.stop(NAME), ...Object.values(budgetWords[lang]).map((c) => opening.why(c)),
    ...PEOPLE.flatMap(({ id }) => peopleCopy[lang][id].asks), cantCopy[lang].bought, homeCopy[lang].hintSay, shoppingCopy[lang].idea,
    today.bill, today.plans, today.shop(NAME), ...Object.values(budgetWords[lang]).flatMap((c) => [today.where(c), today.less(c), today.versus(c)]),
  ];
}

/**
 * The phone's own reader knows English, Hindi and Marathi. A question it offered itself in another language is the one in the
 * same place of the first tables, so that one is read instead. Undefined for whatever they typed or said themselves.
 */
export const sameAsked = (said: string, lang: Lang): string | undefined => (isLater(lang) ? offeredAs(said, lang) : undefined);
/** A question the app offers, in English, whichever language it was offered in. */
export function offeredAs(said: string, lang: Lang): string | undefined {
  const at = offered(lang).findIndex((q) => {
    const [before, after] = q.split(NAME);
    return after === undefined ? q === said : said.length > q.length && said.startsWith(before) && said.endsWith(after);
  });
  if (at < 0) return undefined;
  const [before, after] = offered(lang)[at].split(NAME);
  return offered('en-IN')[at].replace(NAME, after === undefined ? '' : said.slice(before.length, said.length - after.length));
}
