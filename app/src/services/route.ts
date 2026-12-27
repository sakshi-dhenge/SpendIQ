import type { AskRoute } from '../core/ask.ts';
import { dayKey } from '../core/money.ts';
import { brandIn } from '../core/where.ts';
import { isShopping } from '../core/shopJob.ts';
import { dayIn } from '../core/when.ts';
import type { Period } from '../i18n/plan.ts';
import { paidIn, saysNo, saysPaid, setsAside } from './paid.ts';
import { guessCategory, itemIn, readAmount } from './parse.ts';
import type { CategoryHint } from './types.ts';

const CAN_I = /\bafford\b|\bcan (i|we) (buy|get|order|spend|have|do)\b|\b(le|kha|kharid|kar|ja|mangwa) sak|\bparvad|ले सक|खा सक|खरीद सक|कर सक|जा सक|मँगवा सक|परवड|घेऊ शक|खाऊ शक|करू शक|जाऊ शक/;
const SPENT = /\bspent\b|\bdid (i|we)\b|\bhave i\b|\blast (week|month|night|\d)|\bpast\b|kharch (kiya|hua|ho gaya)|pichh?l|खर्च (किया|हुआ|हो गया|केला|झाला)|पिछल|मागच्या|गेल्या/;
const MOVE = /\b(move|shift|transfer)\b|\b(daal|dal|daalo|dalo)\b|डाल|हलव|\bhalav/;
const QUIET = /\bstop (telling|reminding|asking|nagging|bothering)\b|\b(don['’]?t|do not) (tell|remind|ask|bother|nag)\b|\bno more (about|nudges|reminders)\b|\bmat (batao|bolo|bata|bol|yaad)\b|मत (बता|बोल|याद)|नको (सांगू|बोलू)|(सांगू|बोलू) नको/;
/** "Don't stop telling me about food" asks for nothing to change. */
const DONT_STOP = /\b(don['’]?t|do not|never) stop\b/;
const SPENDING = /\bspen[dt]|\bpaid\b|\bhow much\b|\bleft\b|kharch|\bkitn|\bbach|\bkiti\b|खर्च|कितन|किती|बच|उर/;
const CANCEL = /\bcancel\b|\bunsubscribe\b|\bband kar|रद्द|बंद कर/;
/** What is left of "cancel my gym membership" without these is the name of the charge. */
const AROUND_NAME = /^(cancel|unsubscribe|from|i|want|to|please|my|the|a|subscription|plan|membership|autopay|band|kar\w*|do|de|dena|hai|ko|ka|ki|mer[aie]|रद्द|बंद|कर.*|दो|दें|दीजिए|है|आहे|को|का|की|मेर[ाीे]|माझ.*|प्लान|सब्सक्रिप्शन|द्या)$/;
/** "Where did my money go?", "paisa kahan gaya". */
const WHERE = /\bwhere\b.*\b(money|salary|it all|spend|spent)\b|\b(pais[ae]|salary|kharch)\b.*\bkaha?n?\b|(पैस|सैलरी|पगार|खर्च).*(कहाँ|कहां|कुठे)/;
const LEFT = /\bleft\b|\bbach|बच|उर|शिल्लक|बाकी/;
const WHY = /\bwhy\b|\bkyu|\bkyo|क्यों|क्यूँ/;
const AT_MOST = /\b(under|below|within|upto|up to|less than|andar|kam)\b|अंदर|से कम|पेक्षा कमी|पर्यंत|च्या आत/;
const DID = /what (did|have) you (do|done)|\b(tumne|aapne) kya kiya|क्या[- ]?क्या किया|(तुमने|आपने) क्या किया|काय(काय)? केलं/;
const GOAL = /goal|goa|trip|ट्रिप|far|kitna door|गोवा|लक्ष्य|कितनी दूर|किती दूर|ध्येय/;

const PERIODS: [RegExp, Period][] = [
  [/last week|pichh?le ha(f|ph)te|पिछले ह|मागच्या आठवड|गेल्या आठवड/, 'last_week'], [/last month|pichh?le mahine|पिछले मह|मागच्या मह|गेल्या मह/, 'last_month'],
  [/this week|is ha(f|ph)te|इस ह|या आठवड/, 'this_week'], [/yesterday|last night|\bkal\b|कल|काल/, 'yesterday'], [/today|\baaj\b|आज/, 'today'],
];

/** What it would cost, with the day left out so that "on the 28th" isn't read as a price. */
const priceIn = (text: string) => readAmount(dayIn(text, new Date()).rest);

/** "Move 500 from shopping to food", "shopping se 500 khane mein daalo". */
function moveIn(text: string, cats: CategoryHint[]): AskRoute | undefined {
  const words = text.toLowerCase().split(/[^\p{L}\p{M}\d]+/u).filter(Boolean);
  const named = words.flatMap((w, i) => { const id = guessCategory(w, cats); return id ? [{ id, i }] : []; });
  const [one, two] = named.filter((x, i) => named.findIndex((y) => y.id === x.id) === i);
  const amount = readAmount(text);
  if (!amount || !one || !two) return undefined;
  // English says "to food from shopping" as easily as the other way round.
  const swap = words.lastIndexOf('from', two.i) > one.i;
  return { kind: 'move', amount, from: swap ? two.id : one.id, to: swap ? one.id : two.id };
}

/** One question, worked out without a model. */
export function routeQuestion(text: string, cats: CategoryHint[]): AskRoute {
  const t = text.toLowerCase();
  const categoryId = guessCategory(t, cats);
  if (DID.test(t)) return { kind: 'did' };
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
  if (SPENT.test(t) && (categoryId || SPENDING.test(t))) return { kind: 'spent', period: PERIODS.find(([r]) => r.test(t))?.[1] ?? 'this_month', ...(categoryId && { categoryId }) };
  // A price for something they haven't bought yet, however they put it: "1200 ka dinner chalega?"
  const amount = priceIn(text);
  // "Auto ke 60 nahi diye" has a price and nothing to plan.
  if (amount && !text.includes('?') && !CAN_I.test(t) && saysPaid(text) && !setsAside(text)) return { kind: 'unknown' };
  if (amount && (categoryId || CAN_I.test(t) || setsAside(text))) {
    const item = itemIn(text, cats);
    return { kind: 'plan', amount, ...(categoryId && { categoryId }), ...(item && { item }) };
  }
  if (GOAL.test(t)) return { kind: 'goal' };
  if (/leave|debit|autopay|mandate|subscription|renew|due next|katega|कटेगा|कटने|कापले/.test(t)) return { kind: 'next_debit' };
  if (categoryId) return { kind: 'category_left', categoryId };
  return /today|aaj|आज/.test(t) && SPENDING.test(t) ? { kind: 'today' } : { kind: 'unknown' };
}

/** "Can I afford shoes for 3,000?" is about their own money, though it names something to buy. */
const asked = (text: string, cats: CategoryHint[]): AskRoute =>
  !(priceIn(text) && (CAN_I.test(text.toLowerCase()) || (dayIn(text, new Date()).on && !AT_MOST.test(text.toLowerCase())))) && isShopping(text) ? { kind: 'shop' } : routeQuestion(text, cats);

/** What they already paid for comes first, so "bread and milk 90" isn't taken for a shopping list. A thing no budget knows may be one: "iPhone 15". */
function one(text: string, cats: CategoryHint[]): AskRoute {
  if (MOVE.test(text.toLowerCase()) && moveIn(text, cats)) return asked(text, cats);
  const paid = paidIn(text, cats);
  return paid && (paid.categoryId || saysPaid(text) || !isShopping(text)) ? paid : asked(text, cats);
}

/** What would change something although they said no to it. The server asks this about a model's answer too. */
export const refused = (r: AskRoute, heard: string) => ((r.kind === 'log' || r.kind === 'move') && saysNo(heard)) || (r.kind === 'quiet' && DONT_STOP.test(heard.toLowerCase()));

export const MAX_ASKS = 3;
/** Everything asked in one go, worked out without a model. Used by the mock and when there is no connection. */
export function routesOffline(text: string, cats: CategoryHint[]): AskRoute[] {
  const whole = one(text, cats);
  if (whole.kind === 'log' || whole.kind === 'shop' || whole.kind === 'move' || whole.kind === 'quiet' || whole.kind === 'did') return [whole];
  const said = text.split(/[?।;.](?=\s|$)|,\s|\s(?:and|aur|और|आणि)\s/i).map((x) => x.trim()).filter(Boolean);
  const parts = said.map((x) => one(x, cats));
  const asks = parts.filter((r, i) => r.kind !== 'unknown' && parts.findIndex((x) => JSON.stringify(x) === JSON.stringify(r)) === i);
  // A plan says what happens to the goal and to its own budget, so those are not separate questions.
  // "Auto ke 60 diye, aur khane mein kitna bacha hai?" is a payment and a question, though all of it together reads like a plan.
  const told = parts.length > 1 && whole.kind === 'plan' && said.some((x, i) => saysPaid(x) && parts[i].kind === 'log' && (parts[i] as { amount: number }).amount === whole.amount);
  const plan = [...(told ? [] : [whole]), ...asks].find((r) => r.kind === 'plan');
  // Cut out of its sentence, a plan can sound like something paid. It has the plan's own amount.
  if (plan) return [plan.kind === whole.kind ? whole : plan, ...asks.filter((r) => r.kind === 'next_debit' || r.kind === 'move' || (r.kind === 'log' && r.amount !== (plan as { amount: number }).amount))].slice(0, MAX_ASKS);
  return asks.length > 1 && (new Set(asks.map((r) => r.kind)).size > 1 || asks[0].kind === 'log') ? asks.slice(0, MAX_ASKS) : [whole];
}
export const routeOffline = (text: string, cats: CategoryHint[]): AskRoute => routesOffline(text, cats)[0];

/**
 * Settles what a question means here and now: which day a plan is for, and what "and tomorrow?" leaves unsaid.
 * The day is always read from the person's own words, on their own clock.
 */
export function settle(route: AskRoute, heard: string, last: AskRoute | undefined, now: Date, cats: CategoryHint[]): AskRoute {
  const { on, rest } = dayIn(heard, now);
  const said = heard.toLowerCase();
  // "Swiggy pe kitna gaya?" is about Swiggy, not about all food. What is left is a budget's question, whatever they name.
  if (['spent', 'category_left', 'today', 'top_category', 'unknown'].includes(route.kind) && !LEFT.test(said) && !readAmount(rest)) {
    const place = brandIn(heard);
    if (place && (SPENDING.test(said) || last?.kind === 'spent')) return { kind: 'spent', period: PERIODS.find(([r]) => r.test(said))?.[1] ?? (last?.kind === 'spent' ? last.period : 'this_month'), place };
  }
  if (route.kind === 'plan') return { ...route, on: dayKey(on ?? now) };
  const vague = route.kind === 'unknown' || route.kind === 'today' || route.kind === 'category_left';
  if (!last || !vague) return route;
  const amount = readAmount(rest);
  const categoryId = guessCategory(heard, cats);
  if (last.kind === 'plan' && (on || amount)) return { ...last, amount: amount || last.amount, ...(on && { on: dayKey(on) }) };
  if (last.kind === 'spent') {
    const period = PERIODS.find(([r]) => r.test(heard.toLowerCase()))?.[1];
    const { place, ...before } = last;
    if (period || categoryId) return { ...before, ...(period && { period }), ...(categoryId ? { categoryId } : place && { place }) };
  }
  if (last.kind === 'plan' && categoryId && route.kind === 'category_left' && heard.split(/\s+/).length <= 4) return { ...last, categoryId };
  return route;
}
