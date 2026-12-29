import { rupees } from '../../core/format.ts';
import { claimsIn, bare } from './reader.ts';
import { familyOf, told, type Fact } from './meaning.ts';
import { isKnown } from './numbers.ts';
import type { Proof } from './proof.ts';

/** What a sentence claims of money without an amount that would show it: that it is enough, how long it lasts, and what is added up. */

const word = (...all: string[]) => new RegExp(String.raw`(?<![\p{L}\p{M}])(?:${all.join('|')})(?![\p{L}\p{M}])`, 'iu');
const ENDS = /(?<=[.!?।])\s+|\n+/;
/** "Kaafi zyada" is "a lot more", so it only counts before a verb or at the end. */
const ENOUGH = word('enough', 'sufficient', 'covers? (?:it|that|this|all|both|everything|the \\p{L}+|your \\p{L}+)', '(?:kaafi|kafi|काफी|पर्याप्त|paryapt)(?= (?:hai|hain|hoga|honge|nahi|nahin|rahenge|है|हैं|होगा|होंगे|नहीं|आहे|आहेत|नाही)|\\W*$)', 'पुरेस\\S*', 'पुरतील');
const NOT = word('not', 'no', "n't", "isn't", "won't", "doesn't", "don't", 'nahi', 'nahin', 'नहीं', 'नाही', 'नाहीत');
const MONEY = word('bank', 'money', 'balance', 'account', 'paise', 'paisa', 'बैंक', 'पैसे', 'पैसा', 'बँकेत', 'बँक', 'free', 'you have');
const HAVE = new Set(['bank', 'free', 'left', 'saved']);
function enough(sentence: string, p: Proof): string | undefined {
  if (!ENOUGH.test(sentence) || /\?\s*$/.test(sentence)) return undefined;
  const bank = p.facts.find((f) => familyOf(f.is) === 'bank');
  const free = p.facts.find((f) => familyOf(f.is) === 'free' && !f.of);
  if (!bank) return undefined;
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
  return !no && free?.is === 'short' ? `It is not enough: ${told(free)} until the next pay.` : undefined;
}

const COUNT: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, ek: 1, do: 2, teen: 3, char: 4, chaar: 4, एक: 1, दो: 2, दोन: 2, तीन: 3, चार: 4 };
const TIMES = /(?<![\p{L}\p{M}\d.,])(\d+(?:\.\d+)?|one|two|three|four|five|six|ek|do|teen|chaa?r|एक|दो|दोन|तीन|चार)[\s-]*(months?|mah?in\p{L}*|महीन\S*|महिन\S*|weeks?|haft\p{L}*|हफ्त\S*|आठवड\S*|days?|din|दिन|दिवस)(?![\p{L}\p{M}])/giu;
const LASTS = word('lasts?', 'lasting', 'run(?:s|ning)? out', 'covers?', 'carry you', 'enough', 'survive', 'chal(?:ega|enge|egi|ta|te|jaayega|jayega|jayenge)', 'chal \\p{L}+', 'tik\\p{L}*', 'nikal \\p{L}+', 'चल(?:ेगा|ेंगे|ेगी|ते|ता|तील|ेल)', 'चल \\S+', 'पुर(?:तील|ेल|ेसे|तात)', 'टिक\\S*', 'भाग\\S*', 'निकल \\S+');
const unit = (x: string) => (/^(?:mo|ma|म)/iu.test(x) ? 'month' : /^(?:w|haf|हफ|आठ)/iu.test(x) ? 'week' : 'day');
const timesIn = (text: string) => [...bare(text).matchAll(TIMES)].map((m) => ({ said: m[0], key: `${COUNT[m[1]] ?? Number(m[1])} ${unit(m[2])}` }));
/** How long money lasts is a sum of its own, so a result has to give it. */
function lasting(sentence: string, results: string): string | undefined {
  if (!LASTS.test(sentence)) return undefined;
  const known = new Set(timesIn(results).map((x) => x.key));
  const off = timesIn(sentence).filter((x) => !known.has(x.key));
  return off.length ? `No result says that money lasts ${off.map((x) => x.said).join(' ')}. Say how long only as a result says it, or leave it out.` : undefined;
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

/** `results` is what the tools said, with their own words. */
export function claimed(say: string, p: Proof, results: string, factsOf: (sentence: string) => Fact[]): string[] {
  let before: Fact[] = [];
  return bare(say).split(ENDS).flatMap((x) => { const facts = factsOf(x); const all = [enough(x, p), takenBack(x, p), lasting(x, results), twice(x, facts, before, p)]; if (facts.length) before = facts; return all; }).filter((x) => x !== undefined);
}
