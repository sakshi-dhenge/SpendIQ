export { countsAsSpent } from './merchants.ts';
import { isCard, maybeSame } from './banks.ts';
import { filled, writtenAs } from './details.ts';
import { countsAsSpent, keptApart, knownPayee, operates } from './merchants.ts';
import { paidOf } from './share.ts';
import type { Category, Goal, Goals, Profile, Skip, Spend, WalletRow } from './types.ts';

export const dayKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const daysInMonth = (d: Date) => new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();

/** Days left including today. */
export const daysToGo = (now: Date) => daysInMonth(now) - now.getDate() + 1;

export const inMonth = (iso: string, now: Date) => {
  const d = new Date(iso);
  return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
};

export type BudgetTone = 'ok' | 'low' | 'over';
export type BudgetState = {
  limit: number;
  spent: number;
  left: number;
  fraction: number;
  perDay: number;
  daysToGo: number;
  tone: BudgetTone;
  /** The part of `spent` that is only set aside for a plan and not paid yet. */
  planned?: number;
};

export const validLimits = (categories: Category[]) => categories.every((c) => Number.isFinite(c.limit) && c.limit >= 0);

export const toneOf = (left: number, limit: number): BudgetTone =>
  left < 0 ? 'over' : limit > 0 && left / limit < 0.2 ? 'low' : 'ok';

export function budgetState(limit: number, spent: number, now: Date, reservedDays = 0): BudgetState {
  const left = limit - spent;
  const days = daysToGo(now);
  return {
    limit,
    spent,
    left,
    fraction: limit > 0 ? Math.max(0, Math.min(1, left / limit)) : 0,
    perDay: Math.max(0, Math.floor(left / Math.max(1, days - reservedDays))),
    daysToGo: days,
    tone: toneOf(left, limit),
  };
}

/** A reservation takes room in a budget until it becomes a payment. */
const takesRoom = (s: Spend) => s.source === 'plan' || countsAsSpent(s);

type Totals = { latest: number; spent: number; days: number[]; paidDays: number[]; plans: Spend[] };
type LedgerIndex = { totals: Map<string, Totals>; history: Map<number, Spend[]>; earliestNonPlan: Map<number, string> };
const ledgerIndex = new WeakMap<Spend[], LedgerIndex>();

/** Store edits replace the array, so each version needs just one pass for all dates and categories. */
function indexOf(spends: Spend[]): LedgerIndex {
  let idx = ledgerIndex.get(spends);
  if (idx) return idx;
  const totals = new Map<string, Totals>();
  const history = new Map<number, Spend[]>();
  const earliestNonPlan = new Map<number, string>();
  for (const s of spends) {
    const at = new Date(s.at);
    const monthKey = at.getFullYear() * 12 + at.getMonth();
    if (s.source !== 'plan') {
      const dayStr = s.at.slice(0, 10);
      const prev = earliestNonPlan.get(monthKey);
      if (prev === undefined || dayStr < prev) earliestNonPlan.set(monthKey, dayStr);
    }
    const room = takesRoom(s);
    // A fully refunded purchase stays visible in the day's history with a net amount of zero.
    if (room || (s.amount === 0 && !!s.refunded && !keptApart(s))) {
      let list = history.get(monthKey);
      if (!list) history.set(monthKey, (list = []));
      list.push(s);
    }
    if (!room) continue;
    const key = s.categoryId + ':' + monthKey;
    let values = totals.get(key);
    if (!values) {
      values = { latest: 0, spent: 0, days: Array(32).fill(0), paidDays: Array(32).fill(0), plans: [] };
      totals.set(key, values);
    }
    if (s.source !== 'plan') values.latest = Math.max(values.latest, +at);
    values.spent += s.amount;
    const day = at.getDate();
    values.days[day] += s.amount;
    if (s.source === 'plan') values.plans.push(s);
    else values.paidDays[day] += s.amount;
  }
  idx = { totals, history, earliestNonPlan };
  ledgerIndex.set(spends, idx);
  return idx;
}

export const countable = (spends: Spend[], now: Date): Spend[] =>
  indexOf(spends).history.get(now.getFullYear() * 12 + now.getMonth()) ?? [];

function monthTotals(spends: Spend[], categoryId: string, now: Date) {
  const values = indexOf(spends).totals.get(categoryId + ':' + (now.getFullYear() * 12 + now.getMonth()));
  if (!values || values.latest <= +now) return values;
  const { days, paidDays } = values;
  const current = { ...values, days: [...days], paidDays: [...paidDays] };
  for (const s of countable(spends, now)) {
    if (s.categoryId !== categoryId || s.source === 'plan' || Date.parse(s.at) <= +now) continue;
    const d = new Date(s.at).getDate();
    current.spent -= s.amount;
    current.days[d] -= s.amount;
    current.paidDays[d] -= s.amount;
  }
  return current;
}

/** On a day with something planned, `plan` is the money set aside for it, and that is what today has. */
export type Today = { share: number; spent: number; left: number; plan?: Spend };

export function dayTotals(c: Category, spends: Spend[], now: Date) {
  const values = monthTotals(spends, c.id, now);
  const date = now.getDate();
  const planned = values?.plans.map((s) => ({ s, day: new Date(s.at).getDate() })) ?? [];
  const reservedDays = new Set(planned.filter((p) => p.day > date).map((p) => p.day)).size;
  const plan = planned.find((p) => p.day === date)?.s;
  const month: BudgetState = { ...budgetState(c.limit, values?.spent ?? 0, now, reservedDays + (plan ? 1 : 0)), planned: planned.reduce((n, p) => n + p.s.amount, 0) };
  const spent = values?.days[date] ?? 0;
  const shares = Math.max(1, month.daysToGo - reservedDays);
  const share = plan ? plan.amount : Math.max(0, Math.floor((month.left + spent) / shares));
  const today: Today = plan ? { share, spent: spent - plan.amount, left: plan.amount, plan } : { share, spent, left: Math.max(0, share - spent) };
  return { month, today, shares };
}

export const categoryState = (c: Category, spends: Spend[], now: Date) => dayTotals(c, spends, now).month;
export const todayState = (c: Category, spends: Spend[], now: Date): Today => dayTotals(c, spends, now).today;

export const monthState = (cats: Category[], spends: Spend[], now: Date) =>
  budgetState(
    cats.reduce((n, c) => n + c.limit, 0),
    cats.reduce((n, c) => n + (monthTotals(spends, c.id, now)?.spent ?? 0), 0),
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

/** Cumulative spend at the end of each day so far, starting from zero. */
export function cumulative(cats: Category[], spends: Spend[], now: Date): number[] {
  const last = now.getDate();
  const byDay = new Array<number>(last + 1).fill(0);
  for (const c of cats) {
    const days = monthTotals(spends, c.id, now)?.paidDays;
    if (!days) continue;
    for (let d = 1; d <= last; d++) byDay[d] += days[d];
  }
  let run = 0;
  return byDay.map((n) => (run += n));
}

/** The store's goal before they choose one, and after they remove it. */
export const NO_GOAL: Omit<Goal, 'startedOn'> = { name: '', target: 0, planDays: 0, picture: undefined, id: undefined, wallet: undefined, paused: undefined };
/** False until there is an amount and a date to work towards. */
export const hasGoal = (g: Goal) => g.target > 0 && g.planDays > 0;
/** Its name for a sentence, or nothing while there is none. */
export const goalName = (g: Goal) => (hasGoal(g) ? g.name : undefined);
/** The day they want it by. */
export const goalBy = (g: Pick<Goal, 'startedOn' | 'planDays'>) => { const d = new Date(`${g.startedOn}T00:00:00`); d.setDate(d.getDate() + Math.round(g.planDays)); return d; };
const MONTH = 365 / 12;
/**
 * People are paid by the month, so saving is only ever said by the month, rounded up to ₹10. The goal itself counts in days.
 * About three months is three payments, so what we say each month always adds up to the goal. This is the plan on the day a
 * goal is made. What it needs from today on is `goalState(...).monthly`.
 */
export const monthlyPlan = (g: Pick<Goal, 'target' | 'planDays'>) => {
  if (g.target <= 0 || g.planDays <= 0) return 0;
  const months = g.planDays / MONTH;
  const whole = Math.round(months);
  const payments = Math.max(1, Math.abs(months - whole) < 0.2 ? whole : months);
  return Math.min(g.target, Math.ceil(g.target / payments / 10) * 10);
};

/** The id a goal's payments carry. A goal made before goals had ids is the only one there was. */
export const goalId = (g: Goal) => g.id ?? 'goal';
export const goalsOf = (l: Goals): Goal[] => [l.goal, ...(l.otherGoals ?? [])].filter(hasGoal);
/** The one that is needed first comes first, whichever is picked: the bank's money and a month's room go to it before the others. */
export const byDay = (goals: Goal[]): Goal[] => [...goals].sort((a, b) => +goalBy(a) - +goalBy(b) || goalId(a).localeCompare(goalId(b)));
/** With more, nothing is left for any of them. */
export const MOST_GOALS = 4;
export const roomForGoal = (l: Goals) => goalsOf(l).length < MOST_GOALS;
/** The same ledger with another of their goals picked. */
export function withPicked<L extends Goals>(l: L, id: string): L {
  const goal = (l.otherGoals ?? []).find((g) => goalId(g) === id);
  return goal ? { ...l, goal, otherGoals: [...l.otherGoals!.filter((g) => g !== goal), ...(hasGoal(l.goal) ? [l.goal] : [])] } : l;
}

/**
 * The goal by their own hand, whatever the bank holds: what they paid for it, what they promised its virtual wallet, and where that came
 * from. A payment for the goal leaves the wallet, as far as the wallet reaches, and the rest of it came out of free money.
 * Undoing a payment, or a refund, puts the money back by itself, because all of it is worked out from the rows each time.
 */
export type Wallet = { paid: number; promised: number; from: Record<Exclude<WalletRow['by'], 'out'>, number>; /** Paid for the goal without coming out of the wallet. */ beside: number; payments: Spend[]; /** What `from` is made of, oldest first. */ lots: Lot[] };
type Lot = { id: string; at: string; by: Exclude<WalletRow['by'], 'out'>; amount: number };
export function walletOf(g: Goal, spends: Spend[], now: Date): Wallet {
  const until = +now;
  const payments = !hasGoal(g) ? [] : spends.filter((s) => s.goal === goalId(g) && s.source !== 'plan' && s.amount > 0 && Date.parse(s.at) <= until).sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
  const paid = payments.reduce((n, s) => n + s.amount, 0);
  const lots: Lot[] = [];
  let inside = 0;
  /** The newest go first, so what came on paydays long ago stays told as that. */
  const letGo = (amount: number) => {
    for (let i = lots.length - 1; i >= 0 && amount > 0; i--) { const n = Math.min(lots[i].amount, amount); lots[i].amount -= n; amount -= n; }
  };
  const rows = [...(g.wallet ?? []).map((r) => ({ t: Date.parse(r.at), r })), ...payments.map((s) => ({ t: Date.parse(s.at), s }))].filter((x) => x.t <= until).sort((a, b) => a.t - b.t);
  let beside = 0;
  for (const x of rows) {
    if ('s' in x) { const n = Math.min(inside, x.s.amount); inside -= n; beside += x.s.amount - n; }
    else if (x.r.by === 'out') { const n = Math.min(inside, x.r.amount); inside -= n; letGo(n); }
    else { inside += x.r.amount; lots.push({ id: x.r.id, at: x.r.at, by: x.r.by, amount: x.r.amount }); }
  }
  // A goal made smaller, or paid for faster than planned, needs no more than the rest of it.
  const promised = Math.min(inside, Math.max(0, g.target - paid));
  letGo(inside - promised);
  const from = { pay: 0, skip: 0, free: 0, left: 0, had: 0 };
  for (const l of lots) from[l.by] += l.amount;
  return { paid, promised, from, beside, payments, lots: lots.filter((x) => x.amount > 0) };
}

/**
 * True while the start of the month is missing: the person joined partway through and hasn't added what
 * they spent before that. Any amount called comfortable would be too high.
 */
export const missingStart = (l: { goal: Goal; spends: Spend[]; joinedOn?: string }, now: Date) => {
  // A goal can be chosen or changed long after they joined. Installs from before `joinedOn` have only the goal's date.
  const start = l.joinedOn ?? l.goal.startedOn;
  if (!inMonth(start, now) || Number(start.slice(8, 10)) <= 1) return false;
  const first = indexOf(l.spends).earliestNonPlan.get(now.getFullYear() * 12 + now.getMonth());
  return first === undefined || first >= start;
};

/** What of a skip is in the goal's wallet. The rest stayed in its budget. */
export const toGoal = (s: Skip) => s.goal ?? 0;
/** The goals whose wallet a skip went to, whichever is picked now. A finished goal still got it. */
export const goalsOfSkip = (l: Goals & { pastGoals?: Goal[] }, id: string): Goal[] => [...goalsOf(l), ...(l.pastGoals ?? [])].filter((g) => g.wallet?.some((r) => r.id === id));
/** A few amounts by the goal each one went to, in the order they came. `name` is the one it had then, for a goal that is gone. */
export function byGoal(l: Goals & { pastGoals?: Goal[] }, sent: { amount: number; to?: string; goal: string }[]): { name: string; amount: number }[] {
  const all = [...goalsOf(l), ...(l.pastGoals ?? [])];
  const sums = new Map<string, number>();
  for (const s of sent) { const name = all.find((g) => goalId(g) === s.to)?.name ?? s.goal; sums.set(name, (sums.get(name) ?? 0) + s.amount); }
  return [...sums].map(([name, amount]) => ({ name, amount }));
}

export type Verdict = {
  before: BudgetState;
  today: Today;
  /** They set money aside for this. */
  plan?: Spend;
  /** What not buying it really leaves over. Less than the price when the budget doesn't have that much. */
  keeps: number;
  after: { left: number; perDay: number; overBy: number; tone: BudgetTone };
  /** Within today's share: buying it doesn't lower what is left for each coming day. */
  fits: boolean;
  rentDays?: number;
};

/** Everything the decision card shows. The language model never does this arithmetic. */
export function weigh(
  amount: number,
  category: Category,
  spends: Spend[],
  profile: Profile,
  now: Date,
  item = '',
): Verdict {
  const { month: before, today: day, shares } = dayTotals(category, spends, now);
  const plan = day.plan && meant(day.plan, { merchant: item, amount }) ? day.plan : undefined;
  // Anything else bought on a planned day gets what an ordinary day would.
  const share = Math.max(0, Math.floor((before.left + day.spent) / shares));
  const today: Today = day.plan && !plan ? { share, spent: day.spent, left: Math.max(0, share - day.spent) } : day;
  const free = plan?.amount ?? 0;
  const left = before.left + free - amount;
  const remaining = Math.max(1, shares - 1);
  // Only money the budget still has can go anywhere else.
  const keeps = Math.min(amount, Math.max(0, before.left + free));
  return {
    before,
    today,
    ...(plan && { plan }),
    keeps,
    after: { left, perDay: Math.max(0, Math.floor(left / remaining)), overBy: Math.max(0, -left), tone: toneOf(left, before.limit) },
    fits: amount <= today.left,
    rentDays: profile.rent ? amount / (profile.rent / 30) : undefined,
  };
}

export type Payment = Spend & { textAt?: string; deliveredAt?: number; limitAfter?: number; matchedIds?: string[]; mailName?: true; possibleDuplicateOf?: string; reservation?: Spend };

const sourceId = (s: Spend) => `${s.source}:${s.id}`;
const name = (s: Spend) => s.merchant.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]/gu, '');
/** A message can say "Domino's" where the statement has "JUBILANT FOODWORKS". */
const brand = (s: Spend) => name({ ...s, merchant: knownPayee(s.merchant)?.name ?? s.merchant });
/** One name inside the other, as whole words: "Cab" is in "Uber Cab", but "tea" is not in "Steak house". */
type Named = Pick<Spend, 'merchant'>;
function within(a: Named, b: Named) {
  const x = words(a), y = words(b);
  return x.trim() !== '' && y.trim() !== '' && (x.includes(y) || y.includes(x));
}
const words = (s: Named) => ` ${s.merchant.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim()} `;
/** Things that are never each other. A dish is left out, because a pizza can be the dinner. */
const MEALS = [/breakfast|nashta|नाश्त|नाष्ट/, /lunch|लंच/, /dinner|डिनर/, /\b(snacks?|tea|chai|coffee)\b|चाय|चहा|कॉफ/];
const GOODS = [/shoe|जूत|शूज/, /shirt|शर्ट/, /dress|ड्रेस/, /jeans|जींस/, /headphone|earphone|हेडफ/, /(?<!head|ear)phone|(?<!हेड|इयर)फ़?ोन/, /\bwatch|घड़ी|घड्याळ/, /\bbag|बैग|बॅग/];
const differ = (a: Named, b: Named) => [MEALS, GOODS].some((kinds) => {
  const [x, y] = [a, b].map((s) => kinds.findIndex((r) => r.test(s.merchant.toLowerCase())));
  return x >= 0 && y >= 0 && x !== y;
});
/** Whether a payment is the thing they planned. A lunch or a tea on the day of a dinner is not the dinner. */
export const meant = (plan: Spend, paid: Named & { amount: number }) => !differ(plan, paid) && (paid.amount >= plan.amount * 0.4 || within(plan, paid));
const told = (s: Spend) => s.source === 'moment' || s.source === 'voice' || s.source === 'manual';

// A reader update can distinguish a mandate ID from a reference. The inbox row itself is unchanged.
const inboxRow = (s: Spend) => s.ref && s.id.endsWith('-' + s.ref) ? s.id.slice(0, -s.ref.length - 1) : s.id;
const sameMessage = (a: Spend, b: Spend) => a.source === 'sms' && b.source === 'sms' && a.id.includes('-row-') && inboxRow(a) === inboxRow(b);

/** A payment first told by an email from the bank. Its words stay on this phone. */
const mailId = (s: Pick<Spend, 'id'>) => s.id.startsWith('mail-');
export const fromMail = (s: Pick<Payment, 'id' | 'mailName'>) => mailId(s) || !!s.mailName;
const stated = (s: Payment) => s.source === 'statement' || !!s.matchedIds?.some((id) => id.startsWith('statement:'));
const mailed = (s: Payment) => mailId(s) || !!s.matchedIds?.some((id) => id.startsWith('sms:mail-'));
const texted = (s: Payment) => (s.source === 'sms' && !mailId(s)) || !!s.matchedIds?.some((id) => id.startsWith('sms:') && !id.startsWith('sms:mail-'));
/** Nothing but an email told of it, so it goes when they stop reading email. */
export const onlyMail = (s: Payment) => mailId(s) && !s.matchedIds?.some((id) => !id.startsWith('sms:mail-'));

/** The Gmail ids of the emails that told of it. */
export const mailIds = (s: Payment) => [s.id, ...(s.matchedIds ?? []).map((id) => id.replace(/^sms:/, ''))].filter((id) => id.startsWith('mail-')).map((id) => id.slice(5));

/** What they told us on the card before paying exactly that. `told` holds only this visit to the shop: an equal amount from any other time may be another purchase. */
export const toldFor = (paid: Spend, told: Payment[]) =>
  told.findLast((s) => s.source === 'moment' && !s.matchedIds && s.categoryId === paid.categoryId && paidOf(s) === paidOf(paid));

export function combinePayments(keep: Payment, other: Payment): Payment {
  const ids = new Set(keep.matchedIds);
  ids.add(sourceId(other));
  other.matchedIds?.forEach((id) => ids.add(id));
  const open = keep.needsReview !== false && !keep.planned && keep.place?.by !== 'you';
  const bank = other.source === 'sms' && other.purpose && open;
  const account = keep.account?.endsWith(' card') && other.account && maybeSame(keep.account, other.account) ? other.account : keep.account ?? other.account;
  // A statement often says only the day. Prefer the bank's time, then the earlier of its two alerts.
  const incomingBank = other.source === 'sms' && !other.collection && (keep.source === 'statement' || keep.source === 'sms');
  const hasBank = mailed(keep) || texted(keep);
  const useTime = incomingBank && (keep.collection || !hasBank ||
    (!other.deliveredAt && (keep.deliveredAt || Date.parse(other.at) < Date.parse(keep.at))));
  // Until a statement arrives, the existing message reader still shows the earlier alert.
  const alertTime = useTime ? other.at : keep.at;
  const textTime = keep.textAt ?? (texted(keep) && !keep.deliveredAt ? keep.at :
    incomingBank && !mailId(other) && !other.deliveredAt ? other.at : undefined);
  const at = (stated(keep) || stated(other)) && textTime ? textTime : alertTime;
  // Keep what they said or chose. For bank rows prefer a known shop, then a name, then the text over mail.
  const quality = (s: Spend) => name(s) === 'unknownpayee' ? 0 : knownPayee(s.merchant) ? 2 : 1;
  const better = incomingBank && open && !operates(other.merchant, keep.merchant) &&
    (operates(keep.merchant, other.merchant) || !hasBank || quality(other) > quality(keep) ||
    (quality(other) === quality(keep) && !mailId(other) && !texted(keep)));
  const refunded = keep.refunded ?? other.refunded;
  // The name that wasn't chosen is how to find it in the bank's own list.
  const shown = better ? other.merchant : keep.merchant;
  const called = better ? other.written ?? keep.written ?? keep.merchant : keep.written ?? other.written ?? (other.source === 'sms' ? other.merchant : undefined);
  const bankName = other.source === 'statement' ? other.written ?? writtenAs(other.merchant, shown) : stated(keep) ? keep.written : undefined;
  const written = bankName ?? writtenAs(called, shown, !!called && (called === keep.written || called === other.written));
  return { ...filled(keep, other), ...(textTime && textTime !== alertTime && !keep.textAt && (mailed(keep) || mailed(other)) && { textAt: textTime }),
    ...((written ?? keep.written ?? other.written) && { written }), at, ...(useTime && (keep.deliveredAt || other.deliveredAt) && { deliveredAt: other.deliveredAt }),
    ...(bank && other.collection && name(keep) === 'unknownpayee' && { merchant: other.merchant }),
    ...(incomingBank && keep.collection && { collection: undefined }), ref: sameMessage(keep, other) ? other.ref : keep.ref ?? other.ref, matchedIds: [...ids], ...(account && { account }),
    ...(better && { merchant: other.merchant, categoryId: other.categoryId, needsReview: other.needsReview, place: other.place, mailName: mailId(other) && other.merchant !== keep.merchant ? true : undefined }),
    ...(other.limitAfter !== undefined && { limitAfter: other.limitAfter }),
    ...(!keep.orderId && other.orderId && { orderId: other.orderId }),
    ...(other.card && { card: true }), ...(other.repeats && { repeats: true }), ...(!keep.item && other.item && { item: other.item }),
    ...(refunded && { refunded, amount: Math.round((paidOf(keep) - refunded.amount) / (keep.shared?.people ?? 1)) }),
    ...(bank && { purpose: other.purpose, categoryId: other.categoryId, place: undefined, needsReview: undefined }) };
}

/** Minutes an email may come behind the text. */
const LATE_MAIL = 180;
/** From here, one text and one email about the same payee, account and day are one payment however late either came: rent isn't paid twice a day. */
const ONCE_A_DAY = 2000;

// A corporate name may be given in full or by its initials, with or without the final Ltd.
function initialsOf(merchant: string) {
  if (!/\b(?:corporation|company|limited|ltd)$/i.test(merchant)) return;
  const letters = merchant.split(/\s+/).map((w) => w[0]).join('');
  if (letters.length >= 4) return knownPayee(letters)?.name ?? knownPayee(letters + 'L')?.name;
}

// One statement line per payment. A second occurrence is another purchase, even if the shop and amount are identical.
function statementMatch(a: Payment, b: Payment) {
  const line = b.source === 'statement' ? b : a;
  const alert = line === b ? a : b;
  if (stated(alert) || alert.source === 'upi_lite') return;
  if (alert.source === 'sms' && (mailId(alert) ? mailed(line) : texted(line))) return;
  if (line.account && alert.account && !maybeSame(line.account, alert.account)) return;
  const days = (Date.parse(line.at.slice(0, 10)) - Date.parse(alert.at.slice(0, 10))) / 86_400_000;
  const card = line.card || alert.card || (line.account && isCard(line.account));
  if (days !== 0 && !(days >= 1 && days <= 3 && card && line.account && alert.account)) return;
  const x = brand(line), y = brand(alert);
  if (!x || !y || x === 'unknownpayee' || y === 'unknownpayee') return 'possible';
  if (x === y || operates(line.merchant, alert.merchant) || operates(alert.merchant, line.merchant) ||
      (within(line, alert) && !(knownPayee(line.merchant) && knownPayee(alert.merchant)))) return 'statement';
  return 'possible';
}

/** Never attach a second bank payment just because an earlier match kept the name the person used. */
function match(a: Payment, b: Payment) {
  if (sameMessage(a, b)) return 'same';
  if (a.ref && b.ref) return;
  if (a.source === 'plan' || b.source === 'plan') return;
  if (b.source === 'statement' || (a.source === 'statement' && !texted(a) && !mailed(a))) return statementMatch(a, b);
  const minutes = Math.abs(Date.parse(a.at) - Date.parse(b.at)) / 60_000;
  // Every rule below requires the two rows to be on the same day or within 24 hours.
  if (minutes > 24 * 60) return;
  // Repeated SMS deliveries have different inbox IDs. A second swipe would change the available credit.
  if (minutes <= 120 && a.limitAfter !== undefined && a.limitAfter === b.limitAfter && a.account && a.account === b.account &&
      isCard(a.account) && !a.account.endsWith(' card') && texted(a) && texted(b) && (told(a) || brand(a) === brand(b))) return 'same';
  // A UPI screenshot can show a bank payment too. The same fare hours later is a separate trip.
  if (minutes > 5 && ((a.source === 'upi_lite' && b.account) || (b.source === 'upi_lite' && a.account))) return;
  if (a.account && b.account && !maybeSame(a.account, b.account)) return;
  // The bank's text and its email about one payment mostly come seconds apart. A payment takes one of each, so two equal ones stay two.
  const other = mailId(b) ? texted(a) && !mailed(a) : b.source === 'sms' && mailed(a) && !texted(a);
  if (other && minutes > LATE_MAIL) {
    const deliveryGap = Math.abs((a.deliveredAt ?? Date.parse(a.at)) - (b.deliveredAt ?? Date.parse(b.at)));
    if ((deliveryGap <= LATE_MAIL * 60_000 || paidOf(a) >= ONCE_A_DAY) && a.at.slice(0, 10) === b.at.slice(0, 10) &&
        a.account && a.account === b.account && brand(a) === brand(b) && name(a) !== 'unknownpayee') return 'echo';
    return;
  }
  const x = brand(a), y = brand(b);
  const [p, q] = [a, b].map((s) => knownPayee(s.merchant)?.name);
  const alike = x && y && (x === y || within(a, b) || (Math.min(x.length, y.length) >= 5 && (x.includes(y) || y.includes(x))) ||
    (p && initialsOf(b.merchant) === p) || (q && initialsOf(a.merchant) === q));
  if (other) {
    if (a.account && a.account === b.account && minutes <= 60 && (x === 'unknownpayee') !== (y === 'unknownpayee')) return 'echo';
    if (a.account && b.account && x !== y && x.replace(/ltd$/, 'limited') === y.replace(/ltd$/, 'limited')) return 'echo';
    if (a.account && b.account && (operates(a.merchant, b.merchant) || operates(b.merchant, a.merchant))) return 'echo';
    if (p && q && p !== q) return;
    if (alike && x !== 'unknownpayee' && (minutes <= 10 || (minutes <= LATE_MAIL && a.account && b.account))) return 'echo';
    // The same amount and hour can belong to two different people.
    return minutes <= 10 || (alike && minutes <= LATE_MAIL) ? 'possible' : undefined;
  }
  const sameDay = dayKey(new Date(a.at)) === dayKey(new Date(b.at));
  const lender = a.collection ? a : b;
  const debit = a.collection ? b : a;
  if (sameDay && lender.collection && lender.purpose === 'loan' && debit.source === 'sms' && !debit.collection &&
      debit.account && name(debit) === 'unknownpayee' && !debit.matchedIds && !lender.matchedIds) return 'same';
  const nearby = minutes <= 120 && (told(a) || told(b));
  const receipt = a.source === 'sms' && b.source === 'sms' && !!a.collection !== !!b.collection && a.purpose === b.purpose && a.purpose;
  if (!sameDay && !nearby && !(receipt && minutes <= 24 * 60)) return;
  const seenSource = a.matchedIds?.some((id) => id.startsWith(b.source + ':'));
  if (a.source === 'sms' && b.source === 'sms' && !seenSource) {
    // Only a confirmation and a debit can be twins. Never combine two equal instalments by amount alone.
    if (receipt && (alike || !knownPayee(a.merchant) || !knownPayee(b.merchant))) return 'same';
    if (a.ref && a.id === b.id + '-' + a.ref) return 'same';
    // The previous app saved the arrival time and amount, without the inbox row id.
    if (b.id.startsWith(a.id + '-row-')) return 'same';
    if (alike && minutes <= 5 && !mailId(a) && !mailId(b) && !a.id.includes('-row-') && !b.id.includes('-row-') && x !== 'unknownpayee') return 'same';
  }
  if (a.source === b.source || seenSource) return alike && minutes <= 5 ? 'possible' : undefined;
  if (alike && x !== 'unknownpayee' && y !== 'unknownpayee') return 'same';
  if (told(a) && b.source === 'sms' && minutes <= 10 && a.categoryId === b.categoryId &&
      !b.needsReview && knownPayee(b.merchant) && !knownPayee(a.merchant)) return 'same';
  return nearby ? 'possible' : undefined;
}

// Document extraction can return several identical rows and no document row ids.
export function withIds(rows: Payment[]) {
  const seen = new Map<string, number>();
  return rows.map((s) => {
    if (s.id) return s;
    const key = [s.source, s.at, paidOf(s), s.ref || name(s)].join('-');
    const n = (seen.get(key) ?? 0) + 1;
    seen.set(key, n);
    return { ...s, id: key + '-' + n };
  });
}

export function mergeSpends(ledger: Payment[], incoming: Spend[]) {
  const duplicates: Spend[] = [];
  if (!incoming.length) return { ledger, added: [], duplicates };
  const rows = ledger.slice();
  const refs = new Map<string, number>();
  const reference = (s: Spend) => s.ref + ':' + paidOf(s);
  const ids = new Map<string, number>();
  const amounts = new Map<number, number[]>();
  const index = (s: Payment, i: number) => {
    if (s.ref) refs.set(reference(s), i);
    ids.set(sourceId(s), i);
    s.matchedIds?.forEach((id) => ids.set(id, i));
    const amount = paidOf(s);
    const group = amounts.get(amount);
    if (group) group.push(i);
    else amounts.set(amount, [i]);
  };
  rows.forEach(index);
  const incomingRows = withIds(incoming);
  // A later exact reference in this file has first claim on its alert.
  const reserved = new Set<number>();
  for (const s of incomingRows) {
    if (s.source !== 'statement') continue;
    const i = (s.ref ? refs.get(reference(s)) : undefined) ?? ids.get(sourceId(s));
    if (i !== undefined) reserved.add(i);
  }
  for (const s of incomingRows) {
    let twin = s.ref ? refs.get(reference(s)) : undefined;
    const id = ids.get(sourceId(s));
    if (twin === undefined && id !== undefined && !(s.ref && rows[id].ref && s.ref !== rows[id].ref)) twin = id;
    let possible: number | undefined;
    if (twin === undefined) {
      const matches = [];
      let line: number | undefined;
      let echo: number | undefined;
      let tied = false;
      const gap = (i: number) => Math.abs(Date.parse(rows[i].at) - Date.parse(s.at));
      for (const i of amounts.get(paidOf(s)) ?? []) {
        const how = match(rows[i], s);
        if (how === 'same') matches.push(i);
        if (how === 'statement' && !reserved.has(i) && (line === undefined || gap(i) < gap(line))) line = i;
        if (how === 'echo') {
          if (echo === undefined || gap(i) < gap(echo)) { echo = i; tied = false; }
          else if (gap(i) === gap(echo)) tied = true;
        }
        if (how === 'possible') possible = i;
      }
      if (line !== undefined) twin = line;
      else if (tied) possible = echo;
      else if (echo !== undefined) twin = echo;
      else if (matches.length === 1) twin = matches[0];
      else if (matches.length > 1) possible = matches[0];
    }
    if (twin !== undefined) {
      const old = rows[twin];
      if (id !== twin || (s.ref && !old.ref)) rows[twin] = combinePayments(old, s);
      // The same message read again, by a reader that may see more in it.
      else rows[twin] = filled(old, s);
      ids.set(sourceId(s), twin);
      if (s.ref) refs.set(reference(s), twin);
      duplicates.push(s);
    } else {
      const row = possible === undefined ? s : { ...s, possibleDuplicateOf: rows[possible].id };
      index(row, rows.length);
      rows.push(row);
    }
  }
  const changed = rows.length !== ledger.length || rows.some((s, i) => s !== ledger[i]);
  return { ledger: changed ? rows : ledger, added: rows.slice(ledger.length), duplicates };
}
