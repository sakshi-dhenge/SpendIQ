import { nextMonth, repeatIs, tillPayday } from '../../brain/nextMonth.ts';
import { accountsNow } from '../../core/accounts.ts';
import type { AskAnswer } from '../../core/ask.ts';
import { bookOf, isSpent, monthOf } from '../../core/book.ts';
import { longDate, rupees } from '../../core/format.ts';
import { categoryState, missingStart } from '../../core/money.ts';
import { moneyNow, stillToSpend } from '../../core/moneyNow.ts';
import { running } from '../../core/repeats.ts';
import type { Lang } from '../../core/types.ts';
import { dayIn, digits } from '../../core/when.ts';
import { plainFactCopy } from '../../i18n/plainFacts.ts';
import { planCopy } from '../../i18n/plan.ts';
import { categoryWords } from '../../i18n/words.ts';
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

/** "Does that include rent?" */
const COUNTS_RENT = /\b(?:includ\w*|count\w*|cover\w*)\b.*\brent\b|(?:किराया|भाडं).*(?:शामिल|धरून)/i;
/** "Has my salary come?" */
const ARRIVED = /\b(?:salary|pay|pagar|tankhwah)\b.*\b(?:come|came|credited|received|arrived|aa ?ga?y[aie]|aay[aie]|mil[ai]|mil gayi|aala|jama)\b|\bdid i get (?:paid|my (?:salary|pay))\b|(?:सैलरी|तनख़?्वाह).*(?:आ गई|आ गयी|आई|मिली)|पगार.*(?:आला|जमा|झाला)/i;
/** Which budgets are over, with no single one named. */
const CROSSED = /\bbudgets?\b.*\b(?:over|cross\w*|exceed\w*|blown|broken|busted|past)\b|\b(?:over|cross\w*|exceed\w*|blown|broken|busted)\b.*\bbudgets\b|बजट.*(?:पार|ऊपर)|बजेट.*(?:ओलांड|पार)/i;
const HOW_FAR_OVER = /\bhow much over am i\b|\bhow (?:much|far) (?:am i|have i gone|did i go) over\b/i;
/** "How much was on my card?" asks what was bought with it, and not what the bill is. */
const ON_CARD = /\b(?:on|by|with|from|using|through|via) (?:my |the |a )?(?:credit )?cards?\b|\bcards? (?:se|pe|par)\b|कार्ड (?:से|पर)|कार्ड(?:ने|वर|ाने|ावर)/i;
const WENT = /\bspen[dt]\w*|\bwas\b|\bpaid\b|\bbought\b|\bwent\b|\bkharch\w*|\bput\b|\bgay[aei]\b|खर्च|(?:गय|गेल|झाल)[\u0900-\u097f]*/i;
const NOT_SPENT = /\b(?:bill|due|owe\w*|limit|which|minimum|should|can|best)\b|बिल|कौन|कोणत/i;
const LEAVES = /\bbills?\b|\bdue\b|\bcharges?\b|\bdebits?\b|\brenew\w*|\bgoing out\b|बिल|कटेग|कटने|कापल|कापणार/i;

const dayOf = (iso: string) => new Date(`${iso}T00:00:00`);
const MONTH_END = /\bnew year\b|\bmonth ?end\b|\bend of (?:the |this )?month\b|\bthis month\b|\b(?:is|iss) mahine\b|\bya mahin\w*|नए साल|नवीन वर्ष|इस महीने|या महिन्य/i;
const WEEK_END = /\bthis week\b|\b(?:is|iss) haft\w*|इस हफ़?्ते|या आठवड/i;
/** The last day they mean, for what is still to come: "before New Year", "this week", "by 10 January". */
export function dueBy(heard: string, now: Date): Date | undefined {
  if (MONTH_END.test(heard)) return new Date(now.getFullYear(), now.getMonth() + 1, 0);
  if (WEEK_END.test(heard)) return new Date(now.getFullYear(), now.getMonth(), now.getDate() + ((7 - now.getDay()) % 7));
  const { on } = dayIn(digits(heard), now);
  return on && /\b(?:before|by|till|until|upto|tak|pehle)\b|तक|से पहले|पर्यंत|पूर्वी|आधी/i.test(heard) ? new Date(on.getFullYear(), on.getMonth(), on.getDate() - (/\bbefore\b|\bpehle\b|पहले|पूर्वी|आधी/i.test(heard) ? 1 : 0)) : undefined;
}

type Fact = 'rent' | 'pay' | 'lasts' | 'arrived' | 'over' | 'on_card' | 'due';
export function factIn(heard: string, now: Date): Fact | undefined {
  if (LEAVES.test(heard) && !WENT.test(heard) && dueBy(heard, now)) return 'due';
  if (saidPrices(heard).length) return undefined;
  if (LASTS.test(heard)) return 'lasts';
  if (ARRIVED.test(heard)) return 'arrived';
  if (CROSSED.test(heard) || HOW_FAR_OVER.test(heard)) return 'over';
  if (ON_CARD.test(heard) && WENT.test(heard) && !NOT_SPENT.test(heard)) return 'on_card';
  if (COUNTS_RENT.test(heard)) return 'rent';
  if (!ASKS.test(heard)) return undefined;
  return RENT.test(heard) ? 'rent' : PAY.test(heard) && !NOT_PAY.test(heard) ? 'pay' : undefined;
}

const PLAIN = { after: '', fraction: 0, tone: 'plain', text: '' } as const;
/** Undefined when the phone knows too little, so that the question goes on as it was. */
export function factAnswer(fact: Fact, l: World, now: Date, lang: Lang, heard = ''): AskAnswer | undefined {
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
  if (fact === 'arrived') { const pay = l.profile?.monthlyPay; const copy = plainFactCopy[lang].arrived; return { ...PLAIN, headline: copy.title, text: pay ? copy.text(pay) : '' }; }
  if (fact === 'over') {
    const copy = plainFactCopy[lang].over;
    const all = l.categories.filter((c) => c.limit > 0).map((c) => ({ name: categoryWords(lang, c).name, left: categoryState(c, l.spends, now).left })).sort((a, b) => a.left - b.left);
    if (!all.length || missingStart(l, now)) return undefined;
    const lines = all.map((x) => (x.left < 0 ? copy.by(x.name, -x.left) : copy.left(x.name, x.left)));
    const over = all.reduce((n, x) => n + Math.max(0, -x.left), 0);
    return over ? { ...PLAIN, tone: 'low', headline: rupees(over), after: copy.after, lines } : { ...PLAIN, headline: copy.none, lines };
  }
  if (fact === 'on_card') {
    const copy = plainFactCopy[lang].onCard;
    const cards = new Set(accountsNow(l.told ?? [], l.spends, now).cards.map((c) => c.account));
    if (!cards.size) return undefined;
    const rows = (bookOf(l.spends).months.get(monthOf(now)) ?? []).filter((e) => isSpent(e) && !!e.s.account && cards.has(e.s.account)).sort((a, b) => b.s.amount - a.s.amount);
    const list = rows.slice(0, 4).map((e) => `${e.name} ${rupees(e.s.amount)}`).join(', ');
    return rows.length ? { ...PLAIN, headline: rupees(rows.reduce((n, e) => n + e.s.amount, 0)), after: copy.after, text: copy.made(rows.length, list) } : { ...PLAIN, headline: copy.none };
  }
  if (fact === 'due') {
    const copy = plainFactCopy[lang].due;
    const by = dueBy(heard, now);
    if (!by) return undefined;
    const line = planCopy[lang].noRepeat.line;
    const bills = accountsNow(l.told ?? [], l.spends, now).cards.flatMap((c) => (c.bill && c.bill.left > 0 ? [{ amount: c.bill.left, on: dayOf(c.bill.due) }] : []));
    const soon = [...running(l.spends, now, l.choices).map((u) => ({ name: u.merchant, amount: u.amount, on: u.on })), ...bills.map((b) => ({ ...b, name: copy.card }))].filter((x) => x.on <= by).sort((a, b) => +a.on - +b.on);
    const later = bills.find((b) => b.on > by);
    const text = later ? copy.cardNext(later.amount, longDate(later.on, lang)) : '';
    return soon.length ? { ...PLAIN, headline: rupees(soon.reduce((n, x) => n + x.amount, 0)), after: copy.after(longDate(by, lang)), text, lines: soon.slice(0, 6).map((x) => line(x.name, x.amount, longDate(x.on, lang))) } : { ...PLAIN, headline: copy.none(longDate(by, lang)), text };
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
const OF: Record<Fact, StatusArgs['of']> = { rent: 'bills', pay: 'next_month', lasts: 'bank', arrived: 'next_month', over: 'left', on_card: 'card', due: 'bills' };
export function factRead(heard: string, l: World, now: Date, lang: Lang): Read | undefined {
  const fact = factIn(heard, now);
  const a = fact && factAnswer(fact, l, now, lang, heard);
  return a && { name: 'status', args: { of: OF[fact] }, run: async (ctx) => answerCard(a, aloud(factAnswer(fact, l, now, 'en-IN', heard)!), ctx) };
}
