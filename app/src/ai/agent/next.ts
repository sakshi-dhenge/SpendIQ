import { repeatIs } from '../../brain/nextMonth.ts';
import { shortDate, rupees } from '../../core/format.ts';
import { goalState } from '../../core/goal.ts';
import { hasGoal } from '../../core/money.ts';
import { moneyNow } from '../../core/moneyNow.ts';
import { monthlyTotal, running } from '../../core/repeats.ts';
import { reachedOn, withMore } from '../../core/whatIf.ts';
import { saidPrices } from '../../services/parse.ts';
import { comingFacts } from './coming.ts';
import type { ToolCtx } from './context.ts';
import { changesOf, day, joined, listed, nextPay, partOf, payee, stricterPlan } from './facts.ts';
import type { Fact } from './meaning.ts';

/** What nearly everybody asks next: a goal sooner, a plan that asks for more, whether a target is real, where to begin with it, and what to change first. */

type Told = { text: string; facts: Fact[] };
type Last = { heard: string; say: string } | undefined;
const EN = 'en-IN';
const words = (x: string) => x.trim().split(/\s+/).length;
const freeOf = ({ l, now }: ToolCtx) => moneyNow({ ...l, told: l.told ?? [] }, now, l.choices).free?.free;
/** The changes by what they keep, the most first. */
const byKeeps = (ctx: ToolCtx, most = 4) => changesOf(ctx, undefined, most).filter((x) => x.keeps).sort((a, b) => b.keeps - a.keeps);
const dateOf = (d: Date, now: Date) => `${shortDate(d, EN)}${d.getFullYear() === now.getFullYear() ? '' : ` ${d.getFullYear()}`}`;

export const FASTER = /\b(?:faster|sooner|quicker|quickly|speed up|earlier)\b|\bjaldi\b|\blavkar\b|जल्दी|लवकर/i;
/** "How can I reach Goa faster?" */
export function fasterText(ctx: ToolCtx): Told | undefined {
  const { l, now } = ctx;
  if (!hasGoal(l.goal) || l.goal.paused) return undefined;
  const g = goalState(l, now);
  if (g.checked !== 'now' || g.left <= 0 || !g.arrivesOn) return undefined;
  const free = Math.floor(freeOf(ctx) ?? 0);
  const name = l.goal.name;
  const [first, second] = byKeeps(ctx);
  const on = (more: number) => { const at = reachedOn(g.left, withMore(g.perDay, more), now); const sooner = at ? Math.round((+g.arrivesOn! - +at) / 86_400_000) : 0; return at && sooner > 0 ? `${dateOf(at, now)}, ${sooner} days sooner` : undefined; };
  const one = first && on(first.keeps);
  const both = first && second && on(first.keeps + second.keeps);
  if (free < g.left && !one) return undefined;
  const once = free > 0 && free < g.left ? reachedOn(g.left - free, g.perDay, now) : undefined;
  return {
    text: joined([
      `They ask how to reach ${name} sooner. As planned it is reached on ${dateOf(g.arrivesOn, now)}, and ${rupees(g.left)} is still to save.`,
      free >= g.left ? `Say this first: it can be finished today. ${rupees(free)} is free in the bank, and ${rupees(g.left)} of it is all that is missing. ${rupees(free - g.left)} of the free money stays then, so the reserve would have to wait.`
        : once && `Say this first: put in what is free now. ${rupees(free)} goes in once, and it is reached on ${dateOf(once, now)}.`,
      one && `${free >= g.left ? 'Without touching that' : 'Every month'}: ${first.text}. That much more each month reaches it on ${one}.`,
      both && `With ${second!.what.toLowerCase()} as well, ${rupees(second!.keeps)} a month more, on ${both}.`,
      'Two or three sentences: the quickest way, and one change of a habit.',
    ]),
    facts: [...(free > g.left ? [{ amount: free - g.left, is: 'stays', of: 'coming' } as Fact, { amount: free - g.left, is: 'free', of: 'coming' } as Fact] : []), ...(second ? [{ amount: second.keeps, is: 'keeps', of: `habit:${second.kind}` } as Fact] : [])],
  };
}

const PLANNED = /\bplans?\b|\bplann\w*|प्लान|प्लॅन|योजना|नियोजन/i;
const STRICTER = /\b(?:strict\w*|tight\w*|tough\w*|harder|sakht|kadak|aggressive)\b|\b(?:save|keep|cut) (?:even )?more\b|\b(?:aur|zyada|jyada|jast) (?:bach\w*|vachav\w*|kam|tight)\b|सख़?्त|कड़ा|कडक|और (?:बचा|कम)|(?:आणखी|जास्त) (?:बचत|कमी|वाचव)/i;
/** "Make it stricter", after a plan. */
export const asksStricter = (heard: string, last: Last) => !!last && PLANNED.test(last.heard) && STRICTER.test(heard) && words(heard) <= 8 && !saidPrices(heard).length;
export function stricterText(ctx: ToolCtx): Told | undefined {
  const made = stricterPlan(ctx);
  if (!made) return undefined;
  const { first, plan, cuts } = made;
  return {
    text: joined([
      `They want the plan stricter. Say this first: ${rupees(plan.stays)} stays in the month then, instead of ${rupees(first)}, so ${rupees(plan.stays - first)} more.`,
      `The budgets for it: ${plan.budgets.map((b) => `${partOf(b.id, ctx)} ${rupees(b.limit)}${b.was === b.limit ? '' : `, down from ${rupees(b.was)}`}`).join('; ')}.`,
      `What it asks for: half as many of these, ${listed(cuts.map((x) => x.what.toLowerCase()))}.`,
      `They set it by saying, for example, "Set ${partOf(plan.budgets.find((b) => b.was !== b.limit)!.id, ctx)} to ${rupees(plan.budgets.find((b) => b.was !== b.limit)!.limit)}". Say honestly that a plan this tight often breaks in the second week, and that the first one is the safer one to begin with.`,
      'Three or four short sentences.',
    ]),
    facts: [{ amount: plan.stays, is: 'stays', of: 'coming' }, { amount: first, is: 'stays', of: 'coming' }, { amount: plan.stays - first, is: 'keeps', of: 'ways' }, { amount: plan.stays - first, is: 'diff' }, ...plan.budgets.flatMap((b): Fact[] => [{ amount: b.limit, is: 'limit', of: b.id }, { amount: b.limit, is: 'suggested', of: b.id }, { amount: b.was, is: 'suggested', of: b.id }])],
  };
}

const REAL = /\b(?:realistic|possible|doable|achievable|feasible|practical|too (?:much|ambitious|high))\b|\bcan i (?:really |actually )?(?:do|manage|make) (?:it|that|this)\b|\b(?:ho|kar) (?:paa?(?:u|un|oon|yega|yegi)|payega|jayega|jaega|sak\w*)(?: (?:hai|hoon|hu|hun))?(?: kya)?\s*\??\s*$|\bmumkin\b|मुमकिन|संभव|शक्य|हो (?:पाएगा|पायेगा|जाएगा|सकता)/i;
/** "Is that realistic?", after an amount with a day. */
export const asksIfReal = (heard: string, ctx: Pick<ToolCtx, 'talk'>) => !!ctx.talk?.coming?.by && REAL.test(heard) && !/\bboth\b|\bdono\b|\bdonhi\b|दोनों|दोन्ही/i.test(heard) && words(heard) <= 7 && !saidPrices(heard).length;
const BEGINS = /^\s*(?:(?:ok(?:ay)?|so|and|then|toh?|acha|accha)[\s,]+)*(?:how (?:do|should|can|would) i (?:start|begin|do (?:it|that|this)|get there|save (?:it|that))|where (?:do|should) i (?:start|begin)|(?:shuru )?kais[ae] (?:shuru )?kar(?:u|un|oon|na)\w*|kaise shuru\b.*|kahan? se shuru\b.*)\s*[?.!]*\s*$|^\s*(?:तो )?(?:कैसे (?:शुरू|करूँ|करूं)|कहाँ से शुरू|कसं (?:सुरू|करू)|कुठून सुरू)\S*.{0,12}$/i;
export const asksToBegin = (heard: string, ctx: Pick<ToolCtx, 'talk'>) => !!ctx.talk?.coming?.by && BEGINS.test(heard);
/** Whether the amount they named can be there by its day, or the first step to it. */
export function targetNext(ctx: ToolCtx, is: 'real' | 'begin'): Told | undefined {
  const { coming } = ctx.talk;
  const ahead = comingFacts(ctx);
  const each = ahead?.facts.find((f) => f.is === 'monthly' && f.of === 'coming')?.amount;
  const pay = nextPay(ctx);
  if (!coming || !ahead || !each || !pay) return undefined;
  const short = ahead.facts.find((f) => f.of === 'coming short')?.amount;
  const free = Math.floor(freeOf(ctx) ?? 0);
  const [top] = byKeeps(ctx);
  return {
    text: is === 'real' ? joined([
      `They ask whether ${rupees(coming.price)} by then is realistic. Say this first: ${short ? 'not as things are' : `yes, if ${rupees(each)} leaves on every payday, before anything is spent`}.`,
      ahead.text,
      short ? top && `What would help the most: ${top.text}.` : 'What could spoil it: one expensive month, or doing it at the end of the month out of what is left. So the first payday decides.',
      'Two or three sentences, and only the amounts that carry the answer.',
    ]) : joined([
      `They ask how to begin with ${rupees(coming.price)}. Say this first: on ${day(pay.on)}, when the pay comes, move ${rupees(each)} away before anything else is spent, by a standing order, so that it happens by itself every month. That is for this alone${hasGoal(ctx.l.goal) && !ctx.l.goal.paused ? `, beside what ${ctx.l.goal.name} takes` : ''}.`,
      free >= 1000 && `They can begin today as well: ${rupees(free)} is free in the bank, and a part of it put into this same target now makes every later month easier.`,
      top && `What makes it easy to keep up: ${top.text}.`,
      'Two or three sentences. One first step.',
    ]),
    facts: [...ahead.facts, { amount: each, is: 'suggested', of: 'coming' }],
  };
}

export const FIRST_CHANGE = /\bwhat (?:should|do|can|must) i (?:change|fix|improve|cut|reduce) (?:first|now|right now)?\s*[?.]*\s*$|\b(?:first|one|main|biggest) thing (?:i should |to )(?:change|fix|cut|improve)\b|\b(?:sabse )?pehle kya (?:badl\w*|sudhar\w*|theek)\b|\bkya (?:badl(?:u|un|oon|na))\b|पहले क्या (?:बदल|सुधार|ठीक)|क्या बदल(?:ूँ|ूं|ना)|आधी काय बदल|काय बदलू/i;
/** "What should I change first?" */
export function firstChangeText(ctx: ToolCtx): Told | undefined {
  const [top] = byKeeps(ctx);
  if (!top) return undefined;
  const g = hasGoal(ctx.l.goal) && !ctx.l.goal.paused ? goalState(ctx.l, ctx.now) : undefined;
  const at = g?.checked === 'now' && g.left > 0 && g.arrivesOn ? reachedOn(g.left, withMore(g.perDay, top.keeps), ctx.now) : undefined;
  const sooner = at ? Math.round((+g!.arrivesOn! - +at) / 86_400_000) : 0;
  return {
    text: joined([
      `They ask what to change first. One thing only, said first: ${top.text}.`,
      'Why this one: of all their habits it keeps the most every month, and nothing they need is lost.',
      at && sooner > 0 && `What it does: ${ctx.l.goal.name} is reached on ${dateOf(at, ctx.now)}, ${sooner} days sooner.`,
      'Two or three warm sentences. "A week" and "a month" belong to the change, so say both.',
    ]),
    facts: [],
  };
}

/** Which of the subscriptions to stop: one to look at first, by its size, and the one that renews next. */
export function whichPlanText(ctx: ToolCtx): Told | undefined {
  const { l, now } = ctx;
  const plans = running(l.spends, now, l.choices).filter((u) => repeatIs(u, l) === 'plan');
  if (!plans.length) return undefined;
  const [big] = [...plans].sort((a, b) => monthlyTotal([b]) - monthlyTotal([a]));
  const [soon] = [...plans].sort((a, b) => +a.on - +b.on);
  const all = Math.round(monthlyTotal(plans));
  const year = Math.round(monthlyTotal([big]) * 12);
  const others = plans.filter((x) => x !== big && x !== soon);
  return {
    text: joined([
      `They ask which subscription to stop. Say this first, with its condition: the ones they hardly used this month, because only they know which. If ${payee(big, ctx)} is one of them, it keeps the most: ${rupees(big.amount)} a month, ${rupees(year)} a year. It renews on ${day(big.on)}.`,
      soon !== big && `The one to decide first is ${payee(soon, ctx)}, ${rupees(soon.amount)}, because it renews ${soon.inDays <= 1 ? `${soon.inDays < 1 ? 'today' : 'tomorrow'}, ` : ''}on ${day(soon.on)}.`,
      others.length > 0 && `The others are small: ${listed(others.map((u) => `${payee(u, ctx)} ${rupees(u.amount)}`))}.`,
      plans.length > 1 && `Subscriptions, ${plans.length} of them: ${rupees(all)} a month together.`,
      'Whether they use one, only they know, and any of them can be started again. The card lists them, so two or three sentences and no list.',
    ]),
    facts: [],
  };
}

const WEEKLY = /\bweek\w*\b|\bhaf?te?\w*\b|\bhafta\b|\baathavd\w*|हफ|सप्ताह|आठवड/i;
const ONE_LESS: [RegExp, (m: string) => string][] = [
  [/\bone (?:fewer|less) (?:(?:food|delivery|swiggy|zomato) )?(?:order|delivery|meal(?: out)?)\b(?! a )|\bone (?:(?:food|delivery|swiggy|zomato) )?(?:order|meal(?: out)?) (?:fewer|less)\b(?! a )|\b(?:cut|skip|drop) (?:just |only )?one (?:(?:food|delivery|swiggy|zomato) )?(?:order|meal(?: out)?)\b(?! a )/i, (m) => `${m} a week`],
  [/(?<!mahine mein |mahine me )\bek (?:(?:khane|food|delivery|swiggy|zomato|bahar)(?: (?:ka|ki))? )?(?:order|baar|meal) (?:bhi )?kam\b/i, (m) => (/^E/.test(m) ? `Hafte mein e${m.slice(1)}` : `hafte mein ${m}`)],
  [/(?<!महीने में |महीन्यात |महिन्यात )एक (?:खाने का |डिलीवरी |बाहर का )?(?:ऑर्डर|बार) (?:भी )?कम(?!ी)/, (m) => `हफ़्ते में ${m}`],
  [/(?<!महिन्यात )एक (?:जेवणाची |डिलिव्हरी )?(?:ऑर्डर|वेळ|वेळा) कमी/, (m) => `आठवड्यात ${m}`],
];
/** What one fewer in every week keeps in a month. */
export const weeklyOf = (ctx: ToolCtx) => changesOf(ctx).filter((x) => x.keeps && /\ba week\b/.test(x.text)).map((x) => rupees(x.keeps));
/** "One fewer order keeps ₹1,040 a month" is one in every week, so the week is said with it. */
export function withWeek(say: string, of: () => string[]): string {
  if (!say.includes('₹') || WEEKLY.test(say) || !ONE_LESS.some(([at]) => at.test(say))) return say;
  const weekly = of();
  return say.split(/(?<=[.!?।])(?=\s)|(?=\n)/).map((x, i, all) => {
    if (!weekly.some((n) => x.includes(n) || (all[i + 1]?.includes(n) && !/₹/.test(x)))) return x;
    const one = ONE_LESS.find(([at]) => at.test(x));
    return one ? x.replace(one[0], one[1]) : x;
  }).join('');
}
