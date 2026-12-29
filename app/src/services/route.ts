import type { AskRoute } from '../core/ask.ts';
import { dayKey } from '../core/money.ts';
import { isShopping, offlineJob } from '../core/shopJob.ts';
import { looseKind } from '../core/things.ts';
import { dayIn, digits, pastIn, spelled, wordsOf } from '../core/when.ts';
import { askedFor, asksSpent, GOAL, LEFT } from './asked.ts';
import { paidIn, saysNo, saysPaid, setsAside } from './paid.ts';
import { thresholdIn, guessCategory, itemIn, readAmount } from './parse.ts';
import type { CategoryHint } from './types.ts';

const CAN_I = /\bafford\b|\bcan (i|we) (buy|get|order|spend|have|do)\b|\b(le|kha|kharid|kar|ja|mangwa) sak|\bparvad|\b(?:should|shall) (?:i|we) (?:buy|get|order|book|go|have|take|spend|pay)\b|\bis ₹?\d[\d,]*k? (?:too much|too high|ok(?:ay)?|fine|reasonable|alright) for\b|\bis it (?:ok(?:ay)?|fine|alright|wise|smart) (?:to|if i)\b|\b(?:thinking (?:of|about)|planning to|want to|wanna|going to) (?:buy|get|order|book)\w*|\b(?:jau|jaau?n|karu|karoon|kharidu|khareedu|kharidun|mangau|mangaun|mangwau|mangwaun|lu|lun|loon|le ?lu|lelu)\b(?:.*\bkya\b|\s*$)|\blen[aei] (?:hai|h|chahiye|chahta|chahti)\b|\bghyaych\w*|\bgheu\b|लेन[ाेी] (?:है|चाह)|(?:लूँ|लूं|जाऊँ|जाऊं|खरीदूँ|खरीदूं|मँगाऊँ|मंगाऊं) क्या|घ्यायच|ले सक|खा सक|खरीद सक|कर सक|जा सक|(?:मँगवा|मंगवा|मँगा|मंगा) सक|परवड|मागवू शक|घेऊ शक|खाऊ शक|करू शक|जाऊ शक/;
const SPENT = /\bspent\b|\bdid (i|we)\b|\bhave i\b|\blast (week|month|night|\d)|\bpast\b|kharch (kiya|hua|ho gaya)|pichh?l|खर्च (किया|हुआ|हो गया|केला|झाला)|पिछल|मागच्या|गेल्या/;
const MOVE = /\b(move|shift|transfer)\b|\b(daal|dal|daalo|dalo)\b|डाल|हलव|टाक|वळव|\bhalav|\btaak/;
const QUIET = /\bstop (telling|reminding|asking|nagging|bothering)\b|\b(don['’]?t|do not) (tell|remind|ask|bother|nag)\b|\bno more (about|nudges|reminders)\b|\bmat (batao|bolo|bata|bol|yaad)\b|मत (बता|बोल|याद)|नको (सांगू|बोलू)|(सांगू|बोलू) नको/;
/** "Don't stop telling me about food" asks for nothing to change. */
const DONT_STOP = /\b(don['’]?t|do not|never) stop\b/;
const SPENDING = /\bspen[dt]|\bpaid\b|\bhow much\b|\bleft\b|kharch|\bkitn|\bbach|\bkiti\b|खर्च|कितन|किती|बच|उर/;
const CANCEL = /\bcancel\b|\bunsubscribe\b|\bband kar|रद्द|बंद कर/;
/** What is left of "cancel my gym membership" without these is the name of the charge. */
const AROUND_NAME = /^(cancel|unsubscribe|from|i|want|to|please|my|the|a|subscription|plan|membership|autopay|band|kar\w*|do|de|dena|hai|ko|ka|ki|mer[aie]|रद्द|बंद|कर.*|दो|दें|दीजिए|है|आहे|को|का|की|मेर[ाीे]|माझ.*|प्लान|सब्सक्रिप्शन|द्या)$/;
/** "Where did my money go?", "paisa kahan gaya". */
const WHERE = /\bwhere\b.*\b(money|salary|it all|spend|spent)\b|\b(pais[ae]|salary|kharch)\b.*\bkaha?n?\b|(पैस|सैलरी|पगार|खर्च).*(कहाँ|कहां|कुठे)/;
const WHY = /\bwhy\b|\bkyu|\bkyo|क्यों|क्यूँ/;
const AT_MOST = /\b(under|below|within|upto|up to|less than|andar|kam)\b|अंदर|से कम|पेक्षा कमी|पर्यंत|च्या आत/;
const DID = /what (did|have) you (do|done)|\b(tumne|aapne) kya kiya|क्या[- ]?क्या किया|(तुमने|आपने) क्या किया|काय(काय)? केलं/;

/** "What do you know about me?", "mere baare mein kya yaad hai?" */
const ABOUT_ME = /\bwhat (do|did|have|all do) you (know|remember|learn\w*|notice\w*)( so far)? (about|of) me\b|\bmer[ei] ba+re? (mein|me|main)\b.*\b(yaad|pata|jaan\w*|maa?loom|sikha)\b|\b(yaad|pata|jaan\w*|maa?loom)\b.*\bmer[ei] ba+re? (mein|me|main)\b|मेरे बारे (में|मे).*(याद|पता|जान|मालूम|सीखा)|(याद|पता|जान|मालूम).*मेरे बारे (में|मे)|\bmajh?ya ?ba+dd?al\b.*\b(ma+hit\w*|ma+hiti|lakshat|kalal\w*)\b|माझ्या ?(बद्दल|विषयी).*(माहि|माही|लक्षात|कळल|कळलं)/;

/** What it would cost, with the day left out so that "on the 28th" isn't read as a price. */
const priceIn = (text: string) => readAmount(dayIn(text, new Date()).rest);

/** "Move 500 from shopping to food", "shopping se 500 khane mein daalo". */
function moveIn(text: string, cats: CategoryHint[]): AskRoute | undefined {
  const words = text.toLowerCase().split(/[^\p{L}\p{M}\d]+/u).filter(Boolean);
  const named = words.flatMap((w, i) => { const id = guessCategory(w, cats); return id ? [{ id, i }] : []; });
  const [one, two] = named.filter((x, i) => named.findIndex((y) => y.id === x.id) === i);
  const amount = readAmount(text);
  if (!amount || !one || !two) return undefined;
  // "To food from shopping" and "खाने में शॉपिंग से" say the lender second.
  const lends = (i: number) => /^(se|से|madhun)$/.test(words[i + 1] ?? '') || /(मधून|तून)$/.test(words[i]);
  const swap = words.lastIndexOf('from', two.i) > one.i || (lends(two.i) && !lends(one.i));
  return { kind: 'move', amount, from: swap ? two.id : one.id, to: swap ? one.id : two.id };
}

/** One question, worked out without a model. */
export function routeQuestion(text: string, cats: CategoryHint[]): AskRoute {
  const t = text.toLowerCase();
  const categoryId = guessCategory(t, cats);
  if (DID.test(t)) return { kind: 'did' };
  if (ABOUT_ME.test(t)) return { kind: 'about' };
  if (DONT_STOP.test(t)) return { kind: 'unknown' };
  if (QUIET.test(t)) return categoryId ? { kind: 'quiet', about: categoryId } : GOAL.test(t) ? { kind: 'quiet', about: 'goal' } : { kind: 'unknown' };
  // Only a repeat charge can be cancelled, and its page is where that starts. "Cancel dinner" is something else.
  if (CANCEL.test(t)) {
    if (categoryId || saysNo(text)) return { kind: 'unknown' };
    const name = t.split(/[^\p{L}\p{M}\d]+/u).filter((w) => w && !AROUND_NAME.test(w)).join(' ');
    return { kind: 'next_debit', ...(name && { name }) };
  }
  if (MOVE.test(t) && moveIn(text, cats) && saysNo(text)) return { kind: 'unknown' };
  if (MOVE.test(t)) { const move = moveIn(text, cats); if (move) return move; }
  if (/most|highest|sabse|zyada|सबसे|ज़्यादा|जास्त/.test(t) || WHERE.test(t)) return { kind: 'top_category' };
  // An amount they spent that isn't one payment, such as a whole month's.
  if (SPENT.test(t) && /\bspent\b|kharch|खर्च/.test(t) && priceIn(text)) return { kind: 'unknown' };
  if (categoryId && WHY.test(t)) return { kind: 'spent', period: 'this_month', categoryId };
  if (SPENT.test(t) && (categoryId || SPENDING.test(t))) return { kind: 'spent', period: pastIn(text, new Date()).period ?? 'this_month', ...(categoryId && { categoryId }) };
  // A price for something they haven't bought yet, however they put it: "1200 ka dinner chalega?"
  const amount = priceIn(text);
  // "Auto ke 60 nahi diye" has a price and nothing to plan.
  if (amount && !text.includes('?') && !CAN_I.test(t) && saysPaid(text) && !setsAside(text)) return { kind: 'unknown' };
  // "Can I afford the Goa trip for 15000?" is what they are saving for.
  if (amount && !categoryId && /\bgoa\b|गोव/i.test(t) && GOAL.test(t) && CAN_I.test(t) && !setsAside(text)) return { kind: 'goal' };
  if (amount && (categoryId || CAN_I.test(t) || setsAside(text))) {
    const item = itemIn(text, cats);
    return { kind: 'plan', amount, ...(categoryId && { categoryId }), ...(item && { item }) };
  }
  if (GOAL.test(t)) return { kind: 'goal' };
  if (/\bleaves?\b(?! (?:it|that|them|this|out|as|alone)\b)|debit|autopay|mandate|subscription|renew|due next|katega|कटेगा|कटने|कापले/.test(t)) return { kind: 'next_debit' };
  if (categoryId) return { kind: 'category_left', categoryId };
  return /today|aaj|आज/.test(t) && SPENDING.test(t) ? { kind: 'today' } : { kind: 'unknown' };
}

/** "Should I get pizza?" is about what is left for food, and nobody compares its price. */
const EVERYDAY = /^(?:food|groceries|travel)$/;
/** "Can I afford shoes for 3,000?" is about their own money, though it names something to buy. */
const asked = (text: string, cats: CategoryHint[]): AskRoute =>
  !(priceIn(text) && (CAN_I.test(text.toLowerCase()) || (dayIn(text, new Date()).on && !AT_MOST.test(text.toLowerCase())))) && isShopping(text) && !(/\b(?:should|shall) (?:i|we)\b/i.test(text) && EVERYDAY.test(guessCategory(text, cats) ?? '')) ? { kind: 'shop' } : routeQuestion(text, cats);

const PAYMENTS = /\b(payments?|transactions?|orders|spends|kharch\w*)\b|पेमेंट|व्यवहार|खर्च/;
/** "Payments above 500" has an amount that nobody paid and nobody plans to. */
function isLimit(text: string): boolean {
  const { above, below, text: rest } = thresholdIn(wordsOf(text).join(' '));
  return !!(above || below) && !readAmount(rest) && (PAYMENTS.test(rest) || asksSpent(rest)) && !saysPaid(text) && !CAN_I.test(text.toLowerCase());
}

/** "Chai 20" is small and paid already. "Biryani, paanch sau" is what people say before they pay, over a food app and here. */
const isThinking = (r: Extract<AskRoute, { kind: 'log' }>) => r.amount >= 200 && !r.yesterday && (r.categoryId === 'food' || r.categoryId === 'shopping');

/** What they already paid for comes first, so "bread and milk 90" isn't taken for a shopping list. A thing no budget knows may be one: "iPhone 15". */
function one(text: string, cats: CategoryHint[], now: Date): AskRoute {
  if (MOVE.test(text.toLowerCase()) && moveIn(text, cats)) return asked(text, cats);
  // "Tell me when it is under 2,000" has a price, and in Marathi even a word for "paid".
  if (offlineJob(text).kind === 'watch_price') return { kind: 'shop' };
  const limit = isLimit(text);
  const said = limit ? undefined : paidIn(text, cats, now);
  // "200 to Rahul for lunch" has somebody who got it.
  const paid = said && !saysPaid(text) && isThinking(said) && !/\bto \p{L}{3,} for\b/iu.test(text) ? undefined : said;
  return paid && (paid.categoryId || saysPaid(text) || !isShopping(text)) ? paid : limit ? { kind: 'unknown' } : asked(text, cats);
}

/** What would change something although they said no to it. The server asks this about a model's answer too. */
export const refused = (r: AskRoute, heard: string) => ((r.kind === 'log' || r.kind === 'move') && saysNo(heard)) || (r.kind === 'quiet' && DONT_STOP.test(heard.toLowerCase()));

const ASKS = /\b(how|when|where|which|what)\b|\b(kitn|kab|kiti|kaha)|कितन|कब|किती|कधी|कहा|कुठे/;
export const MAX_ASKS = 3;
/** Everything asked in one go, worked out without a model. Used by the mock and when there is no connection. */
export function routesOffline(heard: string, cats: CategoryHint[], now = new Date()): AskRoute[] {
  const text = digits(heard);
  const whole = one(text, cats, now);
  if (whole.kind === 'log' || whole.kind === 'shop' || whole.kind === 'move' || whole.kind === 'quiet' || whole.kind === 'did' || whole.kind === 'about') return [whole];
  const said = text.split(/[?।;.](?=\s|$)|,\s|\s(?:and|aur|और|आणि)\s/i).map((x) => x.trim()).filter(Boolean);
  const parts = said.map((x) => one(x, cats, now));
  // "How much on Uber and Ola?" is one question about two places.
  if (whole.kind === 'spent' && said.filter((x) => ASKS.test(x.toLowerCase())).length < 2 && parts.every((r) => ['spent', 'category_left', 'unknown'].includes(r.kind))) return [whole];
  const asks = parts.filter((r, i) => r.kind !== 'unknown' && parts.findIndex((x) => JSON.stringify(x) === JSON.stringify(r)) === i);
  // A plan says what happens to the goal and to its own budget, so those are not separate questions.
  // "Auto ke 60 diye, aur khane mein kitna bacha hai?" is a payment and a question, though all of it together reads like a plan.
  const told = parts.length > 1 && whole.kind === 'plan' && said.some((x, i) => saysPaid(x) && parts[i].kind === 'log' && (parts[i] as { amount: number }).amount === whole.amount);
  const plan = [...(told ? [] : [whole]), ...asks].find((r) => r.kind === 'plan');
  // Cut out of its sentence, a plan can sound like something paid. It has the plan's own amount.
  if (plan) return [plan.kind === whole.kind ? whole : plan, ...asks.filter((r) => r.kind === 'next_debit' || r.kind === 'move' || (r.kind === 'log' && r.amount !== (plan as { amount: number }).amount))].slice(0, MAX_ASKS);
  return asks.length > 1 && (new Set(asks.map((r) => r.kind)).size > 1 || asks[0].kind === 'log') ? asks.slice(0, MAX_ASKS) : [whole];
}

/** Routes read only roughly at first. `settle` adds the day, the shop and the month. */
/** A price with nothing else beside it: "300", "around ₹300", "300 ka hai". */
const ONLY_PRICE = /^\s*(?:(?:it['’]?s|it is|for|about|around|maybe|say|some|like|lagbhag|kareeb)\s+)*(?:₹|rs\.? ?)?\d[\d,]*(?:\.\d+)?k?(?:\s*(?:rupees|rs|rupaye|bucks|ka|ki|ke|hai|h|ish|रुपये|रुपए|का|की|है|रुपयांचं|आहे))*\s*[.?!]*\s*$/iu;
const ROUGH: AskRoute['kind'][] = ['unknown', 'today', 'category_left', 'top_category', 'goal', 'spent'];
/** Whoever the money was given to: "mummy ko", "to my sister", "आईला". */
const GIVEN_TO = /(?:^|\s)(\S+)\s+(?:ko|को)(?=\s)|\bto (?:my )?([a-z]+)\b|(?:^|\s)([\u0900-\u097f]{2,}?)ला(?=\s)/i;

/**
 * Settles what a question means here and now: which day it is about, what they named, and what "and tomorrow?" leaves
 * unsaid. All of it is read from the person's own words, on their own clock.
 */
export function settle(route: AskRoute, spoken: string, last: AskRoute | undefined, now: Date, cats: CategoryHint[]): AskRoute {
  const heard = digits(spoken);
  const { on, rest } = dayIn(heard, now);
  if (route.kind === 'plan') return { ...route, on: dayKey(on ?? now) };
  if (route.kind === 'log') {
    const to = heard.match(GIVEN_TO)?.slice(1).find(Boolean);
    const loose = looseKind(heard, route.item, route.categoryId ? undefined : to);
    if (!loose || (route.categoryId && loose !== 'bills')) return route;
    const { categoryId: _, ...what } = route;
    return { ...what, loose, ...(loose === 'person' && to && { item: to }) };
  }
  if (!ROUGH.includes(route.kind)) return route;
  const vague = route.kind === 'unknown' || route.kind === 'today' || route.kind === 'category_left';
  const amount = readAmount(rest);
  const categoryId = guessCategory(heard, cats);
  if (vague && last?.kind === 'price' && amount) return { kind: 'plan', amount, item: last.item, ...(last.categoryId && { categoryId: last.categoryId }), on: dayKey(on ?? now) };
  // "Can I order biryani?", and then only "300".
  if (vague && last?.kind === 'category_left' && last.categoryId && amount && ONLY_PRICE.test(heard)) return { kind: 'plan', amount, categoryId: last.categoryId, on: dayKey(on ?? now) };
  // "How much went on travel on the 23rd?" asks about that day, and doesn't move the plan to it.
  if (vague && last?.kind === 'plan' && (on || amount) && !asksSpent(spelled(heard))) return { ...last, amount: amount || last.amount, ...(on && { on: dayKey(on) }) };
  const asked = askedFor(route, heard, last, now, cats);
  if (asked) return asked.kind === 'plan' ? { ...asked, on: dayKey(on ?? now) } : asked;
  if (last?.kind === 'plan' && categoryId && route.kind === 'category_left' && heard.split(/\s+/).length <= 4 && !LEFT.test(spelled(heard)) && !asksSpent(spelled(heard))) return { ...last, categoryId };
  return route;
}
