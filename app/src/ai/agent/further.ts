import { nextMonth } from '../../brain/nextMonth.ts';
import { longDate, rupees } from '../../core/format.ts';
import { goalForStore } from '../../core/aboutNotice.ts';
import { goalState } from '../../core/goal.ts';
import { categoryState, dayKey, goalsOf, hasGoal, NO_GOAL } from '../../core/money.ts';
import { moneyNow } from '../../core/moneyNow.ts';
import { monthsOf } from '../../core/months.ts';
import { brandIn } from '../../core/where.ts';
import { guessCategory, saidPrices } from '../../services/parse.ts';
import { monthSoFar } from './aware.ts';
import { payeeOf, type ToolCtx } from './context.ts';
import { paymentFacts } from './evidence.ts';
import { RETIRES, TEACHES_ME, WORTH } from './extra.ts';
import { joined, nextPay, partOf } from './facts.ts';
import { RULE } from './insight.ts';
import type { Fact } from './meaning.ts';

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
const ENOUGH = /\b(?:enough|sufficient|ok(?:ay)?|kaafi|kafi|bas hai|theek)\b|काफ़?ी|पुरे/i;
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
      `Say this first: ${rupees(amount)} ${there >= amount ? 'can be there' : 'won\'t quite be there'} by ${name}. That is ${rupees(each!)} on each of ${by}. A usual month leaves ${rupees(over)}${g ? `, and ${ctx.l.goal.name} takes a part of it until it is done. After that, about ${rupees(there)} can come together in all` : `, so about ${rupees(there)} can come together in all`}.`,
      'Whether it is enough depends on the days, the flights and the hotel, and you don\'t know those prices. The flight is usually the largest part and cheaper when booked early, so it is the first price to check.',
      `End with: say "new goal ${to ?? 'trip'}, ${rupees(amount)} by ${name}" and I'll set it up. Three or four sentences.`,
    ]) : joined([
      `Say this first: the price depends on the days, the flights and the hotel, so you don't guess one. What they can have for it by ${name} is about ${rupees(there)}${g ? `, with ${ctx.l.goal.name} already finished out of the rest` : ''}: a usual month leaves ${rupees(over)}, over ${by}.`,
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

const NEW_GOAL = /^\s*(?:(?:ok(?:ay)?|and|please|can you|could you|hey|chanakya)[\s,]+)*(?:(?:new|another|second)|(?:add|create|make|start|set(?: up)?|open)(?: me)?(?: (?:a|an|another|new|my|one more))*|(?:ek )?naya) (?:savings? )?(?:goal|target|lakshya)\b[\s:,-]*(?:(?:for|of|called|named|to)\b\s*)?(?:(?:a|an|the|my|buy|go to)\s+)*(.*)$/i;
/** "New goal Thailand, 60,000 by June": a name, an amount and, if they give one, the month. */
export function newGoalIn(heard: string, now: Date): { item: string; amount: number; on?: string } | undefined {
  const rest = NEW_GOAL.exec(heard)?.[1];
  const all = saidPrices(heard).filter((n) => n >= 500);
  if (!rest || all.length !== 1) return undefined;
  // "Of 50,000 for a bike by March" and "Thailand, 60,000 by June" both leave the name.
  const item = rest.replace(/(?:₹|\brs\.? ?)?\d[\d,.]*\s*(?:k|lakhs?|lacs?|thousand|rupees|rs)?\b/gi, ' ').replace(/^[\s,:-]*(?:(?:of|for|to|buy|save|worth|a|an|the|my)\s+)*/i, '').split(/\s*(?:[,;:.]|\b(?:for|of|by|in|worth|till|before|with|at)\b)/i)[0].trim();
  const month = monthIn(heard);
  if (!/^[\p{L}\p{M}][\p{L}\p{M}' -]{1,28}$/u.test(item) || new RegExp(`^(?:${MONTHS.join('|')})$`, 'i').test(item)) return undefined;
  const by = month === undefined ? undefined : new Date(now.getFullYear() + (month <= now.getMonth() ? 1 : 0), month, 1);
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
