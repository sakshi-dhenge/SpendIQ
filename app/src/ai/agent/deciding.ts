import type { AskRoute } from '../../core/ask.ts';
import { dayKey } from '../../core/money.ts';
import type { Screen } from '../../core/screen.ts';
import { leftIt, saysNo, saysPaid } from '../../services/paid.ts';
import { guessCategory, itemIn, saidPrices } from '../../services/parse.ts';
import type { CategoryHint } from '../../services/types.ts';
import type { Card } from './types.ts';
import { ASKS, isLimit } from './payments.ts';

/**
 * A purchase they are still thinking about: "chalo, 250 wali", "what if I wait till salary?", "ok, bought it". Until they say it was
 * bought, a new price changes the question and is never money spent.
 */
type Plan = Extract<AskRoute, { kind: 'plan' }>;
type Log = Extract<AskRoute, { kind: 'log' }>;
export const planOn = (last: Screen | undefined): Plan | undefined => last?.looks.flatMap((x) => (x.as === 'route' && x.route.kind === 'plan' ? [x.route] : []))[0];

const short = (heard: string, most: number) => heard.trim().split(/\s+/).length <= most;
/** Words that go on from the last price. Without one, another thing with a price is another payment: "chai 20". */
const GOES_ON = /\b(?:actually|no|nah|instead|rather|make (?:it|that)|what (?:if|about)|how about|chalo|achh?a|theek|thik|phir|wal[aei]|only|sirf|bas|cheaper|smaller|bigger|then|toh?|with|plus|for|at|is|ok(?:ay)?|fine|one|it['’]?s|if|agar)\b|वाल|चलो|फिर|सिर्फ|अगर|तो(?![\p{L}\p{M}])|(?:त्या)?पेक्षा|फक्त|मग|जर/iu;
const ELSEWHERE = /\b(?:sav(?:e|ing)|goal|goa|budget|limit|remind|move|shift|add|log|note|jod\w*|likh\w*|spent|split|left|baa?ki|total|above|over|payments?)\b|बचा|लक्ष्य|बजट|बजेट|जोड़|जोड|याद|आठवण|खर्च/i;
/** The same purchase at another price. */
export function newPrice(heard: string, last: Screen | undefined, cats: CategoryHint[]): Plan | undefined {
  const plan = planOn(last);
  if (!plan || !short(heard, 9) || saysPaid(heard) || leftIt(heard) || isLimit(heard) || ELSEWHERE.test(heard)) return undefined;
  // "The 400 one" is 400, and not 401.
  const [amount, more] = saidPrices(heard.replace(/(\d)\s+(?:ones?|wal[aei]|vala)\b/gi, '$1'));
  if (!amount || more) return undefined;
  const [budget, item] = [guessCategory(heard, cats), itemIn(heard.replace(new RegExp(GOES_ON, 'giu'), ' '), cats)];
  const other = item && item.toLowerCase() !== plan.item?.toLowerCase();
  if ((other || (budget && plan.categoryId && budget !== plan.categoryId)) && !GOES_ON.test(heard)) return undefined;
  return { ...plan, amount, ...(other && !/\b(?:with|plus)\b/i.test(heard) && { item }), ...(budget && { categoryId: budget }) };
}

const LATER = /\b(?:wait|next month|agl[ae] mahin\w*|pudh\w+ mahin\w*)\b|\b(?:after|till|until) (?:my |the |next )*(?:salary|pay ?day|pay|month)\b|\bsalary (?:ke baad|tak|aane)\b|\bpagar\w* (?:nantar|zal\w*|jhal\w*)\b|अगले महीने|(?:सैलरी|तनख़?्वाह) (?:के बाद|तक|आने)|पुढ(?:च्या|ल्या) महिन्|पगार(?:ा)?(?:नंतर| झाल्यावर| होईपर्यंत)/i;
/** The same purchase, once the budgets begin again. */
export function nextMonthInstead(heard: string, last: Screen | undefined, now: Date): Plan | undefined {
  const plan = planOn(last);
  return plan && short(heard, 10) && LATER.test(heard) && !saidPrices(heard).length ? { ...plan, on: dayKey(new Date(now.getFullYear(), now.getMonth() + 1, 1)) } : undefined;
}

const BOUGHT = /\b(?:bought|got|ordered|purchased|booked|took) (?:it|that|them|this|one)\b|^\s*(?:(?:ok(?:ay)?|yes|yeah|haa?n|done|achh?a|theek hai)[\s,.!]+)*(?:i )?(?:just )?(?:bought|ordered|purchased|booked)\s*[.!]?\s*$|\b(?:le|kharid|mangwa|manga|order kar|book kar) (?:liy[aei]|li|diy[aei]|di)\b|(?:ले|खरीद|ख़रीद|मँगवा|मंगवा|मँगा|मंगा|ऑर्डर कर|बुक कर) (?:लिय|लिए|ली|दिय|दी)|(?:घेतल|मागवल)(?:ा|ी|े|ं)/iu;
/** "Ok, bought it": now it is money spent, at the price they were asking about. */
export function boughtIt(heard: string, last: Screen | undefined): Log | undefined {
  const plan = planOn(last);
  if (!plan || !short(heard, 7) || !BOUGHT.test(heard) || saidPrices(heard).length || saysNo(heard) || leftIt(heard) || ASKS.test(heard)) return undefined;
  return { kind: 'log', amount: plan.amount, ...(plan.categoryId && { categoryId: plan.categoryId }), ...(plan.item && { item: plan.item.replace(/^\p{Ll}/u, (c) => c.toUpperCase()) }) };
}

const GOES_AHEAD = /\b(?:i|we)(?:['’]ll| will|['’]m going to| am going to) (?:just )?(?:buy|get|take|order|book)\b|\blet me (?:buy|get|take|order|book)\b|^\s*(?:(?:ok(?:ay)?|yes|yeah|fine|cool|great|haa?n|achh?a|theek hai|thik hai|chalo)[\s,.!]+)*(?:buy|order|get|take|book) (?:it|this|that|one)\b|\b(?:le|kharid|mangwa|manga|order kar|book kar) (?:let[aei]|lung[ai]|leng[ea]|raha|rahi|rahe)\b|\b(?:lung[ai]|kharidung[ai])\b|(?:ले|खरीद|ख़रीद|मँगवा|मंगवा|ऑर्डर कर) (?:ले(?:ता|ती|ते)|लूँग|लूंग|रह[ाीे])|लूँग[ाी]|लूंग[ाी]|(?:घेतो|घेते|घेईन|घेऊन टाक)/iu;
/** "Ok, I'll buy it": nothing is paid yet, so it only waits to hear that it was. */
export const goesAhead = (heard: string, last: Screen | undefined): boolean => !!planOn(last) && GOES_AHEAD.test(heard) && short(heard, 8) && !saidPrices(heard).length && !ASKS.test(heard) && !/[?？]|\b(?:kya|if|later|next)\b|क्या|का$/i.test(heard) && !saysNo(heard) && !leftIt(heard);

/** "Skip it", "nahi lena": they decided against it, which is what keeps the money. */
const DROPS = /\bskip(?:ping)? (?:it|this|that)\b|\bi(?:['’]ll| will) skip\b|^\s*skip\s*[.!]?\s*$|\b(?:wo|will )n['’]?(?:o)?t (?:buy|get|order|take)\b|\bnot (?:buying|getting|ordering|taking)\b|\bdon['’]?t (?:want|need|buy|order|get) (?:it|this|that|one)\b|\b(?:nahi|nahin) (?:len[aei]|lunga|lungi|le rah[aei]|chahiye|kharidn[aei]|kharidunga|kharidungi|mangwan[aei])\b|^\s*(?:(?:ok(?:ay)?|theek hai|achh?a|chalo)[\s,]+)*(?:chh?od(?:o|iye| do| dete hain?)?|reh?ne do|jaa?ne do|leave it|nako|raahu de)\s*[.!]?\s*$|\bnako (?:gheu|ghyayla)\b|\bnahi (?:ghet|ghenar)\b|नहीं (?:लेना|लेनी|लूँग|लूंग|चाहिए|ख़?रीदन|मँगवान|मंगवान)|(?:छोड़|छोड़) (?:दो|दीजिए|देते)|रहने (?:दो|दीजिए)|जाने दो|नको घेऊ|नाही (?:घेत|घेणार)|^\s*(?:नको|राहू दे|जाऊ दे)[.!।\s]*$/iu;
/** The same words with nothing to count: there was no purchase, or never the money for it. */
export const letsGo = (heard: string) => DROPS.test(heard) && short(heard, 8) && !/[?？]/.test(heard) && !saidPrices(heard).length;
export function droppedIt(heard: string, last: Screen | undefined, cards: Card[] = []): { amount: number; budget: string; item?: string } | undefined {
  const plan = planOn(last);
  if (!plan?.categoryId || !short(heard, 8) || !DROPS.test(heard) || /[?？]/.test(heard) || saidPrices(heard).length) return undefined;
  // What they could never have paid for isn't money kept.
  if (cards.some((c) => c.is === 'answer' && (c.a.plan?.verdict === 'never' || c.a.plan?.verdict === 'first'))) return undefined;
  return { amount: plan.amount, budget: plan.categoryId, ...(plan.item && { item: plan.item }) };
}

/** "Not on EMI, cash" and a bare "why?" change nothing about the purchase, so its answer stays. */
const IN_FULL = /\b(?:cash|upi|full payment|one go|ek saath)\b|कैश|कॅश|नकद|रोख|एक साथ/i;
const JUST_WHY = /^\s*(?:but |par |lekin )?(?:why(?: not)?|kyu|kyun|kyon|kyu nahi|kyun nahi|क्यों|क्यूँ|का)\s*[?？]*\s*$/i;
const SHOULD_I = /^\s*(?:so |then |ok(?:ay)? )*(?:should|can|shall|may|must|do) (?:i|we) (?:really )?(?:buy|get|take|order|book)(?: (?:it|this|that|one))?\s*(?:then|now|or not)?\s*[?]*\s*$|^\s*(?:to |toh |phir |kya )*(?:main |mai )?(?:le|kharid)? ?(?:lu|loon|lun|leni chahiye|lena chahiye)(?: (?:kya|ya nahi|na))?\s*[?]*\s*$|^\s*(?:तो |फिर |क्या )*(?:मैं )?(?:ले|ख़?रीद)? ?(?:लूँ|लूं|लेना चाहिए)(?: क्या)?\s*[?？]*\s*$|^\s*(?:मग |मी )*घेऊ(?: का)?\s*[?？]*\s*$/iu;
export const samePlan = (heard: string, last: Screen | undefined): Plan | undefined => (((IN_FULL.test(heard) && short(heard, 6)) || JUST_WHY.test(heard) || SHOULD_I.test(heard)) && !saidPrices(heard).length && (!EMI.test(heard) || saysNo(heard)) ? planOn(last) : undefined);

const EMI = /\bemis?\b|\binstal?lments?\b|ईएमआई|ईएमआय|किस्त|किश्त/i;
/** "And on EMI?" while deciding: the same purchase, with its price as a year of months. */
export function onEmi(heard: string, last: Screen | undefined): string | undefined {
  const plan = planOn(last);
  return plan && EMI.test(heard) && short(heard, 9) && !saidPrices(heard).length && !saysNo(heard) && !/\b(?:what is|kya hota|mean\w*|matlab)\b/i.test(heard) ? `can i take this for ${plan.amount} on emi` : undefined;
}
