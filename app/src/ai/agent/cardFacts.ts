import { accountsNow, keptOf, type CardNow } from '../../core/accounts.ts';
import type { AskAnswer } from '../../core/ask.ts';
import { bankOf } from '../../core/banks.ts';
import { longDate, rupees } from '../../core/format.ts';
import { dayKey } from '../../core/money.ts';
import type { Lang } from '../../core/types.ts';
import { accountCopy } from '../../i18n/accounts.ts';
import { askedCopy } from '../../i18n/asked.ts';
import { cardFactCopy } from '../../i18n/cardFacts.ts';
import { plainFactCopy } from '../../i18n/plainFacts.ts';
import type { World } from './context.ts';
import type { Read } from './phone.ts';
import { aloud, answerCard } from './tools/status.ts';

/**
 * Questions about one card, or one part of a card. The answer to "how much do I owe?" is never good enough for them: the
 * minimum, the free limit and another bank's card are different amounts.
 */

type Ask = 'bill' | 'owed' | 'due' | 'only_minimum' | 'minimum' | 'limit' | 'since' | 'after_card' | 'after_bill';
const CARD = /\bcards?\b|\bcredit\b|कार्ड|क्रेडिट/i;
const BANK = /\bbank\b|\baccount\b|\bkhat[ae]\b|बैंक|बँक|खात[ाेय]|अकाउंट/i;
const OWED = /\b(?:bill|dues?|owe[ds]?|outstanding|baa?ki|balance)\b|\bhow much\b|\bkitn\w*|\bkiti\b|बिल|बकाया|बाकी|थकबाकी|कितन|किती/i;
const SINCE = /\b(?:after|since)\b.*\b(?:statement|bill)\b|\b(?:bill|statement) ke baad\b|(?:बिल|स्टेटमेंट) के बाद|(?:बिला|स्टेटमेंट)नंतर/i;
const MINIMUM = /\bmin(?:imum)? (?:due|payment|amount|to pay)\b|\bminimum\b.*\b(?:card|bill|pay)\b|मिनिमम/i;
/** "What if I pay only the minimum?" */
const ONLY_LEAST = /\b(?:only|just|sirf|bas|if)\b.*\bminimum\b|\bminimum\b.*\b(?:only|bhar\w*|happens?|toh?)\b|(?:सिर्फ़?|सिर्फ|बस|फक्त|अगर|जर).*मिनिमम|मिनिमम.*(?:भर|तो|तर)/i;
const WHEN = /\bwhen\b|\b(?:last|due) date\b|\bkab\b|कब|कधी|आखिरी तारीख|शेवटची तारीख/i;
/** "Is that bill settled?" */
const SETTLED = /\b(?:is|has|was|did)\b.*\b(?:settled|paid|cleared)\b|\bbhar (?:diya|chuk\w*|gaya)\b|(?:बिल|वो|वह|ते).*(?:भर (?:दिया|चुक|गया)|चुका दिया|भरल|भरून झाल)/i;
const LIMIT = /\b(?:available|free|unused|remaining|left)\b.*\b(?:limit|credit)\b|\bcredit limit\b|\bcard\b.*\blimit\b|\blimit\b.*\bcard\b|क्रेडिट लिमिट|कार्ड.*लिमिट|लिमिट.*कार्ड/i;
const STAYS = /\b(?:left|remain\w*|stays?|bach\w*|ur(?:el|til|tat)\w*)\b|बच|उर/i;
const HAVE = /\bhave\b|\bpaying\b|\brahega\b|\brahenge\b|रहेग|रहेंगे|राहील|^\s*(?:(?:ok|okay|and|so|then|aur)[\s,]+)*(?:how much|kitna)\b.{0,12}\b(?:after|baad)\b/i;
const BILL = /\bbill\b|बिल/i;
const PAYING_IT = /\b(?:after|once|if|minus|less|without|subtract\w*|take away|side me(?:in)?|hata\w*|nikal\w*|bhar\w*|chuka\w*|cut)\b|के बाद|अलग|हटा|निकाल|भर|चुका|वजा|नंतर/i;
/** What was bought with it, or which card to use, are other questions. */
const OTHER = /\bspen[dt]\w*|\bbought\b|\bkharch\w*|\bwhich\b|\bbest\b|\bshould\b|\bremind\b|\bpay (?:my|the|off)\b.*\b(?:for me|now)\b|खर्च|कौन|कोणत/i;

const first = (account: string) => bankOf(account).replace(/ card$/i, '');
/** The card of the bank they name: "SBI", "my HDFC card". */
export const namedIn = <T extends Pick<CardNow, 'account'>>(heard: string, cards: T[]) => cards.filter((k) => new RegExp(`(?<![\\p{L}\\p{M}])${first(k.account).split(' ')[0]}(?![\\p{L}\\p{M}])`, 'iu').test(heard));

function askIn(heard: string, named: boolean): Ask | undefined {
  // "How much will I have after the card bill?" is about the bank, and "how much since the bill?" about the card.
  if (SINCE.test(heard) && CARD.test(heard) && !/\bsince\b/i.test(heard) && !OTHER.test(heard) && !/[₹\d]{3,}/.test(heard) && (STAYS.test(heard) || HAVE.test(heard))) return 'after_bill';
  if (SINCE.test(heard) && (CARD.test(heard) || named)) return 'since';
  if (OTHER.test(heard) || /[₹\d]{3,}/.test(heard)) return undefined;
  if (ONLY_LEAST.test(heard)) return 'only_minimum';
  if (MINIMUM.test(heard)) return 'minimum';
  if (LIMIT.test(heard) || (named && /\blimit\b|लिमिट/i.test(heard))) return 'limit';
  if (CARD.test(heard) && BANK.test(heard) && STAYS.test(heard) && PAYING_IT.test(heard)) return 'after_card';
  if (named && BILL.test(heard) && !/\bowe|outstanding/i.test(heard)) return 'bill';
  return named && OWED.test(heard) && (CARD.test(heard) || /\b(?:owe[ds]?|dues?|bill|outstanding)\b|बकाया|थकबाकी/i.test(heard)) ? 'owed' : undefined;
}

const PLAIN = { after: '', fraction: 0, tone: 'plain', text: '' } as const;
function cardAnswer(ask: Ask, named: CardNow[], l: World, now: Date, lang: Lang): AskAnswer | undefined {
  const copy = cardFactCopy[lang];
  const told = l.told ?? [];
  const { cards, settled, inBank, onCards, next, reading } = accountsNow(told, l.spends, now);
  if (reading || named.length > 1) return undefined;
  const bill = named.length ? named[0].bill : next;
  const day = (iso: string) => longDate(new Date(iso.length === 10 ? `${iso}T00:00:00` : iso), lang);
  const late = bill && bill.due < dayKey(now) ? accountCopy[lang].page.was(bill.left, day(bill.due)) : undefined;
  if (ask === 'after_card') {
    if ((named.length ? named : cards).some((k) => !k.billed)) return undefined;
    const owed = named[0]?.owed ?? onCards;
    if (inBank === undefined || !owed) return undefined;
    const left = inBank - owed;
    return { ...PLAIN, here: true, tone: left < 0 ? 'low' : 'plain', headline: rupees(Math.abs(left)), after: left < 0 ? accountCopy[lang].sheet.short : copy.afterCard.after, text: late ?? (bill && bill.left < owed ? copy.afterCard.bill(bill.left, day(bill.due)) : ''), sum: [{ name: accountCopy[lang].bank, amount: inBank }, { name: copy.afterCard.card, amount: owed }] };
  }
  if (ask === 'after_bill') return inBank === undefined || !bill ? undefined : { ...PLAIN, tone: inBank < bill.left ? 'low' : 'plain', headline: rupees(Math.abs(inBank - bill.left)), after: inBank < bill.left ? accountCopy[lang].sheet.short : copy.afterBill.after, text: late ?? copy.afterBill.bill(bill.left, day(bill.due)) };
  const k = named[0] ?? (next && cards.find((c) => c.bill === next)) ?? [...cards].sort((a, b) => b.owed - a.owed)[0] ?? settled?.[0];
  if (!k) return undefined;
  const card = copy.name(first(k.account));
  if (ask === 'bill' && k.billed && !k.bill) return { ...PLAIN, headline: accountCopy[lang].page.paid };
  if (ask === 'bill') return k.bill && { ...PLAIN, headline: rupees(k.bill.left), after: copy.owed.after(card), text: late ?? accountCopy[lang].page.due(k.bill.left, day(k.bill.due)) };
  if (!k.billed && ask !== 'limit') return ask === 'since' ? undefined : { ...PLAIN, headline: accountCopy[lang].page.noBill };
  if (ask === 'owed') {
    if (k.owed) return { ...PLAIN, here: true, headline: rupees(k.owed), after: copy.owed.after(card), text: k.bill ? late ?? copy.owed.due(k.bill.left, day(k.bill.due)) : '' };
    const last = told.filter((r) => r.kind === 'bill' && r.account === k.account && Date.parse(r.at) <= +now).sort((a, b) => b.at.localeCompare(a.at))[0];
    return { ...PLAIN, headline: copy.owed.none(card), text: last ? copy.owed.paid(last.amount) : '' };
  }
  if (ask === 'due') {
    if (late) return { ...PLAIN, tone: 'low', headline: late };
    const bill = k.bill;
    return bill && { ...PLAIN, headline: day(bill.due), after: askedCopy[lang].due.after(card), text: askedCopy[lang].due.text(bill.left, bill.least) };
  }
  if (ask === 'only_minimum') {
    if (late) return { ...PLAIN, tone: 'low', headline: late };
    if (!k.bill?.least) return undefined;
    const say = askedCopy[lang].minimum;
    return { ...PLAIN, here: true, tone: 'low', headline: rupees(k.bill.left - k.bill.least), after: say.after(card), text: say.text(k.bill.least, day(k.bill.due)) };
  }
  if (ask === 'minimum') {
    if (!k.bill) return { ...PLAIN, headline: copy.minimum.none };
    if (late) return { ...PLAIN, tone: 'low', headline: late };
    const text = copy.minimum.bill(k.bill.left, day(k.bill.due));
    return k.bill.least ? { ...PLAIN, here: true, headline: rupees(k.bill.least), after: copy.minimum.after(card), text } : { ...PLAIN, headline: copy.minimum.unknown, text };
  }
  if (ask === 'limit') {
    const at = (x: CardNow) => told.filter((r) => r.kind === 'limit' && r.account === x.account && Date.parse(r.at) <= +now).map((r) => r.at).sort().at(-1);
    if (k.limit === undefined) return { ...PLAIN, headline: copy.limit.unknown(card) };
    const others = named.length ? [] : cards.filter((x) => x !== k && x.limit !== undefined);
    return { ...PLAIN, here: true, headline: rupees(k.limit), after: copy.limit.after(card), text: at(k) ? copy.limit.said(day(at(k)!)) : '', ...(others.length && { lines: others.map((x) => copy.limit.line(copy.name(first(x.account)), x.limit!)) }) };
  }
  const bought = k.bought.filter((s) => keptOf(s) > 0);
  const rows = bought.slice(0, 4).map((s) => `${s.merchant} ${rupees(keptOf(s))}`).join(', ');
  return k.since ? { ...PLAIN, headline: rupees(k.since), after: copy.since.after(card), text: plainFactCopy[lang].onCard.made(bought.length, rows) } : { ...PLAIN, headline: copy.since.none(card) };
}

/** `before` is what was asked and answered just before: "And the SBI one?" asks the same of another card, and "is that bill settled?" of the same one. */
export function cardRead(heard: string, before: { heard: string; say: string }, l: World, now: Date, lang: Lang): Read | undefined {
  const a = accountsNow(l.told ?? [], l.spends, now);
  const cards = [...a.cards, ...(a.settled ?? [])];
  if (!cards.length) return undefined;
  const mine = namedIn(heard, cards);
  const short = heard.trim().split(/\s+/).length <= 8;
  const said = `${before.heard} ${before.say}`;
  const earlier = mine.length ? [] : namedIn(said, cards);
  const due = WHEN.test(heard) && !OTHER.test(heard) && short && (CARD.test(heard) || mine.length > 0 || CARD.test(said)) && !/\bnext\b|\bdid\b|अगल|पुढ/i.test(heard);
  const settled = SETTLED.test(heard) && !CARD.test(heard) && short && earlier.length > 0;
  // "Bill bhar du to kya bachega?" after the bank's balance.
  const afterBill = BILL.test(heard) && STAYS.test(heard) && PAYING_IT.test(heard) && !OTHER.test(heard) && (BANK.test(heard) || BANK.test(said));
  const ask = (afterBill ? 'after_bill' as const : settled ? 'owed' as const : due ? 'due' as const : askIn(heard, mine.length > 0)) ?? (short && mine.length ? askIn(before.heard, namedIn(before.heard, cards).length > 0) : undefined);
  const named = mine.length ? mine : short ? earlier : [];
  const answer = (x: Lang) => (ask ? cardAnswer(ask, named, l, now, x) : undefined);
  const result = answer(lang);
  return result && { name: 'status', args: { of: 'card' }, worked: true, run: async (ctx) => {
    const least = ask === 'only_minimum' && a.cards.map((k) => k.bill).find((b) => b?.least);
    // The question is whether to, so the figures alone don't answer it.
    const first = least && a.inBank !== undefined ? ` Say this first: no, not only the minimum. ${a.inBank >= least.left ? `The bank has the whole bill, ${rupees(least.left)}, so pay all of it by ${longDate(new Date(`${least.due.slice(0, 10)}T00:00:00`), 'en-IN')}` : `The whole bill is ${rupees(least.left)}. Pay as far above the minimum as they can, and the rest when pay comes`}.` : '';
    return answerCard(result, `${aloud(answer('en-IN')!)}${first}`, ctx);
  } };
}
