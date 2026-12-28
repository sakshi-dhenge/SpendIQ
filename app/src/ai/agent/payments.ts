import type { AskRoute } from '../../core/ask.ts';
import { digits } from '../../core/when.ts';
import { paidIn, saysNo, saysPaid, saysYesterday } from '../../services/paid.ts';
import { guessCategory, saidPrices } from '../../services/parse.ts';
import type { CategoryHint } from '../../services/types.ts';

type Paid = Extract<AskRoute, { kind: 'log' }>;

// Common transcriptions in the other script. The price reader still does all the arithmetic.
const spoken = new Map<string, string>([
  ['vis vees ट्वेंटी ट्वेन्टी', 'twenty'], ['थर्टी', 'thirty'], ['फोर्टी फॉर्टी', 'forty'],
  ['pannas फिफ्टी', 'fifty'], ['सिक्स्टी', 'sixty'], ['सेवेंटी', 'seventy'], ['ainshi aenshi ainsee एटी एइटी', 'eighty'],
  ['navvad नाइंटी', 'ninety'], ['shambhar shambar हंड्रेड', 'hundred'], ['थाउज़ेंड', 'thousand'],
  ['वन', 'one'], ['don टू', 'two'], ['थ्री', 'three'], ['deed', 'dedh'], ['rupe rupye', 'rupees'],
].flatMap(([words, value]) => words.split(' ').map(w => [w, value] as const)));

/** Accept a list only as a whole. Neither half of a comparison or an unfinished list is a payment. */
export function paymentsIn(heard: string, cats: CategoryHint[], now: Date): Paid[] | undefined {
  if (saysNo(heard) || /[?？]|\b(?:maybe|perhaps|compare|versus|vs|or|split|budget|instead|plan|save|tomorrow|shayad|agar)\b|बजट|बजेट|शायद|अगर|कदाचित|उद्या/i.test(heard)) return;
  const text = digits(heard).toLowerCase().replace(/(\d),(?=\d)/g, '$1')
    .replace(/[\p{L}\p{M}]+/gu, w => spoken.get(w) ?? w)
    .replace(/(hundred|thousand) and /g, '$1 ');
  // Speech comes back with few commas or none: "chai twenty auto eighty and lunch 150", or "20 chai 80 auto".
  const apart = (part: string): string[] => {
    if (saidPrices(part).length < 2) return [part];
    const words = part.split(/\s+/);
    const first = /^₹?\d/.test(words[0]);
    const starts = words.flatMap((w, i) => (first ? /^₹?\d/.test(w) : guessCategory(w, cats)) ? [i] : []);
    return starts.map((start, i) => words.slice(i ? start : 0, starts[i + 1]).join(' '));
  };
  let parts = text.split(/[,;।]|\.(?!\d)|(?:^|\s)(?:and|aur|ani|aani|और|आणि)(?=\s)/).map(s => s.trim()).filter(Boolean).flatMap(apart);
  if (parts.length < 2) return;
  // "Kal auto ke 60 aur chai ke 20 diye": the day and the verb are said once, for all of them.
  const yesterday = saysYesterday(text) && saysPaid(text) && !TODAY.test(text);
  if (yesterday) parts = parts.map((p) => p.replace(DAY, ' ').trim()).filter(Boolean);
  const rows: Paid[] = [];
  for (const part of parts) {
    const row = paidIn(part, cats, now);
    if (!row?.categoryId || saidPrices(part).length !== 1) return;
    rows.push({ ...row, ...(yesterday && { yesterday: true as const }) });
  }
  return rows;
}
const TODAY = /\b(?:today|aaj)\b|आज/i;
const DAY = /(?<![\p{L}\p{M}])(?:yesterday|last night|kal|kaal|कल|काल)(?![\p{L}\p{M}])/giu;

/** One payment, said as done and nothing else in the sentence, so it is added at once whatever else could be read into it. */
export function paymentIn(heard: string, cats: CategoryHint[], now: Date): Paid | undefined {
  if (!saysPaid(heard) || heard.trim().split(/\s+/).length > SHORT || saidPrices(heard).length !== 1 || ASKS.test(heard)) return;
  const row = paidIn(heard, cats, now);
  return row?.categoryId ? row : undefined;
}
const SHORT = 9;

/** "Set my food budget to 10,500" and "खाने का बजट 5,000 कर दो": the budget itself changes, and nothing is bought. */
export function limitIn(heard: string, cats: CategoryHint[]): { budget: string; amount: number } | undefined {
  if (!BUDGET.test(heard) || !SETS.test(heard) || saysNo(heard) || ASKS.test(heard) || BY.test(heard)) return;
  const [amount, ...more] = saidPrices(heard);
  const budget = guessCategory(heard.replace(BUDGET, ' '), cats);
  return amount && !more.length && budget ? { budget, amount } : undefined;
}
const BUDGET = /\b(?:budget|limit)\b|बजट|बजेट|लिमिट/i;
const SETS = /\b(?:set|make|change|raise|increase|lower|reduce|bring|keep|fix|update)\b|\b(?:kar|rakh) ?(?:do|de|dijiye|dena|o)\b|\b(?:kara?|theva?)\s*$|कर (?:दो|दीजिए|देना)|करो|कीजिए|रख|ठेव|करा?(?:\s|[.।]|$)/i;
/** "Raise it by 500" needs a sum first. */
const BY = /\bby\b|\b(?:se|aur) (?:badh|ghat|kam|zyada)|(?:से|और) (?:बढ़|बढ़|घट|कम|ज़्यादा)|(?:ने|आणखी) (?:वाढ|कमी)/i;
/** They speak of a budget or an alert, so the amount in it is no price. */
export const isLimit = (heard: string) => BUDGET.test(heard) && SETS.test(heard) || /\balert\b|\b(?:tell|notify|warn) me (?:when|if|once)\b|(?:तब|तो|तेव्हा) (?:बता|सांग)/i.test(heard);
export const ASKS = /[?？]|\b(?:how|why|what|if|should|can|too much|kya|kyu+n?|agar|maybe)\b|क्या|क्यों|अगर|का\s*$/i;

/** "Undo", "take it back", "इसे वापस लो": about what was just done, and nothing else in the sentence. */
export const saysUndo = (heard: string) => heard.trim().split(/\s+/).length <= 6 && !/[\d?]/.test(heard)
  && /\bundo\b|\b(?:take|put) (?:it|that|this|them) back\b|\b(?:remove|delete|revert) (?:it|that|this)\b|\bwapas (?:lo|le lo|lijiye|kar do)\b|\bhata do\b|\bmaghe gh?[ae]\b|वापस (?:लो|ले|कर)|(?:इसे|यह|उसे|ये) हटा|मागे घ्?[येा]|(?:हे|ते) काढ/i.test(heard);
