import type { Named } from './types.ts';

/** Things with a picture of their own. Anything else is told in type alone, because a nearly right picture is a wrong one. */
export const THINGS = { headphones: /\b(headphones?|earphones?|earbuds?)\b(?! (case|cover|stand))/, sunglasses: /\b(sunglasses|shades)\b/, pizza: /\bpizzas?\b/, streaming: /\b(video streaming|netflix|hotstar|prime video|sonyliv|zee5)\b/, trip: /\b(trip|holiday|vacation|goa)\b/ } as const;
export type Thing = keyof typeof THINGS;

export const thingIn = (words: string | undefined): Thing | undefined =>
  words ? (Object.keys(THINGS) as Thing[]).find((k) => THINGS[k].test(words.toLowerCase())) : undefined;

export function namedAs(item: string | undefined): Named {
  const thing = thingIn(item);
  return { ...(item && { item }), ...(thing && { thing }) };
}
