import { numberWord, saidPrices, tokens } from '../services/parse.ts';
import { MOST } from './wire.ts';

/** Where an amount or a name goes in one of her sentences, such as {total} or {p2.now}. The phone fills it in. */
export const SLOT = /\{([a-z0-9.]+)\}/g;

/** Sizes that take working out. "One", "ek" and "do" are allowed: "do" is also "give", and small talk is full of them. */
const WORKED_OUT = /^(couple|dozens?|hundreds|thousands|lacs|millions?|billions?|half|quarter|third|twice|doubled?|triple|percent|aadh[aei]|dugn[aei]|आध[ाेी]|दुगन[ाेी]|दोगुन[ाेी]|तिगुन[ाेी]|दुप्पट|तिप्पट|अर्ध[ाेी]|निम्म[ाेी]|साडे.+|प्रतिशत|टक्के)$/;
/** Numbers in English letters that are nearly always another word: "saath" is "with", and "che" is Marathi for "of". */
const ALSO_WORDS = /^(saath|sath|che)$/;
const UNKIND = /\b(irresponsible|reckless|wasteful|careless|your fault|ashamed)\b|लापरवाह|फ़?िज़?ूलखर्च|बेजबाबदार|उधळपट्टी/iu;
const TOP = { withPicture: { words: 22, sentences: 1 }, alone: { words: 45, sentences: 2 } } as const;

/**
 * Whether a sentence from the model may be shown. The model saw amounts, so a number in its own words is one it may have
 * worked out. Beside a picture it is one sentence that points at something in it. Alone it may be two, and point at nothing.
 */
export function mayBeSaid(say: string, beside: 'picture' | 'nothing'): boolean {
  const most = beside === 'picture' ? TOP.withPicture : TOP.alone;
  const words = say.replace(SLOT, ' ');
  if (!say.trim() || say.length > MOST.say || say.trim().split(/\s+/).length > most.words) return false;
  if (beside === 'picture' && words === say) return false;
  if (!/\p{L}/u.test(words) || /[{}₹$@\p{N}\r\n]|https?:|www\./iu.test(words) || UNKIND.test(words)) return false;
  if (say.trim().split(/[.!?।]+\s+/).length > most.sentences) return false;
  return !saidPrices(words).length && !tokens(words.toLowerCase()).some((w) => ((numberWord(w) ?? 0) > 2 && !ALSO_WORDS.test(w)) || WORKED_OUT.test(w));
}
