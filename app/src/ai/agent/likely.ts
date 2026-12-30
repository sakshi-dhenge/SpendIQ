import { nextMonth, repeatIs } from '../../brain/nextMonth.ts';
import { longDate, monthName, rupees } from '../../core/format.ts';
import { goalState } from '../../core/goal.ts';
import { categoryState, hasGoal } from '../../core/money.ts';
import { moneyNow } from '../../core/moneyNow.ts';
import { monthsOf } from '../../core/months.ts';
import { running } from '../../core/repeats.ts';
import { brandIn } from '../../core/where.ts';
import { guessCategory, saidPrices } from '../../services/parse.ts';
import { safeEmi } from './advice.ts';
import { unnoticedText, UNNOTICED } from './aware.ts';
import type { ToolCtx } from './context.ts';
import { changesOf, day, joined, listed, monthPlan, nextPay, partOf, payee } from './facts.ts';
import { signsOf } from './insight.ts';
import type { Fact } from './meaning.ts';
import { monthlyMove } from './visit.ts';

/** Questions nearly every new person has, each with one answer from their own month: an EMI, what to do instead, a budget, a loan ended early, and what comes after the first step. */

type Told = { text: string; facts: Fact[] };
type Last = { heard: string; say: string } | undefined;
const EN = 'en-IN';
const words = (x: string) => x.trim().split(/\s+/).length;
const freeOf = ({ l, now }: ToolCtx) => Math.round(moneyNow({ ...l, told: l.told ?? [] }, now, l.choices).free?.free ?? 0);
const byKeeps = (ctx: ToolCtx) => changesOf(ctx).filter((x) => x.keeps).sort((a, b) => b.keeps - a.keeps);
const goalOf = ({ l, now }: ToolCtx) => { const g = hasGoal(l.goal) && !l.goal.paused ? goalState(l, now) : undefined; return g && g.checked === 'now' && g.left > 0 ? g : undefined; };
const plain = (say: string) => say.replace(/\*/g, '');
const months = (n: number) => `${n} month${n === 1 ? '' : 's'}`;

/** What waiting costs instead: so many paydays of what they can put away, and no interest. */
export function saved(price: number, ctx: ToolCtx): { text: string; facts: Fact[] } | undefined {
  const [move, pay] = [monthlyMove(ctx), nextPay(ctx)];
  if (!move || !pay) return undefined;
  const n = Math.ceil(price / move);
  const at = new Date(pay.on.getFullYear(), pay.on.getMonth() + n - 1, 1);
  return { text: `${rupees(move)} put aside on every payday has ${rupees(price)} there in ${months(n)}, by ${monthName(at, EN)} ${at.getFullYear()}, with nothing owed and no interest`, facts: [{ amount: move, is: 'suggested', of: 'move' }, { amount: move, is: 'monthly', of: 'move' }, { amount: price, is: 'target', of: 'wish' }] };
}
/** The same with what is free today put in first, on the day that the verdict on a large purchase names. */
function reaches(price: number, ctx: ToolCtx): { text: string; facts: Fact[] } | undefined {
  const [free, pay, over] = [freeOf(ctx), nextPay(ctx), nextMonth(ctx.l, ctx.now)?.over];
  const spare = over === undefined ? 0 : Math.floor(over - (goalOf(ctx)?.monthly ?? 0));
  if (free < 100 || price <= free || spare <= 0 || !pay) return saved(price, ctx);
  const missing = price - free;
  const n = Math.ceil(missing / spare);
  const each = n === 1 ? missing : Math.min(spare, Math.ceil(missing / n / 100) * 100);
  const on = longDate(new Date(pay.on.getFullYear(), pay.on.getMonth() + n - 1, pay.on.getDate()), EN);
  return { text: `the ${rupees(free)} that is free put aside today, and ${rupees(each)} on every payday, has ${rupees(price)} there on ${on}, in about ${months(n)}, with nothing owed and no interest`, facts: [{ amount: each, is: 'suggested', of: 'move' }, { amount: each, is: 'monthly', of: 'move' }, { amount: price, is: 'target', of: 'wish' }] };
}
const EMI = /\bemis?\b|\binstal\w*|\bkist\w*|ईएमआ|किस्त|हप्त/i;
const MAY = /\b(?:can|could|should) i\b|\bafford\b|\ble (?:sak\w*|lu|loon)\b|\bsak(?:ta|ti|te)\b|\bok(?:ay)? to\b|सकत|लूँ|लूं|परवड|घेऊ/i;
/** "Can I afford a 60,000 phone on EMI?" */
export const affordsOnEmi = (heard: string) => { const all = saidPrices(heard).filter((n) => n >= 5000); return EMI.test(heard) && MAY.test(heard) && all.length === 1 ? all[0] : undefined; };
export function emiVerdictText(price: number, ctx: ToolCtx): Told | undefined {
  const safe = safeEmi(ctx);
  if (!safe) return undefined;
  const each = Math.round(price / 12);
  const g = goalOf(ctx);
  const rest = safe.over - each - (g?.monthly ?? 0);
  const fits = each <= safe.most && rest > 0;
  const missing = -Math.min(0, freeOf(ctx));
  const wait = saved(price, ctx);
  return {
    text: joined([
      `They ask whether ${rupees(price)} fits on an EMI. Say this first: ${missing ? `not now, because ${rupees(missing)} is missing for what is due already` : fits ? 'yes, it fits' : safe.over <= 0 ? 'no, a usual month leaves nothing for it' : `it is too much for their month`}. For a year it is about ${rupees(each)} a month before any interest, and a new EMI is safe up to about ${rupees(safe.most)} a month${safe.has ? `, beside the ${rupees(safe.has)} of EMIs they pay already` : ''}.`,
      safe.over >= each && `A usual month would still have ${rupees(Math.round(safe.over - each))} over after it${missing ? ', once what is due is paid' : ''}.`,
      rest > 0 && g && !missing && `${ctx.l.goal.name} takes ${rupees(g.monthly)} a month of that too, so ${rupees(rest)} stays after both.`,
      wait && `The cheaper way: ${wait.text}.`,
      'Two or three sentences: the verdict, the EMI beside what is safe, and the cheaper way.',
    ]),
    facts: [{ amount: each, is: 'monthly', of: 'loan:new' }, { amount: each, is: 'bill', of: 'loan:new' }, { amount: safe.most, is: 'suggested', of: 'emi' }, { amount: safe.most, is: 'limit', of: 'emi' }, { amount: Math.abs(Math.round(safe.over - each)), is: safe.over >= each ? 'stays' : 'short' }, ...(rest > 0 ? [{ amount: rest, is: 'stays', of: 'coming' } as Fact] : []), ...(wait?.facts ?? [])],
  };
}
const INSTEAD = /\b(?:suggest|recommend|advise|instead|alternatives?|other (?:option|way)s?|what else|better (?:option|way|idea))\b|\baur kya\b|\biske badle\b|(?:इसकी जगह|और क्या|त्याऐवजी|दुसरं काय)/i;
/** "What would you suggest instead?", after something with a price. */
export const asksInstead = (heard: string, last: Last) => { const all = last && INSTEAD.test(heard) && words(heard) <= 8 && !saidPrices(heard).length ? saidPrices(last.heard).filter((n) => n >= 3000) : []; return all.length === 1 && !brandIn(heard) ? all[0] : undefined; };
export function insteadText(price: number, ctx: ToolCtx): Told | undefined {
  const free = freeOf(ctx);
  const [wait, half] = [reaches(price, ctx), Math.round(price / 2) <= free ? undefined : reaches(Math.round(price / 2), ctx)];
  if (!wait) return undefined;
  return {
    text: joined([
      `They ask what to do instead of ${rupees(price)} now. Say one thing first: save for it, and buy it paid: ${wait.text}.`,
      half ? `Sooner: an older model or a refurbished one. At about half the price: ${half.text}.` : `Sooner: an older model or a refurbished one. About half the price fits in the ${rupees(free)} that is free today.`,
      'Two or three sentences. No price of any model, because none is known here.',
    ]),
    facts: [...wait.facts, ...(half?.facts ?? [])],
  };
}

const MORE_OF_IT = /^\s*(?:(?:ok(?:ay)?|interesting|wow|nice|cool|hmm+|oh|really|and|acha|accha)[\s,.!]+)*(?:anything else|what else|something else|another(?: one)?|one more|tell me more|more|aur (?:kuch|batao|ek)|और (?:कुछ|बताओ|एक)|अजून (?:काही|एक|सांग))\S*\s*[?.!]*\s*$/i;
/** "Interesting, anything else?" wants another one of them, and not the same again. */
export const asksAnother = (heard: string, last: Last) => !!last && MORE_OF_IT.test(heard) && (UNNOTICED.test(last.heard) || MORE_OF_IT.test(last.heard));
export function anotherText(ctx: ToolCtx, last: Last): Told | undefined {
  const made = unnoticedText(ctx);
  if (!made || !last) return undefined;
  const said = plain(last.say);
  const [head, ...lines] = made.text.split('\n');
  const left = lines.filter((x) => !x.startsWith('- ') || !(x.match(/₹[\d,]+/g) ?? []).some((n) => said.includes(n)));
  const [top] = byKeeps(ctx);
  return left.some((x) => x.startsWith('- ')) ? { ...made, text: joined([`They want another one, and none of what was said before. ${head}`, ...left]) } : top ? { ...made, text: `They want another one. Nothing else stands out this month, so say that in half a sentence, and turn it into something to do: ${top.text}.` } : undefined;
}

const A_LOT = /\b(?:is|isn['’]?t|was) (?:it|that|this)\b.{0,24}\b(?:a lot|(?:too |so )?much|high|normal|ok(?:ay)?|fine|bad|good|reasonable|enough)\b|\b(?:zyada|jyada|jast) (?:hai|toh nahi|nahi)\b.*|\bkya (?:ye|yeh) (?:zyada|theek|sahi)\b|क्या (?:यह|ये) (?:ज़्यादा|ज्यादा|ठीक|सही)|(?:हे|ते) (?:जास्त|ठीक) (?:आहे|नाही) का/i;
/** "Is it a lot for somebody who earns 40,000?", after a budget. */
export const asksIfALot = (heard: string, last: Last, l: Pick<ToolCtx['l'], 'categories'>) => (last && A_LOT.test(heard) && words(heard) <= 12 && !brandIn(`${heard} ${last.heard}`) && !guessCategory(heard, l.categories) ? guessCategory(last.heard, l.categories) : undefined);
export function aLotText(id: string, ctx: ToolCtx): Told | undefined {
  const { l, now } = ctx;
  const c = l.categories.find((x) => x.id === id);
  const n = nextMonth(l, now);
  const whole = monthsOf(l.spends, now, (s) => s.categoryId === id).filter((m) => m.whole).slice(0, 3);
  const usual = whole.length ? Math.round(whole.reduce((k, m) => k + m.spent, 0) / whole.length) : undefined;
  if (!c || !usual) return undefined;
  const { spent, left } = categoryState(c, l.spends, now);
  const share = n?.pay ? Math.round((100 * usual) / n.pay) : undefined;
  const name = partOf(id, ctx);
  const [change] = byKeeps(ctx).filter((x) => x.budget === id);
  return {
    text: joined([
      `They ask whether that is a lot. Nobody knows what others spend, so measure it by their own month. Say this first: ${left < 0 ? 'yes, it is over its budget' : spent > usual ? 'more than they usually spend, and still within the budget' : 'no, it is what they usually spend or less'}.`,
      `${name} took ${rupees(Math.round(spent))} so far this month, against ${rupees(usual)} in a usual whole month.${share ? ` A usual month of it is ${share}% of their pay.` : ''}`,
      n?.over !== undefined && n.over > 0 && `Their pay carries it: a usual month still leaves ${rupees(n.over)}.`,
      change && `If they want it lower: ${change.text}.`,
      'Two or three sentences.',
    ]),
    facts: [{ amount: usual, is: 'usual', of: id }],
  };
}

export const GOOD_WAY = /\b(?:a|the|one) (?:good|best|smart|easy|simple|right|better) (?:way|method|habit|strategy|trick)\b.{0,24}\b(?:sav\w*|money)\b|\b(?:best|good|easiest) (?:way|method) (?:is )?(?:to|for|of) sav\w*|\bbachat ka (?:sabse )?(?:accha|achha|best|aasan|sahi) tari?k\w*|(?:बचत|पैसे बचाने) का (?:सबसे )?(?:अच्छा|आसान|सही) तरीक/i;
/** One good way to save, and not a list: the payday first, and one habit that pays for it. */
export function goodWayText(ctx: ToolCtx): Told | undefined {
  const [move, pay, [top]] = [monthlyMove(ctx), nextPay(ctx), byKeeps(ctx)];
  if (!move && !top) return undefined;
  return {
    text: joined([
      move && pay ? `They ask for a good way to save. Say this first: put it away on the day the pay comes, before anything is spent, and live on the rest. For them ${rupees(move)} on ${day(pay.on)} and on every payday after it, by a standing order. A usual month leaves enough for it.` : 'They ask for a good way to save. Say this first: put a small fixed amount away on the day money comes in, before anything is spent.',
      top && `What makes it easier to keep up: ${top.text}.`,
      'Two or three sentences, and no list.',
    ]),
    facts: move ? [{ amount: move, is: 'suggested', of: 'move' }, { amount: move, is: 'monthly', of: 'move' }] : [],
  };
}

const SPENDS_IT = /\b(?:what (?:if|happens if)|if|agar|suppose|jar)\b.*\b(?:spen[dt]|use|blow|kharch\w*)\b|(?:अगर|जर|समझो).*खर्च/i;
const EXTRA = /\b(?:more|extra|another|aur|zyada|ajun|additional)\b|और|ज़्यादा|ज्यादा|अजून|आणखी/i;
const EACH = /\b(?:every|each|per|a|har|dar) (?:month|day|week|mahin\w*|din|haf\w*)\b|हर (?:महीन|दिन)|दर महिन/i;
/** "What if I spend 5,000 more?" */
export const spendsMore = (heard: string, l: Pick<ToolCtx['l'], 'categories'>) => { const all = saidPrices(heard); return all.length === 1 && all[0] >= 100 && SPENDS_IT.test(heard) && EXTRA.test(heard) && !EACH.test(heard) && !brandIn(heard) && !guessCategory(heard, l.categories) ? all[0] : undefined; };
export function spendsMoreText(more: number, ctx: ToolCtx): Told | undefined {
  const { l, now } = ctx;
  const m = moneyNow({ ...l, told: l.told ?? [] }, now, l.choices);
  if (!m.free) return undefined;
  const free = Math.round(m.free.free);
  const rooms = Math.round(l.categories.filter((c) => c.limit > 0).reduce((n, c) => n + Math.max(0, categoryState(c, l.spends, now).left), 0));
  const pay = nextPay(ctx);
  return {
    text: joined([
      `They ask what happens when they spend ${rupees(more)} more before the pay. Say this first: ${free <= 0 ? `it doesn't fit, because ${rupees(-free)} is missing already for what is due` : more <= free ? `it can be paid. ${rupees(free)} is free now, and ${rupees(free - more)} of it stays` : `not all of it is there. ${rupees(free)} is free, so ${rupees(more - free)} would have to come from the bills or the budgets`}.`,
      free > 0 && `That is money from the bank and not from the budgets: they have ${rupees(rooms)} left together this month.`,
      pay && `The pay comes on ${day(pay.on)}, so what can wait until then costs nothing to wait for.`,
      'Two or three sentences.',
    ]),
    facts: [{ amount: more, is: 'suggested', of: 'wish' }, ...(free > 0 ? [{ amount: Math.abs(free - more), is: more <= free ? 'stays' : 'short', of: 'coming' } as Fact, { amount: Math.abs(free - more), is: more <= free ? 'free' : 'to_go', of: 'coming' } as Fact] : [])],
  };
}

const LOAN = /\b(?:loans?|emis?|debts?)\b|लोन|कर्ज|क़र्ज़|ईएमआ/i;
const EARLY = /\bpre-?pay\w*|\bforeclos\w*|(?=.*\b(?:pay(?: it)? off|payoff|close|clear|finish|end|repay|get rid of|khatam|chuka\w*|band)\b)(?=.*\b(?:early|earlier|faster|sooner|quick\w*|before|ahead|jaldi|pehle|lavkar)\b)|(?:जल्दी|पहले|लवकर).*(?:चुका|ख़त्म|खत्म|बंद|फेड)/i;
/** "How can I pay off my loan early?", or "should I close it early?" after they spoke of it. */
export const paysEarly = (heard: string, last?: { heard: string }) => (LOAN.test(heard) || (!!last && LOAN.test(last.heard) && heard.trim().split(/\s+/).length <= 9)) && EARLY.test(heard) && !saidPrices(heard).length;
const EMI_HIGH = /(?=.*\b(?:emis?|loan)\b)(?=.*\b(?:my|mera|meri|mere)\b)(?=.*\b(?:too (?:high|much|big|large)|high|a lot|okay|ok|fine|safe|healthy|normal|zy?ada|jy?ada|theek)\b)|(?=.*(?:ईएमआई|लोन))(?=.*(?:मेर|माझ))(?=.*(?:ज़्यादा|ज्यादा|जास्त|ठीक))/i;
const NEW_ONE = /\bif\b|\bnew\b|\banother\b|\bnaya\b|\bagar\b|\bcan i\b|\bafford\b|नया|अगर/i;
/** "Is my EMI too high?" is a share of the pay. */
export const asksEmiHigh = (heard: string) => EMI_HIGH.test(heard) && !NEW_ONE.test(heard) && !saidPrices(heard).length && heard.trim().split(/\s+/).length <= 10;
export function emiHighText(ctx: ToolCtx): Told | undefined {
  const s = safeEmi(ctx);
  if (!s?.has) return undefined;
  const share = Math.round((100 * s.has) / s.pay);
  const high = share > 40;
  return {
    text: joined([
      `Say this first: ${high ? 'yes, it is high' : s.over < 0 ? 'the EMI itself is not too high, but the month is' : 'no'}. They pay ${rupees(s.has)} a month, which is ${share}% of a pay of ${rupees(s.pay)}. All EMIs together should stay under 40%.`,
      s.over < 0 ? `A usual month takes ${rupees(-s.over)} more than the pay, so ask the lender for a smaller EMI over more months before a date is missed.` : `A usual month still leaves ${rupees(s.over)} after it.`,
      'Two sentences.',
    ]),
    facts: [{ amount: s.has, is: 'monthly', of: 'loan' }, { amount: s.has, is: 'bill', of: 'loan' }],
  };
}
const SHOULD = /\bshould i\b|\bis it (?:good|wise|better|smart)\b|\bkar\w*\b|चाहिए|करूँ|करूं|करू/i;
export function earlyText(ctx: ToolCtx): Told | undefined {
  const { l, now } = ctx;
  const [loan, ...more] = running(l.spends, now, l.choices).filter((u) => repeatIs(u, l) === 'loan').sort((a, b) => b.amount - a.amount);
  if (!loan) return undefined;
  const free = freeOf(ctx);
  const [g, over] = [goalOf(ctx), nextMonth(l, now)?.over];
  const spare = over === undefined ? undefined : Math.round(over - (g?.monthly ?? 0));
  const thin = signsOf(ctx).some((x) => !x.good && /without pay/.test(x.text));
  if (SHOULD.test(ctx.heard) && !/\bhow\b|\bkaise\b|कैसे/i.test(ctx.heard)) return {
    text: joined([
      `Say this first: ${free <= 0 ? 'not now, because nothing is free for it until the bills are paid' : thin ? `not yet. The ${rupees(free)} that is free is worth more as a reserve, because the bank would not last three months without pay` : `yes, if the charge for it is small, and ${rupees(free)} is free for it`}.`,
      `What to do instead of waiting: ask ${payee(loan, ctx)} for three things, the amount that closes it today, its rate and the charge on paying early. A rate far above what an FD pays makes closing it the better use of money that is over.`,
      'Three sentences. Don\'t promise what it would keep, because its rate is in no payment.',
    ]),
    facts: [{ amount: loan.amount, is: 'bill', of: 'loan' }, { amount: loan.amount, is: 'monthly', of: 'loan' }],
  };
  return {
    text: joined([
      `They ask how to end a loan early. Say this first: ask ${payee(loan, ctx)} for the amount that closes it today, and for any charge on paying early. Then every rupee paid on top of the EMI goes to the loan itself, so it ends sooner and costs less interest.`,
      `What they pay now: ${rupees(loan.amount)} a month${more.length ? `, and ${listed(more.map((u) => `${payee(u, ctx)} ${rupees(u.amount)}`))} beside it` : ''}.`,
      free > 0 && `What could go to it: up to ${rupees(free)} once, which is free now${spare && spare > 0 ? `, or a part of the ${rupees(spare)} that a usual month leaves${g ? ` after ${l.goal.name}` : ''}` : ''}.`,
      'How much is left of the loan and its rate are in no payment, so don\'t promise a day, and ask for those two in one short question. Two or three sentences, and nothing about card bills.',
    ]),
    facts: [{ amount: loan.amount, is: 'bill', of: 'loan' }, { amount: loan.amount, is: 'monthly', of: 'loan' }, ...(spare && spare > 0 ? [{ amount: spare, is: 'stays', of: 'coming' } as Fact] : [])],
  };
}
const OR = /\bor\b|\bya\b|\bki\b|(?<![\p{L}\p{M}])(?:या|कि|की|किंवा)(?![\p{L}\p{M}])/iu;
/** "Should I do that or save for Goa?", after the loan. */
export const loanOrGoal = (heard: string, last: Last, l: Pick<ToolCtx['l'], 'goal'>) => !!last && paysEarly(last.heard) && OR.test(heard) && (/\b(?:goal|sav\w*|trip|bach\w*)\b|बच|गोवा|ट्रिप/i.test(heard) || l.goal.name.toLowerCase().split(/\s+/).some((w) => w.length > 2 && heard.toLowerCase().includes(w)));
export function loanOrGoalText(ctx: ToolCtx): Told | undefined {
  const [g, over] = [goalOf(ctx), nextMonth(ctx.l, ctx.now)?.over];
  if (!g || over === undefined) return undefined;
  const spare = Math.round(over - g.monthly);
  const name = ctx.l.goal.name;
  return {
    text: spare > 0 ? joined([
      `They ask what comes first, the loan or ${name}. Say this first: both, from the pay. ${rupees(g.monthly)} a month keeps ${name} on time, and ${rupees(spare)} of a usual month stays after it, so the extra for the loan comes out of that.`,
      'Two or three sentences.',
    ]) : joined([`They ask what comes first, the loan or ${name}. Say this first: the EMI on its day, always, and then ${name}. A usual month doesn't leave enough for both, so paying the loan early waits until one change makes room.`, 'Two sentences.']),
    facts: spare > 0 ? [{ amount: spare, is: 'stays', of: 'coming' }] : [],
  };
}

const AND_THEN = /^\s*(?:(?:ok(?:ay)?|and|so|fine|done|great|nice|acha|accha|theek hai|ठीक है|अच्छा)[\s,.!]*)*(?:(?:and |so )?then(?: what)?|what(?:['’]?s)? (?:next|then)|next(?: step)?|after that|now what|phir(?: kya)?|fir(?: kya)?|uske baad|aage(?: kya)?|फिर(?: क्या)?|उसके बाद|आगे|मग(?: काय)?|पुढे(?: काय)?)\s*[?.!]*\s*$/i;
/** "Ok, and then?", after one step was given. */
export const asksAndThen = (heard: string, last: Last) => !!last && AND_THEN.test(heard) && words(heard) <= 6;
export function andThenText(ctx: ToolCtx, last: Last): Told | undefined {
  const said = plain(last?.say ?? '');
  const [[top], pay, g, move] = [byKeeps(ctx), nextPay(ctx), goalOf(ctx), monthlyMove(ctx)];
  const free = freeOf(ctx);
  const put = g?.monthly ?? move;
  const steps = [
    free > 0 && !said.includes(rupees(free)) && `today, move the ${rupees(free)} that is free away from the spending money`,
    !!put && !!pay && !said.includes(rupees(put)) && `on ${day(pay.on)}, when the pay comes, ${rupees(put)} ${g ? `goes to ${ctx.l.goal.name}` : 'goes aside'} before anything is spent, by a standing order`,
    top && !said.includes(rupees(top.keeps)) && `one habit. ${top.text}`,
  ].filter((x): x is string => !!x);
  if (!steps.length) return undefined;
  return { text: `They did that, or want what comes after it. One next step only, and nothing that was said before: ${steps[0]}.${steps[1] ? ` If they ask again: ${steps[1]}.` : ''}\nOne or two sentences.`, facts: put ? [{ amount: put, is: 'monthly', of: 'move' }, { amount: put, is: 'suggested', of: 'move' }] : [] };
}

const BUDGET = /\bbudgets?\b|बजट|बजेट/i;
const MAKES = /\b(?:suggest|recommend|make|create|give|build|propose|design|bana\w*|batao|chahiye|should be)\b|बना|सुझा|बता|तयार कर|सुचव/i;
/** "Suggest a budget for me" */
export const wantsBudget = (heard: string, l: Pick<ToolCtx['l'], 'categories'>) => /^plan next month budget$/.test(heard) || BUDGET.test(heard) && MAKES.test(heard) && !saidPrices(heard).length && !brandIn(heard) && !guessCategory(heard, l.categories) && words(heard) <= 10;
export function budgetText(ctx: ToolCtx, why = false): Told | undefined {
  const plan = monthPlan(ctx);
  const n = nextMonth(ctx.l, ctx.now);
  if (!plan?.budgets.length || !n) return undefined;
  const all = plan.budgets.reduce((k, b) => k + b.limit, 0);
  const cuts = byKeeps(ctx).slice(0, 2);
  const of = (id: string) => { const change = cuts.find((x) => x.budget === id); return change ? `less one change, ${/One fewer[^.,]*|Metro[^.,]*/.exec(change.text)?.[0].replace(/ keeps about.*/, '').toLowerCase() ?? change.what.toLowerCase()}` : 'rounded down to whole hundreds'; };
  return {
    text: why ? joined([
      'They ask how the budgets were made. Say this first: each one is what a usual month of theirs takes, with one change where there is room. Then as short rows:',
      ...plan.budgets.map((b) => `- ${partOf(b.id, ctx)} ${rupees(b.limit)}: a usual month takes ${rupees(Math.round(b.usual))}, ${of(b.id)}.`),
      'They can change any of them. No other amounts.',
    ]) : joined([
      `They want a budget. Say this first: ${rupees(all)} for a month of everyday spending, in ${plan.budgets.length} parts: ${listed(plan.budgets.map((b) => `${partOf(b.id, ctx)} ${rupees(b.limit)}`))}.`,
      `It is made from their usual months${cuts.length ? ', with one or two small changes' : ''}. ${rupees(plan.anyway)} goes for what is fixed, such as EMIs, insurance and subscriptions.${plan.stays !== undefined && plan.stays > 0 ? ` ${rupees(plan.stays)} of the pay stays then.` : ''}`,
      'The card has the button that sets it. Two or three sentences, and no list.',
    ]),
    facts: [{ amount: all, is: 'limit', of: 'wanted' }, { amount: all, is: 'suggested', of: 'wanted' }, ...plan.budgets.flatMap((b): Fact[] => [{ amount: b.limit, is: 'suggested', of: b.id }, { amount: b.limit, is: 'limit', of: b.id }, { amount: Math.round(b.usual), is: 'usual', of: b.id }])],
  };
}
const WHY_THESE = /\bwhy\b.{0,12}\b(?:these|this|those|that|so (?:low|high|much|little))\b|\bhow did you (?:get|decide|choose|come up|make|pick|arrive)\b|\bkyu?n? itn\w*|इतन\S* क्यों|क्यों इतन|हे (?:आकडे|बजेट) कसे/i;
/** "Why these amounts?", after a budget or a plan. */
export const asksWhyThese = (heard: string, last: Last) => !!last && WHY_THESE.test(heard) && words(heard) <= 9 && !saidPrices(heard).length && (BUDGET.test(last.heard) || /\bplan\b|प्लान|प्लॅन|योजना/i.test(last.heard));

export const WHERE_CUT = /\bwhere (?:should|can|do|could) (?:i|we) (?:cut(?: down| back)?|reduce|spend less|save)(?: (?:first|on|money|spending))?(?: without (?:hurt|touch|affect|cut|chang|bother)\w* .{2,40})?\s*[?.]*\s*$|\bkaha?n? (?:se|par|pe) (?:main )?(?:kam|cut|kaat\w*) kar\w*\s*[?.]*\s*$|(?:कहाँ|कहां|किधर)(?: से| पर)? (?:कम|कटौती) कर\S*\s*[?.]*\s*$|कुठे (?:कमी|कपात) कर\S*\s*[?.]*\s*$/i;
/** "Where do I cut?" gets two places, each with what it keeps. */
export function whereCutText(ctx: ToolCtx): Told | undefined {
  const spare = /\bwithout \w+ (.{2,40}?)[?.\s]*$/i.exec(ctx.heard ?? '')?.[1];
  // What is bought online may be theirs too, and nobody can tell which.
  const [one, two] = byKeeps(ctx).filter((x) => !spare || !/\b(?:kid|child|son|daughter|baby|bachch|famil)/i.test(spare) || !['online', 'store'].includes(x.kind));
  if (!one) return undefined;
  return {
    text: joined([
      spare && `What they don't want to touch: ${spare}. The places below leave it alone, and that is said first.`,
      `They ask where to cut. ${two ? 'Two places, the first one first' : 'One place'}, each with its change and what that keeps, "a week" or "a month" said with it:`,
      `1. ${one.what}: ${one.step}. ${rupees(one.amount)} so far this month.`, two && `2. ${two.what}: ${two.step}. ${rupees(two.amount)} so far.`,
      'Two or three sentences or two short rows. No other places.',
    ]),
    facts: [],
  };
}

const MONTHS = 'January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sept?|Oct|Nov|Dec';
const DATE = String.raw`(\d{1,2})(?:st|nd|rd|th)? (${MONTHS})\b`;
const [WORD_BEFORE, DAYS_AFTER] = [new RegExp(String.raw`\b(today|tomorrow)((?:,| on|,? the| \()? ?)${DATE}`, 'gi'), new RegExp(String.raw`${DATE}(,? (?:which is |that is |just |only )*)in (\w+) days?\b`, 'gi')];
const COUNTED = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
/** "Today, 27 December" on the 26th is tomorrow, and "27 December, in three days" is wrong too. The date is right, so the word beside it is made to fit. */
export function rightDays(say: string, now: Date): string {
  const away = (d: string, m: string) => {
    const month = MONTHS.split('|').findIndex((x) => x.toLowerCase().startsWith(m.slice(0, 3).toLowerCase()));
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const at = new Date(now.getFullYear() + (month < now.getMonth() - 6 ? 1 : 0), month, Number(d));
    return Math.round((+at - +today) / 86_400_000);
  };
  const near = (n: number, big: boolean) => { const w = n === 0 ? 'today' : n === 1 ? 'tomorrow' : undefined; return w && big ? w[0].toUpperCase() + w.slice(1) : w; };
  // A day as it stands in the index is no way to say it.
  return say.replace(/\b(20\d\d)-(\d\d)-(\d\d)\b/g, (_, y: string, m: string, d: string) => `${Number(d)} ${MONTHS.split('|')[Number(m) - 1] ?? m} ${y}`).replace(WORD_BEFORE, (all, word: string, gap: string, d: string, m: string) => {
    const n = away(d, m);
    const right = near(n, /^[A-Z]/.test(word));
    return right?.toLowerCase() === word.toLowerCase() ? all : right ? `${right}${gap}${d} ${m}` : `${/^[A-Z]/.test(word) ? 'On' : 'on'} ${d} ${m}${gap.includes('(') ? ' (' : ''}`;
  }).replace(DAYS_AFTER, (all, d: string, m: string, gap: string, said: string) => {
    const [n, was] = [away(d, m), /^\d+$/.test(said) ? Number(said) : COUNTED.indexOf(said.toLowerCase())];
    return was < 0 || was === n ? all : `${d} ${m}${gap}${n === 1 ? 'tomorrow' : n === 0 ? 'today' : `in ${n} days`}`;
  });
}
