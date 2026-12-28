import type { Category, Lang } from '../core/types.ts';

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

const SEEDS: Record<string, Record<Lang, CategoryWords>> = {
  food: { 'en-IN': enWords('Food', 'food'), 'hi-IN': hiWords('खाना', 'खाने'), 'mr-IN': mrWords('खाणं', 'खाण्या') },
  shopping: { 'en-IN': enWords('Shopping', 'shopping'), 'hi-IN': hiWords('शॉपिंग'), 'mr-IN': mrWords('शॉपिंग') },
  groceries: { 'en-IN': enWords('Groceries', 'groceries'), 'hi-IN': hiWords('किराना', 'किराने'), 'mr-IN': mrWords('किराणा', 'किराण्या') },
  travel: { 'en-IN': enWords('Travel', 'travel'), 'hi-IN': hiWords('सफ़र'), 'mr-IN': mrWords('प्रवास', 'प्रवासा') },
  other: { 'en-IN': enWords('Other', 'other'), 'hi-IN': hiWords('बाकी'), 'mr-IN': mrWords('इतर') },
};
const typed: Record<Lang, (name: string) => CategoryWords> = { 'en-IN': (x) => enWords(x, x), 'hi-IN': (x) => hiWords(x), 'mr-IN': (x) => mrWords(x) };

/** Built-in categories speak the person's language. A name they typed stays exactly as typed. */
export function categoryWords(lang: Lang, c: Pick<Category, 'id' | 'name'>): CategoryWords {
  const seed = SEEDS[c.id];
  return seed?.['en-IN'].name === c.name ? seed[lang] : typed[lang](c.name);
}
export const otherWords = (lang: Lang) => SEEDS.other[lang];
