import { roman } from '../../core/roman.ts';
import type { Lang } from '../../core/types.ts';
import type { Turn } from './types.ts';

/** Parts that go on from a number or another word, so they don't begin like a sentence. */
const GOES_ON = new Set(['after', 'name', 'about', 'label', 'on', 'inline']);

/** Everything in it that is written in Devanagari, in English letters. Ids, amounts and names of shops have none. */
function spelledIn<T>(x: T, marathi: boolean, key = ''): T {
  if (typeof x === 'string') {
    const said = roman(x, marathi, !GOES_ON.has(key));
    return (key === 'line' && said !== x ? said.replace(/^\p{Ll}/u, (c) => c.toUpperCase()) : said) as T;
  }
  if (Array.isArray(x)) return x.map((y) => spelledIn(y, marathi, key)) as T;
  return x && typeof x === 'object' && !(x instanceof Date) ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, spelledIn(v, marathi, k)])) as T : x;
}
/** An answer for somebody who types Hindi or Marathi in English letters: his words in those letters, and the labels around them as the app has them. */
export const inLetters = (turn: Turn, app: Lang): Turn => ({ ...spelledIn(turn, turn.lang === 'mr-IN'), heard: turn.heard, lang: app, letters: turn.lang });
/** What a picture says, made in `lang` and spelled in English letters. */
export function saidInLetters<T>(x: T, lang: Lang): T {
  // Our letters have no capitals, and on a picture every name stands alone.
  const named = (y: unknown): unknown => Array.isArray(y) ? y.map(named) : y && typeof y === 'object' && !(y instanceof Date) ? Object.fromEntries(Object.entries(y).map(([k, v]) => [k, k === 'name' && typeof v === 'string' ? v.replace(/^\p{Ll}/u, (c) => c.toUpperCase()) : named(v)])) : y;
  return named(spelledIn(x, lang === 'mr-IN')) as T;
}
export const lineInLetters = (line: string, lang: Lang) => roman(line, lang === 'mr-IN', true);
