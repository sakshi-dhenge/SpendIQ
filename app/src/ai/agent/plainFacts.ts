import { chargesOf } from '../../brain/insights/look.ts';
import { nextMonth, repeatIs, tillPayday, type RepeatIs } from '../../brain/nextMonth.ts';
import { confirmedRent } from '../../core/about.ts';
import { accountsNow } from '../../core/accounts.ts';
import type { AskAnswer } from '../../core/ask.ts';
import { isCard } from '../../core/banks.ts';
import { bookOf, isSpent, monthOf } from '../../core/book.ts';
import { longDate, monthName, rupees } from '../../core/format.ts';
import { categoryState, inMonth, missingStart } from '../../core/money.ts';
import { moneyNow } from '../../core/moneyNow.ts';
import { knownPay, nthPayday, paydays } from '../../core/pay.ts';
import { running } from '../../core/repeats.ts';
import { paidOf } from '../../core/share.ts';
import { skipsIn, sumOf } from '../../core/skips.ts';
import type { Lang } from '../../core/types.ts';
import { dayIn, digits, pastIn } from '../../core/when.ts';
import { aboutCopy } from '../../i18n/about.ts';
import { confirmedCopy } from '../../i18n/confirmed.ts';
import { monthlyCopy } from '../../i18n/monthly.ts';
import { plainFactCopy } from '../../i18n/plainFacts.ts';
import { planCopy } from '../../i18n/plan.ts';
import { skipAmount, skipsCopy, withTail } from '../../i18n/skips.ts';
import { categoryWords } from '../../i18n/words.ts';
import { guessCategory, saidPrices } from '../../services/parse.ts';
import { useAbout } from '../../state/about.ts';
import { namedIn } from './cardFacts.ts';
import { fundPace } from './coming.ts';
import { joined } from './facts.ts';
import { firstRupees } from './numbers.ts';
import { placesIn } from './which.ts';
import type { World } from './context.ts';
import type { Read } from './phone.ts';
import { aloud, answerCard, type StatusArgs } from './tools/status.ts';

/** What people ask about the fixed parts of a month. The phone knows each of them, so none has to wait for a model. */

const ASKS = /\bhow much\b|\bwhat\b|\bwhen\b|\bkitn[aei]\b|\bkab\b|\bkiti\b|\bkadhi\b|कितन|कब|किती|कधी|[?？]/i;
const RENT = /\b(?:my|house|flat|room|pg) rent\b|\brent (?:due|this month|kitn\w*|kiti)\b|\b(?:for|on|in|is) rent\b|\bkiraya\b|\bbhad[ae]\b|किराया|किराये|किराए|भाडं|भाडे/i;
const PAY = /\b(?:do|did|am) (?:i|we) (?:earn|make|getting paid|get paid)\b|\bmy (?:monthly )?(?:salary|pay|income)\b|\bmeri (?:salary|tankhwah|pagar|income)\b|\bmajha pagar\b|मेरी (?:सैलरी|तनख़?्वाह|आमदनी)|माझा पगार/i;
/** "Where did my salary go" and "is it enough till salary" are other questions. */
const NOT_PAY = /\b(?:go|goes|went|gone|left|till|until|last|before|come|when|spen[dt]|gay[ai])\b|कहाँ|कहां|कुठे|तक|पर्यंत|कब|कधी|खर्च/i;
const LASTS = /\bkab tak\b.*\bchal\w*|कब तक.*चल|कधीपर्यंत.*पुर|\bkitn\w* din\b.*\bchal\w*|\bkiti divas\b.*\bpur\w*|\bhow (?:long|many days)\b.*\b(?:last|go)\b|कितने दिन.*चल|किती दिवस.*पुर|\b(?:tab|salary|tankhwah|pay ?day) tak\b.*\bchal\w*|(?:तब|सैलरी|तनख़?्वाह) तक.*चल|\b(?:last(?! (?:month|week|year|salary|pay|time))|enough|survive|manage|suffice)\b.*\b(?:pay ?day|salary|month ?end|month)\b|\b(?:salary|pagar|mahin[ae]|month) (?:ke end |end )?tak\b.*\bchal\w*|\bpagar\w* .*\bpur(?:til|el)\b|(?:सैलरी|महीने|तनख़?्वाह).*तक.*चल|(?:पगार|महिन).*पुर(?:तील|ेल)/i;
const OWN = 0.3;

/** "Does that include rent?" */
const COUNTS_RENT = /\b(?:includ\w*|count\w*|cover\w*)\b.*\brent\b|(?:किराया|भाडं).*(?:शामिल|धरून)/i;
const PAYDAY = /\bpay ?day\b|\b(?:salary|pay|pagar|tankhwah|tankh[aw]+|get paid)\b|सैलरी|वेतन|तनख़?्वाह|पगार|पे ?डे/i;
/** "When do I have to pay it?" is about what they owe, and never about what they earn. */
const THEY_PAY = /\b(?:to|i|we|can|should|must|will|could|may|please) pay\b|\bpay(?:ing)? (?:it|that|this|them|those|these|both|all|back|off|for|the|my (?!day\b|salary\b)|rent|bills?|emis?|cards?|loans?|tax\w*)\b/i;
const ASKS_DATE = /\b(?:when|date|kab|kadhi)\b|\bwhat(?:'s| is) (?:my |our |the )?(?:next )?pay ?day\b|कब|कधी|तारीख/i;
const OTHER_DATE = /\b(?:did|was|last|till|until|before|after|by|if|would|spent|came|arrived|credited|bills?|enough|due)\b|पिछल|मागच|पहले|आधी|आया|आयी|आई|आला|आली|तक|पर्यंत/i;
/** "Has my salary come?" */
const ARRIVED = /\b(?:salary|pagar|tankhwah)\b.*\bkab\b.*\b(?:aa?y?eg[ai]|aat[ai]|mileg[ai])\b|\bkab (?:aa?y?eg[ai]|mileg[ai])\b.*\b(?:salary|pagar)\b|\bwhen\b.*\b(?:my salary|get paid|pay ?day)\b|(?:सैलरी|तनख़?्वाह).*कब.*(?:आए|मिले|आती)|पगार.*कधी|\b(?:salary|pay|pagar|tankhwah)\b.*\b(?:come|came|credited|received|arrived|aa ?ga?y[aie]|aay[aie]|mil[ai]|mil gayi|aala|jama)\b|\bdid i get (?:paid|my (?:salary|pay))\b|(?:सैलरी|तनख़?्वाह).*(?:आ गई|आ गयी|आई|मिली)|पगार.*(?:आला|जमा|झाला)/i;
/** Which budgets are over, with no single one named. */
const CROSSED = /\bbudgets?\b.*\bkhat[ae]?m\b|बजट.*ख़?त्म|बजेट.*संप|\b(?:did|have|am|are|did) (?:i|we) (?:over ?sp\w+|cross\w*(?: any\w*| my| the)?(?: budgets?| limits?)?)(?: (?:this month|anywhere|anything|so far))?\s*\??$|\b(?:did|have) (?:i|we) (?:cross|go over|exceed)\w* (?:any|a|my) (?:budget|limit)|\bbudgets?\b.*\b(?:over|cross\w*|exceed\w*|blown|broken|busted|past)\b|\b(?:over|cross\w*|exceed\w*|blown|broken|busted)\b.*\bbudgets\b|बजट.*(?:पार|ऊपर)|बजेट.*(?:ओलांड|पार)/i;
const HOW_FAR_OVER = /\bhow much over am i\b|\bhow (?:much|far) (?:am i|have i gone|did i go) over\b/i;
/** "How much was on my card?" asks what was bought with it, and not what the bill is. */
const ON_CARD = /\b(?:on|by|with|from|using|through|via) (?:my |the |a )?(?:\p{L}+ )?(?:credit )?cards?\b|\bcards? (?:se|pe|par)\b|कार्ड (?:से|पर)|कार्ड(?:ने|वर|ाने|ावर)/iu;
const WENT = /\bspen[dt]\w*|\bwas\b|\bpaid\b|\bbought\b|\bwent\b|\bkharch\w*|\bput\b|\bgay[aei]\b|खर्च|(?:गय|गेल|झाल)[\u0900-\u097f]*/i;
const NOT_SPENT = /\b(?:bill|due|owe\w*|limit|which|minimum|should|can|best)\b|बिल|कौन|कोणत/i;
/** "How much is my EMI, and when is the next one?" One kind of regular payment, and not all of them. */
const KIND: [RegExp, RepeatIs][] = [[/\bemis?\b|\bloans?\b|ईएमआई|ईएमआय|किस्त|किश्त/i, 'loan'], [/\bsips?\b|एसआईपी|एसआयपी/i, 'invest'], [/\binsurance\b|\bpremium\b|बीमा|विमा/i, 'insurance']];
const NEXT_ONE = /\bnext\b|\bwhen\b|\bdue\b|\bdate\b|\bkab\b|\bagl[aie]\b|\bpudh\w*|\bkadhi\b|कब|अगल|तारीख|पुढच|कधी|\bam i paying\b|\bdo i (?:pay|have)\b|\bi(?:['’]m| am) paying\b|\bja (?:rah|t)[aei]\w*|\bjat[aei]\b|\bchal rah[aei]\b|\bgoing (?:in|into|to)\b|\bmer[aei]\b|\bmy\b|\bmajh?[aei]\b|(?:जा|चल) (?:रह|त)|मेर[ाेी]|माझ/i;
const kindIn = (heard: string) => (NEXT_ONE.test(heard) && !/\b(?:last|pichh?l\w*|remind|cancel|stop|should|if)\b|पिछल|याद|अगर/i.test(heard) ? KIND.find(([r]) => r.test(heard))?.[1] : undefined);
/** "How much is going out every month for music and cloud storage?" names the charges themselves. */
const EVERY_MONTH = /\b(?:every|each|a|per) month\b|\bmonthly\b|\btogether\b|\b(?:har|dar) mahin\w*|हर मह|दर मह|महिन्याला|महीने (?:का|के)|मिलाकर|मिळून/i;
const NOT_NOW = /\b(?:if|save|left|budget|goal|cancel|stop|spen[dt]|last)\b|\bbacha\w*|अगर|बचा|वाचव|जर /i;
const chargesSaid = (heard: string, l: World, now: Date) => {
  if (!EVERY_MONTH.test(heard) || NOT_NOW.test(heard)) return [];
  const all = running(l.spends, now, l.choices);
  const names = new Set(placesIn(heard, all.map((u) => u.merchant)));
  return all.filter((u) => names.has(u.merchant));
};
/** "Which subscriptions have already been charged?" */
const PLANS = /\bsubscri\w*|सब्सक्रि|सबस्क्रि/i;
const CHARGED = /\b(?:already|been|got|were) (?:been )?(?:charged|paid|debited|renewed|taken|billed)\b|\b(?:charged|debited|renewed)\b.*\b(?:already|this month|so far)\b|\bkat (?:gay\w*|chuk\w*)|कट (?:गए|गये|गया|गई|चुक)|(?:कापल|कट)[\u0900-\u097f]* (?:गेल|झाल)/i;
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

/** "Can I take one more EMI of 3k?" */
const NEW_EMI = /\b(?:one more|another|new|more|extra|aur|naya|nay[ai]|can|could|should|afford|take|le|lu|loon|lun)\b|और|नई|नया|एक|सकत|ले|आणखी|नवीन|घेऊ|शक/i;
const EMI = /\bemis?\b|ईएमआई|ईएमआय/i;

/** "How much do I spend in a day?" They asked for a day, so they get one, with the month it comes from. */
const A_DAY = /\b(?:avg|average|roughly|usually)\b.*\b(?:per|a|each|every) day\b|\b(?:per|each|every) day\b.*\b(?:avg|average|spen[dt]\w*|kharch\w*)\b|\b(?:spen[dt]\w*|kharch\w*)\b.*\b(?:a|per|each|every) day\b|\bdaily (?:average|avg|spen[dt]\w*|kharch\w*)\b|\broz(?:ana)? (?:ka |ke )?(?:kitn\w*|kharch\w*)|रोज़? (?:का )?(?:कितन|खर्च)|दररोज|रोज किती/i;
/** "How big should my emergency fund be?" */
const CUSHION = /\bemergency (?:fund|money|savings?)\b|इमरजेंसी फंड|इमर्जन्सी फंड/i;
const HOW_BIG = /\bsize\b|\bhow (?:much|big|large)\b|\bshould\b|\bkitn[aei]\b|\bkiti\b|\bchahiye\b|\benough\b|कितन|चाहिए|किती|पाहिजे|हव/i;

/** The amount beside the word is what one month takes: "an EMI of 3k", "3000 ki EMI", "3k a month". */
const A_MONTHS = /\bemis? (?:of|for|at|is|se)? ?(?:₹|rs\.? ?)?\d|\d[\d,.]*k? ?(?:rupees?|rs|rupaye)? ?(?:ki|ka|ke|chi|cha|wali|wala)? ?(?:new |nayi |ek aur )?emis?\b|\b(?:a|per|every|each) month\b|\b(?:har|dar) mah\w*|\bmahin\w*|ईएमआ[ईय] ₹?\d|\d[\d,]* ?(?:रुपये|रुपए)? ?(?:की|का|ची|वाली)? ?ईएमआ[ईय]|हर मह|दर मह|महीन|महिन/i;

type Fact = 'a_day' | 'cushion' | 'new_emi' | 'rent' | 'pay' | 'lasts' | 'payday' | 'arrived' | 'over' | 'on_card' | 'due' | 'charged' | 'next_one';
export function factIn(heard: string, now: Date): Fact | undefined {
  if (LEAVES.test(heard) && !WENT.test(heard) && dueBy(heard, now)) return 'due';
  const [price, more] = saidPrices(heard);
  if (price && !more && EMI.test(heard) && NEW_EMI.test(heard) && !/\b(?:cost|total)\b/i.test(heard)) return 'new_emi';
  if (price) return undefined;
  if (CUSHION.test(heard) && HOW_BIG.test(heard)) return 'cushion';
  if (A_DAY.test(heard) && !/\b(?:can|could|should|left|sak\w*)\b|सक|शक/i.test(heard)) return 'a_day';
  if (PLANS.test(heard) && CHARGED.test(heard)) return 'charged';
  if (kindIn(heard)) return 'next_one';
  if (LASTS.test(heard)) return 'lasts';
  if (PAYDAY.test(heard) && ASKS_DATE.test(heard) && !OTHER_DATE.test(heard) && !THEY_PAY.test(heard)) return 'payday';
  if (ARRIVED.test(heard)) return 'arrived';
  if (CROSSED.test(heard) || HOW_FAR_OVER.test(heard)) return 'over';
  if (ON_CARD.test(heard) && WENT.test(heard) && !NOT_SPENT.test(heard)) return 'on_card';
  if (COUNTS_RENT.test(heard)) return 'rent';
  if (RENT.test(heard) && /\btoo (?:high|much|big)\b|\b(?:zyada|jyada|jast|normal|okay|fair)\b|ज़?्यादा|जास्त/i.test(heard)) return 'rent';
  if (!ASKS.test(heard)) return undefined;
  return RENT.test(heard) ? 'rent' : PAY.test(heard) && !NOT_PAY.test(heard) ? 'pay' : undefined;
}

const PLAIN = { after: '', fraction: 0, tone: 'plain', text: '' } as const;
/** Undefined when the phone knows too little, so that the question goes on as it was. */
export function factAnswer(fact: Fact, l: World, now: Date, lang: Lang, heard = ''): AskAnswer | undefined {
  if (fact === 'new_emi') {
    const copy = plainFactCopy[lang].newEmi;
    // "A 60,000 phone on EMI" gives the whole price. "An EMI of 3k" gives the month's part of it.
    const [price] = saidPrices(heard);
    if (!Number.isFinite(price) || price <= 0) return undefined;
    const whole = !A_MONTHS.test(heard) || (!!guessCategory(heard, l.categories) && !/\b(?:month|mah\w*)\b|मह/i.test(heard));
    const more = whole ? Math.ceil(price / 12) : price;
    const now_ = running(l.spends, now, l.choices).filter((u) => u.every === 'month' && repeatIs(u, l) === 'loan').reduce((n, u) => n + u.amount, 0);
    const over = nextMonth(l, now)?.over;
    const text = [now_ ? copy.already(now_) : '', over === undefined ? '' : over >= more ? copy.fits(Math.round(over - more)) : copy.short(Math.round(more - over))].filter(Boolean).join(' ');
    if (whole) return { ...PLAIN, tone: over !== undefined && over < more ? 'low' : 'plain', headline: rupees(more), after: copy.aYear(price), text: [now_ ? copy.others(now_) : '', over === undefined ? '' : over >= more ? copy.fits(Math.round(over - more)) : copy.short(Math.round(more - over))].filter(Boolean).join(' ') };
    return { ...PLAIN, tone: over !== undefined && over < more ? 'low' : 'plain', headline: rupees(now_ + more), after: copy.after, text };
  }
  if (fact === 'a_day') {
    const last = pastIn(heard, now).period === 'last_month';
    const paid = (bookOf(l.spends).months.get(monthOf(now) - Number(last)) ?? []).filter((e) => e.ts <= +now && isSpent(e));
    const [spent, days] = [paid.reduce((n, e) => n + e.s.amount, 0), last ? new Date(now.getFullYear(), now.getMonth(), 0).getDate() : now.getDate()];
    return paid.length ? { ...PLAIN, headline: rupees(Math.round(spent / days)), after: last ? plainFactCopy[lang].aDay.before : plainFactCopy[lang].aDay.after, text: plainFactCopy[lang].aDay.from(spent, days, paid.length) } : undefined;
  }
  if (fact === 'cushion') {
    const copy = plainFactCopy[lang].cushion;
    const m = nextMonth(l, now);
    if (!m) return undefined;
    const month = Math.round((m.usual + m.apart) / 100) * 100;
    return { ...PLAIN, headline: copy.range(month * 3, month * 6), after: copy.after, text: copy.from(month) };
  }
  if (fact === 'rent') {
    const known = confirmedRent(useAbout.getState().book, l.profile?.rent, now);
    if (known) {
      const copy = aboutCopy[lang];
      const headline = copy.fact.bill(copy.bills.rent, rupees(known.amount), known.day);
      const paid = bookOf(l.spends).rows.find((e) => e.paid && e.ts <= +now && inMonth(e.s.at, now) && paidOf(e.s) === known.amount);
      const words = confirmedCopy[lang];
      return { ...PLAIN, headline, text: !known.amount ? '' : words.rent(paid ? longDate(new Date(paid.s.at), lang) : undefined) };
    }
    const copy = plainFactCopy[lang].rent;
    const pay = knownPay(l.profile?.monthlyPay) ?? 0;
    const monthly = running(l.spends, now, l.choices).filter((u) => u.every === 'month' && ['rent', 'person'].includes(repeatIs(u, l)));
    const rent = monthly.find((u) => repeatIs(u, l) === 'rent') ?? monthly.sort((a, b) => b.amount - a.amount).find((u) => u.amount >= 3000);
    if (!rent) return { ...PLAIN, headline: copy.none, text: copy.noneText };
    const share = pay ? Math.round((rent.amount / pay) * 100) : 0;
    return { ...PLAIN, tone: share > OWN * 100 ? 'low' : 'plain', headline: rupees(rent.amount), after: copy.after, text: [copy.next(longDate(rent.on, lang)), share > 0 && share < 100 && copy.share(share)].filter(Boolean).join(' '), open: '/repeats' };
  }
  if (fact === 'pay') {
    const copy = plainFactCopy[lang].pay;
    const pay = knownPay(l.profile?.monthlyPay);
    if (!pay) return { ...PLAIN, headline: copy.none, text: copy.noneText, open: '/about' };
    const over = nextMonth(l, now)?.over;
    return { ...PLAIN, headline: rupees(pay), after: copy.after, text: over === undefined ? '' : over < 0 ? copy.short(-over) : copy.leaves(over) };
  }
  const paydayKnown = l.payday !== undefined || paydays(l.told ?? [], now).length > 0;
  if (fact === 'payday' || (fact === 'arrived' && paydayKnown)) {
    // Without a pay history or a date they gave us, the planning default isn't evidence of a payday.
    return { ...PLAIN, headline: paydayKnown ? confirmedCopy[lang].payday(longDate(nthPayday(1, l, now), lang)) : monthlyCopy[lang].unsure };
  }
  if (fact === 'arrived') { const pay = knownPay(l.profile?.monthlyPay); const copy = plainFactCopy[lang].arrived; return { ...PLAIN, headline: copy.title, text: pay ? copy.text(pay) : '' }; }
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
    const a = accountsNow(l.told ?? [], l.spends, now);
    if (a.reading) return undefined;
    // A fully paid card may no longer be among the open balances.
    const all = new Set(a.cards.map((c) => c.account));
    for (const s of l.spends) if (s.account && isCard(s.account) && inMonth(s.at, now) && Date.parse(s.at) <= +now && s.source !== 'plan') all.add(s.account);
    const named = namedIn(heard, [...all].map((account) => ({ account })));
    const cards = named.length ? new Set(named.map((c) => c.account)) : all;
    if (!cards.size) return undefined;
    const rows = (bookOf(l.spends).months.get(monthOf(now)) ?? []).filter((e) => isSpent(e) && e.ts <= +now && !!e.s.account && cards.has(e.s.account)).sort((a, b) => b.s.amount - a.s.amount);
    const list = rows.slice(0, 4).map((e) => `${e.name} ${rupees(e.s.amount)}`).join(', ');
    return rows.length ? { ...PLAIN, headline: rupees(rows.reduce((n, e) => n + e.s.amount, 0)), after: copy.after, text: copy.made(rows.length, list) } : { ...PLAIN, headline: copy.none };
  }
  if (fact === 'charged') {
    const copy = plainFactCopy[lang].charged;
    const plans = running(l.spends, now, l.choices).filter((u) => repeatIs(u, l) === 'plan');
    const rows = plans.flatMap((u) => chargesOf(u, l.spends).filter((s) => inMonth(s.at, now) && Date.parse(s.at) <= +now)).sort((a, b) => a.at.localeCompare(b.at));
    const [next] = plans.filter((u) => inMonth(u.on.toISOString(), now) && u.on > now).sort((a, b) => +a.on - +b.on);
    const text = next ? copy.next(next.merchant, next.amount, longDate(next.on, lang)) : '';
    if (!rows.length) return { ...PLAIN, headline: copy.none, text };
    return { ...PLAIN, headline: rupees(rows.reduce((n, s) => n + paidOf(s), 0)), after: copy.after(rows.length), text, lines: rows.map((s) => copy.line(s.merchant, paidOf(s), longDate(new Date(s.at), lang))) };
  }
  if (fact === 'next_one') {
    const copy = plainFactCopy[lang].nextOne;
    const named = chargesSaid(heard, l, now);
    const rows = (named.length ? named : running(l.spends, now, l.choices).filter((u) => repeatIs(u, l) === kindIn(heard))).sort((a, b) => +a.on - +b.on);
    if (!rows.length) return undefined;
    const [one, ...more] = rows;
    return more.length ? { ...PLAIN, headline: rupees(rows.reduce((n, u) => n + u.amount, 0)), after: copy.all(rows.length), text: '', lines: rows.map((u) => copy.line(u.merchant, u.amount, longDate(u.on, lang))) }
      : { ...PLAIN, headline: rupees(one.amount), after: copy.after(one.merchant), text: copy.next(longDate(one.on, lang)) };
  }
  if (fact === 'due') {
    const copy = plainFactCopy[lang].due;
    const by = dueBy(heard, now);
    if (!by) return undefined;
    const line = planCopy[lang].noRepeat.line;
    const a = accountsNow(l.told ?? [], l.spends, now);
    if (a.reading || a.uncertainCard) return undefined;
    const bills = a.cards.flatMap((c) => (c.bill && c.bill.left > 0 ? [{ amount: c.bill.left, on: dayOf(c.bill.due) }] : []));
    const soon = [...running(l.spends, now, l.choices).map((u) => ({ name: u.merchant, amount: u.amount, on: u.on })), ...bills.map((b) => ({ ...b, name: copy.card }))].filter((x) => x.on <= by).sort((a, b) => +a.on - +b.on);
    const later = bills.filter((b) => b.on > by).sort((a, b) => +a.on - +b.on)[0];
    const text = later ? copy.cardNext(later.amount, longDate(later.on, lang)) : '';
    return soon.length ? { ...PLAIN, headline: rupees(soon.reduce((n, x) => n + x.amount, 0)), after: copy.after(longDate(by, lang)), text, lines: soon.map((x) => line(x.name, x.amount, longDate(x.on, lang))) } : { ...PLAIN, headline: copy.none(longDate(by, lang)), text };
  }
  const copy = plainFactCopy[lang].lasts;
  const till = tillPayday(l, now);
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

/** What a new limit would leave, with nothing changed. */
export function ifLimitAnswer(budget: string, limit: number, l: World, now: Date, lang: Lang): AskAnswer {
  const c = l.categories.find((x) => x.id === budget)!;
  const { spent, planned = 0 } = categoryState(c, l.spends, now);
  const [copy, w, left] = [plainFactCopy[lang].ifLimit, categoryWords(lang, c), limit - spent];
  return { ...PLAIN, tone: left < 0 ? 'low' : 'plain', headline: rupees(Math.abs(left)), after: left < 0 ? copy.over(w) : copy.left(w), text: `${copy.spent(spent - planned)} ${copy.stays(c.limit)}` };
}
/** "How much of that was food?" after what skipping kept. */
export function skippedAnswer(budget: string, l: World, now: Date, lang: Lang): AskAnswer {
  const copy = plainFactCopy[lang].skipped;
  const w = categoryWords(lang, l.categories.find((x) => x.id === budget)!);
  const mine = skipsIn(l.skips, now).filter((x) => x.categoryId === budget).sort((a, b) => b.amount - a.amount);
  const { count, amount, how } = sumOf(mine);
  if (!count) return { ...PLAIN, headline: copy.none(w) };
  const lines = mine.slice(0, 6).map((x) => copy.line(x.item, x.amount ? skipAmount(lang, sumOf([x])) : skipsCopy[lang].noAmount));
  return amount ? { ...PLAIN, tone: 'saved', headline: rupees(amount), after: withTail(lang, how, copy.after(w)), text: '', lines } : { ...PLAIN, headline: skipsCopy[lang].inMonth(count, monthName(now, lang)), text: '', lines };
}
/** An answer the phone has ready, as something to read for the turn. */
export const reads = (of: StatusArgs['of'], make: (lang: Lang) => AskAnswer, lang: Lang): Read => ({ name: 'status', args: { of }, worked: true, run: async (ctx) => answerCard(make(lang), aloud(make('en-IN')), ctx) });

/** The server knows these questions by the part of `status` they belong to. */
const OF: Record<Fact, StatusArgs['of']> = { rent: 'bills', pay: 'next_month', lasts: 'bank', payday: 'next_month', arrived: 'next_month', over: 'left', on_card: 'card', due: 'bills', charged: 'bills', next_one: 'bills', new_emi: 'next_month', a_day: 'left', cushion: 'next_month' };
export function factRead(heard: string, l: World, now: Date, lang: Lang): Read | undefined {
  const fact = factIn(heard, now) ?? (ASKS.test(heard) && !saidPrices(heard).length && chargesSaid(heard, l, now).length ? 'next_one' : undefined);
  const a = fact && factAnswer(fact, l, now, lang, heard);
  return a && { name: 'status', args: { of: OF[fact] }, worked: true, run: async (ctx) => {
    const text = aloud(factAnswer(fact, l, now, 'en-IN', heard)!);
    const pace = fact === 'cushion' ? fundPace(firstRupees(text) ?? 0, ctx) : undefined;
    // The EMI of something they only think of is as much an EMI as the ones they pay.
    const emi = fact === 'new_emi' ? firstRupees(text) : undefined;
    const facts = pace?.facts ?? (emi ? (['bill', 'monthly', 'each', 'suggested'] as const).map((is) => ({ amount: emi, is, of: 'loan' })) : undefined);
    return { ...answerCard(a, joined([text, pace?.text]), ctx), ...(facts && { facts }) };
  } };
}
