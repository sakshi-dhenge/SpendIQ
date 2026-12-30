import { nextMonth } from '../../brain/nextMonth.ts';
import { longDate, rupees } from '../../core/format.ts';
import { goalForStore } from '../../core/aboutNotice.ts';
import { minimumAdds } from '../../core/accounts.ts';
import { goalState } from '../../core/goal.ts';
import { categoryState, dayKey, goalsOf, hasGoal, NO_GOAL } from '../../core/money.ts';
import { moneyNow } from '../../core/moneyNow.ts';
import { monthsOf } from '../../core/months.ts';
import { brandIn } from '../../core/where.ts';
import { guessCategory, saidPrices } from '../../services/parse.ts';
import { safeEmi } from './advice.ts';
import { monthSoFar, UNNOTICED } from './aware.ts';
import { payeeOf, type ToolCtx } from './context.ts';
import { paymentFacts } from './evidence.ts';
import { RETIRES, TEACHES_ME, WORTH } from './extra.ts';
import { joined, nextPay, partOf } from './facts.ts';
import { RULE } from './insight.ts';
import type { Fact } from './meaning.ts';
import { usualOrders } from './visit.ts';

/** Where a talk goes on from something general to their own money: "is mine doing well?", "how do I grow it?", "how do I use that?", "convince me not to". */

type Told = { text: string; facts: Fact[] };
type Last = { heard: string; say: string } | undefined;
const words = (x: string) => x.trim().split(/\s+/).length;
const plain = (heard: string) => !saidPrices(heard).length && !brandIn(heard);
const down = (n: number) => Math.floor(n / 100) * 100;
const freeOf = ({ l, now }: ToolCtx) => { const free = moneyNow({ ...l, told: l.told ?? [] }, now, l.choices).free?.free; return free === undefined ? undefined : Math.round(free); };
const goalOf = ({ l, now }: ToolCtx) => { const g = hasGoal(l.goal) && !l.goal.paused ? goalState(l, now) : undefined; return g && g.checked === 'now' && g.left > 0 ? g : undefined; };
/** What a usual month leaves, once the goal has had its part. */
const spareOf = (ctx: ToolCtx) => { const over = nextMonth(ctx.l, ctx.now)?.over; return over === undefined ? undefined : Math.round(over - (goalOf(ctx)?.monthly ?? 0)); };

const FUND = /\b(?:mutual funds?|index funds?|sips?|stocks?|shares|etfs?|ppf|nps)\b|म्यूचुअल|म्युच्युअल|एसआईपी|शेयर/i;
const MINE = /\b(?:is|are|how(?:['’]?s| is| are)?) (?:mine|my (?:fund|funds|sip|sips|investments?|stocks?|shares|portfolio))\b|\bmer[aei] (?:(?:fund|sip|investment)\b.{0,12})?\b(?:kais[aei]|theek|sahi)\b|मेरा (?:कैसा|ठीक)|माझा कसा/i;
/** "Is mine doing well?" What a fund is worth is in no message of a bank. */
export const asksOwnFund = (heard: string, last: Last) => MINE.test(heard) && (FUND.test(heard) || /\binvestments?\b|\bportfolio\b/i.test(heard) || (!!last && FUND.test(last.heard))) && words(heard) <= 12 && plain(heard);
export function ownFundText(ctx: ToolCtx): Told {
  const each = nextMonth(ctx.l, ctx.now)?.apartOf.find((x) => x.is === 'invest')?.amount;
  return {
    text: joined([
      `Say this first, as "I": "I can't see that." ${each ? `Their messages show only the ${rupees(each)} a month that goes in, and not what it has grown to` : 'Their messages don\'t show what a fund is worth'}. The fund's own app or statement does.`,
      'How to tell: put its return over the last five years beside its index over the same years. A few weak months say little about it.',
      'Two or three sentences. Nothing about the goal or the budgets.',
    ]),
    facts: each ? [{ amount: each, is: 'monthly', of: 'invest' }] : [],
  };
}

const GROW = /\b(?:grow|increase|raise|improve|build|badha\w*|vadhav\w*)\b|बढ़ा|बढा|वाढव/i;
/** "How do I grow it?", after what they are worth. */
export const asksGrow = (heard: string, last: Last) => GROW.test(heard) && words(heard) <= 9 && plain(heard) && (WORTH.test(heard) || (!!last && WORTH.test(last.heard)));
export function growText(ctx: ToolCtx): Told | undefined {
  const n = nextMonth(ctx.l, ctx.now);
  if (n?.over === undefined) return undefined;
  const over = Math.round(n.over);
  if (over <= 0) return { text: `Say this first, kindly: it grows only by what stays each month, and today a usual month takes ${over < 0 ? `${rupees(-over)} more than` : 'all of'} the pay. So the first step is to make room in the month, and what is owed on cards shrinks before anything is invested.\nTwo or three sentences.`, facts: over < 0 ? [{ amount: -over, is: 'short' }] : [] };
  const year = Math.round((over * 12) / 1000) * 1000;
  return {
    text: joined([
      `Say this first: it grows by what stays each month. A usual month leaves ${rupees(over)}, so about ${rupees(year)} in a year if it is put away and not spent, before anything it earns.`,
      `Then the order: ${moneyNow({ ...ctx.l, told: ctx.l.told ?? [] }, ctx.now, ctx.l.choices).accounts.onCards > 0 ? 'the card bill in full every month, ' : ''}a reserve of three usual months, and only then money for the long run, which can also fall in some years.`,
      'Three or four sentences, no list.',
    ]),
    facts: (['stays', 'suggested', 'saved', 'keeps'] as const).map((is): Fact => ({ amount: year, is, of: 'year' })),
  };
}

const USE_THAT = /\b(?:how|where) (?:do|can|should|would) i (?:use|apply|do|start|follow|begin)\b.{0,16}\b(?:that|this|it)\b|\b(?:is|ye|isko|ise) .{0,14}\b(?:use|apply|shuru) (?:kais[ea]|kar)\w*|इसे कैसे|हे कसं/i;
export const NOW_WHAT = /^\s*(?:(?:ok(?:ay)?|so|then|and|well|acha|accha|toh?)[\s,]+)*(?:what (?:do|should|can|must) i do(?: about it)?(?: (?:from )?(?:today|now|then|first))?|(?:ab|abhi|phir|toh) (?:main |mai )?kya kar\w*|how do i (?:start|begin)|where do i (?:start|begin))\s*[?.!]*\s*$|^\s*(?:तो |अब |फिर )?(?:मैं )?क्या कर\S*\s*[?।]*\s*$/i;
/** "How do I use that this month?" after one idea about money, or "what should I do from today?" after stopping work early. */
export const asksUseIt = (heard: string, last: Last): 'idea' | 'years' | undefined => (!last || !plain(heard) || words(heard) > 11 ? undefined : TEACHES_ME.test(last.heard) && (USE_THAT.test(heard) || NOW_WHAT.test(heard)) ? 'idea' : RETIRES.test(last.heard) && (USE_THAT.test(heard) || NOW_WHAT.test(heard)) ? 'years' : undefined);
export function useItText(ctx: ToolCtx, after: 'idea' | 'years'): Told | undefined {
  const free = freeOf(ctx);
  const spare = spareOf(ctx);
  const pay = nextPay(ctx);
  const day = pay ? longDate(pay.on, 'en-IN') : 'the next payday';
  const later = after === 'years' ? 'Once three usual months are there, the same amount goes on every payday into something for the long run, and isn\'t touched.' : 'It goes on until three usual months are there.';
  if (free !== undefined && free < 0) return { text: `Say this first, kindly: start small. First what is due gets paid, because ${rupees(-free)} is missing for it. From ${day} on, a small fixed amount goes aside before anything is spent, one that also survives a bad month.\nTwo or three sentences.`, facts: [] };
  const each = spare !== undefined && spare >= 1000 ? down(spare) : undefined;
  if ((!free || free < 500) && !each) return undefined;
  const today = !!free && free >= 500;
  const spareIs = each ? `That is what a usual month leaves${goalOf(ctx) ? ` after ${ctx.l.goal.name} has had its part` : ''}. Half of it is a good start too.` : '';
  return {
    text: joined([
      today ? `Say this first: today, the ${rupees(free!)} that is free in the bank becomes the start of the reserve, in a deposit or a separate account.` : `Say this first: on ${day}, before anything is spent, up to ${rupees(each!)} goes into a reserve. ${spareIs}`,
      today && !!each && `Then on ${day}, before anything is spent, up to ${rupees(each)} more. ${spareIs}`,
      `${later} Two to four sentences, no list.`,
    ]),
    facts: each ? [{ amount: each, is: 'suggested', of: 'reserve' }, { amount: each, is: 'stays', of: 'reserve' }] : [],
  };
}

const AGAINST = /\b(?:convince|persuade|talk|stop) me (?:not to|out of|from)\b|\bgive me (?:a |one |some )?(?:good )?reasons? not to\b|\bwhy (?:should|shouldn['’]?t) i not?\b.{0,10}\bbuy\b|\bmujhe rok\w*|\bmat (?:lene|kharid\w*) (?:do|dena)\b|मुझे रोक|मला थांबव/i;
const WANTS = /\b(?:buy|get|order|purchase|upgrade|kharid\w*|khareed\w*|le lu|loon|lena|iphone|phone|laptop|shoes?|watch|tv|bike|car|ps5|headphones?|bag)\b|खरीद|लूँ|लेना|घेऊ/i;
/** "Convince me not to", after something they want. */
export const asksAgainst = (heard: string, last: Last) => { const all = saidPrices(last?.heard ?? ''); return AGAINST.test(heard) && words(heard) <= 12 && (WANTS.test(heard) || (!!last && WANTS.test(last.heard))) ? { price: saidPrices(heard)[0] ?? (all.length === 1 && all[0] >= 100 ? all[0] : undefined) } : undefined; };
export function againstText(price: number | undefined, ctx: ToolCtx): Told | undefined {
  const free = freeOf(ctx);
  const spare = spareOf(ctx);
  const g = goalOf(ctx);
  const shop = ctx.l.categories.find((c) => c.id === 'shopping' && c.limit > 0);
  const left = shop ? categoryState(shop, ctx.l.spends, ctx.now).left : undefined;
  const months = price && spare && spare > 0 ? price / spare : undefined;
  return {
    text: joined([
      'They want a reason not to buy it. Make the case warmly and with their own money, never with a lecture.',
      free !== undefined && free < 0 ? `Say first: not now, because ${rupees(-free)} is missing for what is due.`
        : price && months && months >= 1 ? `Say first: ${rupees(price)} is what about ${months < 1.5 ? 'one usual month' : `${Math.round(months)} usual months`} leave${months < 1.5 ? 's' : ''} them${g ? `, after ${ctx.l.goal.name} has had its part` : ''}.`
          : left !== undefined && left >= 0 ? `Say first: Shopping has ${rupees(left)} left this month${price ? `, against ${rupees(price)}` : ', so all above that comes out of money that has another job'}.` : undefined,
      g && `What it competes with: ${ctx.l.goal.name}, with ${rupees(g.left)} still to go.`,
      'Then the test: wait thirty days. If they still want it then, it goes on a plan and not on an EMI. If what they have now still works, waiting costs nothing, and prices of such things mostly fall.',
      !price && 'End with: tell me the price and I\'ll show what it takes.',
      'Three or four short sentences, no list.',
    ]),
    facts: [],
  };
}

const TOP_DAY = /\b(?:which|what)(?:['’]?s| is| was| were)?(?: my| the)? (?:most expensive|costliest|biggest|highest|worst) (?:spending )?day\b|\b(?:which|what) day (?:did|do|have) i (?:spen[dt]) (?:the )?most\b|\bmost expensive day\b|\bsabse (?:mehn?ga|zyada kharch\w*) (?:wala )?din\b|\bkis din sabse zyada\b|सबसे (?:महंगा|ज़्यादा खर्च) (?:का |वाला )?दिन|सर्वात (?:महाग|जास्त खर्च\S*) दिव/i;
const WHY = /^\s*(?:(?:but|and|so|ok)[\s,]+)*(?:why(?: (?:is that|was that|that day|so much|then))?|what did i (?:buy|spend it on|pay for)(?: that day| then)?|kyu+n?|aisa kyu+n?|kya (?:kharida|liya)(?: tha)?|क्यों|का)\s*[?.!]*\s*$/i;
/** "Which is my most expensive day?" and the "why?" after it: the day this month that cost the most, with its payments. */
export const asksTopDay = (heard: string, last: Last) => plain(heard) && (TOP_DAY.test(heard) ? 'day' as const : last && WHY.test(heard) && TOP_DAY.test(last.heard) ? 'why' as const : undefined);
export function topDayText(ctx: ToolCtx, how: 'day' | 'why'): Told | undefined {
  const days = new Map<string, { on: Date; sum: number; all: { id: string; name: string; amount: number }[] }>();
  for (const e of monthSoFar(ctx)) {
    const on = new Date(e.ts);
    const key = on.toDateString();
    const d = days.get(key) ?? { on, sum: 0, all: [] };
    d.sum += e.s.amount;
    d.all.push({ id: e.s.id, name: payeeOf(ctx, e.s.id), amount: e.s.amount });
    days.set(key, d);
  }
  const [top, second] = [...days.values()].sort((a, b) => b.sum - a.sum);
  if (!top || days.size < 3) return undefined;
  const all = [...top.all].sort((a, b) => b.amount - a.amount);
  const date = (d: Date) => longDate(d, 'en-IN');
  const most = all.slice(0, 4).map((x) => `${x.name} ${rupees(Math.round(x.amount))}`).join(', ');
  return {
    text: how === 'day' ? joined([`Say this first: ${date(top.on)}, with ${rupees(Math.round(top.sum))} in ${top.all.length} payment${top.all.length === 1 ? '' : 's'}. That is this month so far.`, `What was bought: ${most}${all.length > 4 ? ` and ${all.length - 4} more` : ''}. Name the shops exactly like this.`, second && `Next comes ${date(second.on)} with ${rupees(Math.round(second.sum))}.`, 'Two sentences.'])
      : joined([`They ask why ${date(top.on)} cost the most this month. Say this first: ${all[0].amount >= top.sum / 2 ? `mostly one payment, ${all[0].name}, ${rupees(Math.round(all[0].amount))} of the ${rupees(Math.round(top.sum))}` : `several payments on one day, ${rupees(Math.round(top.sum))} in all`}.`, all.length > 1 && `That day: ${all.slice(0, 5).map((x) => `${x.name} ${rupees(Math.round(x.amount))}`).join(', ')}.`, 'What the reason behind it was isn\'t known. Two sentences.']),
    facts: [{ amount: Math.round(top.sum), is: 'spent', of: 'day' }, ...(second ? [{ amount: Math.round(second.sum), is: 'spent', of: 'day' } as Fact] : []), ...paymentFacts(all.slice(0, 5).map((x) => x.id), ctx.l, ctx.talk)],
  };
}

const HEALTHY = /\b(?:healthy|right|good|normal|ideal|reasonable|sensible|okay|safe) (?:amount|number|figure|budget|limit)\b|\bhow much (?:is (?:healthy|normal|okay|right|good|ideal|reasonable)|should (?:it|i|that) (?:be|spend))\b|\bkitna (?:theek|sahi|hona chahiye)\b|कितना (?:ठीक|सही|होना चाहिए)/i;
/** "What is a healthy amount?", for one budget. */
export const asksHealthy = (heard: string, last: Last, l: Pick<ToolCtx['l'], 'categories'>) => (HEALTHY.test(heard) && words(heard) <= 12 && plain(heard) ? guessCategory(heard, l.categories) ?? (last && plain(last.heard) ? guessCategory(last.heard, l.categories) : undefined) : undefined);
export function healthyText(id: string, ctx: ToolCtx): Told | undefined {
  const c = ctx.l.categories.find((x) => x.id === id && x.limit > 0);
  const whole = monthsOf(ctx.l.spends, ctx.now, (s) => s.categoryId === id).filter((m) => m.whole).slice(0, 3);
  const usual = whole.length ? Math.round(whole.reduce((k, m) => k + m.spent, 0) / whole.length) : undefined;
  const n = nextMonth(ctx.l, ctx.now);
  if (!c || !usual) return undefined;
  const name = partOf(id, ctx);
  const share = n?.pay ? Math.round((100 * c.limit) / n.pay) : undefined;
  const fits = n?.over !== undefined && n.over > 0;
  return {
    text: joined([
      `There is no one right figure for ${name}. The healthy one is what the pay carries with money left for a reserve and the goal.`,
      fits ? `Say this first: for them, up to the budget of ${rupees(c.limit)} a month${share ? `, ${share}% of the pay` : ''}. ${usual < c.limit * 0.95 ? `A usual month of ${name} takes ${rupees(usual)}, so staying near that is better still` : `A usual month of ${name} takes ${rupees(usual)}, so all of it is used already`}, and a usual month as a whole leaves ${rupees(Math.round(n!.over!))}.`
        : `Say this first: for now less than the ${rupees(usual)} a usual month takes, because the month as a whole ${n?.over !== undefined && n.over < 0 ? `takes ${rupees(-Math.round(n.over))} more than the pay` : 'leaves nothing'}.`,
      'Two or three sentences.',
    ]),
    facts: [{ amount: usual, is: 'usual', of: id }],
  };
}

const FD = /\b(?:fd|fixed deposit|rd)\b|एफ ?डी/i;
const SIP = /\b(?:sip|mutual funds?|index funds?)\b|एस ?आई ?पी|म्यूचुअल/i;
const BOTH = /\bboth\b|\bdono\b|\bhalf (?:and )?half\b|दोनों|दोन्ही/i;
/** "I have 13,000 extra, FD or SIP?", and "why not both?" after it. */
export const asksFdOrSip = (heard: string, last: Last): { amount: number; both: boolean } | undefined => {
  const all = saidPrices(heard).filter((n) => n >= 500);
  if (FD.test(heard) && SIP.test(heard) && all.length === 1 && words(heard) <= 16) return { amount: all[0], both: false };
  const before = saidPrices(last?.heard ?? '').filter((n) => n >= 500);
  return last && BOTH.test(heard) && words(heard) <= 8 && !all.length && FD.test(last.heard) && SIP.test(last.heard) && before.length === 1 ? { amount: before[0], both: true } : undefined;
};
export function fdOrSipText({ amount, both }: { amount: number; both: boolean }, ctx: ToolCtx): Told {
  const n = nextMonth(ctx.l, ctx.now);
  const free = freeOf(ctx);
  const has = moneyNow({ ...ctx.l, told: ctx.l.told ?? [] }, ctx.now, ctx.l.choices).accounts.inBank;
  const month = n ? Math.round(n.usual + n.apart) : undefined;
  const thin = month === undefined || has === undefined || has < month * 3;
  if (free !== undefined && free < 0) return { text: `Say this first, kindly: neither yet. ${rupees(-free)} is missing for what is due, so ${amount > -free ? `that comes out of the ${rupees(amount)} first` : `the ${rupees(amount)} goes there`}.\nTwo sentences.`, facts: [] };
  return {
    text: joined([
      both ? (thin ? `Say this first: both, but one after the other. The ${rupees(amount)} goes into the FD now, because their reserve isn't three usual months yet. The SIP comes later, from the pay, a small amount every month.` : `Say this first: yes, both can work. The part that may be needed within five years goes into the FD, and only what can stay longer goes into the SIP.`)
        : thin ? `Say this first: the FD, for this ${rupees(amount)}. Their reserve isn't three usual months yet, and that money has to be there on a bad day.` : `Say this first: it depends on when they need it. Within five years, the FD. Longer than that, the SIP.`,
      'Why: an FD gives a fixed return, with a small penalty for breaking it early. A SIP can grow more over many years, its value can also fall, and nobody can promise a return.',
      'Three sentences. It is general information, and names no product.',
    ]),
    facts: [],
  };
}

const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
const TRIP = /\b(?:trip|travel|holiday|vacation|visit|tour|honeymoon|ghoomne|ghumne|ghumna)\b|\b(?:want|like|plan\w*|hop\w*|wish) to (?:go|fly) to\b|\bgoing to\b.*\bin\b|\bjaana (?:hai|chahta|chahti)\b|घूमने|जाना है|फिरायला/i;
const monthIn = (heard: string) => { const m = new RegExp(`\\b(?:in|by|next|before|mein|me)?\\s*(${MONTHS.join('|')})\\b`, 'i').exec(heard)?.[1]?.toLowerCase(); return m && (m !== 'may' || /\b(?:in|by|next|before) may\b|\bmay (?:mein|me|tak)\b/i.test(heard)) ? MONTHS.indexOf(m) : undefined; };
const NEED = /\bhow much\b.*\b(?:need|cost|save|require|take|keep)\b|\bkitna\b.*\b(?:lagega|chahiye|kharch)\b|कितना.*(?:लगेगा|चाहिए)|किती.*(?:लाग|हव)/i;
const ENOUGH = /\b(?:enough|sufficient|ok(?:ay)?|kaafi|kafi|bas hai|theek)\b|\b(?:mein|me) (?:ho|chal|kaam ho|kaam chal) (?:ja\w*|sak\w*)\b|\b(?:mein|me) hoga\b|काफ़?ी|में (?:हो|चल) (?:जा|सक)|पुरे/i;
type Trip = { month: number; amount?: number; to?: string };
const toOf = (heard: string) => { const to = /\b(?:go|fly|trip|travel|visit|holiday) (?:to |in )?(?:the )?(?!to\b|in\b)([a-z]{4,})\b/i.exec(heard)?.[1]; return to && !MONTHS.includes(to.toLowerCase()) && !/^(?:somewhere|abroad|with|next|this|there|from|kar\w*)$/i.test(to) ? `${to[0].toUpperCase()}${to.slice(1).toLowerCase()}` : undefined; };
/** A trip in a month they name, and then "is 60,000 enough? help me plan it". */
export const asksTrip = (heard: string, last: Last): Trip | undefined => {
  const amount = saidPrices(heard).filter((n) => n >= 1000);
  const month = monthIn(heard);
  if (TRIP.test(heard) && month !== undefined && !/\bgoa\b/i.test(heard) && words(heard) <= 22 && (NEED.test(heard) || amount.length === 1)) return { month, to: toOf(heard), ...(amount.length === 1 && { amount: amount[0] }) };
  const then = last && TRIP.test(last.heard) && !/\bgoa\b/i.test(last.heard) ? monthIn(last.heard) : undefined;
  return then !== undefined && amount.length === 1 && words(heard) <= 14 && (ENOUGH.test(heard) || /\bplan\b/i.test(heard)) ? { month: month ?? then, amount: amount[0], to: toOf(last!.heard) } : undefined;
};
/** Worked out as the goal it would be, so that the Goals page says the same later. */
const asGoal = (amount: number, by: Date, ctx: ToolCtx) => {
  const none = { ...NO_GOAL, startedOn: dayKey(ctx.now) };
  return goalState({ ...ctx.l, goal: { ...none, ...goalForStore({ name: 'Trip', amount, by: dayKey(by) }, none, ctx.now) }, otherGoals: goalsOf(ctx.l) }, ctx.now);
};
export function tripText({ month, amount, to }: Trip, ctx: ToolCtx): Told | undefined {
  const { now } = ctx;
  const n = nextMonth(ctx.l, now);
  const pay = nextPay(ctx);
  if (n?.over === undefined || !pay) return undefined;
  const start = new Date(now.getFullYear() + (month <= now.getMonth() ? 1 : 0), month, 1);
  // Money that comes on the first of that month still counts, as it does for every goal of theirs.
  const paydays = (start.getFullYear() - pay.on.getFullYear()) * 12 + start.getMonth() - pay.on.getMonth() + (pay.on.getDate() <= start.getDate() ? 1 : 0);
  const name = `${MONTHS[month][0].toUpperCase()}${MONTHS[month].slice(1)}`;
  if (paydays < 1) return undefined;
  const g = goalOf(ctx);
  const over = Math.round(n.over);
  const there = down(over * paydays - (g?.left ?? 0));
  const planned = amount ? asGoal(amount, start, ctx) : undefined;
  const each = amount && planned && Math.round(planned.monthly);
  const facts: Fact[] = [...(there > 0 ? (['stays', 'suggested', 'saved', 'free'] as const).map((is): Fact => ({ amount: there, is, of: 'trip' })) : []), ...(each ? (['suggested', 'monthly', 'need', 'to_go'] as const).map((is): Fact => ({ amount: each, is, of: 'trip' })) : []), ...(amount ? [{ amount, is: 'target', of: 'trip' } as Fact] : [])];
  if (over <= 0 || there <= 0) return { text: `Say this first, kindly: a usual month leaves nothing for a trip yet${g ? `, once ${ctx.l.goal.name} has had its part` : ''}, so room in the month comes first. What the trip costs isn't known either.\nTwo sentences.`, facts };
  const by = `the ${paydays} payday${paydays === 1 ? '' : 's'} up to 1 ${name}`;
  return {
    text: amount ? joined([
      `Say this first: ${rupees(amount)} ${there >= amount ? 'can be there' : 'won\'t quite be there'} by ${name}. That is ${rupees(each!)} on each of ${by}.${there >= amount ? ` Up to about ${rupees(there)} could be there${g ? `, after what ${ctx.l.goal.name} still needs` : ''}, so there is room.` : ` About ${rupees(there)} could be there by then.`}`,
      'Whether it is enough depends on the days, the flights and the hotel, and you don\'t know those prices. The flight is usually the largest part and cheaper when booked early, so it is the first price to check.',
      `End with: say "new goal ${to ?? 'trip'}, ${rupees(amount)} by ${name}" and I'll set it up. Three or four sentences.`,
    ]) : joined([
      `Say this first: the price depends on the days, the flights and the hotel, so you don't guess one. What they can have for it by ${name} is about ${rupees(there)}: ${g ? `after the ${rupees(g.left)} ${ctx.l.goal.name} still needs, ` : ''}from ${by}.`,
      'End with one question: how many days, or which amount do they have in mind?',
      'Three sentences, and no other amount.',
    ]),
    facts,
  };
}

const ITS_BILL = /\bbill\b|बिल/i;
const CAME = /\b(?:hua|hui|tha|aaya|aya|bana|this month|last month|is mahin\w*|(?:pi(?:ch)?h?l[ei]) mahin\w*)\b|हुआ|आया|झालं|(?:इस|पिछले|या) मह/i;
/** "Swiggy ka bill kitna hua is mahine": what was spent there, and no bill that is still to come. */
export const spentBill = (heard: string, l: Pick<ToolCtx['l'], 'categories'>) => { const at = brandIn(heard); return at && ITS_BILL.test(heard) && CAME.test(heard) && !saidPrices(heard).length && /^(?:food|groceries|shopping|travel)$/.test(guessCategory(at, l.categories) ?? '') ? at : undefined; };

const AGREES = /^\s*(?:(?:ok(?:ay)?|yes|yeah|haa?n|sure|great|cool|acha|accha|theek hai|done)[\s,.!]+)*(?:let['’]?s do (?:it|that|this)|do (?:it|that)|i['’]?ll do (?:it|that)|i will do (?:it|that)|karte hai\w*|kar dete hai\w*|kar do|set it|go ahead)\s*[.!]*\s*$|^\s*(?:चलो |ठीक है,? )?(?:करते हैं|कर दो|करूया)\s*[।.!]*\s*$/i;
/** "Ok, let's do it", after a sum of what a change would keep. */
export const agrees = (heard: string) => AGREES.test(heard);

/** "I want to start saving for a phone, 20,000 by April" asks for one as well. */
const START = /^\s*(?:(?:i|we) (?:want|would like|need) to |let['’]?s )?start saving (?:up )?for\b/i;
const YEAR = /\b(20[2-4]\d)\b(?!\s*(?:rs|rupees|\/-))/i;
const NEW_GOAL = /^\s*(?:(?:ok(?:ay)?|and|please|can you|could you|hey|chanakya)[\s,]+)*(?:(?:new|another|second)|(?:add|create|make|start|set(?: up)?|open)(?: me)?(?: (?:a|an|another|new|my|one more))*|(?:ek )?naya) (?:savings? )?(?:goal|target|lakshya)\b[\s:,-]*(?:(?:for|of|called|named|to)\b\s*)?(?:(?:a|an|the|my|buy|go to)\s+)*(.*)$/i;
/** "New goal Thailand, 60,000 by June": a name, an amount and, if they give one, the month. */
export function newGoalIn(said: string, now: Date): { item: string; amount: number; on?: string } | undefined {
  // "June 2027" has a year and no second amount in it.
  const year = monthIn(said) === undefined ? undefined : YEAR.exec(said)?.[1], heard = (year ? said.replace(YEAR, ' ').replace(/ {2,}/g, ' ').trim() : said).replace(START, 'new goal for');
  const rest = NEW_GOAL.exec(heard)?.[1];
  const all = saidPrices(heard).filter((n) => n >= 500);
  if (!rest || all.length !== 1) return undefined;
  // "Of 50,000 for a bike by March" and "Thailand, 60,000 by June" both leave the name.
  const item = rest.replace(/(?:₹|\brs\.? ?)?\d[\d,.]*\s*(?:k|lakhs?|lacs?|thousand|rupees|rs)?\b/gi, ' ').replace(/^[\s,:-]*(?:(?:of|for|to|buy|save|worth|a|an|the|my)\s+)*/i, '').split(/\s*(?:[,;:.]|\b(?:for|of|by|in|worth|till|before|with|at)\b)/i)[0].trim();
  const month = monthIn(heard);
  if (!/^[\p{L}\p{M}][\p{L}\p{M}' -]{1,28}$/u.test(item) || new RegExp(`^(?:${MONTHS.join('|')})$`, 'i').test(item)) return undefined;
  const by = month === undefined ? undefined : new Date(year ? Number(year) : now.getFullYear() + (month <= now.getMonth() ? 1 : 0), month, 1);
  if (by && by <= now) return undefined;
  return { item: `${item[0].toUpperCase()}${item.slice(1)}`, amount: all[0], ...(by && { on: dayKey(by) }) };
}
const EACH = /\b(?:per|a|each|every) month\b|\bmonthly\b|\bhar mah?in\w*|हर मह|दर मह/i;
/** "How much per month for it?", right after they named a new goal. */
export const asksGoalEach = (heard: string, last: Last, now: Date) => { const made = last && EACH.test(heard) && plain(heard) && words(heard) <= 10 ? newGoalIn(last.heard, now) : undefined; return made?.on ? { month: Number(made.on.slice(5, 7)) - 1, amount: made.amount, item: made.item } : undefined; };
export function goalEachText({ month, amount }: { month: number; amount: number }, ctx: ToolCtx): Told | undefined {
  const made = tripText({ month, amount }, ctx);
  const n = nextMonth(ctx.l, ctx.now);
  const each = made?.facts.find((f) => f.is === 'monthly')?.amount;
  if (!made || !each || !n?.over || n.over <= 0) return made;
  const name = `${MONTHS[month][0].toUpperCase()}${MONTHS[month].slice(1)}`;
  const over = Math.round(n.over);
  const spare = Math.round(asGoal(amount, new Date(ctx.now.getFullYear() + (month <= ctx.now.getMonth() ? 1 : 0), month, 1), ctx).leaves ?? spareOf(ctx) ?? over);
  const room = spare < over ? `After their other goals, ${rupees(spare)} of a usual month is there for it` : `A usual month leaves ${over < each ? `only ${rupees(over)}` : rupees(over)}`;
  return { text: `Say this first: ${rupees(each)} a month, on every payday up to 1 ${name}, brings ${rupees(amount)} together. ${room}${spare >= each ? ', so it fits' : `, so it doesn't fit by ${name}: a later month or a smaller amount is the honest plan`}.\nTwo sentences.`, facts: [...made.facts, ...(spare < over ? [{ amount: spare, is: 'stays' } as Fact, { amount: spare, is: 'stays', of: 'every month' } as Fact, { amount: over - spare, is: 'monthly', of: 'goals' } as Fact] : [])] };
}

const FOLLOWS = /\b(?:am i|do i|are we|kya (?:main|mai|mera))\b.{0,16}\b(?:follow\w*|doing|meet\w*|fit\w*|within|on|kar rah\w*)\b.{0,12}\b(?:it|this|that|rule|isko|ise)\b|\b(?:does|will|would) (?:it|that|this) (?:fit|work|suit)\b|\bhow do i compare\b|मैं .*(?:इसे|यह) (?:मान|कर)/i;
/** "Am I following it?", after a rule about money. */
export const asksIfFollows = (heard: string, last: Last) => !!last && RULE.test(last.heard) && FOLLOWS.test(heard) && plain(heard) && words(heard) <= 9;

const BETTER = /\bwhich(?: one| month)? (?:is|was|one is|one was) (?:the )?(?:better|best|cheaper)\b|\bkaun ?s[ae] (?:better|behtar|accha|achha)\b|कौन सा (?:बेहतर|अच्छा)|कोणता (?:चांगला|बरा)/i;
/** "Which was better?", after this month was put beside the last. */
export const asksWhichBetter = (heard: string, last: Last, now: Date) => {
  if (!last || !BETTER.test(heard) || words(heard) > 7 || brandIn(last.heard)) return false;
  const [mine, before] = [now.getMonth(), (now.getMonth() + 11) % 12].map((m) => new RegExp(`\\b${MONTHS[m]}\\b`, 'i'));
  return (mine.test(last.heard) || /\bthis month\b|\bis mah?in\w*/i.test(last.heard)) && (before.test(last.heard) || /\blast month\b|\bpi(?:ch)?h?l[ei] mah?in\w*/i.test(last.heard));
};
export function whichBetterText(ctx: ToolCtx): Told | undefined {
  const { now } = ctx;
  const until = new Date(now.getFullYear(), now.getMonth() - 1, now.getDate(), now.getHours(), now.getMinutes());
  const total = (rows: { s: { amount: number } }[]) => Math.round(rows.reduce((n, e) => n + e.s.amount, 0));
  const [mine, before] = [total(monthSoFar(ctx)), total(monthSoFar({ ...ctx, now: until }))];
  if (!mine || !before) return undefined;
  const [here, there] = [now, until].map((d) => { const m = MONTHS[d.getMonth()]; return `${m[0].toUpperCase()}${m.slice(1)}`; });
  const by = Math.abs(mine - before);
  const near = by < Math.max(mine, before) * 0.05;
  return {
    text: joined([
      `They ask which month was better. Say this first: ${mine === before ? `neither, both took ${rupees(mine)} by the same day` : `${mine < before ? here : there}, ${near ? 'by a little' : 'clearly'}: ${rupees(by)} less was spent by the same day`}. ${here} has ${rupees(mine)} so far, ${there} had ${rupees(before)} by then.`,
      `${here} isn't over yet, so say "so far".${near ? ' That is close to the same.' : ''} Two sentences.`,
    ]),
    facts: [{ amount: by, is: 'diff' }],
  };
}

const EARNS = /\b(?:earn|make|bring in)\b(?: \w+){0,2} (?:more|extra)\b|\b(?:earn|make) (?:some )?(?:extra |more )?money\b|\b(?:extra|side|second|more) (?:income|hustles?|gigs?|job)\b|\bincrease my (?:income|salary|pay)\b|\b(?:zyada|extra|aur) (?:paisa |paise )?kama\w*|(?:ज़्यादा|ज्यादा|और|अतिरिक्त) (?:पैसा |पैसे )?कमा|(?:जास्त|अधिक) (?:पैसे )?कमाव/i;
const AT_WEEKEND = /\bweekends?\b|\bfree time\b|\bafter work\b|\bfrom home\b|\bghar se\b|\bideas?\b|\bhow do i start\b|\bwhere do i start\b|वीकेंड|घर से/i;
/** "How can I earn more?" is no question about cutting down. */
export const asksEarns = (heard: string, last: Last): 'more' | 'free time' | undefined => (saidPrices(heard).length || /\bsav(?:e|ing)\b/i.test(heard) ? undefined : EARNS.test(heard) ? (/\bweekends?\b|\bfree time\b|वीकेंड/i.test(heard) ? 'free time' : 'more') : last && EARNS.test(last.heard) && AT_WEEKEND.test(heard) && words(heard) <= 10 ? 'free time' : undefined);
export function earnsText(ctx: ToolCtx, how: 'more' | 'free time'): Told {
  const n = nextMonth(ctx.l, ctx.now);
  return {
    text: joined([
      'They want to earn more, so give real ways to earn, and nothing about cutting down.',
      how === 'more' ? 'Say these as three short rows: 1. The pay they have: ask for a raise with two or three results of the last months written down, or see what others pay for the same work. 2. A skill they can sell for a few hours a week, such as teaching, writing, design, repairs, cooking or accounts. 3. Things at home that nobody uses, sold once.'
        : 'Say these as three short rows, all possible on two free days: 1. Teaching something they know, to one or two people nearby or online. 2. One small job of their own trade for somebody they know, at a price fixed before. 3. Selling what lies unused at home.',
      'Then one warning in one sentence: a job never asks for a fee or a deposit first, and a message that does is a fraud.',
      n?.over !== undefined && n.over > 0 && how === 'more' && 'Then one sentence for them: whatever comes on top counts only if it goes aside on the day it comes.',
      'End with one question: what are they good at?',
    ]),
    facts: [],
  };
}

const ON_WEEKENDS = /\bweek ?ends?\b|वीकेंड|वीकएंड/i;
const FIX = /^how can i save more$|\b(?:fix|control|change|reduce|improve|stop|cut|kam)\b|\bwhat (?:should|can|do) i do\b|ठीक|कम कर|कमी कर/i;
/** "How do I fix that?", after the weekends. */
export const asksFixWeekend = (heard: string, last: Last) => !!last && ON_WEEKENDS.test(last.heard) && FIX.test(heard) && words(heard) <= 9 && plain(heard) && !/\bfood\b|\bshopping\b/i.test(heard);
export function fixWeekendText(ctx: ToolCtx): Told {
  const rooms = ['food', 'shopping'].flatMap((id) => { const c = ctx.l.categories.find((x) => x.id === id && x.limit > 0); const left = c ? categoryState(c, ctx.l.spends, ctx.now).left : 0; return c ? [{ name: partOf(id, ctx), left }] : []; });
  const some = rooms.filter((x) => x.left > 0);
  return {
    text: joined([
      'Say this first: decide on Friday which one thing this weekend is for and what it may cost. The rest waits until Monday, when most of it isn\'t wanted any more.',
      some.length > 0 && `What is there for it until the month ends: ${some.map((x) => `${x.name} ${rupees(x.left)}`).join(' and ')}.`,
      'Then offer: they can say it on Friday, "remind me on Friday to plan the weekend", and the phone reminds them. Two or three sentences, and promise no amount that it keeps.',
    ]),
    facts: [],
  };
}

const HOW_LONG = /\bhow (?:long|many months|much time)\b|\bwhen (?:will|would|can) (?:i|it)\b|\bkitn[aei] (?:time|din|mah?in\w*)\b|\bkab tak\b|कितन\S* (?:समय|महीने|दिन)|कब तक|किती (?:वेळ|महिने)/i;
const CUSHION = /\b(?:emergency|rainy day|reserve|safety) (?:fund|money|savings?|cushion|net)\b|\bemergency\b|इमरजेंसी|आपातकाल/i;
/** "How long will it take me?", after how large a reserve should be. */
export const asksCushionTime = (heard: string, last: Last) => !!last && CUSHION.test(last.heard) && HOW_LONG.test(heard) && words(heard) <= 9 && plain(heard);

export const FOR_GOAL = /\b(?:goa|trip|goal|holiday)\b|गोव|गोआ|ट्रिप|लक्ष्य|ध्येय|सहल/i;
/** "SIP or FD for the Goa money?" is decided by the day it is needed. */
export const asksWhereGoal = (heard: string, l: Pick<ToolCtx['l'], 'goal'>) => FD.test(heard) && (SIP.test(heard) || /\bSIP\b/i.test(heard)) && plain(heard) && words(heard) <= 16 && hasGoal(l.goal) && (FOR_GOAL.test(heard) || heard.toLowerCase().includes(l.goal.name.split(' ')[0].toLowerCase()));
export function whereGoalText(ctx: ToolCtx): Told | undefined {
  const g = goalOf(ctx);
  if (!g?.by) return undefined;
  const months = Math.round((+new Date(g.by) - +ctx.now) / 2_629_800_000);
  if (months > 60) return { text: `Say this first: ${ctx.l.goal.name} is more than five years away, so a small SIP can be a part of it, and the rest stays in an FD. A SIP's value can fall, and nobody can promise a return. In the last three years all of it goes to the FD.\nThree sentences.`, facts: [] };
  return {
    text: joined([
      `Say this first, with both names: the FD, not the SIP, because ${ctx.l.goal.name} needs the money by ${longDate(new Date(g.by), 'en-IN')}, ${months <= 1 ? 'in about a month' : `in about ${months} months`}.`,
      'Why: what a fund is worth can fall just before that day, and there is no time to wait for it to come back. A SIP is for money that can stay five years or more.',
      'An FD that ends before that day fits, or simply the bank account. Breaking an FD early costs a small penalty.',
      'Three sentences, and no amounts.',
    ]),
    facts: [],
  };
}

const EMI_TALK = /\b(?:emis?|instal\w*|loan)\b|ईएमआ|किस्त|हप्त/i;
const TERM = /\b(\d{1,2}) ?(?:months?|mah?in\w*|mo)\b|(\d{1,2}) (?:महीने|महिने)/i;
/** "What would 12 months cost me a month?", after a price on EMI. */
export function asksTerm(heard: string, turns: { heard: string }[]): { price: number; months: number } | undefined {
  const months = Number(TERM.exec(heard)?.slice(1).find(Boolean));
  if (!months || months < 3 || months > 60 || saidPrices(heard).some((n) => n >= 500) || words(heard) > 12 || brandIn(heard) || /\d ?%/.test(heard)) return undefined;
  if (!/\b(?:cost|pay|month(?:ly)?|emi|kitna|lagega|what about|how about)\b|कितन|किती/i.test(heard) || /\bspen[dt]\w*|\bsav\w*|\blast\b|\bpast\b/i.test(heard)) return undefined;
  const from = turns.slice(-3).reverse().find((t) => EMI_TALK.test(t.heard) && saidPrices(t.heard).filter((n) => n >= 3000).length === 1);
  return from && { price: saidPrices(from.heard).find((n) => n >= 3000)!, months };
}
export function termText({ price, months }: { price: number; months: number }, ctx: ToolCtx): Told {
  const each = Math.round(price / months);
  const over = nextMonth(ctx.l, ctx.now)?.over;
  const safe = safeEmi(ctx)?.most;
  return {
    text: joined([
      `Say this first: ${rupees(each)} a month for ${months} months, before any interest or fee. With interest it is more, and the exact EMI is on the offer.`,
      safe !== undefined && `${each <= safe ? 'That is inside' : 'That is above'} what is safe for a new EMI, about ${rupees(safe)} a month.`,
      over !== undefined && over > 0 && over >= each && `A usual month would still have ${rupees(Math.round(over - each))} over after it.`,
      'Two or three sentences.',
    ]),
    facts: [...(['monthly', 'bill', 'each', 'suggested'] as const).map((is): Fact => ({ amount: each, is, of: 'loan:new' })), { amount: each, is: 'monthly' }, ...(safe !== undefined ? [{ amount: safe, is: 'suggested', of: 'emi' } as Fact] : []), ...(over !== undefined && over >= each ? [{ amount: Math.round(over - each), is: 'stays', of: 'after' } as Fact] : [])],
  };
}

const TAKES = /\b(?:from|out of|use|using|take|taking|borrow)\b|\bse\b|से/i;
/** "What if I take it from the Goa money?" */
export const asksFromGoal = (heard: string, last: Last, l: Pick<ToolCtx['l'], 'goal'>): number | undefined => {
  if (!hasGoal(l.goal) || !TAKES.test(heard) || words(heard) > 16) return undefined;
  const name = l.goal.name.split(' ')[0].toLowerCase();
  const hinglish = new RegExp(`(?<![\\p{L}\\p{M}])(?:${name.replace(/[^\p{L}\p{N}]/gu, '') || 'goal'}|goal|trip|गोवा|ट्रिप)(?: trip| ट्रिप)? (?:ke |wale |ke liye rakhe |के |वाले )?(?:paise|paison|paiso|fund|wallet|savings?|पैसे|पैसों) (?:mein |me |में )?(?:se|से)(?![\\p{L}\\p{M}])`, 'iu').test(heard);
  if (!hinglish && !new RegExp(`\\b(?:from|out of|use|using|take|taking|borrow)\\b.{0,24}\\b(?:${name.replace(/[^\p{L}\p{N}]/gu, '') || 'goal'}|goal|trip)\\b.{0,12}\\b(?:money|fund|wallet|savings?|goal|trip)\\b`, 'iu').test(heard)) return undefined;
  const all = [...saidPrices(heard), ...saidPrices(last?.heard ?? '')].filter((n) => n >= 100);
  return all[0];
};
export function fromGoalText(take: number, ctx: ToolCtx): Told | undefined {
  const g = goalOf(ctx);
  if (!g?.by) return undefined;
  if (g.wallet < take) return { text: `Say this first: its wallet has only ${rupees(g.wallet)}, so ${rupees(take)} can't come from it.${g.paid > 0 ? ` The other ${rupees(g.paid)} is paid for the trip already.` : ''}\nTwo sentences.`, facts: [] };
  const left = Math.round(g.left + take);
  const each = Math.round(asGoal(left, new Date(g.by), { ...ctx, l: { ...ctx.l, otherGoals: [], goal: { ...NO_GOAL, startedOn: ctx.l.goal.startedOn } } }).monthly);
  const over = nextMonth(ctx.l, ctx.now)?.over;
  const fits = over === undefined || over >= each;
  return {
    text: joined([
      `Say this first: it can be done, and ${ctx.l.goal.name} pays for it. ${rupees(left)} is still to save then, ${rupees(each)} a month instead of ${rupees(Math.round(g.monthly))}, ${fits ? `and it stays on ${longDate(new Date(g.by), 'en-IN')}` : `more than a usual month leaves, so ${longDate(new Date(g.by), 'en-IN')} moves later`}.`,
      'They move it themselves. Nothing is changed yet. Two sentences.',
    ]),
    facts: [...(['to_go', 'left', 'need'] as const).map((is): Fact => ({ amount: left, is, of: 'after' })), { amount: left, is: 'to_go' }, ...(['monthly', 'suggested', 'to_go'] as const).map((is): Fact => ({ amount: each, is, of: 'after' })), { amount: each, is: 'monthly' }],
  };
}

const INTEREST = /\b(?:how much|what|kitna|any|am i paying)\b.{0,30}\b(?:interest|byaa?j)\b|कितना ब्याज|किती व्याज (?:देत|भरत|जात)/i;
const PAYING = /\b(?:am i|do i|i am|i['’]?m|i) (?:\w+ )?pay(?:ing)?\b|\bmy (?:card|loan|emis?|debts?)\b|\b(?:de rah\w*|bhar rah\w*|deta|deti)\b|दे रह|भर रह|देतो|देते/i;
/** "How much interest am I paying?" */
export const asksMyInterest = (heard: string) => INTEREST.test(heard) && PAYING.test(heard) && !saidPrices(heard).length && !/\d ?%|\bminimum\b|\bfd\b|\bdeposit\b/i.test(heard) && words(heard) <= 11;
export function myInterestText(ctx: ToolCtx): Told {
  const { accounts: a } = moneyNow({ ...ctx.l, told: ctx.l.told ?? [] }, ctx.now, ctx.l.choices);
  const bill = a.cards.flatMap((k) => (k.bill ? [k.bill] : []))[0];
  const loan = nextMonth(ctx.l, ctx.now)?.apartOf.find((x) => x.is === 'loan')?.amount;
  const due = bill && longDate(new Date(`${bill.due}T00:00:00`), 'en-IN');
  const more = bill?.least ? minimumAdds(bill) : undefined;
  return {
    text: joined([
      bill ? `Say this first: none on the card as long as the whole bill of ${rupees(bill.left)} is paid by ${due}. Paying only the minimum is what starts it${more ? `, about ${rupees(more)} a month` : ''}.` : 'Say this first: no card bill is waiting in their messages, so no interest is seen on a card.',
      loan ? `The EMI of ${rupees(loan)} a month has interest in it. The messages don't say how much; the loan statement does. Paying a part early makes it less, after asking the bank about its fee.` : 'No EMI is seen, so no loan interest either.',
      'Three sentences. Give no yearly rate.',
    ]),
    facts: [...(more ? (['bill', 'monthly', 'interest'] as const).map((is): Fact => ({ amount: more, is, of: 'interest' })) : []), ...(loan ? (['monthly', 'bill', 'interest'] as const).map((is): Fact => ({ amount: loan, is, of: 'loan', names: ['EMI', 'loan'] })) : [])],
  };
}

const RUNS_OUT = /\bkuchh? nah?i\w* bach\w*.*\bkyu+n?\b|\bkyu+n?\b.*\bkuchh? nah?i\w* bach\w*|\bwhy\b.*\b(?:run(?:s|ning)? out|run short)\b|\b(?:month ?end|mahine ke (?:end|aa?khir))\b.*\bkyu+n?\b.*\b(?:khatam|bacht\w*)|\bpais\w* .*\b(?:khatam|nahi bacht\w*)\b.*\bkyu+n?\b|\bkyu+n?\b.*\bkhatam\b|क्यों.*(?:ख़?त्म|नहीं बच)|(?:ख़?त्म|नहीं बच).*क्यों|का .*(?:संपत|उरत नाही)/i;
/** "Why do I always run out before the month ends?" First whether that is so. */
export const asksRunsOut = (heard: string) => RUNS_OUT.test(heard) && !/नहीं बचा (?:पात|सकत)/.test(heard) && plain(heard) && words(heard) <= 16;
export function runsOutText(ctx: ToolCtx): Told | undefined {
  const n = nextMonth(ctx.l, ctx.now);
  const free = freeOf(ctx);
  if (n?.over === undefined || !n.pay) return undefined;
  const over = Math.round(n.over);
  const [top] = n.parts.filter((x) => x.usual > 0).sort((a, b) => b.usual - a.usual);
  const apart = Math.round(n.apart);
  if (over > 0 && (free ?? 0) >= 0) return {
    text: joined([
      `Say this first: from what you can see it does reach. A usual month leaves ${rupees(over)}.`,
      'Why it can feel short: the regular payments leave early, and what stays sits beside the spending money until it is spent. No amount for this part.',
      'The step: on payday, move what is for later first, and live on the rest. Three sentences and no other amount.',
    ]),
    facts: [],
  };
  return {
    text: joined([
      over > 0 ? `Say this first: the pay itself is enough, a usual month leaves ${rupees(over)}. This month ${rupees(-(free ?? 0))} is missing, because bills and what was bought came before the next pay.` : `Say this first: because a usual month takes ${over < 0 ? `${rupees(-over)} more than` : 'all of'} the pay.`,
      `Where it goes: ${rupees(apart)} of regular payments first${top ? `, then ${partOf(top.id, ctx)} as the largest of the rest, usually ${rupees(Math.round(top.usual))} a month` : ''}.`,
      'The step: on payday, put the bills aside first, and give the rest of the month one amount. Three kind sentences.',
    ]),
    facts: over < 0 ? [{ amount: -over, is: 'short' }] : [],
  };
}

const ONE_RULE = /\b(?:one|single|golden|best|simple|only one) (?:\w+ )?(?:rule|principle|mantra)\b|\bek (?:rule|niyam|mantra)\b|एक (?:नियम|मंत्र)/i;
/** "What one rule should I follow?" */
export const asksOneRule = (heard: string) => ONE_RULE.test(heard) && plain(heard) && words(heard) <= 12;
export function oneRuleText(ctx: ToolCtx): Told {
  const free = freeOf(ctx);
  const spare = spareOf(ctx);
  const pay = nextPay(ctx);
  const each = spare !== undefined && spare >= 1000 ? down(spare) : undefined;
  return {
    text: joined([
      free !== undefined && free < 0 ? 'Say this first, as the rule: on payday, the bills are put aside first, and the month lives on the rest. Nothing new on EMI or on the card until that works.' : 'Say this first, as the rule: on payday, first move what is for later, and live on the rest.',
      !!each && (free ?? 0) >= 0 && `For them: up to ${rupees(each)} on ${pay ? longDate(pay.on, 'en-IN') : 'the next payday'}${goalOf(ctx) ? `, once ${ctx.l.goal.name} has had its part` : ''}. Half of it is a good start.`,
      'Why it works: what is moved first is never missed, and what is left at the end rarely stays. Two or three sentences.',
    ]),
    facts: each ? [{ amount: each, is: 'suggested', of: 'reserve' }, { amount: each, is: 'stays', of: 'reserve' }] : [],
  };
}

const FEES = /\b(?:delivery|platform|handling|packing|packaging|surge|convenience) (?:fees?|charges?|costs?)\b|डिलीवरी (?:फ़?ीस|चार्ज)|डिलिव्हरी (?:फी|चार्ज)/i;
/** "How much do I pay in delivery fees?" The part of an order that nobody but the app shows. */
export const asksFees = (heard: string) => FEES.test(heard) && /\b(?:how much|total|kitn\w*|what)\b|कितन|किती/i.test(heard) && plain(heard) && words(heard) <= 14;
export function feesText(ctx: ToolCtx): Told {
  const orders = monthSoFar(ctx).filter((e) => e.kind === 'food_app' || e.kind === 'quick').length;
  return {
    text: joined([
      'Say this first, as "I": "I can\'t see that." The messages carry only the total of an order, and the fee is inside it. The last screen in the app and the bill there show it.',
      orders > 0 && `What is known: ${orders} food and grocery deliveries this month, so a fee could come ${orders} times.`,
      'What helps: two things in one order pay it once. Three sentences, and no amount for a fee.',
    ]),
    facts: [],
  };
}

const NEXT_LOOKS = /\b(?:what|how) (?:will|does|would|is) (?:my )?(\w+(?: month)?) (?:look(?:ing)?|be|going)\b(?: like)?|\bnext month (?:kais[ae]|kaisa rahega)\b|\bagl[ae] mah?in\w* (?:kais[ae])\b|अगला महीना कैसा|पुढचा महिना कसा/i;
/** "What will my January look like?" */
export const asksNextLooks = (heard: string, now: Date) => { const m = NEXT_LOOKS.exec(heard); const said = m?.[1]?.toLowerCase(); return !!m && plain(heard) && words(heard) <= 10 && (said === undefined || said === 'next month' || said === MONTHS[(now.getMonth() + 1) % 12]); };
export function nextLooksText(ctx: ToolCtx): Told | undefined {
  const n = nextMonth(ctx.l, ctx.now);
  const pay = nextPay(ctx);
  if (!n?.pay || n.over === undefined) return undefined;
  const { accounts: a } = moneyNow({ ...ctx.l, told: ctx.l.told ?? [] }, ctx.now, ctx.l.choices);
  const bill = a.cards.flatMap((k) => (k.bill ? [k.bill] : []))[0];
  const [free, over, g] = [freeOf(ctx), Math.round(n.over), goalOf(ctx)];
  const [top] = n.parts.filter((x) => x.usual > 0).sort((x, y) => y.usual - x.usual);
  return {
    text: joined([
      `Say this first, in one word or two: ${over <= 0 || (free ?? 0) < 0 ? 'tight' : over > n.pay * 0.25 ? 'calm' : 'just enough'}. ${rupees(n.pay)} comes${pay ? ` on ${longDate(pay.on, 'en-IN')}` : ''}. Regular payments take ${rupees(Math.round(n.apart))} and everyday spending usually ${rupees(Math.round(n.usual))}, so ${over >= 0 ? `about ${rupees(over)} stays` : `${rupees(-over)} is missing`}.`,
      bill && `First comes the card bill, ${rupees(bill.left)} by ${longDate(new Date(`${bill.due}T00:00:00`), 'en-IN')}${free !== undefined && free >= 0 ? ', and the bank has it already' : ''}.`,
      over > 0 && free !== undefined && free < 0 && `That first closes the ${rupees(-free)} that is missing now.`,
      g && over > 0 && (free ?? 0) >= 0 && `${ctx.l.goal.name} takes ${rupees(Math.round(g.monthly))} of what stays.`,
      top && `The part to watch: ${partOf(top.id, ctx)}, usually the largest with ${rupees(Math.round(top.usual))}.`,
      'It goes by a usual month, so say "if it goes like a usual month". Three or four sentences, no list.',
    ]),
    facts: over < 0 ? [{ amount: -over, is: 'short' }] : [],
  };
}

const PAY_CAME = /^\s*(?:(?:i )?(?:just )?(?:got|received) (?:my )?(?:salary|pay)|(?:my )?(?:salary|pay) (?:has |just |is )*(?:came|come|credited|here|arrived|in))(?: today| now| just now)?\s*[.!]*\s*$|^\s*(?:aaj )?(?:meri |mera )?(?:aaj )?(?:salary|pay|pagaa?r|tankhwah) (?:aa|mil|credit ho) (?:gay[ai]|gai|gyi|chuki)(?: hai)?(?: aaj)?\s*[.!]*\s*$|^\s*(?:आज )?(?:मेरी )?(?:सैलरी|तनख़?्वाह) (?:आ|मिल) (?:गई|गयी|चुकी)(?: है)?\s*[.!।]*\s*$/i;
/** "My salary came", and "what should I do first?" after it. */
export const saysPayCame = (heard: string, last: Last) => PAY_CAME.test(heard) || (!!last && PAY_CAME.test(last.heard) && /\bwhat (?:should|do|can) i do\b|\bwhat first\b|\bkya kar\w*|क्या कर/i.test(heard) && words(heard) <= 9);
const THIS_WEEKEND = /^\s*(?:(?:and|so|ok|what about|how about)[\s,]+)*(?:for |on )?(?:this|the) weekend\s*[?.]*\s*$/i;
/** "And this weekend?", after what they may still spend today. */
export const andWeekend = (heard: string, last: Last) => !!last && THIS_WEEKEND.test(heard) && /\bhow much can i\b.*\bspend\b|\bcan i spend\b/i.test(last.heard);

const SEES = /\bwhat (?:do|are|can) you (?:see|seeing|notice|noticing|find|spot)\w*\b.{0,30}\b(?:data|spending|money|payments?|month|me)\b|\btell me (?:something|one thing) (?:interesting|new|surprising|useful)\b|\bkuch interesting bata\w*/i;
/** "Tell me something interesting about my spending" wants what adds up unseen, and no month beside a month. */
export const asksUnseen = (heard: string) => (SEES.test(heard) || UNNOTICED.test(heard)) && plain(heard) && words(heard) <= 14;
const WEEKEND_ROOM = /\bhow much can i (?:still )?spend (?:this|the|on the|over the) weekend\b|\b(?:is )?weekend (?:pe|par|mein|me|ko) kitna kharch kar sak\w*|वीकेंड.*कितना खर्च कर सक/i;
/** "How much can I spend this weekend?" */
export const asksWeekendRoom = (heard: string) => WEEKEND_ROOM.test(heard) && !saidPrices(heard).length;
export function weekendRoomText(ctx: ToolCtx): Told | undefined {
  const { l, now } = ctx;
  const free = freeOf(ctx);
  const rooms = l.categories.filter((c) => c.limit > 0 && ['food', 'shopping', 'travel'].includes(c.id)).map((c) => ({ name: partOf(c.id, ctx), left: Math.round(categoryState(c, l.spends, now).left) }));
  const open = rooms.filter((x) => x.left > 0);
  const over = rooms.filter((x) => x.left < 0);
  const ends = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  if (!rooms.length) return undefined;
  if (free !== undefined && free < 0) return { text: `Say this first, kindly: as little as possible this weekend, because ${rupees(-free)} is missing for what is due before the pay. Something that costs nothing is the plan.\nTwo sentences.`, facts: [] };
  return {
    text: joined([
      open.length ? `Say this first: what the budgets still have, and it has to last until ${longDate(ends, 'en-IN')}: ${open.map((x) => `${x.name} ${rupees(x.left)}`).join(', ')}. There is no separate amount for a weekend.` : `Say this first: nothing is left for it in the budgets until ${longDate(ends, 'en-IN')}.`,
      over.length > 0 && `${over.map((x) => `${x.name} is ${rupees(-x.left)} over`).join(', ')}.`,
      'The step: pick one thing for the weekend and leave the rest for the other days. Two or three sentences.',
    ]),
    facts: [],
  };
}

const TODAY_ROOM = /\bhow much (?:money )?(?:can|may|should|could) i (?:still |safely )?spend (?:today|tonight|now|right now)\b|\b(?:aaj|abhi) (?:main |mai )?kitna (?:aur )?kharch kar sak\w*|आज (?:मैं |और )*कितना (?:और )?खर्च कर सक|आज (?:मी |अजून )*किती खर्च करू शक/i;
/** "How much can I spend today?" is about the budgets. What is free in the bank is for saving. */
export const asksTodayRoom = (heard: string) => TODAY_ROOM.test(heard) && !saidPrices(heard).length && !brandIn(heard);
export function todayRoomText(ctx: ToolCtx): Told | undefined {
  const { l, now } = ctx;
  const free = freeOf(ctx);
  const rooms = l.categories.filter((c) => c.limit > 0).map((c) => ({ name: partOf(c.id, ctx), left: Math.round(categoryState(c, l.spends, now).left), share: categoryState(c, l.spends, now).left / c.limit }));
  if (!rooms.length) return undefined;
  const ends = longDate(new Date(now.getFullYear(), now.getMonth() + 1, 0), 'en-IN');
  const all = rooms.reduce((n, x) => n + x.left, 0);
  const over = rooms.filter((x) => x.left < 0);
  const tight = [...rooms].filter((x) => x.left >= 0).sort((a, b) => a.share - b.share)[0];
  if (free !== undefined && free < 0) return { text: `Say this first, kindly: only what can't wait today, because ${rupees(-free)} is missing for what is due before the pay.${tight ? ` In the budgets ${rupees(Math.max(0, all))} is left until ${ends}, but the bank doesn't have it.` : ''}\nTwo sentences.`, facts: [] };
  return {
    text: joined([
      `Say this first: there is no daily limit. ${all > 0 ? `${rupees(all)} is left in the budgets, and it has to last until ${ends}` : `Nothing is left in the budgets until ${ends}`}.`,
      over.length > 0 && `${over.map((x) => `${x.name} is ${rupees(-x.left)} over`).join(', ')}, so nothing more there.`,
      tight && `The one to be careful with: ${tight.name}, with ${rupees(tight.left)}.`,
      'Two sentences. Name nothing that is free in the bank: that money is for saving.',
    ]),
    facts: [],
  };
}

const STOPS_IT = /\bhow (?:do|can|should) i (?:stop|avoid|reduce|lower|get rid of|not pay)\b|\b(?:kaise|kase) (?:rok\w*|bach\w*|kam)\b|कैसे (?:रोक|बच|कम)/i;
/** "How do I stop paying it?", after what interest costs them. */
export const asksStopInterest = (heard: string, last: Last) => STOPS_IT.test(heard) && words(heard) <= 10 && plain(heard) && (/\binterest\b|\bbyaa?j\b|ब्याज|व्याज/i.test(heard) || (!!last && asksMyInterest(last.heard)));
export function stopInterestText(ctx: ToolCtx): Told {
  const { accounts: a } = moneyNow({ ...ctx.l, told: ctx.l.told ?? [] }, ctx.now, ctx.l.choices);
  const bill = a.cards.flatMap((k) => (k.bill ? [k.bill] : []))[0];
  const loan = nextMonth(ctx.l, ctx.now)?.apartOf.find((x) => x.is === 'loan')?.amount;
  return {
    text: joined([
      `Say this first: on the card, pay the whole bill every month and never only the minimum${bill ? `. Now that is ${rupees(bill.left)} by ${longDate(new Date(`${bill.due}T00:00:00`), 'en-IN')}` : ''}. An autopay set to the full amount does it by itself.`,
      loan ? `On the loan with the ${rupees(loan)} EMI, interest ends only when it is closed. Ask the bank two things: what closing it costs today, and its fee. It is worth it once a reserve is there, because money paid into a loan doesn't come back.` : undefined,
      'Three sentences.',
    ]),
    facts: loan ? (['monthly', 'bill'] as const).map((is): Fact => ({ amount: loan, is, of: 'loan', names: ['EMI', 'loan'] })) : [],
  };
}

const MEANS = /^\s*(?:(?:and|so|ok|but)[\s,]+)*(?:what does (?:that|this|it) mean(?: for me)?|so what|why does (?:that|it) matter|is that bad|toh kya|matlab)\s*[?.!]*\s*$/i;
/** "What does that mean for me?", after what adds up unseen. */
export const asksMeans = (heard: string, last: Last) => !!last && MEANS.test(heard) && asksUnseen(last.heard);
export function meansText(ctx: ToolCtx): Told | undefined {
  const small = monthSoFar(ctx).filter((e) => e.s.amount < 200);
  const sum = Math.round(small.reduce((n, e) => n + e.s.amount, 0));
  if (small.length < 6) return undefined;
  const half = Math.round(sum / 200) * 100;
  return {
    text: `Say this first: about ${rupees(sum)} a month goes without ever being decided, in ${small.length} payments under ₹200. Half as many would leave about ${rupees(half)} with them every month.\nThe step: put the small things on two days of the week, so that each one is a choice. Three sentences.`,
    facts: [{ amount: sum, is: 'spent', of: 'small' }, { amount: sum, is: 'monthly', of: 'small' }, ...(['keeps', 'suggested', 'monthly', 'left'] as const).map((is): Fact => ({ amount: half, is, of: 'half' })), { amount: 200, is: 'each', of: 'small' }],
  };
}

const THEN_CHANGE = /^\s*(?:(?:and|so|ok|then)[\s,]+)*(?:what (?:should|do|can|must) i (?:change|do|do about (?:it|them|that))|how (?:do|can|should) i (?:avoid|stop|reduce|cut|skip) (?:them|those|that|it|these))(?: (?:next month|now|from now on|in january|this month))?\s*[?.!]*\s*$/i;
/** "So what should I change?", after what went unseen or wasn't needed. */
export const thenChange = (heard: string, last: Last) => !!last && THEN_CHANGE.test(heard) && (asksUnseen(last.heard) || /\bunnecessary\b|\bwast\w*|\bavoidable\b|\bnot needed\b|\bfaltu\b|\bfizool\b/i.test(last.heard));

const RISKS = /\b(?:risk|danger|go wrong|worry|careful|watch out|problem)\b|जोखिम|खतरा|धोका/i;
/** "Where is the risk?", after how the next month looks. */
export const asksNextRisk = (heard: string, last: Last, now: Date) => !!last && RISKS.test(heard) && words(heard) <= 9 && plain(heard) && asksNextLooks(last.heard, now);
export function nextRiskText(ctx: ToolCtx): Told | undefined {
  const n = nextMonth(ctx.l, ctx.now);
  const free = freeOf(ctx);
  if (n?.over === undefined) return undefined;
  const over = Math.round(n.over);
  const pay = nextPay(ctx);
  const each = down(Math.max(0, spareOf(ctx) ?? 0));
  const [last, before] = monthsOf(ctx.l.spends, ctx.now).filter((m) => m.whole).map((m) => Math.round(m.spent));
  if (free !== undefined && free < 0) return { text: `Say this first: that the month begins behind. ${rupees(-free)} is missing now, and the pay has to close it first.\nThe step: bills first on ${pay ? longDate(pay.on, 'en-IN') : 'payday'}, and nothing new on the card until then. Two or three sentences.`, facts: [] };
  return {
    text: joined([
      over > 0 ? `Say this first: the risk isn't the bills, they are covered. It is that the ${rupees(over)} that should stay gets spent little by little, because it sits beside the spending money.` : `Say this first: the risk is that the month takes ${over < 0 ? `${rupees(-over)} more than` : 'all of'} the pay, before anything unplanned comes.`,
      !!last && !!before && last > before * 1.15 && `How fast that goes: the last whole month took ${rupees(last - before)} more than the one before.`,
      each >= 500 && `The step: on ${pay ? longDate(pay.on, 'en-IN') : 'payday'}, move up to ${rupees(each)} away first${goalOf(ctx) ? `, once ${ctx.l.goal.name} has had its part` : ''}.`,
      'Three sentences.',
    ]),
    facts: [...(last && before && last > before ? [{ amount: last - before, is: 'diff' } as Fact] : []), ...(each >= 500 ? [{ amount: each, is: 'suggested', of: 'reserve' } as Fact, { amount: each, is: 'stays', of: 'reserve' } as Fact] : []), ...(over < 0 ? [{ amount: -over, is: 'short' } as Fact] : [])],
  };
}

/** "Can I buy a phone for 25,000?", when no budget has room for it: what the bank has free decides, and then the day it becomes possible. */
const WHY_SO = /^\s*(?:(?:but|and|so|ok|okay|par|lekin|toh?|पर|लेकिन|पण)[\s,]+)*(?:why(?: (?:so|that|is that|not|though|do you (?:say|think) (?:that|so)))?|how come|(?:aisa )?kyu+n?|kyon|(?:ऐसा )?क्यों|(?:असं )?का)\s*[?.!]*\s*$/i;
/** "Why?" and nothing else asks for the reason of what was just said. */
export const asksWhySo = (heard: string) => WHY_SO.test(heard);
export const REASON_ONLY = 'They ask why you said that. This is what your answer stood on. Give the main reason in plain words, in one or two sentences, and don\'t give the answer again.';
const IN_BANK = /\b(?:i (?:have|['’]?ve got)|i['’]ve got|there(?:['’]s| is)|mere paas)\b\s*((?:about |around |like )?₹?\s*[\d,.]+\s*(?:k|lakhs?|hazaa?r|thousand)?)\b.{0,16}\b(?:account|bank)\b|\b(?:account|bank) (?:me|mein)\s*(?:toh? |abhi )*(₹?\s*[\d,.]+\s*(?:k|lakhs?|hazaa?r)?)\b/i;
/** "I have 50k in my account, so can I book for 12k?" What they believe is there comes before what it would leave. */
function belief(price: number, ctx: ToolCtx): string | undefined {
  const m = IN_BANK.exec(ctx.heard);
  const [said] = m ? saidPrices(m[1] ?? m[2]) : [];
  const has = moneyNow({ ...ctx.l, told: ctx.l.told ?? [] }, ctx.now, ctx.l.choices).accounts.banks[0]?.amount;
  return said && has !== undefined && said !== price && Math.abs(said - has) > has * 0.05 ? `They believe the bank has ${rupees(said)}. Open with this in one short sentence: the last balance seen is ${rupees(has)}.` : undefined;
}
/** "A gift of 5,000 outside my budgets": only what is free is asked about. */
export const OUTSIDE = /\b(?:outside|apart from|not from|separate from|beyond|without touching)\b.{0,14}\bbudgets?\b|\bbudgets?\b.{0,8}\b(?:se|ke) (?:ba+h[ae]r|alag|alawa|bina)\b|बजट.{0,6}(?:बाहर|अलग|अलावा)|बजेट.{0,6}(?:बाहेर|वेगळ)/i;
export function dearText(price: number, ctx: ToolCtx, waits?: { budget: string }, apart = false): Told | undefined {
  const [made, thinks] = [dearIs(price, ctx, waits, apart), belief(price, ctx)];
  if (made && asksWhySo(ctx.heard)) return { ...made, text: `${REASON_ONLY}\n${made.text.replace('Say this first:', 'It was:')}` };
  return made && thinks ? { ...made, text: `${thinks}\n${made.text.replace('Say this first:', 'Then the answer:')}` } : made;
}
function dearIs(price: number, ctx: ToolCtx, waits?: { budget: string }, apart = false): Told | undefined {
  const free = freeOf(ctx);
  if (free === undefined) return undefined;
  const g = goalOf(ctx);
  const [over, pay] = [nextMonth(ctx.l, ctx.now)?.over, nextPay(ctx)];
  const after = 'in the bank after the bills, the budgets and the goals';
  const next = MONTHS[(ctx.now.getMonth() + 1) % 12].replace(/^./, (c) => c.toUpperCase());
  const wait = waits && `It fits the ${waits.budget} budget of ${next}, so waiting costs nothing.`;
  if (free >= price) return {
    text: joined([
      `Say this first: ${apart ? 'yes, and no budget is touched' : "not out of this month's budgets, but the bank can pay it"}. ${rupees(free)} is free ${after}, and ${rupees(free - price)} of that stays.`,
      wait || 'That money is also what is there on a bad day, so it is worth it only for something needed.',
      'Two or three sentences.',
    ]),
    facts: [{ amount: free - price, is: 'stays', of: 'coming' }],
  };
  const missing = Math.round(price - Math.max(0, free));
  const spare = over === undefined ? 0 : Math.floor(over - (g?.monthly ?? 0));
  const months = spare > 0 && free >= 0 ? Math.ceil(missing / spare) : 0;
  const on = months && pay ? longDate(new Date(pay.on.getFullYear(), pay.on.getMonth() + months - 1, pay.on.getDate()), 'en-IN') : undefined;
  const keeps = g?.monthly ? ` ${ctx.l.goal.name} keeps its part.` : '';
  return {
    text: joined([
      free > 0 ? `Say this first: no, not today. ${rupees(price)} is more than the ${rupees(free)} that is free ${after}, so ${rupees(missing)} is missing.` : `Say this first: no, not now. ${free < 0 ? `${rupees(-free)} is missing for what is due before the pay` : 'Nothing is free after what is due'}, so nothing is there for it.`,
      wait || (on && months <= 24 && (months === 1 ? `When it works: on ${on}, when pay comes, if ${rupees(missing)} of it goes there first.${keeps}` : `When it works: in about ${months} months, on ${on}, from what a usual month leaves.${keeps}`)),
      'Three short sentences. An EMI adds interest, so bring it up only if they ask.',
    ]),
    facts: [{ amount: price, is: 'target', of: 'wish' }, ...(['short', 'to_go', 'need', 'suggested'] as const).map((is): Fact => ({ amount: missing, is, of: 'wish' }))],
  };
}

const MOVES = /\b(?:go|do|move|push|shift|delay|postpone|travel|change|karu\w*|karo\w*|kare\w*|kar[ue]n|jau\w*|jaa\w*|jata|jate|rakh\w*)\b|कर(?:ूँ|ूं|ें|ू)|जा(?:ऊँ|ऊं|एं|ऊ)|केल|गेल/i;
/** "And if I do it in March?", about the trip they save for. */
export const asksGoalMonth = (heard: string, last: Last, l: ToolCtx['l'], now: Date): number | undefined => {
  if (!hasGoal(l.goal) || l.goal.paused || words(heard) > 12 || saidPrices(heard).length || !MOVES.test(heard)) return undefined;
  const name = l.goal.name.split(' ')[0].toLowerCase();
  const about = (x: string) => x.toLowerCase().includes(name) || /\b(?:my|the) (?:goal|trip)\b/i.test(x);
  const month = monthIn(heard);
  return month !== undefined && month !== new Date(goalState(l, now).by ?? now).getMonth() && (about(heard) || (!!last && about(last.heard) && !toOf(heard))) ? month : undefined;
};
export function goalMonthText(month: number, ctx: ToolCtx): Told | undefined {
  const g = goalOf(ctx);
  if (!g?.by) return undefined;
  const { now, l } = ctx;
  const day = new Date(g.by).getDate();
  const year = now.getFullYear() + (month < now.getMonth() ? 1 : 0);
  const by = new Date(year, month, Math.min(day, new Date(year, month + 1, 0).getDate()));
  if (+by <= +now) return undefined;
  const then = goalState({ ...l, goal: { ...l.goal, planDays: Math.round((+by - +new Date(`${l.goal.startedOn.slice(0, 10)}T00:00:00`)) / 86_400_000) } }, now);
  const [was, each] = [Math.round(g.monthly), Math.round(then.monthly)];
  const over = nextMonth(l, now)?.over;
  const free = freeOf(ctx);
  const later = +by > +new Date(g.by);
  return {
    text: joined([
      `Say this first: ${over === undefined || over >= each ? 'yes, it works' : 'it gets tight'}. By ${longDate(by, 'en-IN')} it takes ${rupees(each)} a month instead of ${rupees(was)}, for the ${rupees(Math.round(g.left))} still to save${over === undefined ? '' : over >= each ? `, and a usual month leaves ${rupees(Math.round(over))}` : `, and a usual month leaves only ${rupees(Math.round(over))}`}.`,
      free !== undefined && free >= g.left && !later && `What makes it easy: ${rupees(free)} is free now, and that covers it.`,
      'Nothing is changed yet: the day is changed on the Goals page. Two or three sentences.',
    ]),
    facts: (['monthly', 'suggested', 'to_go', 'need'] as const).map((is): Fact => ({ amount: each, is, of: 'after' })).concat([{ amount: each, is: 'monthly' }]),
  };
}

const NO_APPS = /\b(?:delet\w*|uninstall\w*|remov\w*|get rid of)\b.*\bapps?\b|\bapps? (?:ko )?(?:hata\w*|delete|uninstall|nikaa?l\w*)\b|ऐप.*(?:हटा|डिलीट|काढ)/i;
/** "What if I just delete the apps?" is a month without any order, and not one order fewer. */
export const asksNoApps = (heard: string) => NO_APPS.test(heard) && !/\b(?:account|data|spendiq|history)\b/i.test(heard) && words(heard) <= 14;
export function noAppsText(ctx: ToolCtx): Told | undefined {
  const all = usualOrders(ctx);
  if (!all) return undefined;
  return {
    text: joined([
      `Say this first: it would keep up to about ${rupees(all)} a month, which is what the delivery apps take in a usual month.`,
      'A part of that comes back, because cooking or eating out costs something too.',
      'The step: do it for one week first, with two quick dinners planned for it. Three sentences and no other amount.',
    ]),
    facts: (['keeps', 'usual', 'monthly', 'suggested'] as const).map((is): Fact => ({ amount: all, is, of: 'apps' })),
  };
}

const WAITS = /\b(?:what if|if) i (?:just )?wait\b|\bshould i wait\b|\bwhen (?:can|could|will) i (?:buy|get|take|afford) (?:it|that|one)\b|\bthen when\b|\bagar (?:ruk\w*|wait kar\w*)\b|\b(?:ruk jau\w*|wait kar(?:u|oon|lu)\w*)\b|\bkab (?:le|kharid) (?:sakt[ai]|paunga|paungi)\b|अगर (?:रुक|इंतज़ार|इंतजार)|कब (?:ले|ख़?रीद) (?:सक|पा)/i;
const BUYING = /\b(?:buy|get|afford|purchase|order|leni|lena|lu|loon|kharid\w*|khareed\w*)\b|ख़?रीद|लेना|लेनी/i;
/** "Ok, what if I wait?", a turn or two after what they thought of buying. */
export const asksWait = (heard: string, turns: { heard: string }[]): number | undefined => {
  if (!WAITS.test(heard) || saidPrices(heard).length || words(heard) > 10) return undefined;
  const bought = turns.slice(-3).reverse().find((t) => BUYING.test(t.heard) && saidPrices(t.heard).filter((n) => n >= 500).length === 1);
  return bought && saidPrices(bought.heard).find((n) => n >= 500);
};
/** The day a purchase works, and what waiting is worth. */
export function waitText(price: number, ctx: ToolCtx): Told | undefined {
  const free = freeOf(ctx);
  const [spare, pay] = [spareOf(ctx), nextPay(ctx)];
  if (free === undefined || spare === undefined || !pay) return undefined;
  const missing = Math.round(price - free);
  if (missing <= 0) return { text: joined([`Say this first: waiting is fine, and nothing forces it. ${rupees(free)} is free now, so ${rupees(price)} can be paid on any day.`, 'What waiting is good for: seeing in a week whether they still want it, and keeping the reserve until then. Two sentences.']), facts: [] };
  if (spare <= 0) return { text: joined([`Say this first: waiting alone doesn't make it possible, because a usual month leaves nothing for it.`, 'What would: one habit less, or a smaller one. Two sentences.']), facts: [] };
  const months = Math.ceil(missing / spare);
  const on = longDate(new Date(pay.on.getFullYear(), pay.on.getMonth() + months - 1, pay.on.getDate()), 'en-IN');
  return {
    text: joined([
      `Say this first: waiting works, ${months === 1 ? `and not for long: on ${on}, when pay comes, if ${rupees(missing)} of it goes there first` : `it takes about ${months} months, until ${on}, from what a usual month leaves`}.`,
      `Why it is better than an EMI: no interest and no new monthly payment${goalOf(ctx) ? `, and ${ctx.l.goal.name} keeps its part` : ''}.`,
      'Two or three sentences and no other amount.',
    ]),
    facts: (['short', 'to_go', 'need', 'suggested'] as const).map((is): Fact => ({ amount: missing, is, of: 'wish' })),
  };
}

/** "Pay my card bill": he can't, and what it is and by when is what helps them do it. */
export function payBillText(ctx: ToolCtx): Told {
  const bill = /\bcard\b|कार्ड/i.test(ctx.heard) ? moneyNow({ ...ctx.l, told: ctx.l.told ?? [] }, ctx.now, ctx.l.choices).accounts.cards.flatMap((k) => (k.bill && k.bill.left > 0 ? [k.bill] : []))[0] : undefined;
  return {
    text: joined([
      'Say this first: you can\'t pay anything, so nothing was paid. They do it in their own bank, card or UPI app.',
      bill && `What to pay there: the whole bill of ${rupees(bill.left)}, by ${longDate(new Date(`${bill.due}T00:00:00`), 'en-IN')}, so that no interest is added.`,
      `Offer one thing you can do: a reminder ${bill ? 'before that day' : 'on the day it is due'}. Two short sentences.`,
    ]),
    facts: [],
  };
}
