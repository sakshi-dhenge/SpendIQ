import type { AskRoute } from '../../core/ask.ts';
import { dayKey } from '../../core/money.ts';
import { asksSplit } from '../../core/sum.ts';
import { digits, pastIn } from '../../core/when.ts';
import { leftIt, paidIn, saysNo, saysPaid, saysYesterday } from '../../services/paid.ts';
import { guessCategory, itemIn, saidPrices } from '../../services/parse.ts';
import type { CategoryHint } from '../../services/types.ts';

type Paid = Extract<AskRoute, { kind: 'log' }>;

// Common transcriptions in the other script. The price reader still does all the arithmetic.
const spoken = new Map<string, string>([
  ['vis vees ट्वेंटी ट्वेन्टी', 'twenty'], ['थर्टी', 'thirty'], ['फोर्टी फॉर्टी', 'forty'],
  ['pannas फिफ्टी', 'fifty'], ['सिक्स्टी', 'sixty'], ['सेवेंटी', 'seventy'], ['ainshi aenshi ainsee एटी एइटी', 'eighty'],
  ['navvad नाइंटी', 'ninety'], ['shambhar shambar हंड्रेड', 'hundred'], ['थाउज़ेंड', 'thousand'],
  ['वन', 'one'], ['don टू', 'two'], ['थ्री', 'three'], ['deed', 'dedh'], ['rupe rupye', 'rupees'],
].flatMap(([words, value]) => words.split(' ').map(w => [w, value] as const)));

/** "Add auto 60" and "चाय 20 जोड़ दो" ask for one thing, so nobody wonders whether they mean to buy it. */
const ADDS = /^\s*(?:please )?(?:add|log|record|enter|put down|note(?: down)?)\b|\b(?:add|note|log|entry) ?(?:kar ?(?:do|de|dena|dijiye)|kar(?:o|na|a)?)(?: (?:zara|na|please|yaar))?\b|\b(?:jod|likh) ?(?:do|lo|de|dijiye)\b|(?:जोड़|जोड़|लिख|ऐड कर|नोट कर) ?(?:दो|लो|दे|दीजिए|लीजिए|ो)?(?=\s*[.।]?\s*$)|(?:टाक|नोंदव|लिहून ठेव|जोड)(?:ा|ून दे)?(?=\s*[.।]?\s*$)/iu;
const ELSEWHERE = /\b(?:goals?|wish ?list|list|budget|limit|remind\w*|plan|later|tomorrow|next|every|cart|basket)\b|\bon \d|लक्ष्य|ध्येय|बजट|बजेट|लिस्ट|यादी/i;
const asPaid = (heard: string) => (ADDS.test(heard) && !ELSEWHERE.test(heard) ? `paid ${heard.replace(ADDS, ' ').trim()}` : heard);

/** Accept a list only as a whole. Neither half of a comparison or an unfinished list is a payment. */
export function paymentsIn(said: string, cats: CategoryHint[], now: Date): Paid[] | undefined {
  const heard = asPaid(said);
  if (saysNo(heard) || asksSplit(heard) || /[?？]|\b(?:maybe|perhaps|compare|versus|vs|or|split|budget|instead|plan|save|tomorrow|shayad|agar)\b|बजट|बजेट|शायद|अगर|कदाचित|उद्या/i.test(heard)) return;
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
export function paymentIn(whole: string, cats: CategoryHint[], now: Date): Paid | undefined {
  // "Add 300 for petrol on 23 December" and "I paid 900 for shoes on Monday" belong to that day.
  const { span, rest } = pastIn(digits(whole), now);
  const on = span && span.from === span.to && span.from < dayKey(now) ? span.from : undefined;
  const heard = asPaid(on ? rest.replace(/\s+(?:on|ko|को|ला|la)(?=\s|$)/i, ' ').trim() : whole);
  if (!saysPaid(heard) || asksSplit(heard) || heard.trim().split(/\s+/).length > SHORT || saidPrices(heard).length !== 1 || ASKS.test(heard)) return;
  const row = paidIn(heard, cats, now);
  return row?.categoryId ? { ...row, ...(on && { on }) } : undefined;
}
const SHORT = 9;

/** "I almost paid 850 for shoes, but put them back": it is kept as a skip, and never as money spent. */
export function skipIn(heard: string, cats: CategoryHint[]): { amount: number; budget: string; item?: string } | undefined {
  if (!leftIt(heard) || ASKS.test(heard) || heard.trim().split(/\s+/).length > LONG_SKIP) return;
  const [amount, more] = saidPrices(heard);
  const budget = guessCategory(heard, cats);
  const item = itemIn(heard, cats);
  return amount >= 20 && !more && budget ? { amount, budget, ...(item && { item }) } : undefined;
}
const LONG_SKIP = 22;

/** "Set my food budget to 10,500" and "खाने का बजट 5,000 कर दो": the budget itself changes, and nothing is bought. */
export function limitIn(heard: string, cats: (CategoryHint & { limit?: number })[]): { budget: string; amount: number } | undefined {
  if (!BUDGET.test(heard) || !(SETS.test(heard) || BY.test(heard)) || saysNo(heard) || ASKS.test(heard)) return;
  const budget = guessCategory(heard.replace(BUDGET, ' '), cats);
  const [amount, ...more] = saidPrices(heard);
  // "Raise it by 500" and "lower it by 10%" change what it is now.
  if (BY.test(heard)) {
    const [was, up, down] = [cats.find((c) => c.id === budget)?.limit, UP.test(heard), DOWN.test(heard)];
    const percent = Number(/(\d{1,2})\s*(?:%|percent|per ?cent|टक्के|प्रतिशत|फ़?ीसदी)/i.exec(digits(heard))?.[1] ?? 0);
    const change = was ? (percent ? Math.round((was * percent) / 1000) * 10 : more.length ? 0 : amount) : 0;
    const next = was && change && up !== down ? was + (up ? change : -change) : 0;
    return budget && next > 0 ? { budget, amount: next } : undefined;
  }
  return amount && !more.length && budget ? { budget, amount } : undefined;
}
/** "If I cut my shopping budget to 2,500, how much is left?" asks what a limit would do, and sets nothing. */
export function ifLimitIn(heard: string, cats: (CategoryHint & { limit?: number })[]): { budget: string; amount: number } | undefined {
  const bare = heard.replace(IF, ' ').replace(/[?？]/g, ' ').replace(/\b(?:how|what|kitn\w*|kiti)\b.*$|(?:कितन|किती).*$/i, ' ');
  return IF.test(heard) && !ASKS.test(bare) ? limitIn(bare, cats) : undefined;
}
const IF = /\b(?:what if|if i|if we|if|agar|jar)\b|अगर|(?:^|\s)जर(?=\s)/i;
/** The budget they set within the last few turns, with nothing bought since. */
export const lastLimit = (before: string[], cats: (CategoryHint & { limit?: number })[]) => { const all = before.slice(-3); const at = all.findLastIndex((x) => !!limitIn(x, cats)); return at >= 0 && all.slice(at + 1).every((x) => !saidPrices(x).length) ? limitIn(all[at], cats) : undefined; };
/** "Actually make that 2,800", right after a budget was set. */
export function limitAgain(heard: string, before: string[], cats: (CategoryHint & { limit?: number })[]): { budget: string; amount: number } | undefined {
  // "Is that too strict?" may stand between the two.
  const last = lastLimit(before, cats);
  const [amount, more] = saidPrices(heard);
  const other = guessCategory(heard, cats);
  return last && amount && !more && (!other || other === last.budget) && heard.trim().split(/\s+/).length <= 7 && !ASKS.test(heard) && AGAIN.test(heard) ? { budget: last.budget, amount } : undefined;
}
const AGAIN = /\b(?:make (?:it|that)|actually|no|sorry|instead|rather|nahi|kar do)\b|नहीं|नाही|कर दो|करा/i;
/** "Tell me when food passes 9,000": a budget, an amount, and nothing else to decide. */
export function tellMeIn(heard: string, cats: CategoryHint[]): { budget: string; amount: number } | undefined {
  const [amount, more] = saidPrices(heard);
  const budget = guessCategory(heard, cats);
  return amount && !more && budget && TELLS.test(heard) && PASSES.test(heard) ? { budget, amount } : undefined;
}
const TELLS = /\b(?:tell|notify|warn|alert|ping|remind) me\b|\balert\b|\b(?:bata|bol|batla|sang)\w*\b|बता|बोल|सांग|कळव/i;
export const PASSES = /\b(?:pass(?:es)?|cross(?:es)?|reach(?:es)?|hits?|exceeds?|goes? (?:over|above|past)|over|above)\b|\b(?:se zyada|se upar|paar|cross)\b|(?:पार|ऊपर|ज़्यादा|ज्यादा|पहुँच|पहुंच|जास्त|ओलांड|पोहोच)/i;
const BUDGET = /\b(?:budget|limit)\b|बजट|बजेट|लिमिट/i;
const SETS = /\b(?:set|make|change|raise|increase|lower|reduce|cut|drop|bring|keep|fix|update)\b|\b(?:kar|rakh) ?(?:do|de|dijiye|dena|o)\b|\b(?:kara?|theva?)\s*$|कर (?:दो|दीजिए|देना)|करो|कीजिए|रख|ठेव|करा?(?:\s|[.।]|$)/i;
const UP = /\b(?:raise|increase|up|more|add)\b|\bbadh\w*|\bzyada\b|बढ़|बढ़|ज़्यादा|वाढ/i;
const DOWN = /\b(?:lower|reduce|cut|decrease|less|bring down|drop)\b|\bghat\w*|\bkam\b|घट|कम/i;
/** The change, and not the new budget. */
const BY = /\bby\b|\b(?:se|aur) (?:badh|ghat|kam|zyada)|(?:से|और) (?:बढ़|बढ़|घट|कम|ज़्यादा)|(?:ने|आणखी) (?:वाढ|कमी)/i;
/** They speak of a budget or an alert, so the amount in it is no price. */
export const isLimit = (heard: string) => BUDGET.test(heard) && SETS.test(heard) || /\balert\b|\b(?:tell|notify|warn) me (?:when|if|once)\b|(?:तब|तो|तेव्हा) (?:बता|सांग)/i.test(heard);
export const ASKS = /[?？]|\b(?:how|why|what|if|should|can|too much|kya|kyu+n?|agar|maybe)\b|क्या|क्यों|अगर|का\s*$/i;

/** "Undo", "take it back", "इसे वापस लो": about what was just done, and nothing else in the sentence. */
export const saysUndo = (heard: string) => heard.trim().split(/\s+/).length <= 6 && !/[\d?]/.test(heard)
  && !/\b(?:how|not|don['’]?t|never|kaise|mat|nahi\w*|nako)\b|कैसे|मत|नहीं|नको|कसं|कसे/i.test(heard) && /\bundo\b|\b(?:take|put) (?:it|that|this|them) back\b|\b(?:remove|delete|revert) (?:it|that|this)\b|\bwapas (?:lo|le lo|lijiye|kar do)\b|^(?:(?:ok|acha|achha|haan|please|pls|ise|isko|ye|yeh|use|usko|wo|woh)\s+)*hata do\b|\bmaghe gh?[ae]\b|वापस (?:लो|ले|कर)|(?:इसे|यह|उसे|ये) हटा|मागे घ्?[येा]|(?:हे|ते) काढ/i.test(heard);
