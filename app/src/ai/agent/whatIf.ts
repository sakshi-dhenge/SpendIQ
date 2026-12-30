import { bookOf } from '../../core/book.ts';
import { isThing } from '../../core/things.ts';
import { spelled, wordsOf } from '../../core/when.ts';
import { brandIn } from '../../core/where.ts';
import { asksSave } from '../../services/asked.ts';
import { guessCategory, saidPrices } from '../../services/parse.ts';
import type { World } from './context.ts';
import { ASKS } from './payments.ts';
import type { WhatIfArgs } from './tools/whatIf.ts';
import { placesIn } from './which.ts';

/**
 * A plain "what if" as the phone reads it, so the sum is there before anybody is asked: "What if I order half as much?",
 * "Netflix band kar du to Goa kab?", "जर मी 3 कॅब कमी घेतल्या तर?". Only a change it is sure of, about something they pay.
 */

export const IF = /\bwhat if\b|\bif (?:i|we)\b|\bsuppose\b|\bagar\b|\byadi\b|\bjar\b|\b(?:du|dun|doo?n|dunga|dungi|karu|karun|karoo?n|lu|lun|loo?n|diya|diye) toh?\b|\bkel\w* tar\b|\b(?:chh?od|band kar|cancel kar) (?:du|dun|doo?n)\b|अगर|यदि|(?<![\p{L}\p{M}])जर(?![\p{L}\p{M}])|(?<![\p{L}\p{M}])त[ोर](?![\p{L}\p{M}])/iu;
export const HALF = /\bhalf\b|\bhalve\b|\baadh[aei]\b|\badh[aei]\b|\bnimm[aeiy]\w*|\bardh[aei]\b|आध[ाेी]|निम्म|अर्ध/i;
/** "I want to stop ordering food" is a wish, and what it would keep is the best answer to it. */
const WISH = /\b(?:want|wanna|need|trying|try|help me|how (?:do|can) i) (?:\S+ ){0,3}?(?:stop|quit|cut|reduce|(?:order|spend|pay)(?:ing)? less)\b|\bhow (?:to|do i|can i) (?:spend|pay|order) less\b|\bkam (?:karo|kaise|karein|karu\w*)\b|\b(?:band|kam) karn[ae] (?:hai|h|chahta|chahti)\b|(?:बंद|कम) करना (?:है|चाह)|(?:बंद|कमी) करायच/i;
const LESS = /\bcut (?:down|back)\b|\breduc\w*|\b(?:order|spend|pay)(?:ing)? less\b|\bkam (?:kar\w*|kaise)|\bkami ke?l\w*|कम कर|कमी के|कमी कर/i;
const NONE = /\bstop\b|\bquit\b|\bcancel\b|\bgive up\b|\bno more\b|\bdrop\b|\bskip\w*|\bwithout\b|\bband\b|\bchh?od\w*|\bsod\w*|बंद|छोड|सोड/i;
/** "If I hadn't ordered from Swiggy": a plain no, which is a change only beside a shop, orders or cabs. "If I don't have enough for food" is none. */
const NOT = /\b(?:didn['’]?t|did not|don['’]?t|do not|hadn['’]?t|had not|never|na|nahi\w*|nako|nasta\w*)\b|नहीं|नही(?![\p{L}\p{M}])|(?<![\p{L}\p{M}])न(?![\p{L}\p{M}])|नसत|नाही|नको/iu;
const FEWER = /(\d+)\s+(?:\S+\s+){0,2}?(?:fewer|less|kam|kami|कम|कमी)(?![\p{L}\p{M}])|(?:fewer|less)\s+(\d+)/iu;
const MORE = /\b(?:more|extra|aur|zyada|jyada|jaa?st)\b|और|ज्यादा|जास्त|अधिक/i;
const SAVES = /\bsav(?:e|ing)\b|\bput\b|\badd\b|\bdaal\w*|\bbacha\w*|\bvacha?v\w*|\bjama\b|बचा|बचत|वाचव|जमा|ठेव|डाल|जोड़|टाक/i;
const PAY = /\b(?:salary|pay|income|pagar|tankhwah)\b|सैलरी|तनख़?्वाह|पगार/i;
const UP = /\b(?:goes?|went|gets?) up\b|\bincreas\w*|\braised?\b|\bhike\b|\bmore\b|\b(?:badh|vadh)\w*|बढ|वाढ/i;
const ORDERS = /\border\w*|\bdeliver\w*|\bmanga\w*|\bmagav\w*|ऑर्डर|डिलि?व|मंगव|मँगव|मंगा|मागव/i;
const CABS = /\bcabs?\b|\btaxis?\b|कैब|कॅब|टैक्सी|टॅक्सी/i;
const COUNTS: [RegExp, number][] = [
  [/\b(?:one|ek)\b|एक/gi, 1], [/\b(?:two|do|don)\b|दो(?![\p{L}\p{M}])|दोन/giu, 2], [/\b(?:three|teen|tin)\b|तीन/gi, 3], [/\b(?:four|char|chaar)\b|चार(?![\p{L}\p{M}])/giu, 4], [/\b(?:five|paanch|panch|pach)\b|पा[ँं]?च/gi, 5],
];
/** "Food, especially", right after ways to save: what half of it would keep. */
export function savesOn(heard: string, before: string, l: Pick<World, 'categories'>): WhatIfArgs | undefined {
  const budget = asksSave(before) && heard.trim().split(/\s+/).length <= 5 && !ASKS.test(heard) && !saidPrices(heard).length ? guessCategory(heard, l.categories) : undefined;
  return budget ? { budget, keep: 'half' } : undefined;
}

/** A count up to this is payments. Anything larger is rupees. */
const MOST_FEWER = 30;

const GIVES = /\b(?:give|lend|pay|send|de|du|doon|dun|den[aei]|diy[aei]|bhej\w*)\b|(?<![\p{L}\p{M}])(?:दे|दूँ|दूं|दिए|दिये|दिया|देना|दिले|दिल्यावर|भेज\p{L}*)(?![\p{L}\p{M}])/iu;
export function whatIfIn(heard: string, l: Pick<World, 'spends' | 'categories'>): WhatIfArgs | undefined {
  const t = spelled(heard);
  if (!IF.test(t) && !(WISH.test(t) && (ORDERS.test(t) || CABS.test(t) || (LESS.test(t) && (!!brandIn(heard) || !!guessCategory(heard, l.categories)))))) return undefined;
  const prices = saidPrices(heard).filter((n) => n >= 100);
  // More pay is that much more to put by.
  if (PAY.test(t) && UP.test(t) && prices.length === 1) return { amount: prices[0] };
  // "Leave that. If I give him 5,000, what stays?" is about the 5,000, and stops nothing.
  if (prices.length && GIVES.test(t)) return undefined;
  if (MORE.test(t) && SAVES.test(t) && prices.length === 1 && !HALF.test(t) && !NONE.test(t) && !guessCategory(heard, l.categories)) return { amount: prices[0] };
  const counted = COUNTS.reduce((s, [word, n]) => s.replace(word, String(n)), t);
  const [, a, b] = FEWER.exec(counted) ?? [];
  const n = Number(a ?? b ?? 0);
  const not = NOT.test(t);
  const change: WhatIfArgs | undefined = n > MOST_FEWER ? { amount: n } : n ? { fewer: n } : HALF.test(t) ? { keep: 'half' } : NONE.test(t) || not ? { keep: 'none' } : LESS.test(t) ? { keep: 'half' } : undefined;
  if (!change) return undefined;
  const sure = !not || NONE.test(t) || HALF.test(t) || n > 0;
  if (change.amount) return change;
  const paid = bookOf(l.spends).rows.filter((e) => e.paid);
  const brand = brandIn(heard);
  if (brand && paid.some((e) => e.name.toLowerCase().includes(brand.toLowerCase()))) return { ...change, names: [brand] };
  if (ORDERS.test(t)) {
    const apps = new Map<string, number>();
    for (const e of paid) if (e.kind === 'food_app') apps.set(e.name, (apps.get(e.name) ?? 0) + 1);
    const names = [...apps].sort((x, y) => y[1] - x[1]).slice(0, 4).map(([name]) => name);
    return names.length ? { ...change, names } : undefined;
  }
  if (CABS.test(t)) return paid.some((e) => e.kind === 'cab') ? { ...change, names: ['cabs'] } : undefined;
  if (!sure) return undefined;
  const budget = guessCategory(heard, l.categories);
  if (budget) return { ...change, budget };
  const thing = wordsOf(heard).find((w) => w.length > 2 && isThing(w));
  if (thing) return { ...change, names: [thing] };
  // "What if I drop the music plan?"
  const named = placesIn(heard, [...new Set(paid.map((e) => e.name))]);
  return named.length === 1 ? { ...change, names: named } : undefined;
}
