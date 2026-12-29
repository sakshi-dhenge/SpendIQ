import { accountsNow, type CardNow } from '../../core/accounts.ts';
import type { AskAnswer } from '../../core/ask.ts';
import { bankOf } from '../../core/banks.ts';
import { longDate, rupees } from '../../core/format.ts';
import type { Lang } from '../../core/types.ts';
import { accountCopy } from '../../i18n/accounts.ts';
import { cardFactCopy } from '../../i18n/cardFacts.ts';
import { plainFactCopy } from '../../i18n/plainFacts.ts';
import type { World } from './context.ts';
import type { Read } from './phone.ts';
import { aloud, answerCard } from './tools/status.ts';

/**
 * Questions about one card, or one part of a card. The answer to "how much do I owe?" is never good enough for them: the
 * minimum, the free limit and another bank's card are different amounts.
 */

type Ask = 'owed' | 'minimum' | 'limit' | 'since' | 'after_card';
const CARD = /\bcards?\b|\bcredit\b|कार्ड|क्रेडिट/i;
const BANK = /\bbank\b|\baccount\b|\bkhat[ae]\b|बैंक|बँक|खात[ाेय]|अकाउंट/i;
const OWED = /\b(?:bill|dues?|owe[ds]?|outstanding|baa?ki|balance)\b|\bhow much\b|\bkitn\w*|\bkiti\b|बिल|बकाया|बाकी|थकबाकी|कितन|किती/i;
const SINCE = /\b(?:after|since)\b.*\b(?:statement|bill)\b|\b(?:bill|statement) ke baad\b|(?:बिल|स्टेटमेंट) के बाद|(?:बिला|स्टेटमेंट)नंतर/i;
const MINIMUM = /\bmin(?:imum)? (?:due|payment|amount|to pay)\b|\bminimum\b.*\b(?:card|bill|pay)\b|मिनिमम/i;
const LIMIT = /\b(?:available|free|unused|remaining|left)\b.*\b(?:limit|credit)\b|\bcredit limit\b|\bcard\b.*\blimit\b|\blimit\b.*\bcard\b|क्रेडिट लिमिट|कार्ड.*लिमिट|लिमिट.*कार्ड/i;
const STAYS = /\b(?:left|remain\w*|stays?|bach\w*|ur(?:el|til|tat)\w*)\b|बच|उर/i;
const PAYING_IT = /\b(?:after|once|if|minus|less|without|subtract\w*|take away|side me(?:in)?|hata\w*|nikal\w*|bhar\w*|chuka\w*|cut)\b|के बाद|अलग|हटा|निकाल|भर|चुका|वजा|नंतर/i;
/** What was bought with it, or which card to use, are other questions. */
const OTHER = /\bspen[dt]\w*|\bbought\b|\bkharch\w*|\bwhich\b|\bbest\b|\bshould\b|\bremind\b|\bpay (?:my|the|off)\b.*\b(?:for me|now)\b|खर्च|कौन|कोणत/i;

const first = (account: string) => bankOf(account).replace(/ card$/i, '');
/** The card of the bank they name: "SBI", "my HDFC card". */
export const namedIn = (heard: string, cards: CardNow[]) => cards.filter((k) => new RegExp(`(?<![\\p{L}\\p{M}])${first(k.account).split(' ')[0]}(?![\\p{L}\\p{M}])`, 'iu').test(heard));

function askIn(heard: string, named: boolean): Ask | undefined {
  if (SINCE.test(heard) && (CARD.test(heard) || named)) return 'since';
  if (OTHER.test(heard) || /[₹\d]{3,}/.test(heard)) return undefined;
  if (MINIMUM.test(heard)) return 'minimum';
  if (LIMIT.test(heard) || (named && /\blimit\b|लिमिट/i.test(heard))) return 'limit';
  if (CARD.test(heard) && BANK.test(heard) && STAYS.test(heard) && PAYING_IT.test(heard)) return 'after_card';
  return named && OWED.test(heard) && (CARD.test(heard) || /\b(?:owe[ds]?|dues?|bill|outstanding)\b|बकाया|थकबाकी/i.test(heard)) ? 'owed' : undefined;
}

const PLAIN = { after: '', fraction: 0, tone: 'plain', text: '' } as const;
function cardAnswer(ask: Ask, named: CardNow[], l: World, now: Date, lang: Lang): AskAnswer | undefined {
  const copy = cardFactCopy[lang];
  const told = l.told ?? [];
  const { cards, inBank, onCards, next } = accountsNow(told, l.spends, now);
  const day = (iso: string) => longDate(new Date(iso.length === 10 ? `${iso}T00:00:00` : iso), lang);
  if (ask === 'after_card') {
    if (inBank === undefined || !onCards) return undefined;
    const left = inBank - onCards;
    return { ...PLAIN, here: true, tone: left < 0 ? 'low' : 'plain', headline: rupees(left), after: copy.afterCard.after, text: next && next.left < onCards ? copy.afterCard.bill(next.left, day(next.due)) : '', sum: [{ name: accountCopy[lang].bank, amount: inBank }, { name: copy.afterCard.card, amount: onCards }] };
  }
  const k = (named.length ? named : [...cards].sort((a, b) => Number(!!b.bill) - Number(!!a.bill) || b.owed - a.owed))[0];
  if (!k) return undefined;
  const card = copy.name(first(k.account));
  if (ask === 'owed') {
    if (k.owed) return { ...PLAIN, here: true, headline: rupees(k.owed), after: copy.owed.after(card), text: k.bill ? copy.owed.due(k.bill.left, day(k.bill.due)) : '' };
    const last = told.filter((r) => r.kind === 'bill' && r.account === k.account).sort((a, b) => b.at.localeCompare(a.at))[0];
    return { ...PLAIN, headline: copy.owed.none(card), text: last ? copy.owed.paid(last.amount) : '' };
  }
  if (ask === 'minimum') {
    if (!k.bill) return { ...PLAIN, headline: copy.minimum.none };
    const text = copy.minimum.bill(k.bill.left, day(k.bill.due));
    return k.bill.least ? { ...PLAIN, here: true, headline: rupees(k.bill.least), after: copy.minimum.after(card), text } : { ...PLAIN, headline: copy.minimum.unknown, text };
  }
  if (ask === 'limit') {
    const at = (x: CardNow) => told.filter((r) => r.kind === 'limit' && r.account === x.account).map((r) => r.at).sort().at(-1);
    if (k.limit === undefined) return { ...PLAIN, headline: copy.limit.unknown(card) };
    const others = named.length ? [] : cards.filter((x) => x !== k && x.limit !== undefined);
    return { ...PLAIN, here: true, headline: rupees(k.limit), after: copy.limit.after(card), text: at(k) ? copy.limit.said(day(at(k)!)) : '', ...(others.length && { lines: others.map((x) => copy.limit.line(copy.name(first(x.account)), x.limit!)) }) };
  }
  const rows = k.bought.slice(0, 4).map((s) => `${s.merchant} ${rupees(s.shared?.paid ?? s.amount)}`).join(', ');
  return k.since ? { ...PLAIN, headline: rupees(k.since), after: copy.since.after(card), text: plainFactCopy[lang].onCard.made(k.bought.length, rows) } : { ...PLAIN, headline: copy.since.none(card) };
}

/** `before` is what they asked just before: "And the SBI one?" asks the same of another card. */
export function cardRead(heard: string, before: string, l: World, now: Date, lang: Lang): Read | undefined {
  const { cards } = accountsNow(l.told ?? [], l.spends, now);
  if (!cards.length) return undefined;
  const named = namedIn(heard, cards);
  const short = heard.trim().split(/\s+/).length <= 6;
  const ask = askIn(heard, named.length > 0) ?? (short && named.length ? askIn(before, namedIn(before, cards).length > 0) : undefined);
  const answer = (x: Lang) => (ask ? cardAnswer(ask, named, l, now, x) : undefined);
  const a = answer(lang);
  return a && { name: 'status', args: { of: 'card' }, run: async (ctx) => answerCard(a, aloud(answer('en-IN')!), ctx) };
}
