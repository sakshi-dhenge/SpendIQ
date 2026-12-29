import { categoryState, countsAsSpent, dayKey, monthlyPlan } from './money.ts';
import { seedCategories } from './seed.ts';
import type { Category, Profile, Spend } from './types.ts';

const DAY = 86_400_000;
const STEP = 500;
/** Fewer days than this say little about a month. */
const ENOUGH_DAYS = 28;
const LOOK_BACK_DAYS = 90;

const sum = (ns: number[]) => ns.reduce((n, x) => n + x, 0);

/**
 * They skipped the salary, no payment is known, and no budget was changed: every limit is still our own guess. Showing
 * what is "left" of it would put an invented amount in their name.
 */
export const guessed = (l: { demo?: boolean; profile?: Partial<Pick<Profile, 'monthlyPay'>>; spends: Spend[]; categories: Category[] }) =>
  !l.demo && !!l.profile && !l.profile.monthlyPay && !l.spends.length && l.categories.every((c) => c.limit === seedCategories.find((x) => x.id === c.id)?.limit);

/** What a goal needs each month, or 0 while its amount or date is unknown. */
export function goalEachMonth(goal: { amount?: number; by?: string } | undefined, now: Date): number {
  if (!goal?.amount || !goal.by) return 0;
  const planDays = Math.max(1, Math.round((new Date(`${goal.by}T00:00:00`).getTime() - new Date(`${dayKey(now)}T00:00:00`).getTime()) / DAY));
  return monthlyPlan({ target: goal.amount, planDays });
}

/** What an average 30 days cost, per category. Nothing until four weeks of payments can be seen. */
function usual(spends: Spend[], now: Date): Map<string, number> {
  const past = spends.filter((s) => new Date(s.at) <= now && now.getTime() - new Date(s.at).getTime() <= LOOK_BACK_DAYS * DAY);
  const days = past.length ? (now.getTime() - Math.min(...past.map((s) => new Date(s.at).getTime()))) / DAY : 0;
  const out = new Map<string, number>();
  if (days < ENOUGH_DAYS) return out;
  for (const s of past) if (countsAsSpent(s)) out.set(s.categoryId, (out.get(s.categoryId) ?? 0) + (s.amount * 30) / days);
  return out;
}

/**
 * When two budgets or more are over, the limits were wrong and not the person. These are limits that hold what they usually
 * spend, once four weeks can be seen and they would make a real difference. Budgets that work stay as they are.
 */
export function truerBudgets(categories: Category[], spends: Spend[], now: Date): Category[] | undefined {
  const over = new Set(categories.filter((c) => categoryState(c, spends, now).left < 0).map((c) => c.id));
  if (over.size < 2) return undefined;
  const seen = usual(spends, now);
  const next = categories.map((c) => {
    const limit = Math.ceil((seen.get(c.id) ?? 0) / STEP) * STEP;
    return over.has(c.id) && limit > c.limit ? { ...c, limit, goal: { kind: 'limit' as const } } : c;
  });
  return sum(next.map((c) => c.limit)) >= sum(categories.map((c) => c.limit)) * 1.15 ? next : undefined;
}

/**
 * The first budgets, so nobody has to fill them in: what the person usually spends, or the default where their payments
 * don't show it. Together they fit in what is left of the salary after bills and the goal, when the salary is known.
 * A goal that needs more than all of that is left out, because no budget could make room for it.
 * Only the smallest budget the app can hold, ₹500 each, may go past that.
 */
export function firstBudgets(categories: Category[], spends: Spend[], month: { pay?: number; bills: number; goal: number }, now: Date): Category[] {
  const seen = usual(spends, now);
  const want = categories.map((c) => Math.max(STEP, Math.round((seen.get(c.id) ?? c.limit) / STEP) * STEP));
  const total = sum(want);
  const left = (month.pay ?? 0) - month.bills;
  const room = month.pay ? Math.max(0, left > month.goal ? left - month.goal : left) : total;
  const share = Math.min(1, room / total);
  const limits = want.map(() => STEP);
  // One step at a time to whoever is furthest from their share, so the rounding never adds up past the room.
  while (sum(limits) + STEP <= Math.min(room, total)) {
    const short = want.map((w, i) => w * share - limits[i]);
    limits[short.indexOf(Math.max(...short))] += STEP;
  }
  return categories.map((c, i) => ({ ...c, limit: limits[i], goal: { kind: 'limit' } }));
}

/** What the salary leaves after the bills, the goal and every budget, so the first page can say where the rest went. */
export const unplanned = (categories: Category[], month: { pay: number; bills: number; goal: number }) =>
  Math.max(0, month.pay - month.bills - month.goal - sum(categories.map((c) => c.limit)));

/** The same budget with another limit. A budget that is there to save says what the new one saves. */
export const withLimit = (c: Category, limit: number): Category => ({ ...c, limit, goal: c.goal.kind === 'save' ? { ...c.goal, amount: Math.max(0, c.goal.usual - limit) } : c.goal });
