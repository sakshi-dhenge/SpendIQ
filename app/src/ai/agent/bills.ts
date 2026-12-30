import { repeatIs, type RepeatIs } from '../../brain/nextMonth.ts';
import { accountsNow } from '../../core/accounts.ts';
import { longDate, rupees } from '../../core/format.ts';
import { dayKey } from '../../core/money.ts';
import { running } from '../../core/repeats.ts';
import type { Lang } from '../../core/types.ts';
import { dayIn, digits } from '../../core/when.ts';
import { plainFactCopy } from '../../i18n/plainFacts.ts';
import { BIGGEST } from '../../services/asked.ts';
import { numberWord, saidPrices } from '../../services/parse.ts';
import type { Talk, World } from './context.ts';
import { acts, type Read } from './phone.ts';
import { reads } from './plainFacts.ts';
import { ASKS as REMIND } from './remind.ts';
import type { Turn } from './types.ts';
import { placesIn } from './which.ts';

/** What a second question about the bills leaves unsaid: "remind me a day before", "about the gym one", "which is the biggest?" */
type Bill = { name: string; amount: number; on: Date; is: RepeatIs | 'card' };
function coming(l: World, now: Date): Bill[] {
  const cards = accountsNow(l.told ?? [], l.spends, now).cards.flatMap((c): Bill[] => (c.bill && c.bill.left > 0 ? [{ name: '', amount: c.bill.left, on: new Date(`${c.bill.due}T00:00:00`), is: 'card' }] : []));
  return [...running(l.spends, now, l.choices).map((u): Bill => ({ name: u.merchant, amount: u.amount, on: u.on, is: repeatIs(u, l) })), ...cards].sort((a, b) => +a.on - +b.on);
}

/** The sorts of bills, by what people call them. */
export const SORTS: [RegExp, Bill['is']][] = [
  [/\bcards?\b|कार्ड/i, 'card'], [/\brent\b|\bkiraya\b|\bbhad[ae]\b|किराय|किराए|भाडं|भाडे/i, 'rent'], [/\bemis?\b|\bloans?\b|ईएमआई|ईएमआय|किस्त|किश्त/i, 'loan'],
  [/\bsips?\b|एसआईपी|एसआयपी/i, 'invest'], [/\binsurance\b|\bpremium\b|बीमा|विमा/i, 'insurance'], [/\bsubscri\w*|सब्सक्रि|सबस्क्रि/i, 'plan'],
];
type About = Pick<Talk, 'last' | 'of'>;
const lately = ({ last, of }: About): 'card' | 'any' | undefined => {
  const route = last?.looks[0]?.as === 'route' ? last.looks[0].route : undefined;
  return of === 'bills' || route?.kind === 'next_debit' ? 'any' : route?.kind === 'money' && route.of === 'card' ? 'card' : undefined;
};
const which = (heard: string, all: Bill[]): Bill[] => {
  const names = new Set(placesIn(heard, all.map((b) => b.name).filter(Boolean)));
  const named = all.filter((b) => names.has(b.name));
  const kind = named.length ? undefined : SORTS.find(([r]) => r.test(heard))?.[1];
  return kind ? all.filter((b) => b.is === kind) : named;
};

const largest = (all: Bill[]) => [...all].sort((a, b) => b.amount - a.amount);
const AHEAD = /\b(?:before|pehle|pahle|aadhi)\b|पहले|आधी/i;
const DAYS_AHEAD = /(\S+) (?:days?|din|divas|दिन|दिवस)(?![\p{L}\p{M}])/iu;
/** Words with nothing in them but the wish to be reminded: "remind me about it a day before". */
const NOTHING_ELSE = /^(?:\s|[.!,]|\b(?:please|yes|sure|fine|great|alright|haan?|theek|thik|hai|achh?a|ok(?:ay)?|and|also|can|you|could|remind|me|about|of|for|to|pay|it|that|this|them|one|the|a|an|day|days|two|three|\d|biggest|largest|highest|costliest|sabse|bad[aei]|wal[aei]|before|then|mujhe|uski|iski|uska|iska|ki|ka|ke|yaad|dila|dilana|dilao|dilaiye|dena|dijiye|do|ek|din|pehle|se|mala|tyachi|aathvan|kar|kara|dya|divas|aadhi)\b|मुझे|मला|उसकी|इसकी|उसके|इसके|की|के|याद|दिला(?:ना|ओ|इए|एँ)?|दो|देना|दीजिए(?:गा)?|एक|दिन|पहले|से|त्याची|आठवण|कर|करा|द्या|दिवस|आधी)+$/iu;

/** A reminder for something whose day the phone knows: the day before it is due, so that there is time. */
export function remindBill(heard: string, talk: About, before: Turn | undefined, l: World, now: Date, lang: Lang): Read | undefined {
  if (!REMIND.test(heard) || /[?？]/.test(heard) || saidPrices(heard).some((n) => n > 31)) return undefined;
  const ahead = AHEAD.test(heard);
  if (!ahead && dayIn(digits(heard), now).on) return undefined;
  const all = coming(l, now);
  const about = lately(talk) ?? (before && which(before.heard, all).length ? 'any' : undefined);
  // "When is my rent?" and then "remind me" is about the rent, and not the first bill of all.
  const bill = which(heard, all)[0] ?? (about && NOTHING_ELSE.test(heard) ? (BIGGEST.test(heard.toLowerCase()) ? largest(all)[0] : undefined) ?? which(before?.heard ?? '', all)[0] ?? (before && BIGGEST.test(before.heard.toLowerCase()) ? largest(all)[0] : undefined) ?? all.find((b) => about === 'any' || b.is === 'card') : undefined);
  if (!bill) return undefined;
  const said = DAYS_AHEAD.exec(digits(heard))?.[1] ?? '';
  const days = ahead ? Math.min(7, Number(said) || numberWord(said) || 1) : 1;
  const early = new Date(bill.on.getFullYear(), bill.on.getMonth(), bill.on.getDate() - days);
  const late = dayKey(early) <= dayKey(now);
  const copy = plainFactCopy[lang];
  if (dayKey(bill.on) < dayKey(now)) return undefined;
  const read = acts({ what: 'remind', on: dayKey(late ? bill.on : early), text: bill.is === 'card' ? copy.remindCard(longDate(bill.on, lang)) : copy.remindBill(bill.name, longDate(bill.on, lang)) });
  // The day is the bill's own, so its number needs nobody to have said it.
  return { ...read, run: (ctx) => read.run({ ...ctx, known: new Set([...ctx.known, bill.on.getDate()]) }) };
}

const STOP_IT = /^(?:(?:so|and|ok(?:ay)?|then)[\s,]+)*(?:should|shall|can|do) i (?:just )?(?:stop|cancel|drop|end|quit) (?:it|that|this)(?: one)?(?: now)?\s*\??$|^(?:(?:to|toh|phir|ise|isko|ye|yeh|use|usko)\s+)*(?:band|cancel) (?:kar\w*)(?: (?:du|doon|dun|lu|dena|deni))?(?: (?:chahiye|kya))*\s*\??$|^(?:(?:तो|इसे|इसको|उसे)\s+)*(?:बंद|कैंसल|कैंसिल) कर\S*(?: (?:दूँ|दूं|देना|लूँ))?(?: (?:चाहिए|क्या))*\s*[?？]*$|^(?:(?:हे|ते|मग)\s+)*(?:बंद|कॅन्सल) (?:कर\S*)(?: का)?\s*[?？]*$/i;
/** "Should I stop it?", right after a bill: which one it is, in words. */
export function stopIt(heard: string, talk: About, before: Turn | undefined, l: World, now: Date): string {
  if (!STOP_IT.test(heard.trim()) || lately(talk) !== 'any') return heard;
  const all = coming(l, now).filter((b) => b.is !== 'card');
  const bill = which(before?.heard ?? '', all)[0] ?? all[0];
  return bill ? `${/[\u0900-\u097f]/.test(heard) ? 'अगर' : 'what if i stop'} ${bill.name}${/[\u0900-\u097f]/.test(heard) ? ' बंद करूँ तो' : ''}` : heard;
}

const BILLS = /\b(?:bills?|emis?|regular|autopays?|mandates?|subscri\w*)\b|बिल|सब्सक्रि|सबस्क्रि/i;
/** "Which bill is the biggest?", or only "which is the biggest?" after the bills. */
export function biggestBill(heard: string, talk: About, l: World, now: Date, lang: Lang): Read | undefined {
  const words = heard.trim().split(/\s+/).length;
  if (!BIGGEST.test(heard.toLowerCase()) || !(BILLS.test(heard) ? words <= 9 : lately(talk) === 'any' && words <= 6 && !/\b(?:payment|spend\w*|kharch\w*|order|expense)\b|खर्च|पेमेंट/i.test(heard))) return undefined;
  const plans = /\bsubscri\w*|सब्सक्रि|सबस्क्रि/i.test(heard);
  const [top, next] = largest(coming(l, now).filter((b) => !plans || b.is === 'plan'));
  if (!top) return undefined;
  return reads('bills', (x) => {
    const copy = plainFactCopy[x];
    const name = (b: Bill) => (b.is === 'card' ? copy.topBill.card : b.name);
    return { after: copy.topBill.after(name(top)), fraction: 0, tone: 'plain', headline: rupees(top.amount), text: [copy.topBill.on(longDate(top.on, x)), next && copy.topBill.then(name(next), next.amount)].filter(Boolean).join(' ') };
  }, lang);
}
