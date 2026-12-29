import { nextMonth, repeatIs, tillPayday } from '../../brain/nextMonth.ts';
import type { AskAnswer } from '../../core/ask.ts';
import { longDate, rupees } from '../../core/format.ts';
import { moneyNow, stillToSpend } from '../../core/moneyNow.ts';
import { running } from '../../core/repeats.ts';
import type { Lang } from '../../core/types.ts';
import { plainFactCopy } from '../../i18n/plainFacts.ts';
import { saidPrices } from '../../services/parse.ts';
import type { World } from './context.ts';
import type { Read } from './phone.ts';
import { aloud, answerCard, type StatusArgs } from './tools/status.ts';

/** What people ask about the fixed parts of a month. The phone knows each of them, so none has to wait for a model. */

const ASKS = /\bhow much\b|\bwhat\b|\bwhen\b|\bkitn[aei]\b|\bkab\b|\bkiti\b|\bkadhi\b|कितन|कब|किती|कधी|[?？]/i;
const RENT = /\b(?:my|house|flat|room|pg) rent\b|\brent (?:due|this month)\b|\b(?:for|on|in|is) rent\b|\bkiraya\b|\bbhad[ae]\b|किराया|किराये|किराए|भाडं|भाडे/i;
const PAY = /\b(?:do|did|am) (?:i|we) (?:earn|make|getting paid|get paid)\b|\bmy (?:monthly )?(?:salary|pay|income)\b|\bmeri (?:salary|tankhwah|pagar|income)\b|\bmajha pagar\b|मेरी (?:सैलरी|तनख़?्वाह|आमदनी)|माझा पगार/i;
/** "Where did my salary go" and "is it enough till salary" are other questions. */
const NOT_PAY = /\b(?:go|goes|went|gone|left|till|until|last|before|come|when|spen[dt]|gay[ai])\b|कहाँ|कहां|कुठे|तक|पर्यंत|कब|कधी|खर्च/i;
const LASTS = /\b(?:last(?! (?:month|week|year|salary|pay|time))|enough|survive|manage|suffice)\b.*\b(?:pay ?day|salary|month ?end|month)\b|\b(?:salary|pagar|mahin[ae]|month) (?:ke end |end )?tak\b.*\bchal\w*|\bpagar\w* .*\bpur(?:til|el)\b|(?:सैलरी|महीने|तनख़?्वाह).*तक.*चल|(?:पगार|महिन).*पुर(?:तील|ेल)/i;
const OWN = 0.3;

type Fact = 'rent' | 'pay' | 'lasts';
export function factIn(heard: string): Fact | undefined {
  if (saidPrices(heard).length) return undefined;
  if (LASTS.test(heard)) return 'lasts';
  if (!ASKS.test(heard)) return undefined;
  return RENT.test(heard) ? 'rent' : PAY.test(heard) && !NOT_PAY.test(heard) ? 'pay' : undefined;
}

const PLAIN = { after: '', fraction: 0, tone: 'plain', text: '' } as const;
/** Undefined when the phone knows too little, so that the question goes on as it was. */
export function factAnswer(fact: Fact, l: World, now: Date, lang: Lang): AskAnswer | undefined {
  if (fact === 'rent') {
    const copy = plainFactCopy[lang].rent;
    const pay = l.profile?.monthlyPay ?? 0;
    const monthly = running(l.spends, now, l.choices).filter((u) => u.every === 'month' && ['rent', 'person'].includes(repeatIs(u, l)));
    const rent = monthly.find((u) => repeatIs(u, l) === 'rent') ?? monthly.sort((a, b) => b.amount - a.amount).find((u) => u.amount >= 3000);
    if (!rent) return { ...PLAIN, headline: copy.none, text: copy.noneText };
    const share = pay ? Math.round((rent.amount / pay) * 100) : 0;
    return { ...PLAIN, tone: share > OWN * 100 ? 'low' : 'plain', headline: rupees(rent.amount), after: copy.after, text: [copy.next(longDate(rent.on, lang)), share > 0 && share < 100 && copy.share(share)].filter(Boolean).join(' '), open: '/repeats' };
  }
  if (fact === 'pay') {
    const copy = plainFactCopy[lang].pay;
    const pay = l.profile?.monthlyPay;
    if (!pay) return { ...PLAIN, headline: copy.none, text: copy.noneText, open: '/about' };
    const over = nextMonth(l, now)?.over;
    return { ...PLAIN, headline: rupees(pay), after: copy.after, text: over === undefined ? '' : over < 0 ? copy.short(-over) : copy.leaves(over) };
  }
  const copy = plainFactCopy[lang].lasts;
  const till = tillPayday(l, stillToSpend(l, now), now);
  if (till) {
    const due = Math.round(till.bills.reduce((n, b) => n + b.left, 0) + till.repeats.reduce((n, u) => n + u.amount, 0));
    const date = longDate(till.on, lang);
    const leaves = due ? copy.due(due, date) : copy.nothing(date);
    return till.there < 0 ? { ...PLAIN, tone: 'low', headline: copy.no(Math.round(-till.there)), text: `${leaves} ${copy.cut}` } : { ...PLAIN, headline: copy.yes, text: `${leaves} ${copy.stays(Math.round(till.there))}` };
  }
  const { accounts, free } = moneyNow({ ...l, told: l.told ?? [] }, now, l.choices);
  if (!free || accounts.inBank === undefined) return undefined;
  return free.free < 0 ? { ...PLAIN, tone: 'low', headline: copy.no(-free.free), text: copy.cut } : { ...PLAIN, headline: copy.yesMonth, text: copy.extra(free.free) };
}

/** The server knows these questions by the part of `status` they belong to. */
const OF: Record<Fact, StatusArgs['of']> = { rent: 'bills', pay: 'next_month', lasts: 'bank' };
export function factRead(heard: string, l: World, now: Date, lang: Lang): Read | undefined {
  const fact = factIn(heard);
  const a = fact && factAnswer(fact, l, now, lang);
  return a && { name: 'status', args: { of: OF[fact] }, run: async (ctx) => answerCard(a, aloud(factAnswer(fact, l, now, 'en-IN')!), ctx) };
}
