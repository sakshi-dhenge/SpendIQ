import { emptyBook, idOf, tell, type Book, type Tell } from './about.ts';
import type { Verdict } from './aboutNotice.ts';
import { withSample } from './aboutSample.ts';
import { goalEachMonth } from './budgets.ts';
import { dayKey, NO_GOAL } from './money.ts';
import { moneyNow } from './moneyNow.ts';
import { DEMO_NOW, OTHER_SAMPLE_CARD, SAMPLE_BANK, SAMPLE_GOAL, seedCategories, seedGoal, seedOtherGoals, seedProfile, seedSkips, seedSpends, seedTold } from './seed.ts';
import { earlierSpends } from './seedEarlier.ts';
import type { Category, Goal, Profile, Skip, Spend, Told, WalletRow } from './types.ts';

/**
 * The live demo's month for a visitor who answered the first questions: their pay, bills and goal, with the sample month's payments fitted
 * around them. Every budget keeps the share of it that was spent, so the same alerts have something to say, and the bank holds what the
 * card, the bills, the budgets and the virtual wallet need, and something free besides. The app works out all the rest from these.
 */
export type Yours = { profile: Pick<Profile, 'monthlyPay' | 'rent'>; categories: Category[]; goal: Goal; otherGoals: Goal[]; spends: Spend[]; skips: Skip[]; told: Told[]; book: Book; verdicts: Verdict[] };

const DAY = 86_400_000;
const STEP = 500;
/** Below this pay nobody is given a gym or an insurance. */
const MODEST = 30_000;
/** What the budgets take of the money that is left after bills and the goal, and how far from the sample's they go. */
const SPENDS = 0.6, MOST = 3;
/** The day of the sample's last known balance. A pay that comes later in the month hasn't come yet. */
const LAST_SEEN = '2026-12-25T16:05:00';
const seedTotal = seedCategories.reduce((n, c) => n + c.limit, 0);
const to = (step: number, n: number) => Math.round(n / step) * step;
const at = (day: string) => new Date(`${day}T00:00:00`);

/** The last working day of a month, or the day itself where the month has it. */
function payDate(year: number, month: number, day: number | 'last'): string {
  const end = new Date(year, month + 1, 0);
  if (day !== 'last') return dayKey(new Date(year, month, Math.min(day, end.getDate())));
  while (end.getDay() === 0 || end.getDay() === 6) end.setDate(end.getDate() - 1);
  return dayKey(end);
}

export function yourMonth(told: Tell[]): Yours {
  const now = new Date(DEMO_NOW);
  const said = <K extends Tell['key']>(key: K) => told.find((t) => t.key === key) as Extract<Tell, { key: K }> | undefined;
  const bill = (subject: string) => told.reduce((n, t) => (t.key === 'bill' && t.subject === subject ? n + t.value.amount : n), 0);
  const bills = told.reduce((n, t) => (t.key === 'bill' ? n + t.value.amount : n), 0);
  /** "No insurance" is an answer too. */
  const answered = (subject: string) => told.some((t) => t.key === 'bill' && t.subject === subject);
  // Somebody who left out the salary gets one that their bills fit in.
  const pay = said('pay')?.value ?? Math.max(seedProfile.monthlyPay, to(1000, bills * 2));
  const wish = said('goal')?.value;
  const wanted = wish?.name ? wish : undefined;
  const room = Math.max(0, pay - bills - goalEachMonth(wanted, now));

  const share = Math.min(MOST, (room * SPENDS) / seedTotal);
  const fit = new Map<string, number>();
  const categories = seedCategories.map((c): Category => {
    const limit = Math.max(STEP, to(STEP, c.limit * share));
    fit.set(c.id, limit / c.limit);
    const usual = to(100, limit * 1.2);
    return { ...c, limit, goal: c.goal.kind === 'save' ? { kind: 'save', usual, amount: usual - limit } : c.goal };
  });
  const all = categories.reduce((n, c) => n + c.limit, 0) / seedTotal;
  const scaled = (amount: number, id: string) => Math.max(1, Math.round(amount * (fit.get(id) ?? all)));

  const fund = answered('sip') ? bill('sip') : pay - bills < MODEST / 2 ? 0 : Math.max(STEP, to(STEP, 3000 * all));
  /** Set by their own answers, or by what they earn. */
  const FIXED: Record<string, number> = { 'HDFC Mutual Fund': fund, 'Bajaj Finance': bill('emi'), 'HDFC Life': answered('insurance') ? bill('insurance') : pay < MODEST ? 0 : 850, 'Gym membership': pay < MODEST ? 0 : 1200 };
  /** The sample's second goal is for emergencies too, and without a first one there is no second. */
  const others = !!wanted && !/emergen/i.test(wanted.name) && fund > 0;
  /** What leaves every month and has no payment in the sample. The last three were paid, as the salary was. */
  const monthly = [{ subject: 'rent', merchant: 'House rent', day: 3 }, { subject: 'family', merchant: 'Money for home', day: 2 }].flatMap(({ subject, merchant, day }): Spend[] => {
    const amount = bill(subject);
    const own = told.find((t) => t.key === 'bill' && t.subject === subject && t.value.day)?.value as { day?: number } | undefined;
    return amount ? [10, 11, 12].map((m): Spend => ({ id: `yours-${subject}-${m}`, at: `2026-${m}-${String(Math.min(own?.day ?? day, 25)).padStart(2, '0')}T10:05:00`, merchant, categoryId: 'other', amount, source: 'sms', how: 'upi', account: SAMPLE_BANK })) : [];
  });
  const spends = [...monthly, ...[...earlierSpends, ...seedSpends].flatMap((s): Spend[] => {
    // The flight was for the sample's own goal.
    if (s.goal === SAMPLE_GOAL) return [];
    const fixed = FIXED[s.merchant];
    const amount = fixed ?? (s.repeats ? s.amount : scaled(s.amount, s.categoryId));
    if (!amount) return [];
    return [{ ...s, amount, ...(s.shared && { shared: { ...s.shared, paid: amount * s.shared.people } }), ...(!others && s.merchant === 'HDFC Mutual Fund' && { goal: undefined }), ...(s.merchant === 'Bajaj Finance' && { item: 'EMI' }) }];
  })];

  const skips = seedSkips.map((s): Skip => ({ ...s, amount: scaled(s.amount, s.categoryId) }));
  const target = wanted ? wanted.amount || 20_000 : 0;
  const planDays = wanted?.by ? Math.max(60, Math.round((+at(wanted.by) - +at(seedGoal.startedOn)) / DAY)) : seedGoal.planDays;
  // Two paydays' worth and what was skipped, and never so much that the goal is nearly reached.
  const each = Math.max(100, to(100, Math.min(target * 0.12, pay * 0.09)));
  const byPay = seedGoal.wallet!.filter((r) => r.by === 'pay').map((r): WalletRow => ({ ...r, amount: each }));
  let left = target * 0.2;
  const bySkip = skips.flatMap((s): WalletRow[] => { if (s.amount > left) return []; left -= s.amount; return [{ id: s.id, at: s.at, amount: s.amount, by: 'skip' }]; });
  // "Not sure yet" means none, and the app says so.
  const goal: Goal = wanted
    ? { id: 'goal', name: wanted.name, startedOn: seedGoal.startedOn, ...(/\bgoa\b|beach/i.test(wanted.name) && { picture: seedGoal.picture }), target, planDays, wallet: [...byPay, ...bySkip] }
    : { startedOn: seedGoal.startedOn, planDays, ...NO_GOAL, wallet: [] };
  const kept = new Set(bySkip.map((r) => r.id));
  const otherGoals = others ? seedOtherGoals.map((g) => ({ ...g, target: Math.max(5000, to(5000, g.target * all), to(5000, fund * 12)) })) : [];

  const payday = said('payday')?.value ?? 1;
  const came = [9, 10, 11].map((m) => `${payDate(2026, m, payday)}T08:55:00`).filter((d) => d < LAST_SEEN).slice(-2);
  const headphones = spends.find((s) => s.account === OTHER_SAMPLE_CARD)?.amount ?? 0;
  const other = seedTold.filter((t) => t.kind !== 'came' && t.kind !== 'balance').map((t): Told => {
    if (t.kind === 'bill paid') return { ...t, amount: headphones };
    if (t.kind !== 'bill') return t;
    const amount = t.account === OTHER_SAMPLE_CARD ? headphones : to(10, t.amount * all);
    return { ...t, amount, least: Math.max(1, to(10, amount * 0.05)) };
  });
  const bank = (amount: number): Told[] => [...came.map((d): Told => ({ kind: 'came', account: SAMPLE_BANK, at: d, amount: pay, pay: 'said' })), { kind: 'balance', account: SAMPLE_BANK, at: LAST_SEEN, amount }, ...other];
  // Whatever already has a job is asked of the app itself, so the bank always covers it.
  const PLENTY = 100_000_000;
  const rent = bill('rent');
  const months = { profile: { ...(rent && { rent }) }, categories, goal, otherGoals, spends, ...(said('payday') && { payday }) };
  const busy = PLENTY - (moneyNow({ ...months, told: bank(PLENTY) }, now).free?.free ?? 0);
  const free = Math.max(0, to(10, Math.min(pay * 0.3, room * 0.5)));

  const facts = tell(emptyBook, [
    ...told.filter((t) => t.key !== 'goal' && t.key !== 'pay'),
    { key: 'pay', value: pay },
    ...(wanted ? [{ key: 'goal' as const, value: { name: goal.name, amount: target, by: wanted.by ?? dayKey(new Date(+at(goal.startedOn) + planDays * DAY)) } }] : []),
  ], 'said', now);
  // On the sample's clock the sample's own answers would be added, so those they didn't give themselves are marked as removed.
  const sample = withSample({ book: emptyBook, verdicts: [] }, 'en-IN');
  const have = new Set(facts.facts.map(idOf));
  const removed = [...sample.book.facts.map(idOf), ...sample.verdicts.map((v) => idOf({ key: 'worth', subject: v.subject }))].filter((x) => !have.has(x));
  return {
    profile: { monthlyPay: pay, ...(rent && { rent }) }, categories, goal, otherGoals, spends, skips: skips.map((s) => ({ ...s, goal: kept.has(s.id) ? s.amount : 0 })),
    told: bank(busy + free), book: { ...facts, removed: [...new Set(removed)] }, verdicts: [],
  };
}
