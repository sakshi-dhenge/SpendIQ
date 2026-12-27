import { categoryState, dayKey } from './money.ts';
import type { Watch } from './jobs.ts';
import type { Category, Spend } from './types.ts';

/** Something they want to spend on, on a day that is today or later. */
export type Want = { item: string; amount: number; categoryId: string; on: Date };

/** One change the app can make, and take back. */
export type Step =
  | { do: 'move'; from: string; to: string; amount: number; /** What the lender keeps. */ leaves: number }
  | { do: 'hold'; watch: Watch; until: string }
  | { do: 'set_aside'; item: string; amount: number; categoryId: string; on: string }
  /** Something they skipped, sent to the goal. Its budget is that much smaller till the month ends. */
  | { do: 'save'; skipId: string; from: string; amount: number; goal: string }
  /** What a finished month had left, sent to the goal. `month` is "2026-12", and each month is offered once. */
  | { do: 'sweep'; month: string; amount: number; goal: string };

export type Plan = {
  want: Want;
  /** `fits` needs no change, `room` does. `tight` leaves less for each day. `waits` fits next month, and `never` is more than a whole month. */
  verdict: 'fits' | 'room' | 'tight' | 'waits' | 'never';
  steps: Step[];
  /** What is left for each of the other days in that month once it is done. */
  perDay: number;
  /** What is left in that budget besides it. */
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

type World = { categories: Category[]; spends: Spend[]; watches: Watch[] };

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
 * Finds the smallest honest change that makes room for something: the other days keep what they have today, savings are
 * never touched, and whatever has to give way is named.
 */
export function makeRoom(want: Want, w: World, now: Date): Plan {
  const { amount, categoryId, on } = want;
  const own = w.categories.find((c) => c.id === categoryId) ?? w.categories[0];
  const later = on >= nextMonth(now);
  const aside: Step = { do: 'set_aside', item: want.item, amount, categoryId: own.id, on: dayKey(on) };
  const from = later ? new Date(on.getFullYear(), on.getMonth(), 1) : now;
  const before = categoryState(own, w.spends, from);
  // A day with something planned is paid for by the plan, so only the other days need a share.
  const planned = w.spends.filter((s) => s.source === 'plan' && s.categoryId === own.id && s.at >= dayKey(from) && s.at < dayKey(nextMonth(from))).map((s) => s.at.slice(0, 10));
  const days = before.daysToGo - new Set([...planned, dayKey(on)]).size;
  const each = (left: number) => (days > 0 ? Math.max(0, Math.floor(left / days)) : 0);
  const left = before.left - amount;
  if (later) {
    return left < 0
      ? { want, verdict: 'never', steps: [], perDay: 0, left: 0, short: -left, later }
      : { want, verdict: 'fits', steps: [aside], perDay: each(left), left, short: 0, later };
  }

  const short = Math.max(0, before.perDay * days - left);
  if (!short) return { want, verdict: 'fits', steps: [aside], perDay: each(left), left, short: 0, later };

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
  const changes = (lent: NonNullable<ReturnType<typeof borrow>>): Step[] => {
    // Something they are waiting to buy may no longer fit once its budget has lent money.
    const held = w.watches.filter((x) => {
      const price = x.seen.at(-1)?.price;
      const giver = lent.find((l) => l.c.id === 'shopping');
      return giver && price !== undefined && (!x.from || x.from < until) && price > giver.leaves * 100 && price <= (giver.leaves + giver.amount) * 100;
    });
    return [...lent.map((l): Step => ({ do: 'move', from: l.c.id, to: own.id, amount: l.amount, leaves: l.leaves })), ...held.map((x): Step => ({ do: 'hold', watch: x, until })), aside];
  };
  const lent = borrow(short);
  if (lent) return { want, verdict: 'room', perDay: each(left + short), left: left + short, short: 0, later, steps: changes(lent) };
  if (left >= 0) return { want, verdict: 'tight', steps: [aside], perDay: each(left), left, short: 0, later };
  // The thing itself can still be paid for, and then its budget has nothing left for the other days.
  const bare = borrow(-left);
  if (bare) return { want, verdict: 'tight', steps: changes(bare), perDay: 0, left: 0, short: 0, later };
  return { want, verdict: amount <= own.limit ? 'waits' : 'never', steps: [], perDay: 0, left: 0, short: -left, later };
}
