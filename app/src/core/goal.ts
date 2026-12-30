import { nextMonth } from '../brain/nextMonth.ts';
import { accountsNow, type Free } from './accounts.ts';
import { byDay, categoryState, countsAsSpent, dayKey, goalBy, goalId, goalsOf, hasGoal, inMonth, monthlyPlan, walletOf, type Wallet } from './money.ts';
import { isFresh, moneyNow, placesOf, rentUnseen, type Held } from './moneyNow.ts';
import { placeFor } from './merchants.ts';
import { nthPayday, paydays, paydaysTo, usualPay } from './pay.ts';
import { monthlyTotal, running, type Choices } from './repeats.ts';
import type { Goal, Profile, Spend, Told } from './types.ts';

/**
 * A goal is money that is really in the bank. Its virtual wallet holds what they put in it, on payday, from free money or after a skip,
 * and never by itself. Nothing moves between accounts. The bank's own number says how much of it is there today. Every page, tool and
 * notification asks `goalState`, so all of them say the same.
 */

const DAY = 86_400_000;
const midnight = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const NOBODY_TOLD: Told[] = [];
const down = (n: number, step: number) => Math.max(0, Math.floor(n / step) * step);

export type GoalLedger = Omit<Held, 'told' | 'profile'> & {
  told?: Told[]; choices?: Choices; payday?: number | 'last'; profile?: Partial<Profile>;
  /** What they already said no to, by its id. */
  said?: Record<string, string>;
};

/** How the wallet was checked: with today's money, with a balance too old to say, not at all, or only with a part, because money went to an account of theirs we can't see. */
export type Checked = 'now' | 'old' | 'none' | 'part';
/** Why some of it isn't there: what is owed on the cards, what they always keep, or the one thing this month that wasn't meant to happen and is large enough to explain it, a budget that ran over or one payment outside the budgets. */
export type Took = { card: number } | { cushion: number } | { budget: string; amount: number } | { spend: Spend; amount: number };

export type GoalState = {
  /** Paid for the goal and still in the wallet. Never more than there is. */
  saved: number;
  paid: number;
  /** In the virtual wallet today. */
  wallet: number;
  /** What they put in it. Above `wallet` while other things took from it, and it fills again by itself. */
  promised: number;
  short: number;
  took?: Took;
  left: number;
  fraction: number;
  checked: Checked;
  /** When the bank last said its number. */
  told?: string;
  /** With `part`: what went to the account we can't see. */
  away?: number;
  from: Wallet['from'];
  beside: number;
  lots: Wallet['lots'];
  payments: Spend[];
  /** The day they chose. */
  by: Date;
  /** What each month still needs for that day. */
  monthly: number;
  /** What a month can really put in: `monthly` while it fits, else what a usual month leaves. */
  each: number;
  /** With a pay that is here and not answered yet: what of it can go in today. The rest is for the pays to come. */
  now?: number;
  /** What a usual month leaves of their pay for this goal, after the ones that are needed sooner. Not known before a whole month and a pay were seen. */
  leaves?: number;
  /** What those others ask of a month. */
  sooner?: number;
  /** What a regular payment of theirs, such as a SIP, brings it every month without a hand. `monthly` and `each` come on top. */
  fed?: number;
  /** False when that day asks more than a usual month leaves. */
  fits: boolean;
  /** The day it is reached: theirs while it fits, else the first one that does. None when a usual month leaves nothing. */
  arrivesOn?: Date;
  daysLeft: number;
  /** What `arrivesOn` comes to in a day, to work out what more or less a month would do. */
  perDay: number;
  /** With a day that doesn't fit: an amount that does, by the day they chose. */
  smaller?: number;
};

/** A quick look at another day, by their own rows alone. The bank's number of that day isn't kept. */
export const goalAsOf = (goal: Goal, spends: Spend[], day: Date) => { const w = walletOf(goal, spends, day); return { ...w, saved: w.paid + w.promised, fraction: hasGoal(goal) ? (w.paid + w.promised) / goal.target : 0 }; };

/** Money they sent to an account of theirs that has told us nothing since. It isn't spent, and we can't see it either. */
function awayIn(l: GoalLedger, now: Date): number {
  const told = l.told ?? NOBODY_TOLD;
  const from = +now - 60 * DAY;
  return told.filter((o) => o.kind === 'own' && Date.parse(o.at) >= from && Date.parse(o.at) <= +now &&
    !told.some((r) => r.account !== o.account && Date.parse(r.at) > Date.parse(o.at) - 2 * DAY && (r.kind === 'balance' || ((r.kind === 'came' || r.kind === 'in') && r.amount === o.amount)))).reduce((n, o) => n + o.amount, 0);
}

/** What a usual month leaves of their pay: after regular payments, rent and what they usually spend. */
export function monthLeaves(l: GoalLedger, now: Date): number | undefined {
  const pay = usualPay(l.told ?? NOBODY_TOLD, l.profile?.monthlyPay ?? 0, now);
  const n = pay ? nextMonth({ spends: l.spends, choices: l.choices, categories: l.categories, profile: { ...l.profile, monthlyPay: pay } }, now) : undefined;
  if (n?.over === undefined) return undefined;
  return n.over - rentUnseen(l, now);
}

/** What can go in the wallet today without taking from anything else: what is free, in round tens. 0 when the bank's number is unknown or old. */
export function canAdd(l: GoalLedger, now: Date): number {
  const { accounts: a, free } = moneyNow({ ...l, told: l.told ?? NOBODY_TOLD }, now, l.choices);
  return !free || a.banks.some((b) => !isFresh(b, now)) ? 0 : down(free.free, 10);
}

/** How much of what they always want to keep the bank has room for today. Not known without a balance of these days. */
export function cushionHas(l: GoalLedger, now: Date): number | undefined {
  const { accounts: a, free } = moneyNow({ ...l, told: l.told ?? NOBODY_TOLD }, now, l.choices);
  return !free || a.banks.some((b) => !isFresh(b, now)) ? undefined : placesOf(free).cushion;
}

/** Days after pay comes in which it is worth asking. */
const ASK_DAYS = 5;
export type PayOffer = { id: string; pay: number; amount: number; at: string };
/** Their pay came and nothing of it is in the wallet yet: what this month needs, and never more than is free. */
export function payOffer(l: GoalLedger, now: Date, g = goalState(l, now)): PayOffer | undefined {
  if (!hasGoal(l.goal) || l.goal.paused || !g.left || g.checked !== 'now') return undefined;
  const p = waitingPay(l, now);
  if (!p) return undefined;
  const amount = Math.min(g.left, g.each, canAdd(l, now));
  return amount >= Math.min(g.left, 100) ? { ...p, amount } : undefined;
}
/** The pay of the last days, until they answered. */
function waitingPay(l: GoalLedger, now: Date): Omit<PayOffer, 'amount'> | undefined {
  const last = paydays(l.told ?? NOBODY_TOLD, now).at(-1);
  if (!last || (+midnight(now) - +midnight(new Date(last.at))) / DAY > ASK_DAYS || last.at.slice(0, 10) < l.goal.startedOn) return undefined;
  const id = `pay-${last.at.slice(0, 10)}`;
  // A second pay in the same weeks, such as another job's, doesn't ask again.
  const done = l.said?.[id] || l.goal.wallet?.some((r) => r.by === 'pay' && Date.parse(r.at) > Date.parse(last.at) - 20 * DAY);
  return done ? undefined : { id, pay: last.amount, at: last.at };
}

/** The payday on which `left` is there, when `has` goes in today and so much is put aside on each. */
export const reachedWith = (l: GoalLedger, left: number, each: number, now: Date, has = 0): Date => nthPayday(Math.max(1, Math.ceil((left - has) / each)), l, now);

const TRIP = /trip|travel|tour|holiday|vacation|honeymoon|goa|manali|bali|flight|yatra|यात्रा|ट्रिप|सफर|सहल|छुट्ट|सुट्ट/i;
/** Days after a payment in which they still know what it was for. */
const REMEMBERED = 3;
const LEAST_ASKED = 500;
const wordsIn = (s: string) => s.toLowerCase().split(/[^\p{L}\p{M}\p{N}]+/u).filter((w) => w.length > 3 && !/^(?:trip|money|fund|save|saving|savings|goal|from|with|this|that|pay|payment|store|shop|india|online)$/.test(w));
/**
 * A payment of the last days that may have been for the goal: it has a word of the goal in it, it is travel and the goal is a trip, or
 * it is a large part of what the goal costs, at a shop. Asked once, so a wrong guess costs one tap.
 */
export function maybeForGoal(l: GoalLedger, now: Date): Spend | undefined {
  const { goal } = l;
  if (!hasGoal(goal) || goal.paused) return undefined;
  const w = walletOf(goal, l.spends, now);
  const [names, trip] = [new Set(wordsIn(goal.name)), TRIP.test(goal.name)];
  const from = +midnight(now) - REMEMBERED * DAY;
  return l.spends.findLast((s) => {
    const at = Date.parse(s.at);
    if (at < from || at > +now || !countsAsSpent(s) || s.amount < LEAST_ASKED || s.amount > goal.target - w.paid || l.said?.[`spent-${s.id}`] || dayKey(new Date(at)) < goal.startedOn) return false;
    if (wordsIn(`${s.item ?? ''} ${s.merchant}`).some((x) => names.has(x))) return true;
    const kind = placeFor(s)?.kind;
    if (trip) return kind === 'travel' && s.amount >= goal.target * 0.04;
    return (kind === 'online' || kind === 'store') && s.amount >= goal.target * 0.4;
  });
}

/** What a budget that ran over, or a payment nobody planned for, took this month. */
function tookFrom(l: GoalLedger, f: Free | undefined, short: number, now: Date): Took | undefined {
  if (f && f.card > 0 && f.bank - f.card - f.coming - f.budgets < 0 && f.card >= f.coming + f.budgets) return { card: f.card };
  const over = l.categories.map((c) => ({ budget: c.id, amount: -categoryState(c, l.spends, now).left })).sort((a, b) => b.amount - a.amount)[0];
  const ids = new Set(l.categories.map((c) => c.id));
  const regular = new Set(running(l.spends, now, l.choices).map((u) => u.merchant));
  const spend = l.spends.filter((s) => countsAsSpent(s) && !ids.has(s.categoryId) && inMonth(s.at, now) && Date.parse(s.at) <= +now && !regular.has(s.merchant) && s.amount !== l.profile?.rent).sort((a, b) => b.amount - a.amount)[0];
  // Something smaller than what is missing isn't the reason for it.
  if (spend && spend.amount >= Math.max(short, over?.amount ?? 0)) return { spend, amount: spend.amount };
  if (over && over.amount >= short) return over;
  // Without the cushion all of it would be there.
  return f && f.cushion > 0 && f.bank - f.card - f.coming - f.budgets >= f.goal ? { cushion: l.profile?.cushion ?? f.cushion } : undefined;
}

const NONE = { pay: 0, skip: 0, free: 0, left: 0, had: 0 };
type Cached = { at: number; l: GoalLedger; all: Map<string, GoalState>; state: GoalState };
const cache = new WeakMap<Spend[], Cached[]>();
const KEYS = ['goal', 'otherGoals', 'told', 'categories', 'choices', 'profile', 'payday', 'said'] as const;

function states(l: GoalLedger, now: Date): Cached {
  const list = cache.get(l.spends) ?? [];
  const hit = list.find((c) => c.at === +now && KEYS.every((k) => c.l[k] === l[k]));
  if (hit) return hit;
  const all = new Map<string, GoalState>();
  // Together the goals never ask more than a month leaves: the one that is needed first takes its share, and the next gets the rest.
  let [taken, given] = [0, 0];
  for (const goal of byDay(goalsOf(l))) {
    const g = work({ ...l, goal }, now, { taken, given }, moneyNow({ ...l, told: l.told ?? NOBODY_TOLD }, now, l.choices));
    all.set(goalId(goal), g);
    if (!goal.paused) { taken += Math.min(g.each, g.left); given += g.now ?? 0; }
  }
  const made = { at: +now, l, all, state: (hasGoal(l.goal) && all.get(goalId(l.goal))) || NOTHING(now) };
  cache.set(l.spends, [...list.slice(-5), made]);
  return made;
}
/** Everything about the picked goal at this moment. */
export const goalState = (l: GoalLedger, now: Date): GoalState => states(l, now).state;
/** All of their goals, each with its own state, the one that is needed first at the front. */
export const goalsNow = (l: GoalLedger, now: Date): { id: string; goal: Goal; g: GoalState }[] => { const { all } = states(l, now); return byDay(goalsOf(l)).map((goal) => ({ id: goalId(goal), goal, g: all.get(goalId(goal))! })); };

const NOTHING = (now: Date): GoalState => ({ saved: 0, paid: 0, wallet: 0, promised: 0, short: 0, left: 0, fraction: 0, checked: 'none', from: NONE, beside: 0, lots: [], payments: [], by: midnight(now), monthly: 0, each: 0, fits: true, daysLeft: 0, arrivesOn: midnight(now), perDay: 0 });

/** `taken` is what the goals that are needed sooner ask of a month, and `given` what they take of today's money. */
function work(l: GoalLedger, now: Date, { taken, given }: { taken: number; given: number }, { free, wallets }: ReturnType<typeof moneyNow>): GoalState {
  const { goal } = l;
  const today = midnight(now);
  const told = l.told ?? NOBODY_TOLD;
  const w = walletOf(goal, l.spends, now);
  const promised = goal.paused ? 0 : w.promised;
  const { banks, stale: oldAt } = accountsNow(told, l.spends, now);
  const stale = oldAt ? 'old' as const : !free ? 'none' as const : undefined;
  const wallet = stale ? promised : wallets.find((x) => x.id === goalId(goal))?.has ?? 0;
  const away = !stale && wallet < promised ? awayIn(l, now) : 0;
  const checked: Checked = stale ?? (away ? 'part' : 'now');
  const at = oldAt ?? banks[0]?.at;
  const short = promised - wallet;
  const saved = w.paid + wallet;
  const left = goal.target - saved;
  const by = goalBy(goal);
  const base = {
    saved, paid: w.paid, wallet, promised, short, ...(short > 0 && { took: tookFrom(l, free, short, now) }), left, fraction: saved / goal.target, checked, ...(at && { told: at }), ...(away && { away }),
    from: w.from, beside: w.beside, lots: w.lots, payments: w.payments, by,
  };
  if (left <= 0) return { ...base, left: 0, monthly: 0, each: 0, fits: true, arrivesOn: today, daysLeft: 0, perDay: 0 };

  // One share each time their pay comes. The one that is here and not answered yet gives what is still free of it, or its share while the bank can't say, and the others the rest.
  const times = paydaysTo(by, l, now).length;
  const waits = !waitingPay(l, now) ? 0 : checked === 'now' ? Math.max(0, canAdd(l, now) - given) : left;
  const over = +by > +today;
  const fed = monthlyTotal(running(l.spends, now, l.choices).filter((u) => l.spends.findLast((s) => s.merchant === u.merchant && s.amount === u.amount)?.goal === goalId(goal)));
  const share = (n: number, pays: number) => Math.min(n, Math.ceil(n / Math.max(1, pays) / 10) * 10);
  const even = share(left, times + 1);
  const monthly = Math.max(0, (!over ? Math.min(left, monthlyPlan(goal)) : waits >= even ? even : share(left - waits, times)) - fed);
  const all = monthLeaves(l, now);
  const leaves = all === undefined ? undefined : all - taken;
  const fits = over && (leaves === undefined || monthly <= Math.max(0, leaves));
  const each = leaves === undefined ? monthly : down(leaves, 100);
  const first = Math.min(waits, monthly);
  const arrivesOn = fits ? by : each + fed > 0 ? reachedWith(l, left, each + fed, now, first) : undefined;
  const daysLeft = arrivesOn ? Math.max(1, Math.round((+arrivesOn - +today) / DAY)) : 0;
  const smaller = !fits && over && each > 0 ? down(saved + first + (each + fed) * (first ? times : Math.max(1, times)), 500) : 0;
  return {
    ...base, monthly, each: fits ? monthly : each, ...(first && checked === 'now' && { now: first }), ...(leaves !== undefined && { leaves }), ...(taken && { sooner: taken }), ...(fed && { fed }), fits, ...(arrivesOn && { arrivesOn }), daysLeft, perDay: daysLeft ? left / daysLeft : 0,
    ...(smaller > saved && smaller < goal.target && { smaller }),
  };
}

/** The plan that reaches the goal on this day. */
export const daysTo = (goal: Goal, day: Date) => Math.round((+day - +new Date(`${goal.startedOn}T00:00:00`)) / DAY);

/** Days sooner the goal comes with this much more in its wallet and the rest as it goes. 0 while there is no day to move. */
export const daysCloser = (amount: number, g: Pick<GoalState, 'perDay' | 'left'>) => (g.perDay > 0 ? Math.min(amount, g.left) / g.perDay : 0);
