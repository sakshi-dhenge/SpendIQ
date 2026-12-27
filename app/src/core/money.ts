import type { Category, Goal, Profile, Skip, Spend } from './types.ts';

export const dayKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const daysInMonth = (d: Date) => new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();

/** Days left including today. */
export const daysToGo = (now: Date) => daysInMonth(now) - now.getDate() + 1;

export const inMonth = (iso: string, now: Date) => {
  const d = new Date(iso);
  return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
};

const sum = (xs: { amount: number }[]) => xs.reduce((n, x) => n + x.amount, 0);

export type BudgetTone = 'ok' | 'low' | 'over';
export type BudgetState = {
  limit: number;
  spent: number;
  left: number;
  fraction: number;
  perDay: number;
  daysToGo: number;
  tone: BudgetTone;
};

const toneOf = (left: number, limit: number): BudgetTone =>
  left < 0 ? 'over' : limit > 0 && left / limit < 0.2 ? 'low' : 'ok';

export function budgetState(limit: number, spent: number, now: Date): BudgetState {
  const left = limit - spent;
  const days = daysToGo(now);
  return {
    limit,
    spent,
    left,
    fraction: limit > 0 ? Math.max(0, Math.min(1, left / limit)) : 0,
    perDay: Math.max(0, Math.floor(left / days)),
    daysToGo: days,
    tone: toneOf(left, limit),
  };
}

/** Repeat charges are tracked apart from category budgets. */
export const countable = (spends: Spend[], now: Date) =>
  spends.filter((s) => inMonth(s.at, now) && !s.repeats);

export const categoryState = (c: Category, spends: Spend[], now: Date) =>
  budgetState(c.limit, sum(countable(spends, now).filter((s) => s.categoryId === c.id)), now);

export type Today = { share: number; spent: number; left: number };

/** Today's share of a budget: what was left this morning, split over the days to go, less what today has already taken. */
export function todayState(c: Category, spends: Spend[], now: Date): Today {
  const month = categoryState(c, spends, now);
  const spent = sum(countable(spends, now).filter((s) => s.categoryId === c.id && dayKey(new Date(s.at)) === dayKey(now)));
  const share = Math.max(0, Math.floor((month.left + spent) / month.daysToGo));
  return { share, spent, left: Math.max(0, share - spent) };
}

/** What the budgets cover. Rent and anything else without a budget is left out of every total. */
const budgeted = (cats: Category[], spends: Spend[], now: Date) => countable(spends, now).filter((s) => cats.some((c) => c.id === s.categoryId));

export const monthState = (cats: Category[], spends: Spend[], now: Date) =>
  budgetState(
    cats.reduce((n, c) => n + c.limit, 0),
    sum(budgeted(cats, spends, now)),
    now,
  );

export type Cover = { from: Category; to: Category; amount: number };

/** Finds a budget with room to cover one that ran over. Saving goals are never raided. */
export function coverFor(id: string, cats: Category[], spends: Spend[], now: Date): Cover | undefined {
  const to = cats.find((c) => c.id === id);
  if (!to) return undefined;
  const amount = -categoryState(to, spends, now).left;
  if (amount <= 0) return undefined;
  const from = cats
    .filter((c) => c.id !== id && c.goal.kind === 'limit')
    .map((c) => ({ c, left: categoryState(c, spends, now).left }))
    .sort((a, b) => b.left - a.left)[0];
  return from && from.left >= amount ? { from: from.c, to, amount } : undefined;
}

/** Positive means under an even daily pace, measured to the end of yesterday. */
export function paceGap(state: BudgetState, now: Date) {
  const total = daysInMonth(now);
  return Math.round((state.limit * (total - state.daysToGo)) / total) - state.spent;
}

/** Cumulative spend at the end of each day so far, starting from zero. */
export function cumulative(cats: Category[], spends: Spend[], now: Date): number[] {
  const byDay = new Array(now.getDate() + 1).fill(0);
  for (const s of budgeted(cats, spends, now)) {
    const d = new Date(s.at).getDate();
    if (d < byDay.length) byDay[d] += s.amount;
  }
  let run = 0;
  return byDay.map((n) => (run += n));
}

export const hoursOfWork = (amount: number, p: Pick<Profile, 'monthlyPay' | 'monthlyHours'>) =>
  p.monthlyPay > 0 ? amount / (p.monthlyPay / p.monthlyHours) : 0;

/** The store's goal before they choose one, and after they remove it. */
export const NO_GOAL: Omit<Goal, 'startedOn'> = { name: '', target: 0, planDays: 0, picture: undefined };
/** False until there is an amount and a date to work towards. */
export const hasGoal = (g: Goal) => g.target > 0 && g.planDays > 0;
/** Its name for a sentence, or nothing while there is none. */
export const goalName = (g: Goal) => (hasGoal(g) ? g.name : undefined);
export const dailyPlan = (g: Goal) => (hasGoal(g) ? g.target / g.planDays : 0);
export const daysCloser = (amount: number, g: Goal) => Math.max(0, amount / dailyPlan(g));

/**
 * True while the start of the month is missing: the person joined partway through and hasn't added what
 * they spent before that. Any amount called comfortable would be too high.
 */
export const missingStart = (l: { goal: Goal; spends: Spend[]; joinedOn?: string }, now: Date) => {
  // A goal can be chosen or changed long after they joined. Installs from before `joinedOn` have only the goal's date.
  const start = l.joinedOn ?? l.goal.startedOn;
  return inMonth(start, now) && Number(start.slice(8, 10)) > 1 && !l.spends.some((s) => inMonth(s.at, now) && s.at.slice(0, 10) < start);
};

export type GoalState = {
  saved: number;
  fromPlan: number;
  fromSkips: number;
  left: number;
  fraction: number;
  daysLeft: number;
  arrivesOn: Date;
};

export function goalState(g: Goal, skips: Skip[], now: Date): GoalState {
  if (!hasGoal(g)) return { saved: 0, fromPlan: 0, fromSkips: 0, left: 0, fraction: 0, daysLeft: 0, arrivesOn: new Date(now.getFullYear(), now.getMonth(), now.getDate()) };
  const start = new Date(`${g.startedOn}T00:00:00`);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const elapsed = Math.max(0, Math.round((today.getTime() - start.getTime()) / 86_400_000));
  const fromPlan = Math.min(g.target, elapsed * dailyPlan(g));
  const fromSkips = sum(skips.filter((s) => new Date(s.at) >= start));
  const saved = Math.min(g.target, Math.round(fromPlan + fromSkips));
  const left = g.target - saved;
  const daysLeft = Math.ceil(left / dailyPlan(g));
  const arrivesOn = new Date(today);
  arrivesOn.setDate(arrivesOn.getDate() + daysLeft);
  return { saved, fromPlan, fromSkips, left, fraction: saved / g.target, daysLeft, arrivesOn };
}

export type Verdict = {
  before: BudgetState;
  today: Today;
  /** The purchase in days of this budget, to the nearest half. 0 when there is no daily share left to count in. */
  days: number;
  /** Days of the budget gone once it is bought, counting from this morning. */
  gone: number;
  after: { left: number; perDay: number; overBy: number; tone: BudgetTone };
  /** Within today's share: buying it doesn't lower what is left for each coming day. */
  fits: boolean;
  hours: number;
  /** Whole days, the same as the goal's own "days to go" would drop by. */
  daysCloser: number;
  /** Skipping it would pay for all that the goal still needs. */
  completesGoal: boolean;
  rentDays?: number;
};

/** Everything the decision card shows. The language model never does this arithmetic. */
export function weigh(
  amount: number,
  category: Category,
  spends: Spend[],
  profile: Profile,
  goal: Goal,
  skips: Skip[],
  now: Date,
): Verdict {
  const before = categoryState(category, spends, now);
  const left = before.left - amount;
  const remaining = Math.max(1, before.daysToGo - 1);
  const saving = goalState(goal, skips, now);
  const today = todayState(category, spends, now);
  return {
    before,
    today,
    days: today.share ? Math.round((amount / today.share) * 2) / 2 : 0,
    gone: today.share ? Math.min(before.daysToGo, (today.spent + amount) / today.share) : before.daysToGo,
    after: { left, perDay: Math.max(0, Math.floor(left / remaining)), overBy: Math.max(0, -left), tone: toneOf(left, before.limit) },
    fits: amount <= today.left,
    hours: hoursOfWork(amount, profile),
    daysCloser: !hasGoal(goal) ? 0 : saving.daysLeft - Math.ceil(Math.max(0, saving.left - amount) / dailyPlan(goal)),
    completesGoal: saving.left > 0 && amount >= saving.left,
    rentDays: profile.rent ? amount / (profile.rent / 30) : undefined,
  };
}

/**
 * Merges imported spends into the ledger. One payment often arrives twice, by SMS and in a
 * statement: match on reference first, then on amount, merchant and day from a different source.
 */
export function mergeSpends(ledger: Spend[], incoming: Spend[]) {
  const added: Spend[] = [];
  const duplicates: Spend[] = [];
  const claimed = new Set<string>();
  /** Which spend a reference belongs to. A bank may send it any number of times. */
  const byRef = new Map(ledger.flatMap((x) => (x.ref ? [[x.ref, x.id] as const] : [])));
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
  for (const s of incoming) {
    const alike = (x: Spend) => {
      if (claimed.has(x.id) || (s.ref && x.ref)) return false;
      if (x.source === s.source || x.amount !== s.amount) return false;
      if (dayKey(new Date(x.at)) !== dayKey(new Date(s.at))) return false;
      const a = norm(x.merchant);
      const b = norm(s.merchant);
      return a.length > 0 && b.length > 0 && (a.includes(b) || b.includes(a));
    };
    const twin = (s.ref && byRef.get(s.ref)) || [...ledger, ...added].find(alike)?.id;
    if (s.ref) byRef.set(s.ref, twin ?? s.id);
    if (twin) {
      claimed.add(twin);
      duplicates.push(s);
    } else added.push(s);
  }
  return { ledger: [...ledger, ...added], added, duplicates };
}
