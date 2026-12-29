import { isLater } from '../core/langs.ts';
import type { Lang } from '../core/types.ts';
import { aloudCopy, spokenRupees } from '../i18n/screen.ts';
import { hasToBePaid } from './agent/reader.ts';
import { numerals } from '../services/parse.ts';

const ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ');
const TENS = 'twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
/** A count below a hundred, in words. The eight later languages keep digits, which Sarvam's voice reads by itself. */
function inWords(n: number, lang: Lang): string {
  if (isLater(lang)) return String(n);
  if (lang !== 'en-IN') return numerals[lang === 'hi-IN' ? 'hi' : 'mr'][n];
  return ONES[n] ?? TENS[Math.floor(n / 10) - 2] + (n % 10 ? `-${ONES[n % 10]}` : '');
}

/** "About" is said once, whether the sentence or the rounding says it. */
const TWICE = /(\babout|\baround|\balmost|\bnearly|लगभग|क़रीब|करीब|साधारण|सुमारे|जवळपास) (?:about|क़रीब|साधारण) /gi;
/** Marathi bends "रुपये" before an ending: "पाचशे रुपयांची". */
const BENT = /रुपये ?(ची|चा|चे|चं|च्या|ला|ने|नी|पेक्षा|मध्ये|साठी|पर्यंत|वर|त)(?=[\s,.।!?]|$)/g;

/** A line as it is said aloud, with amounts rounded and every number in words. Undefined when a number is left that has no words here, or that could be somebody's. */
export function spokenText(text: string, lang: Lang): string | undefined {
  // A bill or a minimum that is heard rounded gets paid short, so where one is spoken of every amount is said to the rupee.
  let said = text.split(/(?<=[.!?।;])(?=\s)/).map((x) => x.replace(/₹\s?(\d(?:[\d,]*\d)?)(?!\d|\.\d|[kL]\b)/g, (_, n: string) => spokenRupees(Number(n.replaceAll(',', '')), lang, hasToBePaid(x)))).join('')
    .replace(/(?<![\p{L}\d.:,])(\d{1,2})\s?%/gu, (_, n: string) => `${inWords(Number(n), lang)} ${aloudCopy[lang].percent}`)
    .replace(/(?<![\p{L}\p{M}\d.:,])\d{1,2}(?![\p{L}\d:]|[.,]\d)/gu, (n) => inWords(Number(n), lang))
    .replace(TWICE, '$1 ');
  if (lang === 'mr-IN') said = said.replace(BENT, (_, end: string) => `रुपयां${end === 'ने' ? 'नी' : end}`);
  return (isLater(lang) ? /[₹@{}]|\p{Nd}{6}/u : /[\p{N}₹@{}]/u).test(said) ? undefined : said;
}
