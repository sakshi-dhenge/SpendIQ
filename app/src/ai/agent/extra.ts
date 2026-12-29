import { nextMonth } from '../../brain/nextMonth.ts';
import { bookOf, isSpent, monthOf } from '../../core/book.ts';
import { goalState } from '../../core/goal.ts';
import { rupees, shortDate } from '../../core/format.ts';
import { categoryState, hasGoal } from '../../core/money.ts';
import { moneyNow } from '../../core/moneyNow.ts';
import type { ToolCtx } from './context.ts';
import { changesOf, joined, nextPay } from './facts.ts';
import { signsOf } from './insight.ts';
import type { Fact } from './meaning.ts';
import { monthKey } from './reader.ts';

/**
 * Money that comes once, money that has to last, one thing to do this week, and which of two shops costs them less: questions a person
 * asks a friend who knows their month. The order, the sum and the verdict are worked out here.
 */

const EN = 'en-IN';
type Told = { text: string; facts: Fact[] };
const sum = (all: number[]) => Math.round(all.reduce((n, x) => n + x, 0));
const moneyOf = ({ l, now }: ToolCtx) => moneyNow({ ...l, told: l.told ?? [] }, now, l.choices);
const LAKH = 1_00_000;

const ONCE = /\bbonus\b|\bwindfall\b|\b(?:tax|gst|itr) refund\b|\blotter\w*|\binherit\w*|\barrears\b|\bincentive\b|\bone[- ]time\b|\bgift(?:ed)? (?:money|me)\b|\b(?:got|received|won|mile|mila|aaye)\b.*\bextra\b|\bextra\b.*\b(?:got|received|won|mile|mila|aaye)\b|बोनस|इनाम|लॉटरी/i;
const USE = /\bwhat (?:should|do|can|to|would)\b|\bhow (?:should|do|can|to|best)\b|\bwhere (?:should|do|can|to)\b|\bbest (?:way|use)\b|\bkya kar\w*|\bkaha\w* (?:lag|dal|daal)\w*|\bkaise use\b|\bkay kar\w*|क्या कर|कहाँ (?:लगा|डाल)|काय कर|कुठे/i;
/** "I got a bonus of 25,000, what should I do with it?" */
export const comesOnce = (heard: string, amounts: number[]) => (amounts.length === 1 && ONCE.test(heard) && USE.test(heard) ? amounts[0] : undefined);
/** What is owed comes first, then the reserve, with a little for themselves. A goal it could finish is the other choice, because the pay it takes is free again. */
export function onceText(amount: number, ctx: ToolCtx): Told {
  const { l, now } = ctx;
  const { accounts: a } = moneyOf(ctx);
  const bills = sum(a.cards.flatMap((k) => (k.bill ? [k.bill.left] : [])));
  const owed = a.inBank === undefined ? 0 : Math.min(amount, Math.max(0, bills - a.inBank));
  const treat = Math.round((amount - owed) / 1000) * 100;
  const kept = amount - owed - treat;
  const n = nextMonth(l, now);
  const g = hasGoal(l.goal) && !l.goal.paused ? goalState(l, now) : undefined;
  const ends = g && g.checked === 'now' && g.left > 0 && g.left <= amount - owed;
  const low = signsOf(ctx).some((x) => !x.good && /without pay/.test(x.text));
  return {
    text: joined([
      `${rupees(amount)} comes once, so it can change something that lasts. Say first where most of it goes, then the rest as short rows, in this order:`,
      owed > 0 && `1. ${rupees(owed)} to the card bill, because the bank doesn't cover it and its interest is the most expensive there is.`,
      `${owed > 0 ? 2 : 1}. ${rupees(kept)} ${low ? 'to a reserve, in the bank or an FD, because three usual months are not there yet' : 'to what is furthest away, a reserve or a long goal'}.${n ? ` A usual month takes ${rupees(n.usual + n.apart)}.` : ''}`,
      `${owed > 0 ? 3 : 2}. ${rupees(treat)}, a tenth, for something they enjoy, so that the rest really stays.`,
      ends && `The other choice: ${rupees(g!.left)} of it finishes ${l.goal.name} today, and then the ${rupees(g!.monthly)} a month it takes is free for the reserve. Name it in one sentence.`,
      'No new EMI on the strength of it. Move it on the day it comes. Say nothing about this month\'s budgets.',
    ]),
    facts: [{ amount, is: 'pay', of: 'once' }, { amount: kept, is: 'suggested', of: 'once' }, { amount: treat, is: 'suggested', of: 'treat' }, ...(owed ? [{ amount: owed, is: 'suggested', of: 'owed' } as Fact] : []), ...(n ? [{ amount: Math.round(n.usual + n.apart), is: 'usual' } as Fact] : [])],
  };
}

export const LASTS = /\b(?:money|anything|kuch|pais[ae])\b.*\b(?:left|bach\w*|remain\w*)\b.*\b(?:end of (?:the |this )?month|month ?end|mahin\w* ke (?:aa?khir|end))\b|\b(?:end of (?:the |this )?month|month ?end|mahin\w* ke (?:aa?khir|end))\b.*\b(?:money|pais[ae]|kitn[ae]|how much)\b.*\b(?:left|bach\w*|remain\w*)\b|\bhow (?:long|many (?:days|months|weeks))\b.*\b(?:money|cash|savings|balance|it|this)\b.*\b(?:last|go|survive|run|enough)\w*|\bhow long (?:can|could|would|will) i (?:survive|last|manage)\b|\b(?:kitne|kitna) (?:din|mahine|time|samay)\b.*\b(?:chal\w*|tik\w*)|कितने (?:दिन|महीने).*(?:चल|टिक)|किती (?:दिवस|महिने).*(?:पुर|चाल|टिक)/i;
/** To payday, and without any pay: two different answers, and people mean one of them. */
export function lastsText(ctx: ToolCtx): Told | undefined {
  const { accounts: a, free } = moneyOf(ctx);
  const pay = nextPay(ctx);
  const without = signsOf(ctx).find((x) => /without pay/.test(x.text));
  if (!free || a.inBank === undefined) return undefined;
  return {
    text: joined([
      free.free >= 0 ? `Say this first: it lasts till ${pay ? `pay comes on ${shortDate(pay.on, EN)}` : 'the end of the month'}, with ${rupees(free.free)} free after the bills and the budgets.`
        : `Say this first: it doesn't reach ${pay ? `pay on ${shortDate(pay.on, EN)}` : 'the end of the month'}, ${rupees(-free.free)} is missing for the bills and the budgets.`,
      without && `If no pay came at all: ${without.text}.`,
      !without?.good && without && `The step: ${without.step}.`,
    ]),
    facts: [],
  };
}

export const RETIRES = /\bretir\w*|\bfinancial(?:ly)? (?:freedom|independen\w*|free)\b|\bstop working\b|\bearly retirement\b|रिटायर|सेवानिवृत्त|निवृत्त/i;
/** The common rule on their own year: 25 to 30 times what it takes, in today's prices. */
export function retiresText(ctx: ToolCtx): Told | undefined {
  const n = nextMonth(ctx.l, ctx.now);
  if (!n) return undefined;
  const month = Math.round(n.usual + n.apart);
  const year = Math.round((month * 12) / 1000) * 1000;
  const [from, to] = [25, 30].map((x) => Math.ceil((year * x) / LAKH) * LAKH);
  return {
    text: joined([
      `Say first what it depends on: how much of the pay stays each month, and for how many years.${n.over && n.over > 0 && n.pay ? ` A usual month leaves ${rupees(n.over)}, ${Math.round((n.over / n.pay) * 100)}% of the pay${n.over >= n.pay * 0.4 ? ', a large share, so early isn\'t out of reach if it is put away and stays there' : ''}.` : ''}`,
      `The common rule: 25 to 30 times what a year takes. A usual month takes ${rupees(month)}, a year about ${rupees(year)}, so about ${rupees(from)} to ${rupees(to)} in today's prices. Prices rise, so the real sum is larger the further away it is. Call it rough.`,
      'The first step is the same for everyone: a reserve of three months, then a fixed amount every payday that isn\'t touched.',
      'Their age isn\'t known. Ask at which age they would like to stop.',
      'It is general information and no advice on one product. Nothing about this month\'s budgets.',
    ]),
    facts: [{ amount: month, is: 'usual' }, { amount: year, is: 'usual', of: 'year' }, { amount: from, is: 'suggested', of: 'retire' }, { amount: to, is: 'suggested', of: 'retire' }, ...(n.over ? [{ amount: Math.abs(n.over), is: n.over < 0 ? 'short' : 'stays' } as Fact] : [])],
  };
}

export const CHALLENGE = /\bchallenge\b|\bdare me\b|\bno[- ]spend (?:day|week|challenge)\b|चैलेंज|चुनौती|आव्हान/i;
/** One exact thing for seven days, out of the habit that keeps the most. */
export function challengeText(ctx: ToolCtx): Told | undefined {
  const [top] = changesOf(ctx).filter((x) => x.keeps > 0).sort((a, b) => b.keeps - a.keeps);
  if (!top) return undefined;
  const { l } = ctx;
  return {
    text: joined([
      `They want one challenge for the next seven days. Build it on the habit that keeps the most: ${top.text}.`,
      `Name it, say exactly what they do or leave out for seven days and how they will know that they made it, in two or three playful sentences. Then what that change keeps${hasGoal(l.goal) ? `, which can go to ${l.goal.name}` : ''}. One challenge, no list, no second amount of your own.`,
    ]),
    facts: [],
  };
}

const EITHER = /\bor\b|\bvs\.?\b|\bversus\b|\bya\b|\bki\b|\band\b|\baur\b|या|किंवा|और|आणि/i;
const COSTS = /\bcheap\w*|\bexpensive\b|\bcostl\w*|\bmore\b|\bless\b|\bbetter\b|\bsast[aei]\b|\bmehen?ga\b|\bmahanga\b|\bzyada\b|\bjyada\b|\bkam\b|\bcompare\b|सस्त|महँग|महंग|महाग|स्वस्त|ज़्यादा|ज्यादा|जास्त/i;
/** Two shops they name and really paid. */
export function twoShops(heard: string, { spends }: Pick<ToolCtx['l'], 'spends'>): string[] | undefined {
  if (!EITHER.test(heard) || !COSTS.test(heard)) return undefined;
  const said = heard.toLowerCase();
  const names = [...new Set(bookOf(spends).rows.flatMap((e) => (e.paid && e.name.length > 2 ? [e.name] : [])))].filter((x) => new RegExp(`(?<![\\p{L}\\p{M}])${x.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{M}])`, 'u').test(said));
  return names.length === 2 ? names : undefined;
}
/** What one payment at each of them was on average, over the last months, because one month has too few. */
export function twoShopsText(names: string[], ctx: ToolCtx): Told | undefined {
  const { l, now } = ctx;
  const from = +now - 91 * 86_400_000;
  const all = names.map((name) => {
    const rows = bookOf(l.spends).rows.filter((e) => e.name === name && isSpent(e) && e.ts >= from && e.ts <= +now);
    const month = rows.filter((e) => monthOf(new Date(e.ts)) === monthOf(now));
    return { name, count: rows.length, amount: sum(rows.map((e) => e.s.amount)), month: sum(month.map((e) => e.s.amount)), times: month.length };
  });
  if (all.some((x) => !x.count)) return undefined;
  const each = all.map((x) => ({ ...x, one: Math.round(x.amount / x.count) }));
  const [low, high] = [...each].sort((a, b) => a.one - b.one);
  return {
    text: joined([
      high.one - low.one < Math.max(10, high.one * 0.05) ? `Say first: about the same for them. ${low.name} takes about ${rupees(low.one)} a payment, ${high.name} about ${rupees(high.one)}.` : `Say first: ${low.name}, for them. One payment there takes about ${rupees(low.one)} on average, at ${high.name} about ${rupees(high.one)}, in the last three months.`,
      `This month so far: ${each.map((x) => `${x.name} ${rupees(x.month)} in ${x.times}`).join(', ')}.`,
      'It is what they paid, and not the same basket at both, so for one order the final price with all fees decides. Say that in a few words.',
    ]),
    facts: each.flatMap((x): Fact[] => [{ amount: x.one, is: 'usual', of: x.name.toLowerCase(), names: [x.name] }, { amount: x.month, is: 'spent', of: x.name.toLowerCase(), names: [x.name], month: monthKey(now) }]),
  };
}

export const NEW_CARD = /(?=.*\b(?:credit|cashback|rewards?|travel) ?cards?\b)(?=.*(?:\bshould i (?:get|take|apply|have)\b|\b(?:get|take|apply for|need|want) (?:a|an|another|one more|new)\b|\b(?:le lu|lena chahiye|lu kya|banwa)\w*))|(?=.*क्रेडिट कार्ड)(?=.*(?:लूँ|लूं|लेना चाहिए|घेऊ|बनवा))/i;
/** Another card pays only for somebody who clears each bill, and only over its fee. */
export function newCardText(ctx: ToolCtx): Told {
  const { accounts: a } = moneyOf(ctx);
  const bill = a.cards.flatMap((k) => (k.bill ? [k.bill] : []))[0];
  const able = bill && a.inBank !== undefined && a.inBank >= bill.left;
  return {
    text: joined([
      a.cards.length ? `They have ${a.cards.length === 1 ? 'a card' : `${a.cards.length} cards`} already. Say this first: no need for another, unless it gives back clearly more, after its yearly fee, on what they buy most.` : 'Say this first: only if every bill will be paid in full, because one month of interest eats a year of cashback.',
      bill && `The bill waiting now is ${rupees(bill.left)}${able ? ', and the bank covers all of it, so cards work for them as long as that stays so' : ', and the bank doesn\'t cover it, so no new card before that is paid'}.`,
      'What to look at in one: the fee, the cap on cashback a month, and what doesn\'t count. No product of a bank by name.',
    ]),
    facts: [],
  };
}

export const TAX = /\btax(?:es)?\b|\bitr\b|टैक्स|आयकर|कर बचत|इन्कम टॅक्स/i;
/** The salary that has no income tax in the new regime, and until when that is so. Budget 2026 left it as it was. */
const NO_TAX = { salary: 12_75_000, until: '2027-03-31' };
/** What reaches the bank is less than the salary on paper, so the limit is only used with room to spare. */
const ROOM = 0.75;
export function taxText(ctx: ToolCtx): Told {
  const n = nextMonth(ctx.l, ctx.now);
  const year = n?.pay ? n.pay * 12 : undefined;
  const none = year !== undefined && year <= NO_TAX.salary * ROOM && ctx.now.toISOString().slice(0, 10) <= NO_TAX.until;
  return {
    text: joined([
      'They ask about income tax, and not about putting money by. Nothing about their budgets or habits.',
      year !== undefined && `${rupees(n!.pay!)} a month reaches their bank, about ${rupees(year)} a year. The salary on paper is a little more.`,
      none && `Say this first: on that salary no income tax is due in the new regime, where a salary up to ${rupees(NO_TAX.salary)} a year has none until March 2027. So nothing has to be bought to save tax. If tax was cut from the pay, a return filed on time brings it back.`,
      !none && 'Say first which regime to look at and why, in one sentence.',
    ]),
    facts: year === undefined ? [] : [{ amount: Math.round(year), is: 'pay', of: 'year' }, { amount: Math.round(n!.pay!), is: 'pay' }, { amount: NO_TAX.salary, is: 'suggested', of: 'tax' }],
  };
}

export const OTHERS = /(?=.*\b(?:people|others|everyone else|most (?:people|indians)|average (?:person|indian|\w+ year old)|my age|log|dusre)\b)(?=.*\b(?:save|saving|spend|spending|earn|bachat|bacha\w*|kharch\w*|normal|average)\b)/i;
/** Nobody here can see other people's money, so it is held against the common aim. */
export function othersText(ctx: ToolCtx): Told {
  const n = nextMonth(ctx.l, ctx.now);
  const share = n?.pay && n.over !== undefined ? Math.round((n.over / n.pay) * 100) : undefined;
  return {
    text: joined([
      'Say in half a sentence that you see only their money, so you have no true figure for other people. Give none.',
      share !== undefined && n!.over! > 0 && `Then what can be said: a common aim is to keep 20% of the pay. A usual month leaves them ${rupees(n!.over!)} of ${rupees(n!.pay!)}, ${share}%, so ${share >= 20 ? 'they are well above it' : 'they are below it'}, if it really is put away.`,
    ]),
    facts: n?.over !== undefined ? [{ amount: Math.abs(n.over), is: n.over < 0 ? 'short' : 'stays' }] : [],
  };
}

export const WORTH = /\bnet ?worth\b|\bhow (?:rich|wealthy) am i\b|\bwhat am i worth\b|नेट ?वर्थ/i;
/** What is owned less what is owed, as far as the phone can see. */
export function worthText(ctx: ToolCtx): Told | undefined {
  const { accounts: a } = moneyOf(ctx);
  if (a.inBank === undefined) return undefined;
  const n = nextMonth(ctx.l, ctx.now);
  const invests = n?.apartOf.find((x) => x.is === 'invest')?.amount;
  const loan = n?.apartOf.find((x) => x.is === 'loan')?.amount;
  const seen = a.inBank - a.onCards;
  return {
    text: joined([
      `Say first: ${rupees(Math.abs(seen))}${seen < 0 ? ' below zero' : ''}, as far as you can see: ${rupees(a.inBank)} in the bank, less ${rupees(a.onCards)} owed on cards.`,
      `What is missing in it: ${[invests && `what the ${rupees(invests)} a month of investing has grown to`, loan && `what is still owed on the loan with the ${rupees(loan)} EMI`, 'gold, property and deposits'].filter(Boolean).join('; ')}. Say that they can tell you these, and then it is a real figure.`,
    ]),
    facts: [{ amount: Math.abs(seen), is: seen < 0 ? 'short' : 'stays', of: 'worth' }, { amount: Math.round(a.onCards), is: 'owed' }, ...(invests ? [{ amount: invests, is: 'monthly', of: 'invest' } as Fact] : []), ...(loan ? [{ amount: loan, is: 'monthly', of: 'loan' } as Fact] : [])],
  };
}

export const MISSES = /(?=.*\b(?:skip|miss|don['’]?t pay|not pay|didn['’]?t pay|late|delay|nah?i (?:bhar|diya|diy[ae]|chuka)\w*|na bhar\w*)\b)(?=.*\b(?:card|bill)\b)|(?=.*(?:नहीं भर|न भर|नाही भर))(?=.*(?:कार्ड|बिल))/i;
/** What follows is a rule the notes know. Theirs is the bill, and whether there is any need to miss it. */
export function missesText(ctx: ToolCtx): Told {
  const { accounts: a } = moneyOf(ctx);
  const bill = a.cards.flatMap((k) => (k.bill ? [k.bill] : []))[0];
  return {
    text: joined([
      'They ask what happens when a card bill isn\'t paid. Say it plainly and first: a late fee, interest on everything bought from the first day, and after a while a mark on the credit score.',
      bill && `Theirs: ${rupees(bill.left)}, due on ${shortDate(new Date(`${bill.due}T00:00:00`), EN)}.${a.inBank !== undefined ? (a.inBank >= bill.left ? ` The bank has ${rupees(a.inBank)}, so there is no need to miss it.` : ' The bank doesn\'t cover it now.') : ''}${bill.least ? ` If it can't be paid in full, at least the minimum of ${rupees(bill.least)} by that day keeps the late fee and the mark away. The interest still comes.` : ''}`,
      'Nothing about the budgets.',
    ]),
    facts: [],
  };
}

const RENT_SHARE = 0.3;
export const RENT_HIGH = /(?=.*\brent\b)(?=.*\b(?:too (?:high|much)|high|okay|ok|fine|reasonable|how much|kitna|zyada|jyada|should)\b)(?!.*\b(?:buy|own|or)\b)|(?=.*(?:किराया|भाडं|भाडे))(?=.*(?:ज़्यादा|ज्यादा|जास्त|कितना|किती))/i;
export function rentText(ctx: ToolCtx): Told | undefined {
  const pay = nextMonth(ctx.l, ctx.now)?.pay;
  if (!pay) return undefined;
  const most = Math.round((pay * RENT_SHARE) / 500) * 500;
  return { text: `Say first: a rent up to about ${rupees(most)} a month is comfortable on their pay of ${rupees(pay)}, which is 30% of it, a common guide. Above that the rest of the month gets tight. No rent was seen in their payments yet, so ask what they pay or were asked for.`, facts: [{ amount: most, is: 'suggested', of: 'rent' }, { amount: Math.round(pay), is: 'pay' }] };
}

export const SCORE = /\b(?:credit|cibil|civil) ?(?:score|rating|history)\b|\bcibil\b|सिबिल|क्रेडिट स्कोर/i;
/** What decides it, and which part of that is theirs to do now. The score itself isn't seen here. */
export function scoreText(ctx: ToolCtx): Told {
  const { accounts: a } = moneyOf(ctx);
  const bill = a.cards.flatMap((k) => (k.bill ? [k.bill] : []))[0];
  return {
    text: joined([
      'They ask about the credit score. You can\'t see it, and each bureau gives a free full report once a year.',
      'What counts, the most first: every card bill and EMI paid on time; using less than about 30% of the card\'s limit; not asking for several loans or cards at once; keeping the oldest card.',
      bill && `The first step for them: ${rupees(bill.left)} of card bill in full by ${shortDate(new Date(`${bill.due}T00:00:00`), EN)}.`,
      'Nothing about budgets or saving.',
    ]),
    facts: [],
  };
}

const WEEKEND = /\bweek ?end\b|\b(?:saturday|sunday)\b|वीकेंड|वीकएंड/i;
const TO_PLAN = /\bplan\w*|\bideas?\b|\bwhat (?:can|should|could) i do\b|\bkya kar\w*|प्लान|प्लॅन|क्या कर|काय कर/i;
/** "Plan my weekend under 1,000": what of it goes where, so that the parts add up to what they said. */
export const plansWeekend = (heard: string, amounts: number[]) => (amounts.length === 1 && WEEKEND.test(heard) && TO_PLAN.test(heard) ? amounts[0] : undefined);
export function weekendPlan(most: number, ctx: ToolCtx): Told {
  const ten = (n: number) => Math.round(n / 10) * 10;
  const [meal, fun] = [ten(most * 0.5), ten(most * 0.3)];
  const rest = most - meal - fun;
  const { l, now } = ctx;
  const budgets = l.categories.filter((c) => c.id === 'food' || c.id === 'travel').map((c) => ({ c, left: categoryState(c, l.spends, now).left }));
  return {
    text: joined([
      `They want a plan for a weekend with ${rupees(most)} in all. Three short rows that add up to it: up to ${rupees(meal)} for one good meal out, up to ${rupees(fun)} for one thing to do, such as a film or a museum, and ${rupees(rest)} for getting there. Add one free thing, such as a walk or a park.`,
      budgets.length > 0 && `Left this month: ${budgets.map(({ c, left }) => `${c.name} ${rupees(Math.abs(left))}${left < 0 ? ' over' : ''}`).join(', ')}. Name it only when their plan doesn't fit in it.`,
      'You don\'t know what is on or what it costs there, so name no film, place or price of your own. Offer to look something up.',
    ]),
    facts: [{ amount: most, is: 'suggested', of: 'weekend' }, { amount: meal, is: 'suggested', of: 'meal' }, { amount: fun, is: 'suggested', of: 'fun' }, { amount: rest, is: 'suggested', of: 'way' }],
  };
}
