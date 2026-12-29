import type { Tell } from './about.ts';
import { readAnswer } from './aboutAnswer.ts';

const SHOE = /\b(?:shoes?|joot[aei]|boot)\b|जूत|जुत|बूट|बुट/iu;
const SHARED = /\b(?:share|shared|split|flatmates?|roommates?)\b|मिलकर|बाँट|बांट|साझा|मिळून|वाटून/iu;
const GOAL = /\b(?:sav(?:e|ing)|goal|bacha\w*)\b|बचा|लक्ष्य|साठव|ध्येय|बचत/iu;

/**
 * Something new, with no question to say what it is about. A sentence we can't place gives nothing: a wrong guess
 * would replace their goal.
 */
export function readAnything(heard: string, now: Date, groceries = 'groceries'): Tell[] {
  if (SHOE.test(heard)) return readAnswer('shoeSize', heard, now).told;
  if (SHARED.test(heard)) return readAnswer('splits', heard, now, groceries).told;
  const wantsGoal = GOAL.test(heard);
  // "No rent" is an answer to the first run's question. It isn't a bill to keep.
  const money = readAnswer('money', heard, now).told.filter((t) => t.key !== 'bill' || t.value.amount);
  // A bare date also reads as a payday, so outside a question the sentence has to name the salary or a bill.
  if (!wantsGoal && money.some((t) => t.key !== 'payday' || /salary|paid|payday|सैलरी|वेतन|तनख्वाह|पगार|pagar|tankhwah/iu.test(heard))) return money;
  const told = readAnswer('goal', heard, now).told;
  const goal = told.find((t) => t.key === 'goal');
  return goal && (wantsGoal || (goal.value.amount && goal.value.by)) ? told : [];
}
