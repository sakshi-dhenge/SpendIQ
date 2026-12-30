import { bookOf, isSpent, monthOf } from '../../core/book.ts';
import { longDate, rupees } from '../../core/format.ts';
import { goalState } from '../../core/goal.ts';
import { accountsNow } from '../../core/accounts.ts';
import { categoryState, hasGoal } from '../../core/money.ts';
import { moneyNow } from '../../core/moneyNow.ts';
import { monthsOf } from '../../core/months.ts';
import { brandIn } from '../../core/where.ts';
import { nextMonth } from '../../brain/nextMonth.ts';
import { guessCategory, saidPrices } from '../../services/parse.ts';
import { monthSoFar } from './aware.ts';
import { planCopy } from '../../i18n/plan.ts';
import { SORTS } from './bills.ts';
import { payeeOf, type ToolCtx } from './context.ts';
import { bank, cardName, changesOf, day, joined, listed, nextPay, partOf, whyQuiet } from './facts.ts';
import { type Due, dueRow, duesOf, lateLine, unsureLine } from './sheet.ts';
import type { Fact } from './meaning.ts';

/** What their month asks of them: the bills to come in one order, what to put aside, what was the largest and why something is high. */

type Told = { text: string; facts: Fact[] };
type Last = { heard: string; say: string } | undefined;
const words = (x: string) => x.trim().split(/\s+/).length;
const sum = (all: number[]) => all.reduce((n, x) => n + x, 0);
const freeOf = ({ l, now }: ToolCtx) => { const free = moneyNow({ ...l, told: l.told ?? [] }, now, l.choices).free?.free; return free === undefined ? undefined : Math.round(free); };
const near = (d: Date, now: Date) => { const n = Math.round((+new Date(d.getFullYear(), d.getMonth(), d.getDate()) - +new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 86_400_000); return n === 0 ? 'today' : n === 1 ? 'tomorrow' : `on ${day(d)}`; };

const CARDS_DUE = /\b(?:cards?|credit)\b.*\b(?:due|owe|pay|dena|bharn\w*|bill)\b|\b(?:due|owe|pay|dena|bharn\w*|bill)\b.*\bcards?\b|(?:कार्ड).*(?:देना|भरना|भरायच|द्यायच|बिल|बाकी|बकाया)/i;
const BEFORE_PAY = /\b(?:before|until|till|by) (?:my |the )?(?:next )?(?:pay ?(?:day|check|cheque)?|salary)\b|\b(?:salary|pay|pagar)\b.{0,12}\b(?:se )?(?:pehle|pahle|tak)\b|(?:सैलरी|तनख्वाह|वेतन).{0,10}(?:से पहले|तक)|पगारा?(?:च्या)? ?(?:आधी|पर्यंत)/i;
/** "How much is due on my cards before my next pay?" */
export const asksCardsDue = (heard: string) => CARDS_DUE.test(heard) && BEFORE_PAY.test(heard) && !saidPrices(heard).length && words(heard) <= 16;
/** A bill that is late comes first, because it costs more every day. A card without a bill is said to be one, and never as nothing owed. */
export function cardsDueText(ctx: ToolCtx): Told | undefined {
  const { l, now } = ctx;
  const a = accountsNow(l.told ?? [], l.spends, now);
  if (a.reading) return undefined;
  const { pay, unsure, ...dues } = duesOf(ctx);
  const [late, soon, then] = [dues.late, dues.soon, dues.then].map((all) => all.filter((d) => d.is === 'card'));
  const none = (a.sure ?? a.cards).filter((k) => !k.billed);
  if (!late.length && !soon.length && !then.length && !none.length) return undefined;
  const before = pay ? ` before the next pay on ${day(pay.on)}` : '';
  const total = sum(soon.map((d) => d.amount));
  const next = soon.length ? `${rupees(total)} is due${before}: ${listed(soon.map(dueRow))}` : `no ${late.length ? 'other ' : ''}card bill that is known falls due${before}`;
  return {
    text: joined([
      late.length > 0 ? `Say this first: ${late.length === 1 ? 'one bill is late' : `${late.length} bills are late`}. ${lateLine(ctx)}\nThen: ${next}.` : `Say this first: ${next}.`,
      !soon.length && then[0] && `The one after it: ${dueRow(then[0])}.`,
      !pay && 'Which day their next pay comes isn\'t known. Say so in a few words, because they asked up to that day.',
      unsure.length > 0 && unsureLine(unsure),
      none.length > 0 && `Not known: what is due on ${listed(none.map((k) => cardName(k.account)))}, because no bill for ${none.length === 1 ? 'it' : 'them'} was seen in their messages. Nothing is being read now, so don't ask them to wait. The card's own app shows it.`,
      'Two or three sentences.',
    ]),
    facts: total ? [{ amount: total, is: 'bill', of: 'due' }] : [],
  };
}

const LATE = /\b(?:late|overdue|missed|past due|pending|due date (?:gone|passed|nikal\w*))\b|\b(?:chhoot|chhut|reh|miss) ?ga(?:y[aei]|yi)\b|लेट|छूट गय|बाकी रह|राहिल/i;
const ANY_BILL = /\b(?:any|a|some|koi|which|kaun\w*|kon\w*|did i|have i|am i|do i have|is my|are my|kya)\b|कोई|क्या|कौन|काही|कोण/i;
/** "Is any bill late?" and "did I miss a card payment?" want a yes or a no, and not what a late fee is. */
export const asksLate = (heard: string) => LATE.test(heard) && ANY_BILL.test(heard) && /\b(?:bills?|cards?|payments?|dues?|emis?)\b|बिल|कार्ड|पेमेंट/i.test(heard) && !/\b(?:if|agar|what happens|how much|can i|should i|charges?|fees?|interest)\b|अगर|जर|क्या होगा|काय होईल/i.test(heard) && !saidPrices(heard).length && words(heard) <= 10;
export function lateText(ctx: ToolCtx): Told | undefined {
  const a = accountsNow(ctx.l.told ?? [], ctx.l.spends, ctx.now);
  if (a.reading) return undefined;
  const { late, soon, then, unsure } = duesOf(ctx);
  const [next] = [...soon, ...then];
  const none = (a.sure ?? a.cards).filter((k) => !k.billed).map((k) => cardName(k.account));
  return {
    text: joined([
      `They ask whether a bill is late. Say this first: ${late.length ? `yes. ${lateLine(ctx)}` : unsure.length ? `it can't be told for every card. ${lateLine(ctx)}` : 'no, none that you can see'}.`.replace('..', '.'),
      next && `The next one: ${dueRow(next)}.`,
      none.length > 0 && `For ${listed(none)} no bill was seen, so whether one is due there only the card's own app shows.`,
      'Two or three short sentences.',
    ]),
    facts: [],
  };
}

const ITS_DAY = /\b(?:when|by when|which day|what day|date|kab|kadhi|till when|kab tak|last day)\b|कब|कधी|तारीख/i;
const PAY_IT = /\bpay (?:it|that|this|them|those|these|both|the (?:bill|card|rest|minimum|emi)|my (?:bill|card|emi))\b|\b(?:is|are) (?:it|that|this|they|those) due\b|\bdue (?:date|on)\b|\b(?:bharn\w*|chukan\w*|den[aei]|jama)\b|भरन|चुकान|देना|भरायच|द्यायच/i;
const DUE = /\b(?:cards?|bills?|owe|minimum|emis?|loans?|rent|sips?|insurance|premium|subscri\w*)\b|कार्ड|बिल|बकाया|ईएमआई|ईएमआय|लोन|किराय|भाड/i;
/** "When do I have to pay it?", after a card or a bill, and "card ka bill kab bharna hai?" */
export const asksItsDay = (heard: string, last: Last) => ITS_DAY.test(heard) && PAY_IT.test(heard) && (DUE.test(heard) || (!!last && DUE.test(last.heard))) && !saidPrices(heard).length && words(heard) <= 12;
const COMMON = new Set(['card', 'cards', 'bill', 'bills', 'loan', 'emi', 'finance', 'bank', 'the', 'pay', 'credit', 'home']);
/** The bills that are named, or of the sort that is named. A plain "bill" is the card's, when there is one. */
function duesSaid(text: string, all: Due[]): Due[] {
  const said = new Set(text.toLowerCase().split(/[^\p{L}\p{M}\d]+/u));
  const named = all.filter((d) => d.name.toLowerCase().split(/[^\p{L}\p{M}\d]+/u).some((w) => w.length > 2 && !COMMON.has(w) && said.has(w)));
  const sort = SORTS.find(([r]) => r.test(text))?.[1] ?? (DUE.test(text) ? 'card' : undefined);
  const ofSort = all.filter((d) => d.is === sort);
  // "My HDFC EMI" is the EMI, though a card has that name too.
  const both = named.filter((d) => ofSort.includes(d));
  return both.length ? both : named.length ? named : ofSort;
}
/** Whether that is about a card, which has a picture of its own. */
export const itsCard = (heard: string, last: Last) => { const sort = [heard, last?.heard ?? ''].map((t) => (DUE.test(t) ? SORTS.find(([r]) => r.test(t))?.[1] ?? 'card' : undefined)).find((x) => x); return sort === 'card'; };
export function itsDayText(ctx: ToolCtx, heard: string, last: Last): (Told & { say?: string }) | undefined {
  const { l, now } = ctx;
  const a = accountsNow(l.told ?? [], l.spends, now);
  if (a.reading) return undefined;
  const { all, unsure } = duesOf(ctx);
  const here = duesSaid(heard, all);
  const mine = here.length || DUE.test(heard) ? here : duesSaid(last?.heard ?? '', all);
  const card = itsCard(heard, last);
  const [late, open] = [mine.filter((d) => d.when === 'late'), mine.filter((d) => d.when !== 'late')];
  const none = card ? (a.sure ?? a.cards).filter((k) => !k.billed).map((k) => cardName(k.account)) : [];
  if (!mine.length && !none.length && !(card && (a.settled?.length || unsure.length))) return undefined;
  const one = (d: Due) => `${rupees(d.amount)} by ${day(d.on)}${mine.length > 1 || d.is !== 'card' ? `, the ${d.name}` : ''}`;
  const line = planCopy[ctx.lang].noRepeat.line;
  return {
    text: joined([
      `They ask by which day it has to be paid: ${mine.length ? listed(mine.map((d) => d.name)) : 'the card bill'}. Say this first: ${late.length ? `now. ${lateLine(ctx)}` : open.length ? listed(open.map(one)) : a.settled?.length ? 'nothing is waiting, the bill is paid' : 'that day isn\'t known'}.`.replace('..', '.'),
      late.length > 0 && open.length > 0 && `Then ${listed(open.map(dueRow))}.`,
      none.length > 0 && `For ${listed(none)} no bill was seen, so its day isn't known. The card's own app shows it.`,
      card && !late.length && unsure.length > 0 && unsureLine(unsure),
      open.length > 0 && a.inBank !== undefined && a.inBank >= sum(open.map((d) => d.amount)) && `The bank has enough for it today.${card ? ' All of it by that day costs no interest.' : ''}`,
      'Two sentences. It is about that bill, and never about their pay day.',
    ]),
    facts: [],
    ...(!card && open.length > 0 && { say: open.map((d) => line(d.name, d.amount, longDate(d.on, ctx.lang))).join('\n') }),
  };
}

const FREE_MONEY = /\bfree (?:money|cash|paisa|paise)\b|\b(?:money|cash|paisa|paise)\b.{0,12}\b(?:is|are|do i have|hai) (?:really |actually )?free\b|\bhow much (?:do i have |is |money is )?(?:really |actually )?free\b|\bkitn\w* (?:paisa |paise )?(?:free|khali|faltu)\b|(?:फ्री|फ़्री|खाली) पैस|कितन\S* (?:पैस\S* )?फ्री/i;
/** "What is my free money right now?" */
export const asksFreeMoney = (heard: string) => FREE_MONEY.test(heard) && !saidPrices(heard).length && words(heard) <= 10;
/** With one bank missing, what the others leave is a least, and the reason comes from their messages. */
export function freeMoneyText(ctx: ToolCtx): Told | undefined {
  const { l, now } = ctx;
  const { accounts: a, free } = moneyNow({ ...l, told: l.told ?? [] }, now, l.choices);
  if (a.reading || a.uncertainCard || !a.banks.length) return undefined;
  const have = Math.round(sum(a.banks.map((b) => b.amount)));
  const from = listed(a.banks.map((b) => bank(b.account)));
  const [quiet, missing] = [a.quiet.length > 0, listed(a.quiet.map(bank))];
  if (!free) return quiet ? {
    text: joined([
      `Say this first: it can't be told yet, because the balance of ${missing} isn't known. ${from} has ${rupees(have)}, and that alone doesn't cover what is owed on cards, what leaves before the next pay and what the budgets still need. So it is not free money.`,
      whyQuiet(ctx, a.quiet), 'Three short sentences: that, the reason, and what they add.',
    ]), facts: [],
  } : undefined;
  if (free.free < 0) return undefined;
  const kept = [free.card > 0 && `${rupees(free.card)} owed on cards`, free.coming > 0 && `${rupees(free.coming)} that leaves before the next pay`, free.budgets > 0 && `${rupees(free.budgets)} the budgets still need`, free.goal > 0 && `${rupees(free.goal)} in the goal wallet${(l.otherGoals ?? []).length ? 's' : ''}`, free.cushion > 0 && `${rupees(free.cushion)} they always keep`].filter((x) => !!x) as string[];
  return {
    text: joined([
      `Say this first: ${quiet ? 'at least ' : ''}${rupees(free.free)} is free. It is what stays of the ${rupees(have)} in ${from}${kept.length ? ` after ${listed(kept)}` : ''}. All of that is taken off already.`,
      quiet && `${missing} isn't in it, so what is there comes on top. ${whyQuiet(ctx, a.quiet)}`,
      'Two or three sentences, with at most two of those amounts.',
    ]),
    facts: [],
  };
}

const COMING_BILLS = /\b(?:upcoming|coming|next|pending|due)\b.{0,16}\b(?:bills?|payments?|dues)\b|\b(?:bills?|payments?|dues)\b.{0,20}\b(?:upcoming|coming up|due|pending|left to pay|aa?n[ei] wal\w*|baaki)\b|\bwhat (?:do i|all do i) (?:have|need) to pay\b|(?:आने वाले|बाकी|बाक़ी|अगले) (?:बिल|पेमेंट)|(?:कौन ?से|कोणती|कोणते) (?:बिल|पेमेंट)|(?:येणारी|येणारे|पुढची|पुढचे) (?:बिल|पेमेंट)/i;
/** "What are my upcoming bills?" */
export const asksComingBills = (heard: string) => COMING_BILLS.test(heard) && !/\b(?:before|till|until|by|after|today|tomorrow|week|month)\b|से पहले|तक|\bpaid\b|\bdid i\b|\bwhy\b|\blast\b|\bhow much (?:was|were)\b/i.test(heard) && !saidPrices(heard).length && !brandIn(heard) && words(heard) <= 12;
/** Cards and what renews stand in one order here, because a list without the card bill leaves out the largest. */
export function comingBillsText(ctx: ToolCtx): Told | undefined {
  const { l, now } = ctx;
  const a = accountsNow(l.told ?? [], l.spends, now);
  const { late, soon, then, unsure, pay } = duesOf(ctx);
  const all = [...soon, ...then].filter((d) => +d.on - +now <= 31 * 86_400_000);
  if (late.length + all.length < 2 || !all.length) return undefined;
  const [first, ...others] = all;
  const [large] = [...others].sort((a, b) => b.amount - a.amount);
  const total = sum(all.map((x) => x.amount));
  const free = freeOf(ctx);
  // Only what the bank has now and a pay that is known can cover a bill, and only the ones up to that day are counted in what is free.
  const [need, after] = [total + sum(late.map((x) => x.amount)), sum(all.filter((x) => then.includes(x)).map((x) => x.amount))];
  const covered = a.inBank === undefined ? '' : a.inBank >= need ? ' The bank has enough for all of it today.' : pay?.amount && free !== undefined && free >= 0 && free + pay.amount >= after ? ' The bank and the next pay cover all of it.' : pay ? '' : ` The bank has ${rupees(Math.max(0, a.inBank))}, so ${rupees(need - Math.max(0, a.inBank))} is missing for all of it, and no day for their next pay is known.`;
  const line = (x: Due) => `${x.name} ${rupees(x.amount)} ${near(x.on, now)}`;
  const rows = others.filter((x) => x.amount >= 500).slice(0, 5);
  const small = others.filter((x) => !rows.includes(x));
  return {
    text: joined([
      late.length > 0 && `Say this first, because it can't wait: ${lateLine(ctx)}`,
      `They ask what is coming. ${late.length ? 'Then' : 'Say this first'}: next is ${line(first)}${large ? `, and the largest after it is ${line(large)}` : ''}.${others.length ? ' Then these, as short rows in this order:' : ''}`,
      ...rows.map((x) => `- ${line(x)}`),
      small.length > 0 && `- The small ones: ${listed(small.map((x) => `${x.name} ${rupees(x.amount)}`))}.`,
      `In all ${rupees(total)} until ${day(all.at(-1)!.on)}${late.length ? ', besides what is late' : ''}.${covered}`,
      unsure.length > 0 && unsureLine(unsure),
    ]),
    facts: [{ amount: total, is: 'bill', of: 'due' }, { amount: total, is: 'monthly', of: 'due' }],
  };
}

const ENOUGH = /\b(?:do i have|have i got|is there|will i have|got) (?:the )?(?:enough|money|cash)\b|\bcan i (?:pay|cover|manage|afford)\b|\benough\b|\bcovered?\b|\b(?:kaafi|kafi|bas) (?:hai|hoga|honge)\b|\bho jaye?ga\b|काफ़?ी|पर्याप्त|पुरेस|हो जाएगा/i;
/** "Do I have enough for them?", after the bills. */
export const asksCovers = (heard: string, last: Last) => !!last && asksComingBills(last.heard) && ENOUGH.test(heard) && words(heard) <= 9 && !saidPrices(heard).length;
export function coversText(ctx: ToolCtx): Told | undefined {
  const [free, pay] = [freeOf(ctx), nextPay(ctx)];
  if (free === undefined || free < 0 || !pay) return undefined;
  const { late, soon: before } = duesOf(ctx);
  const soon = sum([...late, ...before].map((x) => x.amount));
  return {
    text: joined([
      `They ask whether there is enough for the bills. Say this first: yes. ${soon ? `Only ${rupees(soon)} of them is due before the pay comes on ${day(pay.on)}` : `None of them is due before the pay comes on ${day(pay.on)}`}, and ${rupees(free)} stays free now after the card bills and the budgets.`,
      'Two sentences, and no list of the bills again.',
    ]),
    facts: soon ? [{ amount: soon, is: 'bill', of: 'due' }] : [],
  };
}

const UNEVEN = /(?=.*\b(?:income|salary|pay|earn\w*|money coming in|kamai|kamaai|pagaa?r)\b)(?=.*\b(?:chang\w*|var(?:y|ies)|irregular|uneven|not (?:fixed|regular|the same)|unstable|up and down|fluctuat\w*|badal\w*|alag|fix(?:ed)? na?hi\w*)\b)|\bfreelanc\w*|(?:कमाई|सैलरी|आमदनी|पगार).*(?:बदल|अलग|तय नहीं|फिक्स नहीं|कमी जास्त|वेगळ)/i;
const PLANS_IT = /\b(?:budget\w*|plan\w*|manage\w*|save|handle)\b|\bhow (?:do|should|can) i\b|\bkaise\b|बजट|बजेट|कैसे|कसं|कसे/i;
const GOOD_MONTH = /(?=.*(?:\b(?:good|great|better|big) month\b|\b(?:acch?[ae]|achh?[ae]) mah?in\w*\b|अच्छे महीन|चांगल्या महिन))(?=.*(?:\bhow much\b|\baside\b|\bsav\w*|\bkeep\b|\bkitn\w*|\bbacha\w*|कितन|बचा|किती|वाचव))/i;
/** "My income changes every month", and how much of a good month to keep. */
export const unevenPay = (heard: string): 'plan' | 'keep' | undefined => (saidPrices(heard).length || words(heard) > 16 ? undefined : GOOD_MONTH.test(heard) ? 'keep' : UNEVEN.test(heard) && PLANS_IT.test(heard) ? 'plan' : undefined);
export function unevenText(ctx: ToolCtx, how: 'plan' | 'keep'): Told | undefined {
  const n = nextMonth(ctx.l, ctx.now);
  if (!n) return undefined;
  const all = Math.round(n.usual + n.apart);
  const three = Math.round((all * 3) / 100) * 100;
  const free = freeOf(ctx);
  return {
    text: joined([
      how === 'plan' ? `Their pay isn't the same every month. Say this first: plan on the leanest month, and never on the best one. A usual month here costs ${rupees(all)}: ${rupees(Math.round(n.usual))} of everyday spending and ${rupees(Math.round(n.apart))} that leaves by itself.`
        : `They ask how much of a good month to keep. Say this first: everything above ${rupees(all)}, because that is what a usual month costs here.`,
      how === 'plan' ? `So pay themselves that same ${rupees(all)} every month. What a good month brings on top goes aside, and it fills the thin ones.` : `Until about ${rupees(three)} is there, which is three such months. After that, half of what comes on top is theirs to enjoy.`,
      free !== undefined && free < 0 && `Now ${rupees(-free)} is missing for what is due, so that comes before anything is put aside.`,
      'What their leanest month brought isn\'t known here. Two or three sentences, and nothing about how many days the bank lasts.',
    ]),
    facts: [{ amount: all, is: 'usual', of: 'usual month' }, { amount: three, is: 'suggested', of: 'fund' }, { amount: all, is: 'suggested', of: 'month' }, { amount: all, is: 'monthly', of: 'month' }],
  };
}
/** "Say it again", which wants the bank and not all of the month. */
export const asksBankAgain = (heard: string, last: Last) => !!last && /\b(?:again|once more|phir se|fir se|dobara|repeat)\b|फिर से|दोबारा|पुन्हा|परत/i.test(heard) && words(heard) <= 12 && !saidPrices(heard).length && /\b(?:bank|balance|account|khat[ae])\b|बैंक|बैलेंस|खात|बँक/i.test(last.heard);
const SHARES = /\b(?:shares?|stocks?|crypto\w*|bitcoin|ipo|option\w* trading|trading|youtube|double)\b|शेयर|शेअर|क्रिप्टो/i;
const THEN_WHAT = /\bwhat (?:should|do|can|must) i (?:look at|buy|do|pick|choose|start with|go for|put it in)\b|\bwhere (?:should|do) i (?:put|invest|start)\b|\b(?:toh|to|phir|fir) kya\b|फिर क्या|तो क्या|मग काय/i;
/** "Fine. What should I look at then?", when shares are off the table. */
export const asksInsteadOfShares = (heard: string, turns: { heard: string }[]) => THEN_WHAT.test(heard) && words(heard) <= 10 && !saidPrices(heard).length && !/\b(?:cut|spend\w*|food|budget)\b/i.test(heard) && turns.slice(-2).some((x) => SHARES.test(x.heard));
export function insteadOfSharesText(ctx: ToolCtx): Told | undefined {
  const n = nextMonth(ctx.l, ctx.now);
  const free = freeOf(ctx);
  if (!n) return undefined;
  const three = Math.round(((n.usual + n.apart) * 3) / 100) * 100;
  return {
    text: joined([
      `They ask what to look at instead of one share. Two things, in this order. First a reserve of about ${rupees(three)}, three usual months, in the bank or an FD.${free && free > 0 ? ` ${rupees(free)} is free for it today.` : ''}`,
      'Then a broad index fund by a small SIP, for money that isn\'t needed for at least five years: it holds many companies, so one bad one can\'t take it down. It can fall too, and nobody can promise what it gives.',
      'Before a large amount, an adviser registered with SEBI. Three sentences, no name of a fund, and nothing about food or their budgets.',
    ]),
    facts: [{ amount: three, is: 'suggested', of: 'fund' }],
  };
}

const PUTS_BY = /\b(?:sav(?:e|ing)|put (?:away|aside)|set aside|bacha\w*|save kar\w*|jod\w*)\b|बचा|जोड़|वाचव|साठव/i;
const EACH_MONTH = /\b(?:every|each|per|a) month\b|\bmonthly\b|\b(?:har|dar|prati) (?:mah?in\w*|month)\b|\bmah?in\w* (?:ke|ka|mein|me)\b|हर (?:महीन|माह)|महीने (?:के|में|का)|दर ?महिन|महिन्याला/i;
/** "I want to save 5,000 every month." */
export const putsBy = (heard: string) => { const all = saidPrices(heard).filter((n) => n >= 100); return all.length === 1 && PUTS_BY.test(heard) && EACH_MONTH.test(heard) && !brandIn(heard) && words(heard) <= 14 && !/\bif\b|\bagar\b|\bwhen\b|\bkab\b|अगर|कब|जर|\bhow long\b|\bgoal\b|\btrip\b|\binvest\w*|\bsip\b|\byears?\b|\bsaal\b|साल|वर्ष|\bhow much\b|कितना|किती|\bkitn\w*|\bwill i\b/i.test(heard) ? all[0] : undefined; };
export function putsByText(each: number, ctx: ToolCtx): Told | undefined {
  const { l, now } = ctx;
  const over = nextMonth(l, now)?.over;
  const pay = nextPay(ctx);
  if (over === undefined) return undefined;
  const g = hasGoal(l.goal) && !l.goal.paused ? goalState(l, now) : undefined;
  const pace = g && g.checked === 'now' && g.left > 0 ? g.monthly : 0;
  const [stays, beside] = [Math.round(over - each), Math.round(over - each - pace)];
  const [top] = changesOf(ctx).filter((x) => x.keeps).sort((a, b) => b.keeps - a.keeps);
  const free = freeOf(ctx);
  return {
    text: joined([
      `They want to put ${rupees(each)} aside every month. Say this first: ${stays < 0 ? `not yet, because a usual month leaves ${rupees(Math.max(0, Math.round(over)))}` : `yes, it is there. A usual month leaves ${rupees(Math.round(over))} of the pay`}.`,
      stays >= 0 && pace > 0 && (beside >= 0 ? `${l.goal.name} takes ${rupees(pace)} of that, and ${rupees(beside)} still stays after both.` : over >= pace ? `${l.goal.name} takes ${rupees(pace)} of that, so both together are ${rupees(-beside)} too much. One of the two has to be smaller.` : `It is the same money that ${l.goal.name} waits for, which needs ${rupees(pace)} a month, so the ${rupees(each)} goes there first and not beside it. Give no new day for it.`),
      stays >= 0 && pay && `How: move ${rupees(each)} away on ${day(pay.on)}, when the pay comes, by a standing order, before anything is spent. What is left for the end of the month gets spent.`,
      free !== undefined && free < 0 && `Begin after what is due is paid: ${rupees(-free)} is missing for that now.`,
      stays < 0 && top && `What makes room: ${top.text}.`,
      'Two or three sentences, and no list.',
    ]),
    facts: [{ amount: each, is: 'suggested', of: 'move' }, { amount: each, is: 'monthly', of: 'move' }, ...(stays >= 0 ? [{ amount: stays, is: 'stays', of: 'coming' } as Fact] : []), ...(pace && beside >= 0 ? [{ amount: beside, is: 'stays', of: 'coming' } as Fact] : pace ? [{ amount: -beside, is: 'short', of: 'coming' } as Fact] : [])],
  };
}

const LARGEST = /^which payment was the biggest\b|\b(?:biggest|largest|highest|costliest|most expensive)\b.{0,20}\b(?:expense|payment|purchase|thing i bought|transaction)\b/i;
const OTHER_TIME = /\b(?:upi|cash|cards?|payments|expenses|last|previous|week|today|yesterday|year|october|november|january|ever)\b/i;
/** "What was my biggest expense this month?" is one payment, or the budget that took the most. Both are said, so neither can be mixed up with all of it. */
export const asksLargest = (heard: string) => LARGEST.test(heard) && !OTHER_TIME.test(heard) && !saidPrices(heard).length && !brandIn(heard) && words(heard) <= 11;
export function largestText(ctx: ToolCtx): Told | undefined {
  const { l, now } = ctx;
  const rows = [...monthSoFar(ctx)].sort((a, b) => b.s.amount - a.s.amount);
  if (rows.length < 3) return undefined;
  const line = (e: (typeof rows)[number]) => `${payeeOf(ctx, e.s.id)}, ${rupees(e.s.amount)} on ${day(e.day)}`;
  const [most] = l.categories.map((c) => ({ c, spent: Math.round(categoryState(c, l.spends, now).spent) })).sort((a, b) => b.spent - a.spent);
  return {
    text: joined([
      `They ask what was the largest. Say this first: the largest single payment this month is ${line(rows[0])}. After it come ${listed(rows.slice(1, 3).map(line))}.`,
      most?.spent > 0 && `Counted together, ${partOf(most.c.id, ctx)} took the most: ${rupees(most.spent)}.`,
      'What renews by itself is not in this. Two sentences.',
    ]),
    facts: [],
  };
}

const WHY_HIGH = /\bwhy\b.*\b(?:so (?:high|much|many)|that (?:high|much)|too (?:high|much)|high|a lot|more)\b|\b(?:itna|itne|itni) (?:zyada|jyada|kharch\w*)?.*\bkyu?n?\b|\bkyu?n?\b.*\b(?:itna|itne|zyada|jyada)\b|(?:इतन[ाेी]|ज़्यादा|ज्यादा).*क्यों|क्यों.*(?:इतन|ज़्यादा|ज्यादा)|(?:इतक|जास्त).*का\b/i;
/** "Why is it so high?", of a budget they just looked at. */
export const asksWhyHigh = (heard: string, last: Last, l: Pick<ToolCtx['l'], 'categories'>) => (WHY_HIGH.test(heard) && words(heard) <= 11 && !brandIn(heard) && !saidPrices(heard).length && !/\b(?:bank|limit|budget|goal|emi|loan|rent)\b/i.test(heard) ? guessCategory(heard, l.categories) ?? (last && !brandIn(last.heard) ? guessCategory(last.heard, l.categories) : undefined) : undefined);
export function whyHighText(id: string, ctx: ToolCtx): Told | undefined {
  const { l, now } = ctx;
  const c = l.categories.find((x) => x.id === id);
  if (!c) return undefined;
  const { spent, left } = categoryState(c, l.spends, now);
  const mine = (x: { s: { categoryId?: string } }) => x.s.categoryId === id;
  const rows = monthSoFar(ctx).filter(mine);
  const before = (bookOf(l.spends).months.get(monthOf(new Date(now.getFullYear(), now.getMonth() - 1, 1))) ?? []).filter((e) => isSpent(e) && mine(e) && new Date(e.ts).getDate() <= now.getDate());
  const whole = monthsOf(l.spends, now, (s) => s.categoryId === id).filter((m) => m.whole).slice(0, 3);
  const usual = whole.length ? Math.round(sum(whole.map((m) => m.spent)) / whole.length) : undefined;
  if (rows.length < 3 || !usual || spent <= usual) return undefined;
  const parts = changesOf(ctx).filter((x) => x.budget === id && x.amount > 0);
  const [top] = parts.filter((x) => x.keeps).sort((a, b) => b.keeps - a.keeps);
  const what = parts.length ? listed(parts.map((x) => `${x.what} ${rupees(x.amount)}`)) : listed([...rows].sort((a, b) => b.s.amount - a.s.amount).slice(0, 2).map((e) => `${payeeOf(ctx, e.s.id)} ${rupees(e.s.amount)}`));
  const often = before.length > 0 && rows.length >= before.length * 1.3;
  return {
    text: joined([
      `They ask why ${partOf(id, ctx)} is so high. Say the reason first: ${often ? `it is how often, and not one large payment. ${rows.length} payments so far this month, against ${before.length} by the same day of the month before` : `${what} make up most of it`}.`,
      often && `The largest parts: ${what}.`,
      `${rupees(Math.round(spent))} so far, against ${rupees(usual)} in a usual whole month${left >= 0 ? `, and ${rupees(Math.round(left))} of the budget is still left` : `, which is ${rupees(Math.round(-left))} over the budget`}.`,
      top && `What would bring it down: ${top.step}.`,
      'Three short sentences: the reason, how it stands, the one change.',
    ]),
    facts: [{ amount: usual, is: 'usual', of: id }],
  };
}

const WAITS = /\b(?:wait|later|next month|january|after (?:the )?(?:salary|pay\w*)|ruk\w*|baad mein|agle mahin\w*)\b|रुक|इंतज़ार|इंतजार|बाद में|अगले महीन|थांब|नंतर|पुढच्या महिन/i;
/** "And if I wait till January?", after a price. */
export const asksIfWaits = (heard: string, last: Last) => { const all = last && WAITS.test(heard) && words(heard) <= 9 && !saidPrices(heard).length && !brandIn(heard) ? saidPrices(last.heard).filter((n) => n >= 100) : []; return all.length === 1 && !/\bemi\b|\bloan\b|\blakh\b|\brent\b|\bsav\w*/i.test(last!.heard) ? all[0] : undefined; };
export function waitsText(price: number, last: Last, ctx: ToolCtx): Told | undefined {
  const { l } = ctx;
  const [pay, over] = [nextPay(ctx), nextMonth(l, ctx.now)?.over];
  const c = l.categories.find((x) => x.id === guessCategory(last?.heard ?? '', l.categories) && x.limit > 0);
  if (!pay || over === undefined) return undefined;
  const fits = c ? price <= c.limit : price <= over;
  return {
    text: joined([
      `They ask whether waiting is better. Say this first: ${fits ? `yes, it is easier then. The pay comes on ${day(pay.on)}, and the budgets begin again` : `the pay on ${day(pay.on)} helps, and it still is a lot for one month`}.`,
      c && (fits ? `${partOf(c.id, ctx)} has ${rupees(c.limit)} for the new month, so ${rupees(price)} fits in it, and ${rupees(c.limit - price)} of it stays.` : `${partOf(c.id, ctx)} has ${rupees(c.limit)} for a month, which is less than ${rupees(price)}.`),
      !c && `A usual month leaves ${rupees(Math.round(over))} of the pay${fits ? `, and ${rupees(Math.round(over - price))} after this` : ''}.`,
      'And a few days show whether they still want it. Two sentences.',
    ]),
    facts: [{ amount: price, is: 'suggested', of: 'wish' }, ...(c && fits ? [{ amount: c.limit - price, is: 'left', of: c.id } as Fact, { amount: c.limit - price, is: 'stays', of: c.id } as Fact, { amount: price, is: 'suggested', of: c.id } as Fact, { amount: c.limit, is: 'limit', of: c.id } as Fact] : []), ...(!c && fits ? [{ amount: Math.round(over - price), is: 'stays', of: 'coming' } as Fact] : [])],
  };
}
