import type { Category, Lang } from '../core/types.ts';
import { inEvery } from './every.ts';

/** One category in every form a sentence needs. Hindi and Marathi bend the noun, so a template picks a form and never adds an ending. */
export type CategoryWords = {
  /** Alone, as a label: "Food", "खाना", "खाणं". */
  name: string;
  /** In the middle of a sentence: "food". */
  inline: string;
  /** What goes in front of the word budget in the pill and the talk card: "Food", "खाने", "खाण्याचं". */
  owner: string;
  /** "Food budget", "खाने का बजट", "खाण्याचं बजेट". */
  budget: string;
  /** The same before a word like "from" or "in": "खाने के बजट", "खाण्याच्या बजेट". */
  budgetOf: string;
  /** "for food", "खाने के लिए", "खाण्यासाठी". */
  for: string;
  /** "on food", "खाने पर", "खाण्यावर". */
  on: string;
};

const DEVANAGARI_END = /[\u0900-\u097F]$/;
/** Marathi endings join a Devanagari word and stand apart from a Latin one: "ट्रिपसाठी", "Goa trip साठी". Standalone "मे" keeps a space so "5 मे ला" doesn't read as "मेला". */
export const mr = (word: string, ending: string) => `${word}${DEVANAGARI_END.test(word) && !/(^|\s)मे$/.test(word) ? '' : ' '}${ending}`;

const enWords = (name: string, inline: string): CategoryWords => ({ name, inline, owner: name, budget: `${name} budget`, budgetOf: `${inline} budget`, for: `for ${inline}`, on: `on ${inline}` });
const hiWords = (name: string, bent = name): CategoryWords => ({ name, inline: name, owner: bent, budget: `${bent} का बजट`, budgetOf: `${bent} के बजट`, for: `${bent} के लिए`, on: `${bent} पर` });
const mrWords = (name: string, stem = name): CategoryWords => ({ name, inline: name, owner: mr(stem, 'चं'), budget: `${mr(stem, 'चं')} बजेट`, budgetOf: `${mr(stem, 'च्या')} बजेट`, for: mr(stem, 'साठी'), on: mr(stem, 'वर') });

type Seed = 'food' | 'shopping' | 'groceries' | 'travel' | 'other';
export const budgetWords = inEvery<Record<Seed, CategoryWords>>('budgetWords', {
  'en-IN': { food: enWords('Food', 'food'), shopping: enWords('Shopping', 'shopping'), groceries: enWords('Groceries', 'groceries'), travel: enWords('Travel', 'travel'), other: enWords('Other', 'other') },
  'hi-IN': { food: hiWords('खाना', 'खाने'), shopping: hiWords('शॉपिंग'), groceries: hiWords('किराना', 'किराने'), travel: hiWords('सफ़र'), other: hiWords('बाकी') },
  'mr-IN': { food: mrWords('खाणं', 'खाण्या'), shopping: mrWords('शॉपिंग'), groceries: mrWords('किराणा', 'किराण्या'), travel: mrWords('प्रवास', 'प्रवासा'), other: mrWords('इतर') },
});
/** The same forms for a budget they named themselves, which may be in any letters. */
export const typedBudget = inEvery<(name: string) => CategoryWords>('typedBudget', { 'en-IN': (x) => enWords(x, x), 'hi-IN': (x) => hiWords(x), 'mr-IN': (x) => mrWords(x) });

/** Built-in categories speak the person's language. A name they typed stays exactly as typed. */
export function categoryWords(lang: Lang, c: Pick<Category, 'id' | 'name'>): CategoryWords {
  return budgetWords['en-IN'][c.id as Seed]?.name === c.name ? budgetWords[lang][c.id as Seed] : typedBudget[lang](c.name);
}
export const otherWords = (lang: Lang) => budgetWords[lang].other;
