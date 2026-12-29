import type { AskAnswer } from '../../core/ask.ts';
import { bankOf, isCard } from '../../core/banks.ts';
import { bookOf, type Entry } from '../../core/book.ts';
import { longDate, rupees } from '../../core/format.ts';
import { draw, type Money, type Screen } from '../../core/screen.ts';
import { paidOf } from '../../core/share.ts';
import type { Lang } from '../../core/types.ts';
import { brandIn } from '../../core/where.ts';
import { agentCopy } from '../../i18n/agent.ts';
import { askedCopy } from '../../i18n/asked.ts';
import { cardFactCopy } from '../../i18n/cardFacts.ts';
import { BIGGEST } from '../../services/asked.ts';
import { guessCategory, saidPrices } from '../../services/parse.ts';
import type { World } from './context.ts';
import { asksLast } from './followUps.ts';
import { phoneReads, type Read } from './phone.ts';
import { reads } from './plainFacts.ts';
import type { Turn } from './types.ts';

/** "The costliest one", "the last one", "which card was that on?": one payment out of those that were just on the screen. */

const USED = /\b(?:which|what|kaun ?s[aei]|kis) (?:card|account|bank)\b(?!.*\b(?:should|best|better)\b)(?=.*\b(?:did|used|paid|was|tha|thi|the|kiy[ae]|diy[ae]|diye|bhar[ae])\b)|\bhow did i pay\b|(?:किस|कौन ?से) (?:कार्ड|अकाउंट|खाते|बैंक)(?=.*(?:दिय|दिए|किय|था|थे|भर))|कोणत्या (?:कार्ड|खात्या|बँके)\S*(?=.*(?:दिल|केल|भरल|होत))/i;
const HOW_MUCH_WAS_IT = /^\s*(?:and |aur |और |आणि )?(?:how much was (?:it|that)|what did (?:it|that) cost|kitne k[aie] th[aei](?: w\w+)?|w\w+ kitne k[aie] th[aei]|(?:वो |वह )?कितने (?:का|की|के) (?:था|थी|थे)(?: (?:वो|वह))?|(?:ते |तो )?किती(?:चा|ची|चं|ला) होत\S*)\s*[?？।.]*\s*$/i;

/** "And the second biggest?" */
const SECOND = /\b(?:second|2nd|next|doosr[aei]|dusr[aei])\b|दूसर|दुसर/i;
const THIRD = /\b(?:third|3rd|teesr[aei]|tisr[aei])\b|तीसर|तिसर/i;
const lookedAt = (last: Screen | undefined) => last?.looks.flatMap((x) => ('of' in x && x.of ? [x.of] : []))[0];
const narrow = (of: Money | undefined) => !!of && !!(of.names || of.budget || of.span || of.period !== 'this_month');
/** Every payment the last picture was about, the largest first. */
function rowsOf(of: Money, l: World, now: Date): Entry[] {
  const drawn = draw({ as: 'list', of, order: 'largest' }, l, now);
  const { byId } = bookOf(l.spends);
  return drawn?.as === 'list' ? drawn.ids.flatMap((id) => byId.get(id) ?? []) : [];
}
const one = (e: Entry, heard: string, say: string): Read => {
  const [row] = phoneReads({ looks: [{ as: 'picked', title: e.name, ids: [e.s.id] }] }, heard);
  return { ...row, run: async (ctx) => ({ ...(await row.run(ctx)), say }) };
};
const dayOf = (e: Entry, lang: Lang) => longDate(new Date(e.ts), lang);

function paidWith(rows: Entry[], lang: Lang): AskAnswer {
  const copy = askedCopy[lang].paidWith;
  const by = new Map<string, number>();
  for (const e of rows) if (e.s.account) by.set(e.s.account, (by.get(e.s.account) ?? 0) + paidOf(e.s));
  const accounts = [...by].sort((a, b) => b[1] - a[1]);
  const called = (account: string) => (isCard(account) ? cardFactCopy[lang].name(bankOf(account).replace(/ card$/i, '')) : bankOf(account));
  const [first, ...more] = accounts;
  const plain = { after: '', fraction: 0, tone: 'plain', text: '' } as const;
  if (!first) return { ...plain, headline: copy.unknown };
  const headline = isCard(first[0]) ? copy.card(called(first[0])) : copy.bank(called(first[0]));
  if (more.length) return { ...plain, headline, lines: accounts.slice(0, 5).map(([x, n]) => copy.line(called(x), n)) };
  return { ...plain, headline, text: rows.length <= 3 ? rows.map((e) => copy.row(e.name, paidOf(e.s), dayOf(e, lang))).join(' ') : '' };
}

/** "What was that 480 payment?" An amount on one of their payments says which one they mean. */
const ASKS_WHICH = /\b(?:what|which|who|whom|where|kya|kis\w*|kaun\w*|kaha\w*|kon\w*|kuth\w*)\b|क्या|किस|कौन|कहाँ|कहां|कोण|कुठ|काय/i;
const A_PAYMENT = /\b(?:payments?|transactions?|charges?|debit\w*|spent|spend|paid|went|was|tha|thi|the|gay[ae]|gaye|gel[ae]|kat[ae]|diy[ae]|diye)\b|पेमेंट|(?:था|थी|थे|गया|गए|कटा|कटे|दिया|दिए|गेले|कापले)(?![\p{L}\p{M}])/iu;
const NOT_ONE = /\b(?:can|could|should|will|would|if|left|under|below|above|over|more|less|budget|limit|sak\w*|bach\w*|goal|what if|split|each)\b|सक|बच|बजट|बजेट|अगर|जर|ऊपर|वर /i;
function ofAmount(heard: string, l: World, now: Date): Entry[] | undefined {
  const [amount, more] = saidPrices(heard);
  if (!amount || more || !ASKS_WHICH.test(heard) || !A_PAYMENT.test(heard) || NOT_ONE.test(heard)) return undefined;
  const from = +new Date(now.getFullYear(), now.getMonth() - 2, 1);
  const rows = bookOf(l.spends).rows.filter((e) => e.paid && e.ts >= from && e.ts <= +now && Math.round(paidOf(e.s)) === amount).sort((a, b) => b.ts - a.ts);
  return rows.length ? rows : undefined;
}

const OF_PLACES = /\b(?:stores?|shops?|apps?|places?|budgets?|category|categories|dukaan|jagah)\b|दुकान|जगह|ठिकाण/i;
export function thatOne(heard: string, last: Screen | undefined, before: Turn | undefined, l: World, lang: Lang, now: Date): Read[] | undefined {
  const same = ofAmount(heard, l, now);
  if (same?.length === 1) return [one(same[0], heard, askedCopy[lang].thisOne(same[0].name, paidOf(same[0].s), dayOf(same[0], lang)))];
  if (same) return phoneReads({ looks: [{ as: 'picked', title: rupees(paidOf(same[0].s)), ids: same.slice(0, 6).map((e) => e.s.id) }] }, heard);
  const words = heard.trim().split(/\s+/).length;
  if (words > 12 || saidPrices(heard).length) return undefined;
  const { byId, rows } = bookOf(l.spends);
  const picked = before?.cards.flatMap((c) => (c.is === 'look' && c.look.as === 'picked' ? c.look.ids : [])) ?? [];
  const of = lookedAt(last);
  const brand = brandIn(heard);
  if (USED.test(heard)) {
    const mine = brand ? rows.filter((e) => e.paid && e.name === brand).sort((a, b) => b.ts - a.ts).slice(0, 1) : picked.length ? picked.flatMap((id) => byId.get(id) ?? []) : of && narrow(of) ? rowsOf(of, l, now) : [];
    return mine.length ? [reads('card', (x) => paidWith(mine, x), lang)] : undefined;
  }
  if (brand || guessCategory(heard, l.categories)) return undefined;
  if (picked.length === 1 && HOW_MUCH_WAS_IT.test(heard)) { const e = byId.get(picked[0]); return e && [one(e, heard, askedCopy[lang].thisOne(e.name, paidOf(e.s), dayOf(e, lang)))]; }
  const nth = BIGGEST.test(heard) ? (SECOND.test(heard) ? 1 : THIRD.test(heard) ? 2 : 0) : 0;
  if (nth && !OF_PLACES.test(heard)) { const row = rowsOf(of ?? { period: 'this_month' }, l, now)[nth]; return row && [one(row, heard, askedCopy[lang].thisOne(row.name, paidOf(row.s), dayOf(row, lang)))]; }
  if (!of || !narrow(of) || words > 9) return undefined;
  if (BIGGEST.test(heard) && !/\b(?:month|mahin\w*|overall|ever|stores?|shops?|apps?|places?|budgets?|dukaan|jagah)\b|महीन|महिन|दुकान|जगह|ठिकाण/i.test(heard)) { const [top] = rowsOf(of, l, now); return top && [one(top, heard, askedCopy[lang].topOne(top.name, paidOf(top.s), dayOf(top, lang)))]; }
  if (asksLast(heard) && of.names?.length) { const top = rowsOf(of, l, now).sort((a, b) => b.ts - a.ts)[0]; return top && [one(top, heard, agentCopy[lang].lastOne(top.name, paidOf(top.s), dayOf(top, lang)))]; }
  return undefined;
}
