import { monthName } from '../../core/format.ts';
import type { Lang } from '../../core/types.ts';
import { lineHolds } from '../story.ts';
import type { Said } from './types.ts';

/**
 * Whether her words may stand in for the phone's own. `lineHolds` looks at names and numbers. A headline is read in a second and
 * a notification can't be taken back, so here the direction, the order of the numbers and the tone are looked at too.
 */
const LONGEST = { title: 48, note: 120, line: 110 };

const nfc = (s: string) => s.normalize('NFC');
/** Words that begin with one of these. "रकम" holds "कम" and says nothing about less. */
const from = (stems: string, whole = '') => new RegExp(nfc(`(?<![\\p{L}\\p{M}])(?:${stems}${whole && `|(?:${whole})(?![\\p{L}\\p{M}])`})`), 'iu');

const MORE = from('ज़्यादा|ज्यादा|अधिक|बढ़|महँग|जास्त|वाढ|महाग', 'more|rose|risen|higher|increased?|grew|climbed|jumped|extra|up');
const LESS = from('कम|घट|सस्त|उतर|स्वस्त', 'less|fewer|fell|lower|dropped|decreased?|smaller|down');
/** Each says something the phone has to have said first. */
const CLAIMS = [
  MORE, LESS,
  from('पार|ओलांड', 'over|past|beyond|crossed|exceed(?:s|ed)?'),
  from('बाकी|बचे|शेष|उर', 'left|remaining|remains|spare'),
  from('बच|वाच', 'kept|keep|keeps'),
  from('औसत|सरासरी|करीब|लगभग|सुमारे', 'average|averaged|about|around|nearly|almost'),
  from('सबसे|सगळ्यात|सर्वात|सर्वाधिक', 'most|mostly|largest|biggest|highest|lowest|least|only|every|always|never'),
  from('हर (?!मही|महि)|प्रत्येक|दर वेळ|दरवेळ', 'each|apiece|per (?!month)'),
  // "10 orders of ₹3,484" reads as ₹3,484 for every one of them, when it is what all ten came to.
  /\d(?:\s+\p{L}+){1,3}\s+(?:of|at)\s+(?:about\s+)?₹|₹\s?[\d,]+\s*(?:के|की|वाल[ेी]|च्या|चे|ची)\s+\d/iu,
];
/** A reason, a guess, a day it doesn't know, praise, blame, advice, or "saved" for money that wasn't spent. */
const NEVER = from(
  'शाबाश|शाब्बास|बधाई|अभिनंदन|फ़िज़ूल|फिजूल|बर्बाद|उधळ|आदत|सवय|शायद|कदाचित|क्योंकि|वजह|कारण|सावध|चाहिए|पाहिजे|तुम(?!्ह)|तुझ|बचत',
  'because|since|due to|why|probably|maybe|perhaps|seems?|likely|usually|habits?|should|must|need|avoid|careful|great|nice|good|well done|congrat\\w*|enjoy|treats?|guilt\\w*|wast\\w+|splurg\\w+|sadly|unfortunately|saved?|saving|savings|daily|weekly|today|yesterday|tomorrow|tonight|आज|कल|काल|उद्या|रोज़|रोज|दररोज',
);
/** In Hindi a verb about them would say whether they are a man or a woman. */
const GENDERED = new RegExp(nfc('(?<![\\p{L}\\p{M}])आप(?![\\p{L}\\p{M}]).*(?:ते|ती|रहे|रही) (?:हैं|थे|थीं)'), 'u');
const COUNTED = from('तीन|चार|पाँच|पांच|पाच|दोन', 'two|three|four|five|six|seven|eight|nine|ten|dozen|hundred|thousand');
const words = (r: RegExp, s: string) => (s.match(new RegExp(r.source, 'giu')) ?? []).map((x) => x.toLowerCase());

/** "₹1,240" and "8", so that eight orders can't become eight rupees. */
const numbers = (s: string) => [...s.replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - 0x966)).matchAll(/(₹\s?)?(\d[\d,]*(?:\.\d+)?)/g)].map((m) => (m[1] ? '₹' : '') + m[2].replace(/,/g, ''));
/** "It was ₹149 and is ₹199 now" the other way round is false, with the same two numbers. Counts and rupees each keep their order. */
function inOrder(own: string, got: string): boolean {
  const [all, hers] = [numbers(own), numbers(got)];
  return [true, false].every((money) => {
    const mine = all.filter((n) => n.startsWith('₹') === money);
    let at = 0;
    return hers.filter((n) => n.startsWith('₹') === money).every((n) => { const i = mine.indexOf(n, at); at = i + 1; return i >= 0; });
  });
}

function same(own: string, got: string, lang: Lang, names: string[]): boolean {
  const [mine, hers] = [nfc(own), nfc(got)];
  // "More on Uber, less on Ola" turned round would still hold every word and number.
  if (MORE.test(mine) && LESS.test(mine)) return false;
  if (CLAIMS.some((r) => r.test(hers) && !r.test(mine)) || NEVER.test(hers) || GENDERED.test(hers) || /[?—–;]|\p{Extended_Pictographic}/u.test(hers)) return false;
  if (words(COUNTED, hers).some((w) => !words(COUNTED, mine).includes(w))) return false;
  // Not in English, where a month is a name with a capital. "मे" and "मार्च" have no such mark.
  for (let m = 0; m < 12; m++) { const name = nfc(monthName(new Date(2026, m, 1), lang)); if (lang !== 'en-IN' && name.length > 2 && hers.includes(name) && !mine.includes(name)) return false; }
  return inOrder(mine, hers) && lineHolds(mine, hers, lang, names);
}

const full = (s: string, lang: Lang) => (/[.।]$/.test(s) ? s : s + (lang === 'hi-IN' ? '।' : '.'));
/** A fact as one text: what is sent, and what her words are held against. */
export const textOf = ({ title, note }: Said, lang: Lang) => `${full(title.trim(), lang)} ${full(note.trim(), lang)}`;

export function saidHolds(own: Said, got: Said, lang: Lang, names: string[]): boolean {
  const [title, note] = [got.title.trim(), got.note.trim()];
  if (!title || title.length > LONGEST.title || note.length < 12 || note.length > LONGEST.note) return false;
  // "18 Small Grocery Deliveries" is an advertisement. A capital inside a headline has to be the phone's own.
  if ([...title.matchAll(/(?<=\s)\p{Lu}[\p{L}’'-]*/gu)].some(([w]) => !textOf(own, lang).includes(w))) return false;
  // One row never says a number twice.
  if (numbers(title).some((n) => numbers(note).includes(n))) return false;
  return same(textOf(own, lang), textOf({ title, note }, lang), lang, names);
}
export const firstLineHolds = (own: string, got: string, lang: Lang, names: string[]) => got.trim().length <= LONGEST.line && same(own, got.trim(), lang, names);
