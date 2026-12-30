import { accountsNow, FRESH_BALANCE, freeToSave, type AccountsNow, type Free } from './accounts.ts';
import { countsAsSpent } from './merchants.ts';
import { byDay, dayKey, goalId, goalsOf, inMonth, validLimits, walletOf } from './money.ts';
import { moneyLasts, nthPayday, paydays } from './pay.ts';
import { paceOf } from './pace.ts';
import { chargeDays, running, type Choices, type Upcoming } from './repeats.ts';
import { paidOf } from './share.ts';
import type { Category, Goal, Profile, Spend, Told } from './types.ts';

export type Held = { told: Told[]; spends: Spend[]; categories: Category[]; goal: Goal; otherGoals?: Goal[]; payday?: number | 'last'; profile?: Pick<Partial<Profile>, 'cushion' | 'rent'> };
/** What says how much still leaves, and by when. */
type Bills = { told?: Told[]; spends: Spend[]; choices?: Choices; payday?: number | 'last'; profile?: Pick<Partial<Profile>, 'cushion' | 'rent'> };

/** One goal's virtual wallet: what they put in it, and what of that the bank really has. */
export type Kept = { id: string; name: string; promised: number; has: number };
/** `promised` is what they put in the virtual wallets of all their goals, whether or not the bank still has it. */
type MoneyNow = { accounts: AccountsNow; free?: Free; promised: number; wallets: Kept[] };
type Cached = { told: Told[]; categories: Category[]; goal: Goal; otherGoals?: Goal[]; cushion: number; rent?: number; payday?: number | 'last'; choices?: Choices; at: number; result: MoneyNow };
const cache = new WeakMap<Spend[], Cached[]>();
const DAY = 86_400_000;

/** What this month's budgets may still take, and what was set aside for a day to come. Money kept for a dinner isn't free, though its budget has let go of it. */
function stillToSpend(s: Pick<Held, 'categories' | 'spends'>, now: Date): number {
  return Math.max(0, paceOf(s.categories, s.spends, now).left) + aside(s.spends, now);
}
function aside(spends: Spend[], now: Date): number {
  const from = dayKey(now).slice(0, 7);
  return spends.reduce((n, x) => (x.source === 'plan' && x.at.slice(0, 7) >= from ? n + x.amount : n), 0);
}

/** A regular payment that has a budget of its own is already in what that budget still needs. */
function inBudget(u: Upcoming, spends: Spend[], budgets: Set<string>): boolean {
  const last = spends.findLast((s) => s.source !== 'plan' && dayKey(new Date(s.at)) === dayKey(u.last) && s.amount === u.amount && (s.merchant === u.merchant || !!u.service));
  return !!last && countsAsSpent(last) && budgets.has(last.categoryId);
}

/** Rent they told us of that hasn't left this month and that no payment tells the day of, so nothing else has kept money for it. */
export function rentWaits(l: Bills, now: Date): number {
  const rent = l.profile?.rent;
  return rent && !l.spends.some((s) => s.source !== 'plan' && Date.parse(s.at) <= +now && paidOf(s) === rent && inMonth(s.at, now)) && !running(l.spends, now, l.choices).some((u) => u.amount === rent) ? rent : 0;
}
/** Rent they told us of that no regular payment and no month before this one shows, so what a usual month takes is without it. */
export function rentUnseen(l: Bills, now: Date): number {
  const rent = l.profile?.rent;
  const month = `${dayKey(now).slice(0, 7)}-01`;
  return rent && !l.spends.some((s) => s.source !== 'plan' && dayKey(new Date(s.at)) < month && paidOf(s) === rent) && !running(l.spends, now, l.choices).some((u) => u.amount === rent) ? rent : 0;
}
/** A regular payment on one of its days. With `held` a budget keeps money for it already. */
export type Charge = { u: Upcoming; on: Date; held: boolean };
export function chargesTo(until: Date, l: Bills, now: Date, budgets = new Set<string>()): Charge[] {
  return running(l.spends, now, l.choices).flatMap((u) => { const held = inBudget(u, l.spends, budgets); return chargeDays(u, until).map((on) => ({ u, on, held })); });
}
/** What leaves before the next pay, past the end of the month too, without what a budget already keeps money for. */
function leaves(l: Bills, now: Date, budgets?: Set<string>): number {
  const { bills } = moneyLasts(l.told ?? NOBODY_TOLD, now, l.payday);
  return rentWaits(l, now) + chargesTo(bills, l, now, budgets).reduce((n, c) => n + (c.held ? 0 : c.u.amount), 0);
}

/** What the budgets still need, for as long as today's money has to last. `later` are the budgets of the month after this one, when the pay for that is here. */
export function budgetsNeed(s: Pick<Held, 'told' | 'spends' | 'categories' | 'payday'>, now: Date, later = s.categories): number {
  const { days, next } = moneyLasts(s.told, now, s.payday);
  const all = later.reduce((n, c) => n + c.limit, 0);
  const still = stillToSpend(s, now);
  if (next) return still + all;
  if (!days) return still;
  const share = Math.ceil((all * days) / new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate());
  return Math.min(still, share + aside(s.spends, now));
}

/** What is in the bank and on the card right now, and what is left after everything that already has a job. `free` is the one answer to "how much is spare": every page, tool, card and notification takes it from here. */
export function moneyNow(s: Held, now: Date, choices?: Choices): MoneyNow {
  const at = +now;
  const { cushion = 0, rent } = s.profile ?? {};
  const list = cache.get(s.spends);
  const hit = list?.find((c) => c.at === at && c.told === s.told && c.categories === s.categories && c.goal === s.goal && c.otherGoals === s.otherGoals && c.cushion === cushion && c.rent === rent && c.payday === s.payday && c.choices === choices);
  if (hit) return hit.result;
  const accounts = accountsNow(s.told, s.spends, now);
  const own = byDay(goalsOf(s)).filter((g) => !g.paused).map((g) => ({ id: goalId(g), name: g.name, promised: walletOf(g, s.spends, now).promised }));
  const promised = own.reduce((n, w) => n + w.promised, 0);
  const budgets = new Set(s.categories.filter((c) => c.limit > 0).map((c) => c.id));
  const valid = validLimits(s.categories) && [cushion, rent ?? 0, promised].every((n) => Number.isFinite(n) && n >= 0);
  // A bank that never sends its balance can only add to what is free. It can also close a gap, so without it nobody is told they are short.
  const has = accounts.inBank ?? (accounts.known?.more && accounts.known.amount);
  const available = !valid || accounts.uncertainCard || has === undefined ? undefined : freeToSave(has, accounts.onCards, leaves({ ...s, choices }, now, budgets), budgetsNeed(s, now), promised, cushion);
  const free = available && Object.values(available).every(Number.isFinite) && (accounts.inBank !== undefined || available.free >= 0) ? available : undefined;
  // The goal that is needed first is the first to have its money.
  let left = free?.goal ?? promised;
  const wallets = own.map((w) => { const has = Math.min(left, w.promised); left -= has; return { ...w, has }; });
  const result = { accounts, ...(free && { free }), promised, wallets };
  const entry: Cached = { told: s.told, categories: s.categories, goal: s.goal, ...(s.otherGoals && { otherGoals: s.otherGoals }), cushion, ...(rent && { rent }), ...(s.payday && { payday: s.payday }), choices, at, result };
  if (!list) cache.set(s.spends, [entry]);
  else {
    if (list.length >= 8) list.shift();
    list.push(entry);
  }
  return result;
}

export type Places = Free & { /** What is owed or needed and the bank doesn't have. */ short: number };
/** The bank's rupees, each in one place, in the order they are needed: cards, bills, budgets, the cushion, the wallet, and the rest is free. All of them add up to the bank. */
export function placesOf(f: Free): Places {
  let left = Math.max(0, f.bank);
  const take = (n: number) => { const has = Math.min(left, n); left -= has; return has; };
  const [card, coming, budgets, cushion, goal] = [take(f.card), take(f.coming), take(f.budgets), take(f.cushion), take(f.goal)];
  return { bank: f.bank, card, coming, budgets, cushion, goal, free: left, short: Math.max(0, -f.free) };
}

/** The bank in three parts that add up to it: free, in the virtual wallets, and what cards, bills, budgets and the cushion need. */
export const partsOf = (f: Free) => { const { bank, free, goal, short } = placesOf(f); const all = Math.max(0, bank); return { bank: all, free, wallet: goal, rest: all - free - goal, short }; };

/** Only a balance told lately says what is there today. */
export const isFresh = (b: { at: string }, now: Date) => +now - Date.parse(b.at) <= FRESH_BALANCE;

export type Under = { by: number; cushion: number; /** What leaves that day and takes it there: a payee, or the card whose bill it is. */ name: string; bill?: true; on: Date };
/** Days ahead a bill is worth a word, when it takes the bank under their cushion. */
const SEEN_AHEAD = 10;
/** The first bill or card payment that would take the bank under what they always keep, unless their pay comes before it. */
export function underCushion(l: Bills, now: Date): Under | undefined {
  const cushion = l.profile?.cushion ?? 0;
  const a = accountsNow(l.told ?? NOBODY_TOLD, l.spends, now);
  if (!cushion || a.uncertainCard || a.inBank === undefined || a.banks.some((b) => !isFresh(b, now))) return undefined;
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const told = l.told ?? NOBODY_TOLD;
  const pay = paydays(told, now).length || l.payday ? nthPayday(1, { told, payday: l.payday }, now) : undefined;
  const cards = new Set(a.cards.map((k) => k.account));
  const bills = a.cards.flatMap((k) => (k.bill ? [{ name: k.account, bill: true as const, amount: k.bill.left, on: new Date(`${k.bill.due}T00:00:00`) }] : []));
  const renews = running(l.spends, now, l.choices).filter((u) => !(u.account && cards.has(u.account))).map((u) => ({ name: u.merchant, amount: u.amount, on: u.on }));
  let left = a.inBank;
  if (left < cushion) return undefined;
  for (const x of [...bills, ...renews].filter((x) => +x.on >= +today && +x.on - +today <= SEEN_AHEAD * DAY && !(pay && +x.on > +pay)).sort((x, y) => +x.on - +y.on)) {
    left -= x.amount;
    if (left < cushion) return { by: cushion - left, cushion, name: x.name, ...('bill' in x && { bill: true as const }), on: x.on };
  }
  return undefined;
}

/** What needs the bank's money before anything new is bought. `bill` is the next card bill, `card` all that is on the cards, `coming` what leaves before the next pay, and `cushion` what they always keep. */
export type First = { what: 'bill' | 'card' | 'coming' | 'bank' | 'cushion'; amount: number; has: number; /** For a bill: the day it is due. */ due?: string };
const NOBODY_TOLD: Told[] = [];

/** Why the bank can't pay for this too. Undefined when it can, and when its balance is unknown or too old to say. */
export function comesFirst(amount: number, l: Bills, now: Date): First | undefined {
  const a = accountsNow(l.told ?? NOBODY_TOLD, l.spends, now);
  if (a.uncertainCard || a.inBank === undefined || a.banks.some((b) => !isFresh(b, now))) return undefined;
  const has = Math.max(0, a.inBank);
  const coming = leaves(l, now);
  const short = (owed: number) => a.inBank! - owed < amount;
  // The cushion only stands in the way of something new. What is owed already may use it.
  if (!short(a.onCards + coming)) { const keep = l.profile?.cushion ?? 0; return amount > 0 && keep && short(a.onCards + coming + keep) ? { what: 'cushion', amount: keep, has } : undefined; }
  // Without enough even before the bill, the bill isn't the reason.
  if (short(0)) return { what: 'bank', amount, has };
  if (a.next && short(a.next.left)) return { what: 'bill', amount: a.next.left, has, due: a.next.due };
  if (short(a.onCards)) return { what: 'card', amount: a.onCards, has };
  return coming ? { what: 'coming', amount: coming, has } : undefined;
}
