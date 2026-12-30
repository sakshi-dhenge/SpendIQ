import { nextMonth } from '../../brain/nextMonth.ts';
import { longDate, rupees } from '../../core/format.ts';
import { goalState } from '../../core/goal.ts';
import { categoryState, hasGoal } from '../../core/money.ts';
import { moneyNow } from '../../core/moneyNow.ts';
import { monthsOf } from '../../core/months.ts';
import { brandIn } from '../../core/where.ts';
import { guessCategory, saidPrices } from '../../services/parse.ts';
import { monthSoFar } from './aware.ts';
import { payeeOf, type ToolCtx } from './context.ts';
import { paymentFacts } from './evidence.ts';
import { RETIRES, TEACHES_ME, WORTH } from './extra.ts';
import { joined, nextPay, partOf } from './facts.ts';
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
      `Say this first: you can't see that. ${each ? `Their messages show only the ${rupees(each)} a month that goes in, and not what it has grown to` : 'Their messages don\'t show what a fund is worth'}. The fund's own app or statement does.`,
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
  const most = all.slice(0, 3).map((x) => `${x.name} ${rupees(Math.round(x.amount))}`).join(', ');
  return {
    text: how === 'day' ? joined([`Say this first: ${date(top.on)}, with ${rupees(Math.round(top.sum))} in ${top.all.length} payment${top.all.length === 1 ? '' : 's'}. That is this month so far.`, `The largest: ${most}.`, second && `Next comes ${date(second.on)} with ${rupees(Math.round(second.sum))}.`, 'Two sentences.'])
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
export function tripText({ month, amount, to }: Trip, ctx: ToolCtx): Told | undefined {
  const { now } = ctx;
  const n = nextMonth(ctx.l, now);
  const pay = nextPay(ctx);
  if (n?.over === undefined || !pay) return undefined;
  const start = new Date(now.getFullYear() + (month <= now.getMonth() ? 1 : 0), month, 1);
  const paydays = (start.getFullYear() - pay.on.getFullYear()) * 12 + start.getMonth() - pay.on.getMonth();
  const name = `${MONTHS[month][0].toUpperCase()}${MONTHS[month].slice(1)}`;
  if (paydays < 1) return undefined;
  const g = goalOf(ctx);
  const over = Math.round(n.over);
  const there = down(over * paydays - (g?.left ?? 0));
  const each = amount && Math.ceil(amount / paydays / 100) * 100;
  const facts: Fact[] = [...(there > 0 ? (['stays', 'suggested', 'saved', 'free'] as const).map((is): Fact => ({ amount: there, is, of: 'trip' })) : []), ...(each ? (['suggested', 'monthly', 'need', 'to_go'] as const).map((is): Fact => ({ amount: each, is, of: 'trip' })) : []), ...(amount ? [{ amount, is: 'target', of: 'trip' } as Fact] : [])];
  if (over <= 0 || there <= 0) return { text: `Say this first, kindly: a usual month leaves nothing for a trip yet${g ? `, once ${ctx.l.goal.name} has had its part` : ''}, so room in the month comes first. What the trip costs isn't known either.\nTwo sentences.`, facts };
  const by = `the ${paydays} payday${paydays === 1 ? '' : 's'} before ${name}`;
  return {
    text: amount ? joined([
      `Say this first: ${rupees(amount)} ${there >= amount ? 'can be there' : 'won\'t quite be there'} by ${name}. That is ${rupees(each!)} on each of ${by}. A usual month leaves ${rupees(over)}${g ? `, and ${ctx.l.goal.name} takes a part of it until it is done. After that, about ${rupees(there)} can come together in all` : `, so about ${rupees(there)} can come together in all`}.`,
      'Whether it is enough depends on the days, the flights and the hotel, and you don\'t know those prices. The flight is usually the largest part and cheaper when booked early, so it is the first price to check.',
      `End with: say "new goal ${to ?? 'trip'}, ${rupees(amount)} by ${name}" and I'll set it up. Three or four sentences.`,
    ]) : joined([
      `Say this first: what the trip costs depends on the days, the flights and the hotel, and you don't guess a price. What they can have by then is known: about ${rupees(there)}. A usual month leaves ${rupees(over)}, over ${by}${g ? `, less the ${rupees(g.left)} ${ctx.l.goal.name} still needs` : ''}.`,
      'Then ask one thing: how many days, or which amount they have in mind. Then you make the plan.',
      'Three sentences.',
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
