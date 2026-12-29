/**
 * Which picture is really of the thing. The recap's own `thing` is wider: it counts earbuds as headphones and any trip as a
 * trip, and a picture that is nearly right is a wrong one.
 */
const PART = '(?! ?(?:case|cover|stand|cable|cloth|strap|pads?|for ))';
const is = (word: string) => { const at = new RegExp(`\\b${word}\\b${PART}`, 'i'); return (item: string | undefined) => !!item && at.test(item); };

export const isHeadphones = is('headphones?');
export const isSunglasses = is('(?:sun ?glasses)');

/** The place itself when it is Goa, and the goal as they wrote it for any other beach. */
export function beachIn(goal: string): string | undefined {
  if (/\bgoa\b/i.test(goal)) return 'Goa';
  if (/गोवा/.test(goal)) return 'गोवा';
  return /\bbeach\b(?! (?:house|bag|umbrella|towel|chair))/i.test(goal) ? goal : undefined;
}
