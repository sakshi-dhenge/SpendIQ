import { categoryState, dayKey } from './money.ts';
import type { Watch } from './jobs.ts';
import { budgetFor } from './ask.ts';
import { comesFirst, type First } from './moneyNow.ts';
import type { Choices } from './repeats.ts';
import type { Category, Spend, Told } from './types.ts';

/** Something they want to spend on, on a day that is today or later. */
export type Want = { item: string; amount: number; categoryId: string; on: Date };

/** One change the app can make, and take back. */
export type Step =
  | { do: 'move'; from: string; to: string; amount: number; /** What the lender keeps. */ leaves: number; /** It is lent so that this budget still has its share for the rest of the month. */ rest?: true }
  | { do: 'hold'; watch: Watch; until: string }
  | { do: 'set_aside'; item: string; amount: number; categoryId: string; on: string }
  /** Something they skipped, put in the goal's virtual wallet. `goal` is its name and `to` its id, so that the same goal is reached again when another is picked. Its budget is that much smaller till the month ends. */
  | { do: 'save'; skipId: string; from: string; amount: number; goal: string; to?: string }
  /** Money for the goal's virtual wallet: from their pay, from what is free, or what a finished month had left. Each `id` is one payday or month, and is offered once. */
  | { do: 'add'; id: string; by: 'pay' | 'free' | 'left'; amount: number; goal: string; to?: string }
  /** Money taken out of the wallet, which is then free. */
  | { do: 'take_out'; id: string; amount: number; goal: string; to?: string }
  /** A payment that was for the goal itself. */
  | { do: 'for_goal'; spendId: string; amount: number; goal: string; to?: string }
  /** The budgets of a month to come, by id. They start with that month, and `was` is what taking it back returns to. */
  | { do: 'budgets'; month: string; limits: Record<string, number>; was: Record<string, number> };

/** A month to come, laid out from the last whole ones. */
export type MonthPlan = {
  /** "2027-01". */
  month: string;
  pay?: number;
  /** What goes whatever they choose: regular payments the budgets keep apart, and spending no budget covers, by its part. */
  anyway: number; anywayOf: string[];
  /** A limit for each budget, with what a usual month takes. */
  budgets: { id: string; limit: number; usual: number }[];
  /** What pay leaves after all of it. Below 0 is missing. */
  stays?: number;
};

export type Plan = {
  want: Want;
  /** `fits` its own budget, and `room` needs a change. `tight` leaves that budget nothing for the rest of the month. `waits` fits next month, `never` is more than a whole month, and `first` is for the bank: something else needs its money. */
  verdict: 'fits' | 'room' | 'tight' | 'waits' | 'never' | 'first';
  /** Only with `first`. */
  first?: First;
  steps: Step[];
  /** What is left in that budget besides it, for the rest of that month. */
  left: number;
  /** Rupees missing when nothing can make it fit. */
  short: number;
  /** It falls in a month that hasn't started, so it comes out of that month's money. */
  later: boolean;
};

/** Something the app changed because the person said yes. Kept so that it can be explained, undone, and not asked about again. */
export type Did = {
  id: string;
  at: string;
  /** The budget it was about. */
  about: string;
  steps: Step[];
  /** The money set aside, in the ledger. */
  spendId?: string;
  undone?: true;
  /** A budget goes back to its usual size when the month ends. */
  settled?: true;
};

/** With `told`, what the banks said, a purchase also has to fit what is really there. */
type World = { categories: Category[]; spends: Spend[]; watches: Watch[]; told?: Told[]; choices?: Choices };

/** A treat keeps better as something to look forward to: the next Friday, Saturday or Sunday at least two days off, with nothing planned on it. */
export function treatDay(categoryId: string, spends: Spend[], now: Date): Date {
  const planned = new Set(spends.filter((s) => s.source === 'plan' && s.categoryId === categoryId).map((s) => s.at.slice(0, 10)));
  for (let i = 2; i < 21; i++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
    if ([5, 6, 0].includes(d.getDay()) && !planned.has(dayKey(d))) return d;
  }
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + 2);
}

const nextMonth = (d: Date) => new Date(d.getFullYear(), d.getMonth() + 1, 1);
/** A budget that is nearly used up has nothing to lend, and one that lends keeps at least a tenth. */
const LEND = { from: 0.2, keep: 0.1 };

/**
 * Finds the smallest honest change that makes room for something: an everyday budget keeps what its other days have today,
 * savings are never touched, and whatever has to give way is named.
 */
export function makeRoom(want: Want, w: World, now: Date): Plan {
  const { amount, categoryId, on } = want;
  const own = budgetFor(categoryId, w.categories);
  const later = on >= nextMonth(now);
  const aside: Step = { do: 'set_aside', item: want.item, amount, categoryId: own.id, on: dayKey(on) };
  const from = later ? new Date(on.getFullYear(), on.getMonth(), 1) : now;
  const before = categoryState(own, w.spends, from);
  // The other days keep what they had. One with something planned is already paid for by the plan.
  const planned = w.spends.filter((s) => s.source === 'plan' && s.categoryId === own.id && s.at >= dayKey(from) && s.at < dayKey(nextMonth(from))).map((s) => s.at.slice(0, 10));
  const days = before.daysToGo - new Set([...planned, dayKey(on)]).size;
  const left = before.left - amount;
  if (later) {
    return left < 0
      ? { want, verdict: 'never', steps: [], left: 0, short: -left, later }
      : { want, verdict: 'fits', steps: [aside], left, short: 0, later };
  }

  // A budget is only a plan. Without the money in the bank there is nothing to move between budgets.
  const first = comesFirst(amount, w, now);
  if (first) return { want, verdict: 'first', first, steps: [], left: 0, short: 0, later };
  // What a budget can pay for itself asks nothing of the others. What it leaves is said, and is theirs to weigh.
  if (left >= 0) return { want, verdict: 'fits', steps: [aside], left, short: 0, later };

  // Food and travel are needed on every day that is left. Shopping is bought now and then, so all it has can go on one thing.
  const others = own.icon === 'shopping' ? 0 : before.perDay * days;
  const short = others - left;

  // The fewest lenders that can cover it, the fullest first.
  const lenders = w.categories
    .filter((c) => c.id !== own.id && c.goal.kind === 'limit' && c.limit > 0)
    .map((c) => ({ c, left: categoryState(c, w.spends, now).left }))
    .filter((x) => x.left >= x.c.limit * LEND.from)
    .map((x) => ({ ...x, spare: Math.floor(x.left - x.c.limit * LEND.keep) }))
    .sort((a, b) => b.spare - a.spare)
    .slice(0, 2);
  /** Undefined when they can't give that much between them. */
  const borrow = (sum: number) => {
    const lent: { c: Category; amount: number; leaves: number }[] = [];
    let need = sum;
    for (const x of lenders) {
      const take = Math.min(need, x.spare);
      if (take > 0) lent.push({ c: x.c, amount: take, leaves: x.left - take });
      need -= take;
    }
    return need <= 0 ? lent : undefined;
  };
  const until = dayKey(nextMonth(now));
  const changes = (lent: NonNullable<ReturnType<typeof borrow>>, rest?: true): Step[] => {
    // Something they are waiting to buy may no longer fit once its budget has lent money.
    const held = w.watches.filter((x) => {
      const price = x.seen.at(-1)?.price;
      const giver = lent.find((l) => l.c.id === 'shopping');
      return giver && price !== undefined && (!x.from || x.from < until) && price > giver.leaves * 100 && price <= (giver.leaves + giver.amount) * 100;
    });
    return [...lent.map((l): Step => ({ do: 'move', from: l.c.id, to: own.id, amount: l.amount, leaves: l.leaves, ...(rest && { rest }) })), ...held.map((x): Step => ({ do: 'hold', watch: x, until })), aside];
  };
  const lent = borrow(short);
  if (lent) return { want, verdict: 'room', left: left + short, short: 0, later, steps: changes(lent, others > 0 || undefined) };
  // The thing itself can still be paid for, and then its budget has nothing left for the rest of the month.
  const bare = borrow(-left);
  if (bare) return { want, verdict: 'tight', steps: changes(bare), left: 0, short: 0, later };
  return { want, verdict: amount <= own.limit ? 'waits' : 'never', steps: [], left: 0, short: -left, later };
}
