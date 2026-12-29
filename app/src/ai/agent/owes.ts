import { repeatIs } from '../../brain/nextMonth.ts';
import { rupees } from '../../core/format.ts';
import { goalState, monthLeaves } from '../../core/goal.ts';
import { hasGoal } from '../../core/money.ts';
import { moneyNow } from '../../core/moneyNow.ts';
import { monthlyTotal, running } from '../../core/repeats.ts';
import type { ToolCtx } from './context.ts';
import { changesOf, day, joined, listed, loansOf, nextPay, orderText, payee } from './facts.ts';
import { treatOf } from './extra.ts';
import { signsOf } from './insight.ts';
import type { Fact } from './meaning.ts';

/** What somebody with loans asks: which one to end first, what their pay does on the day it comes, and what money that came once can still buy. */

type Told = { text: string; facts: Fact[] };
const sum = (all: number[]) => all.reduce((n, x) => n + x, 0);

const ENDS_FIRST = /(?=.*(?:\bwhich\b|\bkaun\w*|\bkons\w*|\bkont\w*|कौन|कोणत))(?=.*(?:\bfirst\b|\bpehle\b|\baadhi\b|पहले|पहिल|आधी))(?=.*(?:\bclos\w*|\bfinish\w*|\bend\b|\bpre-?pay\w*|\bclear\b|\bpay off\b|\bget rid\b|\bkhatam\b|\bband\b|\bchuk\w*|\bfed\w*|ख़?त्म|बंद|चुक|फेड|संपव))/i;
const LOANS = /\bloans?\b|\bdebts?\b|\bemis?\b|\bkarz\w*|\bkarj\w*|लोन|कर्ज|क़र्ज़|ईएमआई|ईएमआय|हप्त/i;
/** "Which loan should I close first?", also right after they spoke of their loans. */
export const endsLoanFirst = (heard: string, last?: { heard: string }) => ENDS_FIRST.test(heard) && (LOANS.test(heard) || (!!last && LOANS.test(last.heard)));
/** The rate decides, and no payment shows a rate. So the rule comes with the question for it, and nothing is made up. */
export function endsFirstText(ctx: ToolCtx): Told {
  const { loans, free } = loansOf(ctx);
  if (!loans.length) return { text: 'No loan payment is seen in their payments. Say so, then the rule: the loan with the highest rate first, because it costs the most for every rupee that is left.', facts: [] };
  const [least] = [...loans].sort((a, b) => a.amount - b.amount);
  return {
    text: joined([
      'Say this first: the loan with the highest rate, because it costs the most for every rupee that is left. If two rates are close, the one with the least left, because its whole EMI is free the soonest.',
      `Theirs: ${listed(loans.map((u) => `${payee(u, ctx)} ${rupees(u.amount)} a month`))}. No payment shows a rate or what is left of a loan, so ask for these two. Never name one of them as the first yourself.`,
      `When one ends, its EMI goes to the next: from ${payee(least, ctx)} alone that is ${rupees(least.amount)} a month.`,
      'Until then every EMI goes out on its own day. None of them can wait, and a card bill is no loan: it is paid in full before anything extra goes to a loan.',
      free !== undefined && free < 0 && `Nothing is extra for it now: ${rupees(-free)} is missing for what is due.`,
    ]),
    facts: loans.map((u): Fact => ({ amount: u.amount, is: 'monthly', of: 'loan' })),
  };
}

const ON_PAYDAY = /\b(?:after|once|when|as soon as)\b.*\b(?:salary|pay|pay ?day|paid)\b|\b(?:salary|pagaa?r|tankhwah|pay)\b.*\b(?:aa?ne|mil\w*|aa ?jaa?\w*|aaye\w*|aali|aalya\w*|zal\w*)\b.*\b(?:baad|ke baad|par|pe|nantar|kya|kay)\b|\bon pay ?day\b|(?:सैलरी|तनख़?्वाह).*(?:आने|मिलने|आए).*(?:बाद|पर|क्या)|पगार.*(?:झाल्या|आल्या|मिळाल्या).*(?:नंतर|वर|काय)/i;
const TO_DO = /\bwhat (?:should|do|to|can)\b|\bhow (?:should|do|can|to)\b|\bkya kar\w*|\bkay kar\w*|क्या कर|काय कर/i;
const SHORT = 7;
/** "What should I do when my salary comes?", and "and after my salary comes?" right after an answer about today or the days to payday. */
export const asksPayday = (heard: string, wasNow: boolean) => ON_PAYDAY.test(heard) && (wasNow ? heard.trim().split(/\s+/).length <= SHORT || TO_DO.test(heard) : TO_DO.test(heard));
/** What a pay does on its first day: what is due out of it, the goal, and then the month. */
export function paydayText(ctx: ToolCtx): Told | undefined {
  const { l, now } = ctx;
  const pay = nextPay(ctx);
  if (!pay) return undefined;
  const order = orderText(ctx);
  const free = moneyNow({ ...l, told: l.told ?? [] }, now, l.choices).free?.free;
  const due = order?.fits ? sum(order.out.map((x) => x.amount)) : 0;
  const over = monthLeaves(l, now) ?? 0;
  const g = hasGoal(l.goal) && !l.goal.paused ? goalState(l, now) : undefined;
  const saves = g && g.checked === 'now' && g.left > 0 && g.fits && (free ?? 0) >= 0 ? g.monthly : 0;
  const [top] = changesOf(ctx).filter((x) => x.keeps).sort((a, b) => b.keeps - a.keeps);
  // A month that leaves enough closes the gap by itself.
  const behind = free !== undefined && free < 0 && over < -free ? -free : 0;
  return {
    text: joined([
      `They ask about the day pay comes: usually ${rupees(pay.amount)} on ${day(pay.on)}. Say what to do with it on that day, as two or three short rows, in this order:`,
      due > 0 ? `1. ${rupees(due)} aside first, for what is due out of it: ${order!.out.map((x) => x.what).join('; ')}.` : order && !order.fits ? `1. ${order.text}` : '1. Nothing is due out of it at once.',
      saves > 0 ? `2. ${rupees(saves)} for ${l.goal.name}, before spending anything.` : behind ? `2. ${rupees(behind)} is still missing then for the rest that is owed and planned, so the month begins behind. Don't promise that the pay solves it.${top ? ` What closes it bit by bit: ${top.text}.` : ''}` : '2. A fixed sum away for a reserve, before spending anything.',
      `3. The rest is for the month${due > 0 && pay.amount > due + saves ? `: ${rupees(pay.amount - due - saves)} of that pay` : ''}.`,
    ]),
    facts: [{ amount: Math.round(pay.amount), is: 'pay' }, ...(order?.facts ?? []), ...(due ? [{ amount: due, is: 'suggested', of: 'payday' } as Fact] : []), ...(due > 0 && pay.amount > due + saves ? (['stays', 'free'] as const).map((is): Fact => ({ amount: Math.round(pay.amount - due - saves), is, of: 'payday' })) : []), ...(saves ? [{ amount: saves, is: 'monthly', of: 'goal' } as Fact] : []), ...(behind ? [{ amount: behind, is: 'short' } as Fact] : [])],
  };
}

const STOPS = /\bwhat (?:should|can|do|could|would) i (?:stop|cut|drop|cancel|pause)\b|\bpehle kya (?:band|rok\w*|kam)\b|\bkya band kar\w*|पहले क्या (?:बंद|रोक|कम)|आधी काय (?:बंद|थांबव|कमी)/i;
const KEEPS = /\bwhat (?:must|do|should|will) i (?:\w+ )?(?:keep paying|have to pay|need to pay|still pay)\b|\bkeep paying\b|\bno matter what\b|\bkya (?:dena|bharna) (?:hi )?(?:padega|zaroori)\b|क्या (?:देना|भरना) (?:ही )?(?:पड़ेगा|ज़रूरी|जरूरी)|काय (?:भरावंच|द्यावंच|भरायलाच) /i;
/** With no pay, or a month that is short: what goes first, and what may not go. */
export const withoutPayRead = (heard: string) => (KEEPS.test(heard) ? 'keep' as const : STOPS.test(heard) ? 'stop' as const : undefined);
const LESS_CAME = /\b(?:earn\w*|income|salary|pay|pagar|kamai|kamaya|kamayi)\b.{0,24}?\b(?:less|lower|drops?|dropped|falls?|fell|kam|kami)\b|\b(?:less|lower|smaller) (?:income|pay|salary)\b|(?:कमाई|सैलरी|सॅलरी|तनख़?्वाह|आमदनी|पगार|उत्पन्न|मिळकत)\S* .{0,14}?(?:कम|कमी)(?![\p{L}\p{M}])/iu;
const THEN = /\bif\b|\bwhat (?:do|should|can|to)\b|\bagar\b|\btoh?\b|\bkya kar\w*|अगर|(?<![\p{L}\p{M}])(?:तो|जर|तर)(?![\p{L}\p{M}])|क्या कर|काय कर/iu;
/** "Is mahine kamai kam hui toh kya karun?" */
export const getsLess = (heard: string) => LESS_CAME.test(heard) && THEN.test(heard) && !/\bkam se kam\b|कम से कम|कमीत कमी/i.test(heard) && heard.trim().split(/\s+/).length <= 14;
export function withoutPayText(ctx: ToolCtx, is: 'keep' | 'stop' | 'less'): Told | undefined {
  const { l, now } = ctx;
  const out = running(l.spends, now, l.choices);
  const of = (kind: string) => out.filter((u) => repeatIs(u, l) === kind);
  const [plans, invests, loans, covers, rents, home] = ['plan', 'invest', 'loan', 'insurance', 'rent', 'bills'].map(of);
  const total = (us: typeof out) => Math.round(monthlyTotal(us));
  const row = (us: typeof out, what: string) => us.length > 0 && `${what}: ${listed(us.map((u) => payee(u, ctx)))}, ${rupees(total(us))} a month`;
  const bill = moneyNow({ ...l, told: l.told ?? [] }, now, l.choices).accounts.cards.flatMap((k) => (k.bill ? [k.bill] : []))[0];
  const [top] = changesOf(ctx).filter((x) => x.keeps).sort((a, b) => b.keeps - a.keeps);
  const keeps = [row(rents, 'rent'), row(home, 'the bills of the home'), row(loans, loans.length > 1 ? 'the EMIs' : 'the EMI'), bill && `the card bill of ${rupees(bill.left)} by ${day(new Date(`${bill.due}T00:00:00`))}${bill.least ? `, and at the very least its minimum of ${rupees(bill.least)}` : ''}`, row(covers, 'insurance, because the cover ends when it lapses')].filter((x) => !!x);
  const stops = [row(plans, 'the subscriptions'), row(invests, 'investing, which may pause, and what is in it stays theirs'), top && `the largest habit of their own. ${top.text}`].filter((x) => !!x);
  if (!(is === 'stop' ? stops : keeps).length) return undefined;
  return {
    text: is === 'less' ? joined([
      'They ask what to do in a month that brings less. Say it in this order, in three or four short sentences, and begin with what to pay:',
      `1. Paid first, whatever comes in: food and home, ${keeps.join('; ')}.`,
      stops.length > 0 && `2. What gives way first: ${[...stops.slice(0, 2), ...(stops.length > 2 ? stops.slice(-1) : [])].join('; ')}.`,
      `${stops.length ? '3' : '2'}. The reserve is there for what is still missing. A new loan comes last.`,
      'Don\'t say how many days the bank lasts, and don\'t scare them.',
    ]) : is === 'keep' ? joined([
      'They ask what has to be paid without fail. Say it as short rows in this order, food first:', `1. food and home`, ...keeps.map((x, i) => `${i + 2}. ${x}`),
      'Then in one sentence: if one of them can\'t be kept, call before its day and ask for more time. No new loan for it.',
    ]) : joined([
      'They ask what to stop first. Say it as short rows in this order, and begin with the first:', ...stops.map((x, i) => `${i + 1}. ${x}`),
      `What stays paid: ${['food', rents.length && 'rent', loans.length && (loans.length > 1 ? 'the EMIs' : 'the EMI'), bill && 'the card bill', covers.length && 'insurance'].filter(Boolean).join(', ')}.`,
    ]),
    facts: [plans, invests, loans, covers, rents, home].flatMap((us) => (us.length ? (['monthly', 'bill'] as const).map((of): Fact => ({ amount: total(us), is: of, of: repeatIs(us[0], l) })) : [])),
  };
}

const SUPPOSES = /\b(?:if|agar|suppose|when)\b|अगर|जर/i;
const LAID_OFF = /\b(?:got|been|was|am) (?:just )?(?:laid off|fired|sacked|let go)\b|\blaid me off\b|\blost my job\b|\b(?:naukri|job) (?:chali gayi|chali gai|chhoot gayi|gayi|geli)\b|(?:नौकरी|जॉब) (?:चली गई|छूट गई)|नोकरी गेली/i;
/** "I just got laid off" is said by somebody, and no question about a January. */
export const saysLaidOff = (heard: string) => LAID_OFF.test(heard) && !SUPPOSES.test(heard) && !/\d/.test(heard) && !withoutPayRead(heard);
export function laidOffText(ctx: ToolCtx): Told | undefined {
  const { l, now } = ctx;
  const out = running(l.spends, now, l.choices);
  const of = (kind: string) => out.filter((u) => repeatIs(u, l) === kind);
  const [plans, invests, loans] = ['plan', 'invest', 'loan'].map(of);
  const total = (us: typeof out) => Math.round(monthlyTotal(us));
  const lasts = signsOf(ctx).find((x) => /without pay/.test(x.text));
  const bill = moneyNow({ ...l, told: l.told ?? [] }, now, l.choices).accounts.cards.flatMap((k) => (k.bill ? [k.bill] : []))[0];
  return {
    text: joined([
      'They have lost their job. Begin with one short, kind sentence, without cheering them up. Then three or four short sentences, in this order:',
      lasts && `1. ${lasts.text.replace(/^./, (c) => c.toUpperCase())}.${/\d/.test(lasts.text) ? ' Say that this gets longer with every change.' : ''}`,
      (plans.length > 0 || invests.length > 0) && `2. The first step, today: stop ${[plans.length > 0 && `the subscriptions, ${rupees(total(plans))} a month`, invests.length > 0 && `pause investing, ${rupees(total(invests))} a month, which stays theirs`].filter(Boolean).join(', and ')}.`,
      `3. What stays paid: food and home first${loans.length ? `, then ${loans.length > 1 ? 'the EMIs' : 'the EMI'} of ${rupees(total(loans))}, and call the lender before its day if it gets hard` : ''}${bill ? `, and the card bill of ${rupees(bill.left)} by ${day(new Date(`${bill.due}T00:00:00`))}` : ''}.`,
      '4. Ask at work about the last pay, the notice pay and the end of the health cover. No new loan.',
    ]),
    facts: [plans, invests, loans].flatMap((us) => (us.length ? (['monthly', 'bill'] as const).map((is): Fact => ({ amount: total(us), is, of: repeatIs(us[0], l) })) : [])),
  };
}

/** "How do I get back above zero?" */
export const ABOVE_ZERO = /\b(?:above|over|out of|back to|past) (?:the )?(?:zero|minus|negative|overdraft|the red)\b|\bstop being overdrawn\b|\b(?:minus|zero|overdraft) (?:se|mein se) (?:bahar|upar|nikal\w*)\b|(?:माइनस|ज़ीरो|जीरो|शून्य) से (?:बाहर|ऊपर|निकल)|(?:मायनस|शून्या)\S* (?:बाहेर|वर)/i;
export function aboveZeroText(ctx: ToolCtx): Told | undefined {
  const { l, now } = ctx;
  const { inBank } = moneyNow({ ...l, told: l.told ?? [] }, now, l.choices).accounts;
  const [pay, order] = [nextPay(ctx), orderText(ctx)];
  if (inBank === undefined || inBank >= 0) return undefined;
  const back = pay && pay.amount + inBank;
  return {
    text: joined([
      `Say this first: ${rupees(-inBank)} is what is missing to zero${pay ? `, and their pay on ${day(pay.on)} brings it back the same day: ${rupees(back!)} is there then` : '. The next money that comes in goes there first'}.`,
      'Until then only food and what can\'t wait, because every payment goes further below and an overdraft costs interest and a fee.',
      order?.fits && order.short && `Then, so that it stays above: ${order.short}.`,
      'Two or three sentences.',
    ]),
    facts: [{ amount: -inBank, is: 'short' }, ...(back ? [{ amount: Math.round(back), is: 'bank' } as Fact, { amount: Math.round(back), is: 'stays' } as Fact] : []), ...(order?.facts ?? [])],
  };
}

const WITH_IT = /\b(?:with|from|out of|using) (?:it|this|that)\b|\b(?:isse|is se|usse|us se|is paise|un paiso\w*|isme|usme|tyat\w*|yat\w*)\b|(?:इससे|उससे|इसमें|उसमें|त्यात|यात)/i;
const BUYS = /\b(?:buy|get|afford|order|purchase|upgrade)\b|\b(?:kharid|khareed|le lu|le loo|le sak|la sak)\w*|खरीद|ख़रीद|ले (?:लूँ|लूं|सक)|घेऊ/i;
export const buysWithIt = (heard: string) => WITH_IT.test(heard) && BUYS.test(heard);
/** "Can I buy a phone with it?", after money that came once: the bills and the small part for themselves decide, and no budget. */
export function onceForThing(amount: number, owed: number): Told {
  const stays = amount - owed;
  const treat = treatOf(stays);
  return {
    text: joined([
      `They ask whether the ${rupees(amount)} that came once can buy it. Say this first: yes, one of up to about ${rupees(treat)} without touching what lasts${owed > 0 ? `, after ${rupees(owed)} of it went to what is owed` : ''}.`,
      `More than that is possible, up to the ${rupees(stays)} that ${owed > 0 ? 'stays' : 'came'}, but every rupee of it comes out of the reserve. No EMI for it.`,
      'Then ask in one short question what the one they have in mind costs. Nothing about this month\'s budgets.',
    ]),
    facts: [{ amount, is: 'pay', of: 'once' }, { amount: treat, is: 'suggested', of: 'treat' }, { amount: treat, is: 'limit', of: 'treat' }, { amount: stays, is: 'stays', of: 'once' }, ...(owed ? [{ amount: owed, is: 'suggested', of: 'owed' } as Fact] : [])],
  };
}
