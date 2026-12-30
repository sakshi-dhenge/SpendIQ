import { chosenIn } from '../../brain/habits.ts';
import { nextMonth, repeatIs } from '../../brain/nextMonth.ts';
import { bookOf, isSpent, monthOf } from '../../core/book.ts';
import { goalState } from '../../core/goal.ts';
import { rupees, shortDate } from '../../core/format.ts';
import { categoryState, dayKey, hasGoal } from '../../core/money.ts';
import { moneyNow } from '../../core/moneyNow.ts';
import { monthlyCost, running } from '../../core/repeats.ts';
import { bigThing, LOAN, safeEmi, toPayday } from './advice.ts';
import type { ToolCtx } from './context.ts';
import { changesOf, joined, nextPay, orderText, payee, repeatsText } from './facts.ts';
import { normalText, signsOf } from './insight.ts';
import { saved } from './likely.ts';
import type { Fact } from './meaning.ts';
import { monthKey } from './reader.ts';
import { duesOf, lateLine } from './sheet.ts';
import { emiFor } from './sums.ts';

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
export const comesOnce = (heard: string, amounts: number[]) => (amounts.length === 1 && (ONCE.test(heard) || (IF_COMES.test(heard) && !BORROWS.test(heard))) && USE.test(heard) ? amounts[0] : undefined);
/** "If I get 2 lakh", "agar 2 lakh mil jaye". */
const IF_COMES = /\bif i (?:suddenly )?(?:get|got|won|win|find|found|had)\b|\bi (?:just )?won\b|\b(?:mil|aa) (?:jaa?ye\w*|jaa?y\w*|gay[aei])\b|\bmile(?:in|n)?\b|मिल (?:जाए|जाएँ|जाएं|गए|गया|जाये)|मिलें|मिळाल|मिळतील/i;
const BORROWS = /\bloans?\b|\bemis?\b|\bcredit\b|\budha\w*r\b|\bkarz\w*|\bsalary\b|\bpay\b|\braise\b|\bincrement\b|\bmonth\w*\b|\bmahin\w*|लोन|कर्ज|उधार|सैलरी|पगार|महीन|महिन/i;
const ONLY = /\b(?:if|agar|only|sirf|bas|just|instead|what about|and|aur|jar|phakt)\b|अगर|सिर्फ़|सिर्फ|और|जर|फक्त/i;
/** "And if it's only 20,000?", right after it. */
export const comesLess = (heard: string, before: string, now: number[], then: number[]) => (now.length === 1 && comesOnce(before, then) !== undefined && ONLY.test(heard) && !BUYS_IT.test(heard) && !BORROWS.test(heard) && heard.trim().split(/\s+/).length <= 9 ? now[0] : undefined);
const BUYS_IT = /\b(?:buy|spend|spent|order|phone|bike|car|trip|kharid\w*|kharch\w*|le lu\w*)\b|खरीद|ख़रीद|खर्च/i;
const isReserve = (name: string) => /emergency|reserve|rainy|savings?\b|इमरजेंसी|इमर्जन्सी|आपत्काल/i.test(name);
const monthsOf = (n: number, month: number) => { const half = Math.round((n / month) * 2) / 2; return half < 1 ? 'half a month' : half === 1 ? 'one' : half === 1.5 ? 'one and a half' : half >= 3 ? 'all' : half === 2 ? 'two' : 'two and a half'; };
/** A tenth is for themselves. */
export const treatOf = (stays: number) => Math.round(stays / 1000) * 100;
/** The part of the bills that the bank can't pay, up to the money that came. */
export function owedOf(amount: number, ctx: ToolCtx) {
  const { accounts: a } = moneyOf(ctx);
  const bills = sum(a.cards.flatMap((k) => (k.bill ? [k.bill.left] : [])));
  return { a, bills, owed: a.inBank === undefined ? 0 : Math.min(amount, Math.max(0, bills - a.inBank)) };
}
/** What is owed comes first, then the reserve, with a little for themselves. A goal it could finish is the other choice, because the pay it takes is free again. */
export function onceText(amount: number, ctx: ToolCtx): Told {
  const { l, now } = ctx;
  const { a, bills, owed } = owedOf(amount, ctx);
  const treat = treatOf(amount - owed);
  const kept = amount - owed - treat;
  const n = nextMonth(l, now);
  const g = hasGoal(l.goal) && !l.goal.paused ? goalState(l, now) : undefined;
  const three = n ? Math.ceil((n.usual + n.apart) * 3 / 100) * 100 : 0;
  // More than a reserve needs is more than one place can use.
  if (n && !owed && a.inBank !== undefined && kept > three && !isReserve(l.goal.name)) {
    const goal = g && g.checked === 'now' && g.left > 0 && g.left <= kept - three ? g.left : 0;
    const later = kept - three - goal;
    return {
      text: joined([
        `${rupees(amount)} comes once, so it can change something that lasts. Say these as short rows, in this order:`,
        `1. ${rupees(three)} to a reserve, in the bank or an FD: that is three usual months of ${rupees(Math.round(n.usual + n.apart))}.`,
        goal > 0 && `2. ${rupees(goal)} finishes ${l.goal.name} today, and then the ${rupees(g!.monthly)} a month it takes is free.`,
        `${goal ? 3 : 2}. ${rupees(later)} for later: an FD for what is needed within five years, and a broad index fund only for what isn't.`,
        `${goal ? 4 : 3}. ${rupees(treat)}, a tenth, for something they enjoy, so that the rest really stays.`,
        'No new EMI on the strength of it. Move it on the day it comes. Say nothing about this month\'s budgets.',
      ]),
      facts: [{ amount, is: 'pay', of: 'once' }, ...[three, goal, later, treat].filter((x) => x > 0).map((x): Fact => ({ amount: x, is: 'suggested', of: 'once' })), { amount: later, is: 'stays', of: 'once' }, { amount: Math.round(n.usual + n.apart), is: 'usual' }],
    };
  }
  const ends = g && g.checked === 'now' && g.left > 0 && g.left <= amount - owed;
  const low = signsOf(ctx).some((x) => !x.good && /without pay/.test(x.text));
  const own = isReserve(l.goal.name);
  return {
    text: joined([
      `${rupees(amount)} comes once, so it can change something that lasts. Say first where most of it goes, then the rest as short rows, in this order:`,
      owed > 0 && `1. ${rupees(owed)} to ${a.inBank! < 0 ? `the bank, which is overdrawn, ${bills > 0 ? 'and the card bill' : 'before anything else'}` : `the card bill${amount >= bills - a.inBank! ? `: with the ${rupees(a.inBank!)} in the bank that pays all ${rupees(bills)} of it` : ''}`}, because ${a.inBank! < 0 ? 'both cost the most' : 'the bank doesn\'t cover it and its interest is the most expensive there is'}.`,
      a.inBank === undefined && bills > 0 && `Before these: the card bill of ${rupees(bills)}. What the bank has isn't known, so if it can't pay that bill in full, the bill comes first, because its interest is the most expensive there is.`,
      `${owed > 0 ? 2 : 1}. ${rupees(kept)} ${low ? 'to a reserve, in the bank or an FD, because three usual months are not there yet' : a.inBank === undefined ? 'to a reserve, in the bank or an FD, until three usual months are there. If they have that already, to a long goal' : 'to what is furthest away, a reserve or a long goal'}.${n && low ? ` A usual month takes ${rupees(n.usual + n.apart)}, so this is about ${monthsOf(kept, n.usual + n.apart)} of the three: a good start, and not all of it.` : ''}`,
      `${owed > 0 ? 3 : 2}. ${rupees(treat)}, a tenth, for something they enjoy, so that the rest really stays.`,
      ends && own && `Their goal ${l.goal.name} is this reserve: ${rupees(g!.left)} finishes what they set for it, so the rest can raise it. Say that in one sentence.`,
      ends && !own && `The other choice: ${rupees(g!.left)} of it finishes ${l.goal.name} today, and then the ${rupees(g!.monthly)} a month it takes is free for the reserve. Name it in one sentence.`,
      'No new EMI on the strength of it. Move it on the day it comes. Say nothing about this month\'s budgets.',
    ]),
    facts: [{ amount, is: 'pay', of: 'once' }, { amount: kept, is: 'suggested', of: 'once' }, { amount: treat, is: 'suggested', of: 'treat' }, ...(owed ? [{ amount: owed, is: 'suggested', of: 'owed' } as Fact] : []), ...(n ? [{ amount: Math.round(n.usual + n.apart), is: 'usual' } as Fact] : [])],
  };
}

export const LASTS = /\b(?:when (?:will|do|would)|will|am) i (?:run(?:ning)?) out\b|\bpais[ae] kab (?:tak )?khatam\b|\bkab tak\b.*\bchal\w*|कब तक.*चल|(?:किती दिवस|कधीपर्यंत).*(?:पुर|चाल)|\b(?:money|anything|kuch|pais[ae])\b.*\b(?:left|bach\w*|remain\w*)\b.*\b(?:end of (?:the |this )?month|month ?end|mahin\w* ke (?:aa?khir|end))\b|\b(?:end of (?:the |this )?month|month ?end|mahin\w* ke (?:aa?khir|end))\b.*\b(?:money|pais[ae]|kitn[ae]|how much)\b.*\b(?:left|bach\w*|remain\w*)\b|\bhow (?:long|many (?:days|months|weeks))\b.*\b(?:money|cash|savings|balance|it|this)\b.*\b(?:last|go|survive|run|enough)\w*|\bhow long (?:can|could|would|will) i (?:survive|last|manage)\b|\b(?:kitne|kitna) (?:din|mahine|time|samay)\b.*\b(?:chal\w*|tik\w*)|कितने (?:दिन|महीने).*(?:चल|टिक)|किती (?:दिवस|महिने).*(?:पुर|चाल|टिक)/i;
/** To payday, and without any pay: two different answers, and people mean one of them. */
export function lastsText(ctx: ToolCtx): Told | undefined {
  const { accounts: a, free } = moneyOf(ctx);
  const pay = nextPay(ctx);
  const without = signsOf(ctx).find((x) => /without pay/.test(x.text));
  if (!free || a.inBank === undefined) return undefined;
  const there = free.free < 0 ? toPayday(ctx) : undefined;
  if (pay && there && there > 0) return {
    text: joined([
      `Say this first: it reaches pay on ${shortDate(pay.on, EN)} if no more than ${rupees(there)} goes out until then. That is what the bank has after what must leave before that day.`,
      `Then why it is tight: ${rupees(-free.free)} is missing for everything that is owed and planned, so the bills need that pay.`,
      `What has to happen: ${orderText(ctx)!.short}.`,
    ]),
    facts: [...(['stays', 'free', 'limit'] as const).map((is): Fact => ({ amount: there, is, of: 'till:pay' })), ...orderText(ctx)!.facts],
  };
  return {
    text: joined([
      free.free >= 0 ? `Say this first: it lasts till ${pay ? `pay comes on ${shortDate(pay.on, EN)}` : 'the end of the month'}, with ${rupees(free.free)} free after the bills and the budgets.`
        : `Say this first: it doesn't reach ${pay ? `pay on ${shortDate(pay.on, EN)}` : 'the end of the month'}, ${rupees(-free.free)} is missing for the bills and the budgets.`,
      without && `If no pay came at all: ${without.text}.`,
      free.free < 0 ? orderText(ctx)?.text.replace(/^Say this first: /, 'Then: ') ?? 'The step: what is due first, and only food and what can\'t wait until pay comes.' : !without?.good && without && `The step: ${without.step}.`,
    ]),
    facts: [],
  };
}

export const RETIRES = /\bretir\w*|\bfinancial(?:ly)? (?:freedom|independen\w*|free)\b|\bstop working\b|\bearly retirement\b|रिटायर|सेवानिवृत्त|निवृत्त/i;
/** "At 45, I am 28 now": the younger is today. */
export function agesIn(heard: string): [number, number] | undefined {
  const [a, b, more] = [...new Set((heard.match(/\d+/g) ?? []).map(Number).filter((x) => x >= 18 && x <= 80))].sort((x, y) => x - y);
  return a && b && !more ? [a, b] : undefined;
}
/** The common rule on their own year: 25 to 30 times what it takes, in today's prices. With both ages, how far today's surplus gets them. */
export function retiresText(ctx: ToolCtx): Told | undefined {
  const n = nextMonth(ctx.l, ctx.now);
  if (!n) return undefined;
  const month = Math.round(n.usual + n.apart);
  const year = Math.round((month * 12) / 1000) * 1000;
  const [from, to] = [25, 30].map((x) => Math.ceil((year * x) / LAKH) * LAKH);
  const ages = agesIn(ctx.heard);
  const years = ages && ages[1] - ages[0];
  const put = years && n.over && n.over > 0 ? Math.round((n.over * 12 * years) / 50_000) * 50_000 : undefined;
  return {
    text: joined([
      put ? `Say this first: ${put >= from ? `at ${ages![1]} it is within reach` : put >= from * 0.4 ? `at ${ages![1]} it isn't out of reach, but what stays today doesn't get them there alone` : `at ${ages![1]} it is far on today's money`}. ${rupees(n.over!)} a month for ${years} years is about ${rupees(put)} before anything it earns, and ${rupees(from)} or more is needed.${put < from ? ' The rest has to come from what it earns over the years, from pay that goes up, or from a few more years.' : ''}`
        : `Say first what it depends on: how much of the pay stays each month, and for how many years.${n.over && n.over > 0 && n.pay ? ` A usual month leaves ${rupees(n.over)}, ${Math.round((n.over / n.pay) * 100)}% of the pay${n.over >= n.pay * 0.4 ? ', a large share, so early isn\'t out of reach if it is put away and stays there' : ''}.` : n.over !== undefined && n.over <= 0 ? ' A usual month leaves nothing today, so making room comes before any date.' : ''}`,
      `The common rule: 25 to 30 times what a year takes. A usual month takes ${rupees(month)}, a year about ${rupees(year)}, so about ${rupees(from)} to ${rupees(to)} in today's prices. Prices rise, so the real sum is larger the further away it is. Call it rough.`,
      'The first step is the same for everyone: a reserve of three months, then a fixed amount every payday that isn\'t touched.',
      !ages && 'Their age isn\'t known. Ask how old they are and when they would like to stop.',
      'It is general information and no advice on one product. Nothing about this month\'s budgets or the goal.',
    ]),
    facts: [
      { amount: month, is: 'usual' }, ...(['usual', 'suggested', 'target'] as const).map((is): Fact => ({ amount: year, is, of: 'year' })),
      ...[from, to].flatMap((amount) => (['suggested', 'target'] as const).map((is): Fact => ({ amount, is, of: 'retire' }))),
      ...(put ? (['suggested', 'stays', 'free', 'saved'] as const).map((is): Fact => ({ amount: put, is, of: 'retire:put' })) : []),
      ...(n.over ? [{ amount: Math.abs(n.over), is: n.over < 0 ? 'short' : 'stays' } as Fact] : []),
    ],
  };
}

export const CHALLENGE = /\bchallenge\b|\bdare me\b|\bno[- ]spend (?:day|week|challenge)\b|चैलेंज|चुनौती|आव्हान/i;
export const HARDER = /\b(?:hard|tough|difficult|too easy|bigger|stricter|mushkil|kathin)\w*|मुश्किल|कठिन|अवघड/i;
/** One exact thing for seven days, out of the habit that keeps the most, and a harder one for whoever wants it. */
export function challengeText(ctx: ToolCtx, hard = false): Told | undefined {
  const { l, now } = ctx;
  const [top] = changesOf(ctx).filter((x) => x.keeps > 0).sort((a, b) => b.keeps - a.keeps);
  const rows = top ? chosenIn(l, now, top.kind) : [];
  if (!top || !rows.length) return undefined;
  const one = Math.round(sum(rows.map((e) => e.s.amount)) / rows.length / 10) * 10;
  const week = Math.max(1, Math.round((rows.length / now.getDate()) * 7));
  const goal = hasGoal(l.goal) ? `, which can go to ${l.goal.name}` : '';
  return {
    text: joined([
      `They want ${hard ? 'a harder' : 'one'} challenge for the next seven days, about this habit: ${top.text}.`,
      hard || week === 1 ? `The challenge: none of it at all for seven days. A usual week has about ${week}, so that keeps about ${rupees(one * week)}${goal}.` : `The challenge: one fewer than usual in seven days. A usual week has about ${week}, so at most ${week - 1}. That keeps about ${rupees(one)} this week${goal}.`,
      'Say exactly what they do and how they will know that they made it, in two or three playful sentences, with that one amount. One challenge, no list.',
    ]),
    facts: [{ amount: hard ? one * week : one, is: 'keeps', of: 'challenge' }, { amount: hard ? one * week : one, is: 'keeps', of: top.kind === 'food_app' ? 'orders' : `habit:${top.kind}` }, ...(goal && l.goal.id ? [{ amount: hard ? one * week : one, is: 'keeps', of: l.goal.id } as Fact] : [])],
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
const FUND = /\bsips?\b|\bmutual funds?\b|\belss\b|एसआईपी|एसआयपी|म्यूच्यु?अल फंड/i;
const ELSS_MOST = 1_50_000;
export function taxText(ctx: ToolCtx): Told {
  const n = nextMonth(ctx.l, ctx.now);
  const year = n?.pay ? n.pay * 12 : undefined;
  const none = year !== undefined && year <= NO_TAX.salary * ROOM && ctx.now.toISOString().slice(0, 10) <= NO_TAX.until;
  return {
    text: joined([
      'They ask about income tax, and not about putting money by. Nothing about their budgets or habits.',
      year !== undefined && `${rupees(n!.pay!)} a month reaches their bank, about ${rupees(year)} a year. The salary on paper is a little more.`,
      FUND.test(ctx.heard) && ctx.now.toISOString().slice(0, 10) <= NO_TAX.until && `Say this first: an ordinary SIP saves no tax. Only one in an ELSS fund does, and only in the old regime: up to ${rupees(ELSS_MOST)} a year, together with PF and life cover, and every instalment stays locked for three years.${none ? ' On their salary there is no tax to save in the new regime, so it is no reason to choose a fund.' : ''}`,
      none && !FUND.test(ctx.heard) && `Say this first: on that salary no income tax is due in the new regime, where a salary up to ${rupees(NO_TAX.salary)} a year has none until March 2027. So nothing has to be bought to save tax. If tax was cut from the pay, a return filed on time brings it back.`,
      !none && year !== undefined && 'Say first which regime to look at and why, in one sentence.',
      year === undefined && `What they earn isn't known. Say first: a salary up to ${rupees(NO_TAX.salary)} a year has no income tax in the new regime until March 2027, and then ask what they earn in a year.`,
    ]),
    facts: year === undefined ? [{ amount: NO_TAX.salary, is: 'suggested', of: 'tax' }] : [{ amount: Math.round(year), is: 'pay', of: 'year' }, { amount: Math.round(n!.pay!), is: 'pay' }, { amount: NO_TAX.salary, is: 'suggested', of: 'tax' }, { amount: NO_TAX.salary, is: 'limit', of: 'tax' }, { amount: ELSS_MOST, is: 'limit', of: 'tax' }],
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
      share !== undefined && n!.over! > 0 && `Then what can be said: a common aim is to keep 20% of the pay. ${rupees(n!.over!)} stays with them in a usual month, ${share}% of the pay, so ${share >= 20 ? 'they can be well above it' : 'they are below it'}, if it really is put away.`,
    ]),
    facts: n?.over !== undefined ? [{ amount: Math.abs(n.over), is: n.over < 0 ? 'short' : 'stays' }] : [],
  };
}

export const SAVINGS_RATE = /\bsavings? rate\b|\bhow much (?:of (?:my|the) (?:salary|pay|income|money) )?should i (?:save|be saving)\b|\bhow much should i save\b|\bkitna (?:save|bachana|bachat) (?:karna )?(?:chahiye|sahi)\b|कितन[ाेी] (?:पैस\S* )?(?:बचान[ाेी]|सेव|बचत) (?:करन[ाी] )?चाहिए|किती (?:वाचवायला|बचत) .*(?:पाहिजे|हवी)/i;
/** A common aim beside what a month of theirs leaves, and the sum to move on payday. */
export function savingsRateText(ctx: ToolCtx): Told | undefined {
  const n = nextMonth(ctx.l, ctx.now);
  if (!n?.pay || n.over === undefined) return undefined;
  const fifth = Math.round((n.pay * 0.2) / 100) * 100;
  const half = Math.floor(n.over / 200) * 100;
  // Nearly all of what a month leaves is gone again in the first lean one.
  const move = fifth <= n.over * 0.7 ? Math.max(fifth, half) : half;
  return {
    text: n.over <= 0 ? joined([
      `Say this first: 20% of the pay is a common aim, ${rupees(fifth)} for them, and today their month has no room for it, because it costs ${rupees(-n.over)} more than the pay. So begin with the one change that keeps the most, and move just that much on payday.`,
    ]) : joined([
      `Say this first: 20% of the pay is a common aim, ${rupees(fifth)} for them.${n.over >= fifth ? ` They can do more: a usual month leaves ${rupees(n.over)}, ${Math.round((n.over / n.pay) * 100)}% of it.` : ` A usual month leaves ${rupees(n.over)}, so begin below it.`}`,
      `The sum to set: ${rupees(move)} on payday, before spending anything. That is ${move === half ? `half of the ${rupees(Math.round(n.over))} that stays and not all of it, so they can keep it up in a lean month too` : 'what they can keep up in a lean month too'}.`,
      'Two or three sentences. Nothing about this month\'s budgets.',
    ]),
    facts: [{ amount: fifth, is: 'suggested', of: 'rate' }, { amount: move, is: 'suggested', of: 'move' }, { amount: move, is: 'monthly', of: 'move' }, { amount: Math.abs(n.over), is: n.over < 0 ? 'short' : 'stays' }],
  };
}

export const TEACHES_ME = /\bteach me\b.*\b(?:thing|something|lesson|tip|money|finance)\b|\b(?:one|a) (?:money|finance|financial) (?:lesson|tip|fact)\b|\b(?:kuch|ek cheez|ek baat) (?:sikha|seekha|samjha)\w*|कुछ (?:सिखा|समझा)|एक बात सिखा|काहीतरी शिकव/i;
/** One idea that fits them today, and their own figure for it. */
export function teachText(ctx: ToolCtx): Told | undefined {
  const [weak] = signsOf(ctx).filter((x) => !x.good);
  const [top] = changesOf(ctx).filter((x) => x.keeps).sort((a, b) => b.keeps - a.keeps);
  if (!weak && !top) return undefined;
  return {
    text: joined([
      'Teach one idea about money: its name, what it means in a sentence with an everyday picture, and then what it is in their own figures. Three or four sentences, no list, no lecture.',
      weak ? `The idea that fits them now is behind this: ${weak.text}. The step: ${weak.step}.` : `The idea that fits them now: small things that repeat cost more than large ones that don't. Theirs: ${top!.text}.`,
    ]),
    facts: [],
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
      `Say first: ${rupees(Math.abs(seen))}${seen < 0 ? ' below zero' : ''}, as far as you can see: ${a.inBank < 0 ? `the bank is overdrawn by ${rupees(-a.inBank)}` : `${rupees(a.inBank)} in the bank`}, ${a.onCards > 0 ? `${a.inBank < 0 ? 'and' : 'less'} ${rupees(a.onCards)} ${a.inBank < 0 ? 'is ' : ''}owed on cards` : 'and nothing owed on cards'}.`,
      `What is missing in it: ${[invests && `what the ${rupees(invests)} a month of investing has grown to`, loan && `what is still owed on the loan with the ${rupees(loan)} EMI`, 'gold, property and deposits'].filter(Boolean).join('; ')}. Say that they can tell you these, and then it is a real figure.`,
    ]),
    facts: [{ amount: Math.abs(seen), is: seen < 0 ? 'short' : 'stays', of: 'worth' }, { amount: Math.round(a.onCards), is: 'owed' }, ...(invests ? [{ amount: invests, is: 'monthly', of: 'invest' } as Fact] : []), ...(loan ? [{ amount: loan, is: 'monthly', of: 'loan' } as Fact] : [])],
  };
}

export const MISSES = /(?=.*\b(?:skip|miss|don['’]?t pay|not pay|didn['’]?t pay|late|delay|nah?i (?:bhar|diya|diy[ae]|chuka)\w*|na bhar\w*)\b)(?=.*\b(?:card|bill)\b)|(?=.*(?:नहीं भर|न भर|नाही भर))(?=.*(?:कार्ड|बिल))/i;
/** What follows is a rule the notes know. Theirs is the bill, and whether there is any need to miss it. */
export function missesText(ctx: ToolCtx): Told {
  const { accounts: a } = moneyOf(ctx);
  const { all, pay } = duesOf(ctx);
  const cards = all.filter((d) => d.is === 'card');
  const [late] = cards.filter((d) => d.when === 'late');
  const next = cards.find((d) => d.when !== 'late');
  const least = next && a.cards.find((k) => k.bill?.due === dayKey(next.on) && Math.round(k.bill.left) === next.amount)?.bill?.least;
  const after = next && pay ? Math.round((+pay.on - +next.on) / 86_400_000) : undefined;
  return {
    text: joined([
      'They ask what happens when a card bill isn\'t paid in time. Say it plainly and first: a late fee, interest on everything bought from the first day, and after a while a mark on the credit score.',
      late && `Theirs: ${lateLine(ctx)} So this is about that one now.`,
      next && `${late ? 'After it' : 'Theirs'}: the ${next.name} of ${rupees(next.amount)}, due on ${shortDate(next.on, EN)}.${a.inBank !== undefined ? (a.inBank >= next.amount ? ` The bank has ${rupees(a.inBank)}, so there is no need to miss it.` : ' The bank doesn\'t cover it now.') : ''}${least ? ` If it can't be paid in full, at least the minimum of ${rupees(least)} by that day keeps the late fee and the mark away. The interest still comes.` : ''}`,
      !cards.length && (a.cards.some((k) => !k.billed) ? 'No bill of their card was seen in their messages, so its day isn\'t known. The card\'s own app shows it.' : 'No card bill is waiting in their messages, so say that nothing has to be paid now.'),
      after !== undefined && after > 0 && after <= 3 && a.inBank !== undefined && a.inBank < next!.amount && `Their pay comes on ${shortDate(pay!.on, EN)}, ${after} day${after === 1 ? '' : 's'} after that. A card counts as late only after more than three days, so the minimum now and the rest on that day keeps the fee and the mark away. That is the step to give.`,
      'Nothing about the budgets.',
    ]),
    facts: [],
  };
}

const RENT_SHARE = 0.3;
export const RENT_HIGH = /(?=.*\brent\b)(?=.*\b(?:too (?:high|much)|high|okay|ok|fine|reasonable|zyada|jyada|should|how much rent|afford)\b)(?!.*\b(?:buy|own|or)\b)|(?=.*(?:किराया|भाडं|भाडे))(?=.*(?:ज़्यादा|ज्यादा|जास्त))/i;
export function rentText(ctx: ToolCtx): Told | undefined {
  const pay = nextMonth(ctx.l, ctx.now)?.pay;
  if (!pay) return undefined;
  const most = Math.round((pay * RENT_SHARE) / 500) * 500;
  return { text: `Say first: a rent up to about ${rupees(most)} a month is comfortable on their pay of ${rupees(pay)}, which is 30% of it, a common guide. Above that the rest of the month gets tight. No rent was seen in their payments yet, so ask what they pay or were asked for.`, facts: [{ amount: most, is: 'suggested', of: 'rent' }, { amount: Math.round(pay), is: 'pay' }] };
}

/** "How much rent can I afford?" */
export function rentMostText(ctx: ToolCtx): Told | undefined {
  const made = rentText(ctx);
  const n = nextMonth(ctx.l, ctx.now);
  const most = made?.facts[0].amount;
  if (!made || !most || !n?.pay) return undefined;
  const tight = n.over !== undefined && n.over < most;
  return { ...made, text: `Say this first: up to about ${rupees(most)} a month. That is 30% of their pay of ${rupees(n.pay)}, a common guide.${n.over !== undefined ? ` A usual month leaves ${rupees(Math.max(0, Math.round(n.over)))} today${tight ? ', so a rent of that size only fits if something else goes' : ', so it fits'}.` : ''} A deposit of some months' rent is asked for at the start, and it belongs in the plan too.\nThree sentences, and ask nothing.` };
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

const WEEKEND = /\bweek ?end\b|वीकेंड|वीकएंड/i;
const TO_PLAN = /\bplan\w*|\bideas?\b|\bwhat (?:can|should|could) i do\b|\bkya kar\w*|प्लान|प्लॅन|क्या कर|काय कर/i;
/** "Plan my weekend under 1,000": what of it goes where, so that the parts add up to what they said. */
export const plansWeekend = (heard: string, amounts: number[]) => (amounts.length === 1 && WEEKEND.test(heard) && TO_PLAN.test(heard) ? amounts[0] : undefined);
export function weekendPlan(most: number, ctx: ToolCtx, fits = false): Told {
  const ten = (n: number) => Math.round(n / 10) * 10;
  const [meal, fun] = [ten(most * 0.5), ten(most * 0.3)];
  const rest = most - meal - fun;
  const { l, now } = ctx;
  const { free } = moneyOf(ctx);
  const left = (id: string) => { const c = l.categories.find((x) => x.id === id); return c && c.limit > 0 ? { name: c.name, left: categoryState(c, l.spends, now).left } : undefined; };
  const holds = [[left('food'), meal], [left('travel'), rest]].map(([b, needs]) => (b && typeof b === 'object' && { ...b, needs: needs as number, ok: b.left >= (needs as number) * 0.95 })).filter((x) => !!x);
  // What a budget lacks comes out of what is free, like the outing itself.
  const lacks = holds.filter((x) => !x.ok).map((x) => ({ ...x, by: x.needs - Math.max(0, x.left) }));
  const takes = fun + sum(lacks.map((x) => x.by));
  const all = !!free && free.free >= takes;
  const unknown = !free && holds.length > 0 && !lacks.length;
  if (free && free.free < 0) return {
    text: joined([
      `Say this first, kindly: ${rupees(most)} is better kept this weekend, because ${rupees(-free.free)} is missing for what is due before pay comes.`,
      !fits && 'Then a good weekend that costs next to nothing, as three short rows: something nice cooked at home, with friends; a walk, a park or a free museum day; a film they can already watch at home. No prices.',
    ]),
    facts: [{ amount: most, is: 'suggested', of: 'weekend' }],
  };
  const has = (x: { name: string; left: number }) => (x.left > 0 ? `${x.name} has ${rupees(x.left)} left` : `${x.name} has nothing left`);
  const how = joined([
    `${[...holds.filter((x) => x.ok).map((x) => `${has(x)} for the ${rupees(x.needs)}`), ...lacks.map((x) => `${has(x)}, so ${x.by === x.needs ? `the ${rupees(x.needs)}` : `${rupees(x.by)} of the ${rupees(x.needs)}`} comes out of what is free`)].join(', and ')}.`,
    all && `The ${rupees(fun)} for the outing comes out of the ${rupees(free!.free)} that is free, and ${rupees(free!.free - takes)} of that stays.`,
  ]);
  return {
    text: joined([
      fits ? `They ask whether the weekend of ${rupees(most)} fits. Say this first: ${all ? `yes${lacks.length ? `, with ${rupees(takes)} from what is free` : ', all of it'}` : unknown ? `the budgets have room for the meal and the way there, and nobody can say whether the bank has the ${rupees(fun)} for the outing, because what it has isn't known here` : 'not all of it'}. ${how}`
        : `They want a plan for a weekend with ${rupees(most)} in all. Write three short rows, each with its amount, that add up to it: up to ${rupees(meal)} for one good meal out, up to ${rupees(fun)} for one thing to do, such as a film or a museum, and ${rupees(rest)} for getting there. Add one free thing, such as a walk or a park.`,
      !fits && lacks.length > 0 && `One short sentence after them: ${how}`,
      'You don\'t know what is on or what it costs there, so name no film, place or price of your own. Offer to look something up.',
    ]),
    facts: [...(all ? [{ amount: free!.free - takes, is: 'stays', of: 'weekend' } as Fact, { amount: free!.free - takes, is: 'free', of: 'weekend' } as Fact] : []), ...(lacks.length ? [{ amount: takes, is: 'suggested', of: 'weekend:free' } as Fact, ...lacks.map((x): Fact => ({ amount: x.by, is: 'suggested', of: `weekend:${x.name}` }))] : []), { amount: most, is: 'suggested', of: 'weekend' }, { amount: meal, is: 'suggested', of: 'meal' }, { amount: fun, is: 'suggested', of: 'fun' }, { amount: rest, is: 'suggested', of: 'way' }],
  };
}

/** "What if I just finish the goal with it?", after money that came once. */
export function onceForGoal(amount: number, ctx: ToolCtx): Told | undefined {
  const { l, now } = ctx;
  const g = hasGoal(l.goal) && !l.goal.paused ? goalState(l, now) : undefined;
  if (!g || g.checked !== 'now' || g.left <= 0) return undefined;
  const { owed } = owedOf(amount, ctx);
  if (owed > 0) return {
    text: joined([
      `Say this first, kindly: not yet. ${rupees(owed)} of it goes to what the bank can't pay now, because that costs more than any goal can win.`,
      amount - owed > 0 && `What stays is ${rupees(amount - owed)}: that can go into ${l.goal.name}${amount - owed >= g.left ? ' and finishes it' : `, which then still needs ${rupees(g.left - (amount - owed))}`}.`,
      'Nothing about this month\'s budgets.',
    ]),
    facts: [{ amount, is: 'pay', of: 'once' }, { amount: owed, is: 'suggested', of: 'owed' }, { amount: amount - owed, is: 'stays', of: 'once' }, { amount: Math.abs(g.left - (amount - owed)), is: 'to_go', of: 'once' }],
  };
  const rest = amount - g.left;
  return {
    text: joined([
      rest >= 0 ? `Say this first: yes, that works. ${rupees(g.left)} of the ${rupees(amount)} finishes ${l.goal.name} today, and ${rupees(rest)} is left of it ${isReserve(l.goal.name) ? 'to raise it further, because three usual months are the aim' : 'for the reserve'}.` : `Say this first: it doesn't finish it, but it brings it close. ${rupees(amount)} goes in, and ${rupees(-rest)} is still to save.`,
      rest >= 0 && `What changes: the ${rupees(g.monthly)} a month that ${l.goal.name} takes is free from the next payday, and can go to the reserve until three usual months are there.`,
      isReserve(l.goal.name) ? 'Nothing about this month\'s budgets.' : 'Then one sentence on which of the two you would choose and why. Nothing about this month\'s budgets.',
    ]),
    facts: [{ amount, is: 'pay', of: 'once' }, { amount: Math.abs(rest), is: rest >= 0 ? 'stays' : 'to_go', of: 'once' }, ...(rest >= 0 ? [{ amount: g.monthly, is: 'keeps', of: 'goal' } as Fact, { amount: g.monthly, is: 'free', of: 'goal' } as Fact] : [])],
  };
}

const RIDES = /\bautos?\b|\bcabs?\b|\btaxis?\b|\bmetro\b|\bbus(?:es)?\b|\b(?:ola|uber|rapido)\b|ऑटो|ओला|उबर|मेट्रो|रिक्षा/i;
/** A car or a bike with a price: against the rides it replaces, and as an EMI beside what their month carries. */
export function vehicleText(price: number, big: 'car' | 'bike', ctx: ToolCtx, onLoan = false): Told | undefined {
  const n = nextMonth(ctx.l, ctx.now);
  const safe = safeEmi(ctx);
  if (!n || !safe) return undefined;
  const { free } = moneyOf(ctx);
  const rides = n.parts.find((p) => p.id === 'travel')?.usual ?? 0;
  const { years, rate } = LOAN[big];
  const emi = Math.round(emiFor(price, rate, years * 12) / 10) * 10;
  const lasts = rides ? Math.floor(price / (rides * 12)) : 0;
  const fits = emi <= safe.most;
  const most = safe.most >= 500 ? `A safe EMI for them is up to about ${rupees(safe.most)}` : safe.over < 0 ? `A usual month is already ${rupees(-safe.over)} short` : `A usual month leaves only ${rupees(safe.over)}`;
  const wait = saved(price, ctx);
  const instead = lasts >= 3 && `Travel takes about ${rupees(rides)} in a usual month, so ${rupees(price)} is more than ${lasts} years of that, before fuel, insurance and service.`;
  const loan = `On a loan over ${years} years, at a rate of about ${rate}%, the EMI is about ${rupees(emi)} a month. ${most}, so it ${fits ? 'fits' : 'is too much'}. The bank's own rate decides, so call it rough.`;
  return {
    text: joined([
      onLoan ? `Say this first: ${fits ? 'the EMI would fit' : 'no, the EMI is too much for their month'}. ${loan}`
        : instead && RIDES.test(ctx.heard) ? `Say this first: keep the rides for now. ${instead}` : `Say this first: ${fits ? 'yes, their month carries it' : 'not at this price'}. ${loan}`,
      onLoan ? instead && `Still worth saying: ${instead}` : RIDES.test(ctx.heard) ? instead && `If they want it for more than getting around: ${loan}` : wait && `Without a loan: ${wait.text}.`,
      free && free.free >= price && `${rupees(free.free)} is free today, so it could be paid at once.`,
      'Nothing about this month\'s budgets.',
    ]),
    facts: [
      { amount: price, is: 'target', of: big }, ...(['suggested', 'bill', 'monthly'] as const).map((is): Fact => ({ amount: emi, is, of: 'loan:new' })), ...(safe.most >= 500 ? (['suggested', 'bill', 'limit'] as const).map((is): Fact => ({ amount: safe.most, is, of: 'loan:safe' })) : []), ...(safe.over < 0 ? [{ amount: -safe.over, is: 'short' } as Fact] : []),
      ...(rides ? [{ amount: Math.round(rides), is: 'usual', of: 'travel' } as Fact] : []), ...(wait?.facts ?? []),
    ],
  };
}
export const vehicleIn = (heard: string) => { const big = bigThing(heard); return big && big !== 'home' ? big : undefined; };
export const ON_LOAN = /\bloans?\b|\bemis?\b|\binstal\w*|लोन|कर्ज|किस्त|हप्त|ईएमआ/i;

export const PASS = /\b(?:metro|bus|train|local|monthly|season|travel) pass\b|मेट्रो पास|बस पास/i;
/** A pass has a price nobody here knows, so what the rides cost now is what it is held against. */
export function passText(ctx: ToolCtx): Told | undefined {
  const { l, now } = ctx;
  const rows = (bookOf(l.spends).months.get(monthOf(now)) ?? []).filter((e) => isSpent(e) && e.ts <= +now && /metro|bus|bmtc|best|railway|irctc|local/i.test(e.name));
  if (!rows.length) return undefined;
  const took = sum(rows.map((e) => e.s.amount));
  return { text: `Say first what it is held against: single rides took ${rupees(took)} in ${rows.length} payments this month so far. A pass is worth it when a month of it costs clearly less than that. Its price isn't known here, so give none and no number of rides, and offer to look it up for their city.`, facts: [{ amount: took, is: 'spent', of: 'rides', month: monthKey(now) }] };
}

const COUNT: Record<string, number> = { two: 2, three: 3, four: 4, do: 2, teen: 3, char: 4, दो: 2, तीन: 3, चार: 4, दोन: 2 };
/** As many changes as they asked for, the largest first, each with what it keeps. */
export function tipsText(ctx: ToolCtx): Told | undefined {
  const asked = Number(/\b[2-5]\b/.exec(ctx.heard)?.[0]) || Object.entries(COUNT).find(([w]) => new RegExp(`(?<![\\p{L}\\p{M}])${w}(?![\\p{L}\\p{M}])`, 'iu').test(ctx.heard))?.[1] || 3;
  const all = changesOf(ctx).filter((x) => x.keeps > 0).sort((a, b) => b.keeps - a.keeps).slice(0, asked);
  if (!all.length) return undefined;
  return { text: joined([`They want ${all.length} tips. Write these ${all.length} rows out, each with its amount, after one short sentence, and nothing after them:`, ...all.map((x, i) => `${i + 1}. ${x.step}.`)]), facts: [] };
}

export const SMART_NOW = /\baaj (?:main |mai |hi |phir )?kya kar\w*|\bwhat (?:should|do|can) i do (?:first )?today\b|आज (?:मैं |मी |फिर )?(?:क्या|काय) कर|\b(?:smart|best|wis|right|single|one|useful|important)\w* (?:\w+ )?(?:thing|move|step|use|action)\b.*\b(?:money|today|now|finances?)\b|\bwhat (?:should|do|can) i do with (?:my|the|this) (?:extra |spare |free )?money\b|\baaj (?:kya|sabse)\b.*\bpais\w*|\bwhat (?:should|do|can) i do with (?:my|the) money(?: this month| now)?\b/i;
/** One thing to do today: the money that is free, before it is spent, or the bill when nothing is. */
export function todayText(ctx: ToolCtx): Told | undefined {
  const { l, now } = ctx;
  const { free } = moneyOf(ctx);
  if (!free) return undefined;
  const g = hasGoal(l.goal) && !l.goal.paused ? goalState(l, now) : undefined;
  const weak = signsOf(ctx).filter((x) => !x.good)[0];
  const low = signsOf(ctx).find((x) => !x.good && /without pay/.test(x.text));
  const ends = g && g.checked === 'now' && g.left > 0 && free.free >= g.left;
  return {
    text: free.free > 0 ? joined([
      `Say this first: move the ${rupees(free.free)} that is free away from the spending money today, ${low ? 'into a reserve, in the bank or an FD' : 'to what is furthest away'}. Why: it is left after every bill, budget and goal, and what stays in the account gets spent.${low ? ` And ${low.text}.` : ''}`,
      ends && (low && g!.fits ? `${l.goal.name} needs nothing today: it is on time from the pay. Don't offer it as a second use of the same money.` : `Or, if they ask for another use: ${rupees(g!.left)} of it finishes ${l.goal.name} today.`),
      'One thing, in two or three sentences, and no list.',
    ]) : joined([`Say this first: hold back today and keep what the bank has for what can't wait, because ${rupees(-free.free)} is missing for what is due.`, (orderText(ctx)?.fits ? `What has to happen: ${orderText(ctx)!.short}. Nobody needs more time or a new loan for it.` : orderText(ctx)?.text) ?? (weak?.step && `The step: ${weak.step}.`), 'One thing to do today, in two or three sentences, and no list.']),
    facts: free.free > 0 ? [{ amount: free.free, is: 'suggested', of: 'today' }] : [],
  };
}

const MUCH = /\b(?:zyada|jyada|too much|a lot|so much|overspen\w*|bahut)\b|ज़्यादा|ज्यादा|बहुत|जास्त|खूप/i;
const SPENT_IT = /\b(?:kharch\w*|spent|spend\w*|overspen\w*)\b|खर्च/i;
/** "I spent too much this month, what do I do?" First whether that is so. */
export const spentTooMuch = (heard: string) => MUCH.test(heard) && SPENT_IT.test(heard) && USE.test(heard);
export function tooMuchText(ctx: ToolCtx): Told | undefined {
  const { l, now } = ctx;
  const upTo = (at: Date, day: number) => sum((bookOf(l.spends).months.get(monthOf(at)) ?? []).filter((e) => isSpent(e) && e.ts <= +now && new Date(e.ts).getDate() <= day).map((e) => e.s.amount));
  const last = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const [here, then] = [upTo(now, now.getDate()), upTo(last, now.getDate())];
  const usual = normalText(ctx);
  const [top] = changesOf(ctx).filter((x) => x.keeps).sort((a, b) => b.keeps - a.keeps);
  if (!then || !usual) return undefined;
  return {
    text: joined([
      `Say first whether it is so: ${here > then ? `yes, ${rupees(here - then)} more than by this day last month` : `in all no, ${rupees(then - here)} less than by this day last month`}.`,
      usual.text,
      top && `The one thing to do now: ${top.text}.`,
      'Two or three sentences: whether it is so, the one budget that is above its usual, and the one thing to do. No list.',
    ]),
    facts: [...usual.facts, { amount: Math.abs(here - then), is: 'diff' }],
  };
}

export const KEEPS_PLAN = /(?=.*\b(?:netflix|prime|hotstar|spotify|youtube|jio ?cinema|sony ?liv|zee ?5|subscriptions?|membership|gym)\b)(?=.*(?:\bworth\b|\bshould i (?:keep|cancel|stop|drop)\b|\bdo i need\b|\bboth\b))/i;
const PLAN_NAMED = /\b(?:netflix|prime|hotstar|spotify|youtube|jio ?cinema|sony ?liv|zee ?5|subscriptions?|membership|gym)\b/i;
/** "Ok and the gym?", after another membership. */
export const keepsThatToo = (heard: string, before: string) => PLAN_NAMED.test(heard) && heard.trim().split(/\s+/).length <= 6 && /\bworth\b/i.test(before);
/** Whether something that renews is worth keeping: the one test that decides it, beside what theirs take. */
export const keepsPlanText = (ctx: ToolCtx): Told => ({
  text: joined([
    'Say this first: only if it was opened in most of the last few weeks. Of two that do the same, keep the one they open more and stop the other, because it can be started again on any day.',
    'Then theirs, from here. If the one they ask about isn\'t among them, say in a few words that you see no payment by that name:', repeatsText(ctx),
  ]),
  facts: [],
});

export const PLANS_YEAR = /(?=.*(?:\bsubscri\w*|\bmemberships?\b|सब्सक्रि|सबस्क्रि))(?=.*(?:\byear\w*|\bannual\w*|\bsaal\b|\bvarsh\w*|साल|वर्ष))(?=.*(?:\bhow much\b|\bcost\w*|\bpay\b|\btotal\b|\bkitn\w*|\bkiti\b|कितन|किती))/i;
/** Only what is a choice to keep. A loan and investing leave by themselves as well, and are no subscription. */
export function plansYearText(ctx: ToolCtx): Told | undefined {
  const plans = running(ctx.l.spends, ctx.now, ctx.l.choices).filter((u) => repeatIs(u, ctx.l) === 'plan');
  if (!plans.length) return undefined;
  const month = monthlyCost(plans);
  const top = [...plans].sort((a, b) => monthlyCost([b]) - monthlyCost([a]))[0];
  return {
    text: `Say this first: about ${rupees(month * 12)} a year for ${plans.length === 1 ? 'the one subscription' : `all ${plans.length} subscriptions`}, ${rupees(month)} a month. The largest: ${payee(top, ctx)}, ${rupees(monthlyCost([top]) * 12)} a year. Loans, insurance and investing aren't in it.`,
    facts: [...(['bill', 'spent', 'monthly'] as const).flatMap((is): Fact[] => [{ amount: month * 12, is, of: 'plans:year', year: true }, { amount: monthlyCost([top]) * 12, is, of: 'plan:year', year: true }]), { amount: month, is: 'monthly', of: 'plans' }],
  };
}
