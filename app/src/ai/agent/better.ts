import { plainOf } from './words.ts';
import { isScam } from './scope.ts';

/**
 * What an answer could do better though nothing in it is wrong. It is worth asking once more, and never worth losing the answer:
 * when the second one is no better, the first is said.
 */

const AGAIN = /\b(?:again|repeat|once more|say that|phir se|dobara|fir se|wapas bata\w*|punha|parat)\b|फिर से|दोबारा|दुबारा|पुन्हा|परत सांग/i;
const same = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{M}\p{Nd}]+/gu, ' ').trim();
const sentences = (say: string) => plainOf(say).split(/(?<=[.!?।])\s+|\n+/).map(same).filter((x) => x.split(' ').length >= 4);

/** Most of it was said in the turn before, to another question. */
export function repeats(say: string, last: { heard: string; say: string } | undefined, heard: string): boolean {
  if (!last?.say || AGAIN.test(heard) || same(last.heard) === same(heard)) return false;
  const now = sentences(say);
  const was = new Set(sentences(last.say));
  return now.length > 0 && now.filter((x) => was.has(x)).length * 2 > now.length;
}

export function couldBeBetter(say: string, heard: string, last?: { heard: string; say: string }): string[] {
  return [
    ...(repeats(say, last, heard) ? ['They heard this in your last answer and asked something else. Answer that, with what is new: the reason, how it is made, the next step, or what would change it.'] : []),
    ...(isScam(heard) && !/1930/.test(say) ? ['It is a fraud. Say so first, and that 1930 is the number to call at once if a code was given or money has gone.'] : []),
  ];
}
