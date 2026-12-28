import type { Names } from '../names.ts';
import { digits } from '../../core/when.ts';
import { unmask } from '../names.ts';
import { isKnown, saidIn } from './numbers.ts';
import type { Final, Source } from './types.ts';

/** Holds what she wants to say against what is known, before anybody sees or hears it. */

const UNKIND = /\b(?:irresponsible|reckless|wasteful|careless|lazy|stupid|foolish|shame(?:ful)?|ashamed|your fault|you (?:wasted|blew))\b|लापरवाह|फ़?िज़?ूलखर्च|फ़ुज़ूल|बेवकूफ|बेवकूफ़|आलसी|बेजबाबदार|उधळपट्टी|मूर्ख|आळशी/iu;
const DAILY = /(?:₹|rs\.?\s*)[\d,.]+\s*(?:(?:per|a|each|every|\/)\s*day|daily|roz|रोज़?|प्रतिदिन|दररोज)|(?:daily|roz|रोज़?|प्रतिदिन|दररोज)\s*₹/iu;
const ADDRESS = /https?:\/\/[^\s)]+|\bwww\.[^\s)]+/giu;
/** The prompt asks for 30 words beside a picture and 60 without. What is over this is cut at the end of a sentence. */
const WORDS = { beside: 45, alone: 80, point: 30, next: 14 } as const;

/** What a model puts around words and nobody says: stars, headings, dashes, a minus before an amount. */
function tidy(text: string): string {
  return text.replace(/\*+|`+|^#+\s*/gm, '').replace(/^\s*(?:[-•]|\d+[.)])\s+/gm, '').replace(/\s*[—–]\s*(?=\D)/g, ', ').replace(/[-−]\s?(?=₹)|(₹)\s?[-−]/g, '$1').replace(/\s+/g, ' ').trim();
}
function cut(text: string, most: number): string {
  if (text.split(' ').length <= most) return text;
  let out = '';
  for (const s of text.match(/[^.!?।]+(?:[.!?।]+(?=\s|$)|[.](?=\S)|$)+\s*/g) ?? []) { if (`${out}${s}`.trim().split(' ').length > most) break; out += s; }
  return out.trim();
}

export type Checked = { say: string; points: string[]; next: string[]; /** What is wrong with it, for the model to put right once. */ bad: string[] };
export function check(final: Final, { known, sources, names, beside }: { known: ReadonlySet<number>; sources: Source[]; names: Names; beside: boolean }): Checked {
  const say = cut(tidy(final.say), beside ? WORDS.beside : WORDS.alone);
  const points = (final.points ?? []).map(tidy).filter(Boolean).slice(0, 4);
  // Something to ask next is in their words, and a guess in it can't be checked, so one with a new number is dropped.
  const next = (final.next ?? []).map(tidy).filter((x) => x && x.split(' ').length <= WORDS.next && saidIn(x).every((n) => isKnown(n, known))).slice(0, 2);
  const all = [say, ...points].join('\n');
  const bad: string[] = [];
  if (!say) bad.push('There is no sentence in it.');
  const wrong = [...new Set(saidIn(all).filter((x) => !isKnown(x, known)).map((x) => x.text))];
  if (wrong.length) bad.push(`${wrong.join(', ')} ${wrong.length === 1 ? 'is' : 'are'} in no result, in no brief line and not in their words. Say only amounts that are there, or leave ${wrong.length === 1 ? 'it' : 'them'} out.`);
  if (DAILY.test(all)) bad.push('Give a total, never a daily amount.');
  if (UNKIND.test(all)) bad.push('It judges them. Say what happened, without blame.');
  if ((all.match(ADDRESS) ?? []).some((a) => !sources.some((s) => s.url.startsWith(a.replace(/[.,]$/, ''))))) bad.push('It has an address that no result gave.');
  if (/[{}]/.test(all)) bad.push('Write the amount itself, not {c1}.');
  // Amounts look the same everywhere in the app, so ₹१,६०८ is written ₹1,608.
  return { say: digits(unmask(say, names)), points: unmask(points, names).map(digits), next: unmask(next, names).map(digits), bad };
}
