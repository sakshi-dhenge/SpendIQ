import { rupees } from '../../core/format.ts';
import { claimsIn, bare, nameHere } from './reader.ts';
import { dayKey } from '../../core/money.ts';
import { EVERYDAY, familyOf, told, type Fact } from './meaning.ts';
import { isKnown } from './numbers.ts';
import type { Proof } from './proof.ts';
import { compared } from './compared.ts';
import { stated } from './stated.ts';

/** What a sentence claims of money without an amount that would show it: that it is enough, how long it lasts, and what is added up. */

const word = (...all: string[]) => new RegExp(String.raw`(?<![\p{L}\p{M}])(?:${all.join('|')})(?![\p{L}\p{M}])`, 'iu');
const ENDS = /(?<=[.!?।])\s+|\n+/;
/** "Kaafi zyada" is "a lot more", so it only counts before a verb or at the end. */
const ENOUGH = word('enough', 'sufficient', 'covers? (?:it|that|this|all|both|everything|the \\p{L}+|your \\p{L}+)', '(?:kaafi|kafi|काफी|पर्याप्त|paryapt)(?= (?:hai|hain|hoga|honge|nahi|nahin|rahenge|है|हैं|होगा|होंगे|नहीं|आहे|आहेत|नाही)|\\W*$)', 'पुरेस\\S*', 'पुरतील', 'போது(?:ம்|மான)\\S*', 'సరిపో(?:తుంది|తాయి|యే)\\S*', 'సరిపడా', 'ಸಾಕ(?:ು|ಾಗ)\\S*', 'മതി(?:യാകും|യാവും)?', 'যথেষ্ট', 'પૂરત[ાુંો]\\S*', 'ਕਾਫ\\S*', 'ଯଥେଷ୍ଟ');
const NOT = word('not', 'no', "n't", "isn't", "won't", "doesn't", "don't", 'nahi', 'nahin', 'नहीं', 'नाही', 'नाहीत', 'নয়', 'নেই', 'না', 'નથી', 'ਨਹੀਂ', 'ਨਹੀ', 'ନୁହେଁ', 'ನಹೀ', 'ಅಲ್ಲ', 'ಇಲ್ಲ', 'അല്ല', 'ഇല്ല', 'இல்லை', 'కాదు', 'లేదు');
const MONEY = word('bank', 'money', 'balance', 'account', 'paise', 'paisa', 'बैंक', 'पैसे', 'पैसा', 'बँकेत', 'बँक', 'free', 'you have');
const HAVE = new Set(['bank', 'free', 'left', 'saved']);
function enough(sentence: string, p: Proof, facts: Fact[], before: Fact[], price?: number): string | undefined {
  if (!ENOUGH.test(sentence) || /\?\s*$/.test(sentence)) return undefined;
  const bank = p.facts.find((f) => familyOf(f.is) === 'bank');
  const free = p.facts.find((f) => familyOf(f.is) === 'free' && !f.of);
  if (!bank) return undefined;
  // "That is enough for the phone": what is free has to reach its price, whatever the bank holds for the bills.
  const [money, spare] = [facts.length ? facts : before, free ?? bank];
  if (price && !NOT.test(sentence) && spare.amount < price && money.length > 0 && money.every((f) => (HAVE.has(f.is) && f.is !== 'left') || f.amount === spare.amount || f.amount === bank.amount)) return `It is not enough: ${told(spare)}, against ${rupees(price)}.`;
  const claims = claimsIn(sentence, p.names, p.now);
  const needs = [...new Set(claims.filter((c) => !c.is.some((is) => HAVE.has(is)) && !isKnown(c.said, new Set([bank.amount, ...(free ? [free.amount] : [])]))).map((c) => c.said.value))];
  if (!MONEY.test(sentence) && !claims.some((c) => c.is.some((is) => HAVE.has(is)))) return undefined;
  const has = bank.is === 'overdrawn' ? -bank.amount : bank.amount;
  const no = NOT.test(sentence);
  if (needs.length) {
    const [most, all] = [Math.max(...needs), needs.reduce((n, x) => n + x, 0)];
    if (!no && has < most) return `It is not enough: ${told(bank)}, against ${rupees(most)}.`;
    return no && has >= all && free?.is !== 'short' ? `It is enough: ${told(bank)}, against ${rupees(all)}.` : undefined;
  }
  if (no || free?.is !== 'short') return undefined;
  // "It covers the HDFC bill and the EMI": of the ones that are named, though not all of them fit.
  const named = [...p.names].flatMap(([name, of]) => (nameHere(name, sentence) ? [of] : []));
  const bills = new Map(p.facts.flatMap((f): [string, number][] => (f.is === 'bill' && f.of?.includes(':') && named.some((of) => f.of === of || f.of!.startsWith(`${of}:`)) ? [[f.of, f.amount]] : [])));
  return bills.size && has >= [...bills.values()].reduce((n, x) => n + x, 0) ? undefined : `It is not enough: ${told(free)} until the next pay.`;
}

const BILL = String.raw`(?:cards?|bills?|dues?|emis?|statements?)`;
const LATER_ON = word('if', 'once', 'after', 'when', 'until', 'till', 'before', 'by', 'this', 'today', 'tomorrow', 'agar', 'jab', 'ke baad', 'se pehle', 'अगर', 'जब', 'के बाद', 'से पहले', 'जर');
/** "All your card bills are paid", "nothing is due", "koi bill baaki nahi hai". */
const ALL_PAID = new RegExp(String.raw`\b(?:all|both|every|your)\b[^.!?]{0,24}\b${BILL}\b[^.!?]{0,12}\b(?:is|are|have been|has been|got|were)\b(?: \w+)? (?:paid|cleared|settled)\b|\bno (?:card |unpaid |pending |open )?${BILL} (?:is |are |to pay |that (?:is|are) )?(?:due|pending|waiting|unpaid|left|open|to pay)\b|\bnothing is (?:due|owed)\b|\b(?:sab|sabhi|saare|sare) (?:card )?(?:ke )?bills? (?:bhar|chuk|paid|clear)\w*|\bkoi (?:card )?bill (?:baa?ki|pending|due) nah?in?\b|सभी (?:कार्ड )?(?:के )?बिल (?:भर|चुक)\S*|कोई (?:कार्ड )?बिल (?:बाकी|बाक़ी) नहीं`, 'i');
const LATE = /\b(?:late|overdue|past due)\b(?! fees?| payment)/i;
const NOT_KNOWN = /\b(?:(?:do|does|did|can|could)(?: not|n['’]t) (?:know|see|tell|find|check|have)|cannot (?:see|tell|know)|(?:is|are)(?: not|n['’]t) (?:known|clear|available|visible|shown)|(?:has|have)(?: not|n['’]t) (?:shared|told|sent|given|said)|unknown|pata nah?in?|nah?in? (?:pata|dikh\w*|bata\w*))\b|पता नहीं|नहीं (?:दिख|बता|पता)|माहीत नाही|दिसत नाही/i;
const PLACES: [RegExp, (p: Proof) => Fact | undefined][] = [
  [/\b(?:bank|account) balance\b|\bbalance\b|\bin (?:your|the) (?:bank|account)\b|\byour bank\b|बैंक|बैलेंस|बँक|शिल्लक/i, (p) => (p.unknown.some((u) => u.is.includes('bank')) ? undefined : p.facts.find((f) => familyOf(f.is) === 'bank' && !f.since))],
  [/\b(?:free|spare|extra) (?:money|cash)\b|\bwhat(?: is|['’]s) free\b/i, (p) => (p.unknown.some((u) => u.is.includes('free')) ? undefined : p.facts.find((f) => familyOf(f.is) === 'free' && !f.of))],
];
/** What is said to be paid, late or not known, against what is known. */
function denied(sentence: string, p: Proof): string | undefined {
  if (/\?\s*$/.test(sentence)) return undefined;
  const cards = (p.dues ?? []).filter((d) => d.of?.startsWith('cards:') && d.amount > 0);
  const [bill] = [...cards].sort((a, b) => b.amount - a.amount);
  const missed = cards.filter((d) => d.on < dayKey(p.now));
  if (bill && ALL_PAID.test(sentence) && !LATER_ON.test(sentence)) return `A card bill of ${rupees(bill.amount)} is still to be paid, by ${bill.on}.`;
  if (LATE.test(sentence) && new RegExp(`\\b${BILL}\\b`, 'i').test(sentence) && !LATER_ON.test(sentence.replace(/\b(?:this|by|today)\b/gi, ' '))) {
    const no = NOT.test(sentence) || /\b(?:none|nothing)\b/i.test(sentence);
    if (no && missed.length && !new RegExp(String.raw`\bother\b|\belse\b`, 'i').test(sentence)) return `A card bill of ${rupees(missed[0].amount)} was due on ${missed[0].on}, and no payment for it was seen.`;
    if (!no && !missed.length && /\b(?:is|are|was)\b[^.!?]{0,12}\b(?:late|overdue|past due)\b/i.test(sentence) && p.dues?.length && !p.unknown.some((u) => u.is.includes('bill'))) return 'No bill that was seen is late.';
  }
  if (!NOT_KNOWN.test(sentence) || /wallet|paytm|cash|other|else|friend|वॉलेट/i.test(sentence)) return undefined;
  for (const [about, known] of PLACES) { const f = about.test(sentence) ? known(p) : undefined; if (f) return `It is known: ${told(f)}.`; }
  return undefined;
}

const COUNT: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, ek: 1, do: 2, teen: 3, char: 4, chaar: 4, एक: 1, दो: 2, दोन: 2, तीन: 3, चार: 4 };
const TIMES = /(?<![\p{L}\p{M}\d.,])(\d+(?:\.\d+)?|one|two|three|four|five|six|ek|do|teen|chaa?r|एक|दो|दोन|तीन|चार)[\s-]*(months?|mah?in\p{L}*|महीन\S*|महिन\S*|weeks?|haft\p{L}*|हफ्त\S*|आठवड\S*|days?|din|दिन|दिवस)(?![\p{L}\p{M}])/giu;
const LASTS = word('lasts', 'last(?! (?:month|week|year|time|day|\\d))', 'lasting', 'run(?:s|ning)? out', 'covers?', 'carry you', 'enough', 'survive', 'chal(?:ega|enge|egi|ta|te|jaayega|jayega|jayenge)', 'chal \\p{L}+', 'tik\\p{L}*', 'nikal \\p{L}+', 'चल(?:ेगा|ेंगे|ेगी|ते|ता|तील|ेल)', 'चल \\S+', 'पुर(?:तील|ेल|ेसे|तात)', 'टिक\\S*', 'भाग\\S*', 'निकल \\S+');
const unit = (x: string) => (/^(?:mo|ma|म)/iu.test(x) ? 'month' : /^(?:w|haf|हफ|आठ)/iu.test(x) ? 'week' : 'day');
const timesIn = (text: string) => [...bare(text).matchAll(TIMES)].map((m) => ({ said: m[0], key: `${COUNT[m[1]] ?? Number(m[1])} ${unit(m[2])}` }));
/** How long money lasts is a sum of its own, so a result has to give it. */
function lasting(sentence: string, results: string): string | undefined {
  if (!LASTS.test(sentence)) return undefined;
  const known = new Set(timesIn(results).map((x) => x.key));
  const off = timesIn(sentence).filter((x) => !known.has(x.key));
  return off.length ? `No result says that money lasts ${off.map((x) => x.said).join(' ')}. Say how long only as a result says it, or leave it out.` : undefined;
}

const BUILDS = word('build\\w*', 'reach\\w*', 'save up', 'get there', 'takes?(?: you)?', 'fund', 'goal', 'ban(?:ane|ega|egi|enge)', 'jod\\w*', 'lag(?:enge|ega|te)', 'बन(?:ाने|ेगा)', 'जोड\\S*', 'लग(?:ेंगे|ेगा|ते)', 'लाग\\S*', 'साठ\\S*');
/** How long the bank lasts, told as the time it takes to save something. */
function otherTime(sentence: string, results: string): string | undefined {
  const [, line] = /How long the bank lasts without pay: about ([^,.]+)/i.exec(results) ?? [];
  if (!line || LASTS.test(sentence) || !BUILDS.test(sentence)) return undefined;
  const said = new Set(timesIn(sentence).map((x) => x.key));
  return timesIn(line).every((x) => said.has(x.key)) ? `${line} is how long the bank lasts without pay, and not what you said. No result says how long that takes.` : undefined;
}

const PAID_OUT = word('after (?:\\p{L}+ ){0,4}(?:bills?|budgets?|payments?|everything|dues?)', '(?:sab|sabhi|bills?|budgets?) (?:\\p{L}+ ){0,3}ke baad', '(?:sab|सब|सारा) ?(?:kuch |कुछ )?(?:de ?(?:ke|kar)|दे ?(?:के|कर))', '(?:सब|सभी|बिल|बजट|खर्चों) (?:\\S+ ){0,3}के बाद', '(?:खर्चों|kharcho\\w*) (?:के|ke) (?:बाद|baad)', '(?:सगळ\\S*|सर्व|बिल\\S*|बजेट\\S*) (?:\\S+ ){0,3}(?:झाल्यावर|नंतर|दिल्यावर)');
const REMAINS = word('left', 'remain\\w*', 'there', 'taken out', 'bach\\w*', 'hain?', 'है', 'हैं', 'बच\\S*', 'उर\\S*', 'आहे', 'आहेत');
const POINTS = /^\W*(?:that|this|it|yeh?|woh?|यह|ये|वह|हे|ते)(?![\p{L}\p{M}])/iu;
/** Nothing is taken out of the bank yet, and a budget's rest is its limit less what was spent. `before` is what the last sentence with an amount told. */
function takenOut(sentence: string, facts: Fact[], before: Fact[]): string | undefined {
  if (!PAID_OUT.test(sentence) || !REMAINS.test(sentence) || /\?\s*$/.test(sentence)) return undefined;
  const of = facts.length ? facts : POINTS.test(sentence) ? before : [];
  if (of.length && of.every((f) => f.is === 'bank')) return `${told(of[0])} before any bill is paid or anything is set aside. Never say that it is what stays after them.`;
  return of.length && of.every((f) => f.is === 'left') && !/\bbudgets?\b|बजट|बजेट|खर्च|kharch/iu.test(PAID_OUT.exec(sentence)![0]) ? `${told(of[0])}: the limit less what was spent. No bill is taken out of it.` : undefined;
}

const HOLDS = word('includ(?:es|ing)', 'counting', 'made up of', 'jisme', 'milakar', 'जिसमें', 'मिलाकर', 'समेत', 'सहित', 'धरून');
/** A usual month is everyday spending and the regular payments. What the bank has and a bill for things already bought are no part of it. */
function monthHolds(sentence: string, facts: Fact[], before: Fact[]): string | undefined {
  if (!HOLDS.test(sentence)) return undefined;
  const month = [...facts, ...(POINTS.test(sentence) ? before : [])].find((f) => f.is === 'usual' && (!f.of || ['usual month', EVERYDAY].includes(f.of)));
  const other = month && facts.find((f) => ['bank', 'free', 'overdrawn'].includes(f.is) || (['bill', 'owed', 'minimum'].includes(f.is) && !!f.of?.startsWith('cards')));
  return other && `${told(other)}, and no part of the ${rupees(month!.amount)} a usual month takes.`;
}

const ADDED = word('together', 'combined', 'plus', 'milakar', 'milake', 'मिलाकर', 'मिळून');
const BESIDES = word('besides(?: that| this)?', 'in addition', 'on top of that', 'iske alawa', 'iske alava', 'इसके अलावा', 'याशिवाय', 'त्याशिवाय');
const OF_THAT = /^\s*of (?:that|it|this|which)(?![\p{L}\p{M}])/iu;
/** What is free lies in the bank already, and the bills are out of it. `before` is what the last sentence with an amount told. */
function twice(sentence: string, facts: Fact[], before: Fact[], p: Proof): string | undefined {
  const [bank, free] = [[...facts, ...(BESIDES.test(sentence) ? before : [])].find((f) => f.is === 'bank'), facts.find((f) => f.is === 'free')];
  const part = free && claimsIn(sentence, p.names, p.now).find((c) => OF_THAT.test(sentence.slice(c.said.end)) && facts.some((f) => f.amount === c.said.value && ['bill', 'owed', 'need', 'minimum'].includes(f.is)));
  if (part) return `${rupees(part.said.value)} is taken out of the ${rupees(free.amount)} already, so none of it has to come off again.`;
  if (!ADDED.test(sentence) && !BESIDES.test(sentence)) return undefined;
  return bank && free ? `${rupees(free.amount)} is a part of the ${rupees(bank.amount)} in the bank, so the two are never added.` : undefined;
}

const NO_MISTAKE = /\b(?:not|never|no|n't|nahi|nahin) (?:a |an |my |any )?(?:mistake|wrong|incorrect|error|galat)|\b(?:galat|गलत|चुकीच\S*) (?:nahi|nahin|नहीं|नाही|नव्हत\S*)/iu;
const MISTAKEN = /\b(?:was|were) (?:a |an |my )?(?:mistakes?|wrong|incorrect|error)\b|\b(?:my mistake|mistake on my part|i (?:had|got) (?:that|it|this) wrong|i was wrong)\b|\bgalat (?:tha|thi|the|bataya|batayi|bataye|bola)\b|\bmeri galti\b|गलत (?:था|थी|थे|बताया|बताई|बताए)|मेरी गलती|माझी चूक|चुकीच\S* (?:होत\S*|सांगितल\S*)/iu;
/** Asked twice, a model gives in and takes a right figure back. */
const takenBack = (sentence: string, p: Proof) => (p.steady && MISTAKEN.test(sentence) && !NO_MISTAKE.test(sentence) ? 'What you said earlier still holds, so never call it a mistake.' : undefined);

/** `results` is what the tools said, with their own words, and `price` what the thing they ask about costs. */
export function claimed(say: string, p: Proof, results: string, factsOf: (sentence: string) => Fact[], price?: number): string[] {
  let [before, last]: [Fact[], string] = [[], ''];
  return bare(say).split(ENDS).flatMap((x) => {
    const facts = factsOf(x);
    const all = [denied(x, p), enough(x, p, facts, before, price), takenBack(x, p), lasting(x, results), otherTime(x, results), takenOut(x, facts, before), monthHolds(x, facts, before), twice(x, facts, before, p), ...stated(x, last, before, results, factsOf, p), ...compared(x, last, before, results, factsOf, p)];
    if (facts.length) before = facts;
    last = x;
    return all;
  }).filter((x) => x !== undefined);
}
