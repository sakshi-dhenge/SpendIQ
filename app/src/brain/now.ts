import { asOf } from '../core/days.ts';
import type { App } from '../core/apps.ts';
import { jobCards } from '../core/jobCards.ts';
import type { JobState } from '../core/jobs.ts';
import { dueDay, longDate, monthName, onDate, tillMonthEnd } from '../core/format.ts';
import { countsAsSpent, categoryState, dayKey, goalsOfSkip, hasGoal, inMonth, missingStart, monthState, toGoal, type Payment } from '../core/money.ts';
import { canAdd, goalState, maybeForGoal, payOffer } from '../core/goal.ts';
import type { Did, Step } from '../core/plan.ts';
import { NO_BUDGET, placeFor } from '../core/merchants.ts';
import { canStop, mayStop, running, standing, upcoming, type Choices, type Upcoming } from '../core/repeats.ts';
import { paidOf } from '../core/share.ts';
import { isSkip, sumOf } from '../core/skips.ts';
import type { Category, Goal, Lang, Profile, Skip, Spend, Told, Wish, Visit } from '../core/types.ts';
import { accountsNow } from '../core/accounts.ts';
import { comesFirst, underCushion } from '../core/moneyNow.ts';
import { bankOf, isCard } from '../core/banks.ts';
import { accountCopy, firstWords } from '../i18n/accounts.ts';
import { coachCopy } from '../i18n/coach.ts';
import { detailsCopy } from '../i18n/details.ts';
import { goalCopy } from '../i18n/goal.ts';
import { planCopy } from '../i18n/plan.ts';
import { categoryWords } from '../i18n/words.ts';
import { insightWords } from '../i18n/insights.ts';
import { skipAmount } from '../i18n/skips.ts';
import type { Choice as DailyChoice } from './found/types.ts';
import { cantWait, insightsOf } from './insights/index.ts';
import { learn } from './traits.ts';

/**
 * Decides when the app speaks, for Home and for the notifications alike. Pure and on-device: every card is something the
 * ledger can back up, and most hours have none. A card is here because it can be acted on, or because they asked for it.
 */
export type CardAction =
  | { kind: 'open'; route: string }
  | { kind: 'talk'; categoryId: string }
  | { kind: 'ask'; question: string }
  /** Changes to the month, made together and undone together. */
  | { kind: 'do'; about: string; steps: Step[] }
  /** The planned thing happened, for this much. */
  | { kind: 'came_to'; spendId: string; amount: number }
  /** It came to something else. Home asks how much, then sends `came_to`. */
  | { kind: 'how_much'; spendId: string }
  /** The planned thing isn't happening, or didn't. */
  | { kind: 'off'; spendId: string }
  | { kind: 'same'; first: string; second: string; same: boolean }
  /** Not this time, so `what` isn't brought up again. */
  | { kind: 'leave'; what: string };
export type Choice = { label: string; do: CardAction };

export type NowCard = {
  id: string;
  kind: Kind;
  score: number;
  /** The budget it is about, or "goal": what "stop telling me about it" would silence. */
  about?: string;
  /** Short reason shown above the title, so a suggestion never feels random. Empty when the title is the reason. */
  why: string;
  title: string;
  body: string;
  fraction?: number;
  /** Green is only for money that was saved. */
  tone: 'ink' | 'low' | 'saved';
  /** The insight it comes from, by the name of its rule. */
  insight?: string;
  /** Where a tap on the card leads. */
  action?: Choice;
  /** One to three answers, the main one last. */
  choices?: Choice[];
  /** A plan that can be kept or cancelled from the card. `asking` once they are back from cancelling it. */
  charge?: { due: Upcoming; asking: boolean };
};
export type Draft = Omit<NowCard, 'score'>;

export type DayPart = 'morning' | 'day' | 'evening' | 'night';
type Kind = 'bill' | 'costs' | 'after_plan' | 'went' | 'wish' | 'plan_day' | 'over' | 'risk_hour' | 'watch' | 'debit' | 'same' | 'pay' | 'spent' | 'left' | 'cushion' | 'kept' | 'learn' | 'reached' | 'review';
type Rule = {
  score: number;
  /** Where it moves to at some hours. */
  at?: Partial<Record<DayPart, number>>;
  /** They set this up themselves, so it comes even after "stop telling me about food". Everything else is our idea, and stays away. */
  asked?: true;
  /** Our idea, and it would question a budget again on a day they already skipped something in it. */
  rests?: true;
};

/** Every reason to speak, and which goes first. */
export const RULES: Record<Kind, Rule> = {
  went: { score: 97, asked: true },
  plan_day: { score: 95, asked: true },
  after_plan: { score: 94, asked: true },
  // Until they answer, the cards below may count one payment twice.
  same: { score: 93 },
  over: { score: 92, rests: true },
  // Waiting a day costs money.
  bill: { score: 95, asked: true },
  costs: { score: 92.5, asked: true },
  debit: { score: 91 },
  risk_hour: { score: 89, rests: true },
  // They wanted it a day ago, so it can wait for what is about this hour.
  wish: { score: 88.5, asked: true },
  // Their pay is whole only for a few days, and only they can say what a payment was for.
  pay: { score: 90 },
  cushion: { score: 88.8, asked: true },
  spent: { score: 86 },
  left: { score: 84 },
  kept: { score: 78 },
  watch: { score: 74, at: { day: 88 }, asked: true },
  learn: { score: 73 },
  reached: { score: 71 },
  review: { score: 58 },
};
/** From this score up, a card can't wait: a renewal tomorrow, the usual ordering hour, an overspent budget. */
export const URGENT = 88;

export type Ledger = {
  found?: DailyChoice;
  categories: Category[]; spends: Payment[]; skips: Skip[]; wishes: Wish[]; goal: Goal; otherGoals?: Goal[]; joinedOn?: string; profile: Profile;
  choices?: Choices;
  opened?: Record<string, Date>;
  /** The traits the person removed. A card must never bring one back. */
  forgotten?: string[];
  /** What they asked us to stop raising: a budget's id, or "goal". */
  quiet?: string[];
  log?: Did[];
  /** The last day something was said or put aside, by what it was. */
  said?: Record<string, string>;
  /** Two rows that may be one payment. */
  same?: [Payment, Payment];
  /** What the banks last said about balances and card bills. */
  told?: Told[];
  /** Which card each account is, where they picked it. */
  cards?: Record<string, string>;
  /** The day their pay comes, when they or their messages told it. */
  payday?: number | 'last';
  jobs?: JobState;
  /** "Tell me when food passes 3,000." */
  tells?: { categoryId: string; amount: number }[];
  /** The shops' apps on this phone. Not set where the phone can't say. */
  apps?: App[];
  /** When each app they left on was opened in the last two weeks. The phone counts, and it stays there. */
  visits?: Visit[];
  demo?: boolean;
};

export { upcoming, type Upcoming } from '../core/repeats.ts';

/** Covering less than this of a budget that is over isn't worth a tap. */
const WORTH_LENDING = 100;
const byAmount = (a: Upcoming, b: Upcoming) => b.amount - a.amount;

/** Tomorrow's charges that are still worth a word, largest first. */
export const leavingTomorrow = (l: Pick<Ledger, 'spends' | 'choices'>, now: Date) =>
  upcoming(l.spends, now).filter((u) => u.inDays === 1 && standing(u, l.choices) === 'open').sort(byAmount);

const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const daysSince = (then: Date, now: Date) => Math.round((addDays(now, 0).getTime() - addDays(then, 0).getTime()) / 86_400_000);

/** Payments to check, newest first: yesterday's is easier to remember than one from October. */
export const toReview = (spends: Spend[]) =>
  spends.filter((s) => s.needsReview && countsAsSpent(s)).sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());
/** After this many days nobody remembers it, and it waits in the list where payments are added. */
const REMEMBERED_DAYS = 3;
/** Shops sort themselves, so Home asks only about real money that neither the rules nor AI could tell. */
const WORTH_ASKING = 500;

export const dayPart = (d: Date): DayPart => {
  const h = d.getHours();
  return h >= 5 && h < 11 ? 'morning' : h >= 11 && h < 17 ? 'day' : h >= 17 && h < 21 ? 'evening' : 'night';
};
/** A night out ends after midnight, so a person's day turns at 5 am. */
const theirDay = (d: Date) => addDays(d, d.getHours() < 5 ? -1 : 0);

/** The hours a habit shows itself in, and when a notification would be just ahead of it. */
const HABITS = {
  late_orders: { from: 18, until: 24, weekend: false, ahead: [19, 30] },
  weekend_shopper: { from: 11, until: 20, weekend: true, ahead: [11, 0] },
} as const;
export type HabitTime = { id: keyof typeof HABITS; about: string; /** The hour to speak on that day, or nothing on a day it doesn't happen. */ ahead?: Date; on: boolean };
export function habitsOn(l: Ledger, now: Date): HabitTime[] {
  return learn(l.spends, l.skips, l.categories, l.profile.lang).flatMap((x) => {
    const id = x.id as keyof typeof HABITS;
    const h = HABITS[id];
    if (!h || !x.categoryId || l.forgotten?.includes(id)) return [];
    const today = !h.weekend || now.getDay() % 6 === 0;
    return [{ id, about: x.categoryId, on: today && now.getHours() >= h.from && now.getHours() < h.until, ...(today && { ahead: new Date(now.getFullYear(), now.getMonth(), now.getDate(), ...h.ahead) }) }];
  });
}

/** Days we go on asking how something planned turned out. Its money counts as spent until they say. */
const ASK_DAYS = 3;
const planned = (l: Ledger, now: Date) => l.spends.filter((s) => s.source === 'plan').map((s) => ({ s, ago: daysSince(new Date(s.at), theirDay(now)) })).filter((p) => p.ago >= 0 && p.ago <= ASK_DAYS);

const LEFT_UNTIL = 5;
/** Less than this isn't worth a question. */
const WORTH_ADDING = 100;
/** What last month's budgets finished with, once nothing in it is open, and only when all of that month is known. */
export function lastMonthLeft(l: Ledger, now: Date): { month: string; end: Date; left: number } | undefined {
  const end = asOf(1, now);
  const month = dayKey(end).slice(0, 7);
  const start = l.joinedOn ?? l.goal.startedOn;
  if (start.slice(0, 7) > month || missingStart(l, end) || !l.spends.some((s) => s.source !== 'plan' && inMonth(s.at, end))) return undefined;
  if (planned(l, now).some((p) => inMonth(p.s.at, end))) return undefined;
  // What went to the goal made its budget smaller, and once the month is settled that budget has its usual size again.
  const sent = (l.log ?? []).filter((d) => d.settled && !d.undone && inMonth(d.at, end)).flatMap((d) => d.steps).reduce((n, s) => n + (s.do === 'save' ? s.amount : 0), 0);
  return { month, end, left: monthState(l.categories, l.spends, end).left - sent };
}

/** Where the money from yesterday's or tonight's skips is now. A budget is only credited with what it still has. */
function whereKept(l: Ledger, now: Date) {
  const evening = now.getHours() >= 17 || now.getHours() < 5;
  if (!evening && dayPart(now) !== 'morning') return undefined;
  const day = dayKey(evening ? theirDay(now) : addDays(now, -1));
  const quiet = (x: string) => !!l.quiet?.includes(x);
  const mine = l.skips.filter((s) => s.amount > 0 && new Date(s.at) <= now && dayKey(theirDay(new Date(s.at))) === day && !quiet(s.categoryId));
  const inBudget = l.categories.map((c) => ({ c, n: Math.min(Math.max(0, categoryState(c, l.spends, now).left), mine.filter((s) => s.categoryId === c.id && inMonth(s.at, now)).reduce((n, s) => n + s.amount - toGoal(s), 0)) })).filter((x) => x.n > 0);
  const sent = quiet('goal') ? [] : mine.flatMap((s) => { const got = toGoal(s) ? goalsOfSkip(l, s.id)[0] : undefined; return got ? [{ amount: toGoal(s), name: got.name }] : []; });
  const inGoal = sent.reduce((n, s) => n + s.amount, 0);
  const goals = [...new Set(sent.map((s) => s.name))].join(', ');
  const last = mine.at(-1);
  const hour = last ? new Date(last.at).getHours() : 0;
  return { inBudget, inGoal, goals, how: sumOf(mine).how, when: evening ? 'today' as const : hour >= 18 || hour < 5 ? 'lastNight' as const : 'yesterday' as const };
}

type CachedNow = {
  at: number;
  categories: Ledger['categories'];
  skips: Ledger['skips'];
  wishes: Ledger['wishes'];
  goal: Ledger['goal'];
  otherGoals: Ledger['otherGoals'];
  joinedOn: Ledger['joinedOn'];
  profile: Ledger['profile'];
  choices: Ledger['choices'];
  opened: Ledger['opened'];
  forgotten: Ledger['forgotten'];
  quiet: Ledger['quiet'];
  log: Ledger['log'];
  said: Ledger['said'];
  same: Ledger['same'];
  told: Ledger['told'];
  payday: Ledger['payday'];
  jobs: Ledger['jobs'];
  demo: Ledger['demo'];
  result: NowCard[];
};
const nowCardsCache = new WeakMap<Payment[], CachedNow[]>();

/** Everything true and worth raising at this hour, the most important first. `light` skips rules that notifications never use. */
/** What to call two payments that may be one. Where the bank named nobody it is where each was read, and two of those read in the same place can't be told apart by anybody. */
function twoNames(two: [Payment, Payment], lang: Lang): [string, string] | undefined {
  const { bank, by } = detailsCopy[lang];
  const [a, b] = two.map((s) => (s.merchant === 'Unknown payee' ? bank(s.account ? bankOf(s.account) : '', s.id.startsWith('mail-') ? by.mail : by.text) : s.merchant));
  return a === b && two.every((s) => s.merchant === 'Unknown payee') ? undefined : [a, b];
}

export function nowCards(l: Ledger, now: Date, light = false): NowCard[] {
  const at = +now;
  if (!light) {
    const list = nowCardsCache.get(l.spends);
    const hit = list?.find((c) =>
      c.at === at && c.categories === l.categories && c.skips === l.skips && c.wishes === l.wishes &&
      c.goal === l.goal && c.otherGoals === l.otherGoals && c.joinedOn === l.joinedOn && c.profile === l.profile && c.choices === l.choices &&
      c.opened === l.opened && c.forgotten === l.forgotten && c.quiet === l.quiet && c.log === l.log &&
      c.said === l.said && c.same === l.same && c.told === l.told && c.payday === l.payday && c.jobs === l.jobs &&
      c.demo === l.demo);
    if (hit) return hit.result;
  }

  const lang = l.profile.lang;
  const t = coachCopy[lang].cards;
  const say = planCopy[lang];
  const words = (id: string) => categoryWords(lang, l.categories.find((c) => c.id === id) ?? { id: 'other', name: 'Other' });
  const cards: Draft[] = !light && l.jobs ? jobCards(l.jobs, { ...l, demo: !!l.demo }, now) : [];
  const part = dayPart(now);
  const goal = goalState(l, now);
  const wallet = goalCopy[lang];
  const unsure = missingStart(l, now);

  if (!light) {
    for (const { s, ago } of planned(l, now)) {
      const off = (label: string): Choice => ({ label, do: { kind: 'off', spendId: s.id } });
      if (!ago) {
        cards.push({ id: `plan-${s.id}`, kind: 'plan_day', about: s.categoryId, tone: 'ink', why: say.day.why, title: say.day.title(s.amount, s.merchant ? say.forItem(s.merchant) : words(s.categoryId).for), body: say.day.body, choices: [off(say.day.off)] });
      } else if (part !== 'night') {
        cards.push({
          id: `after-${s.id}`, kind: 'after_plan', about: s.categoryId, tone: 'ink', why: say.after.why, title: say.after.title(s.merchant || undefined), body: say.after.body(s.amount),
          choices: [off(say.after.no), { label: say.after.less, do: { kind: 'how_much', spendId: s.id } }, { label: say.after.same(s.amount), do: { kind: 'came_to', spendId: s.id, amount: s.amount } }],
        });
      }
    }

    for (const w of l.wishes) {
      if (new Date(w.readyAt) > now) continue;
      cards.push({ id: `wish-${w.id}`, kind: 'wish', about: w.categoryId, tone: 'ink', why: t.wish.why, title: t.wish.title(w.item), body: t.wish.body(w.amount), action: { label: t.wish.action, do: { kind: 'open', route: '/helper' } } });
    }
  }

  const asked = upcoming(l.spends, now).find((u) => u.inDays <= 1 && standing(u, l.choices) === 'asking');
  const next = asked ?? leavingTomorrow(l, now)[0];
  if (next) {
    // They went to stop this one themselves, or it is a subscription. Anything else only leaves tomorrow.
    const stops = (asked ? canStop : mayStop)(next, l.profile.rent);
    const opened = l.opened?.[next.key];
    const lines = asked
      ? { why: t.debit.name(next.merchant, next.amount), title: t.debit.asked, body: t.debit.askedBody }
      : { why: t.debit.takes(next.amount, !!next.account && isCard(next.account)), title: (stops ? t.debit.title : t.debit.leaves)(next.merchant), body: !stops ? t.debit.ready : opened ? t.debit.opened(daysSince(opened, now)) : t.debit.body };
    cards.push({
      id: `${asked ? 'asked' : 'debit'}-${next.key}`, kind: asked ? 'went' : 'debit', tone: 'ink', ...lines,
      action: { label: t.debit.action, do: { kind: 'open', route: '/repeats' } },
      ...(stops && { charge: { due: next, asking: !!asked } }),
    });
  }

  if (!light) {
    // Two days ahead, or a week when the bank doesn't have it yet.
    const accounts = accountsNow(l.told ?? [], l.spends, now);
    for (const { account, bill } of accounts.cards) {
      if (!bill) continue;
      const on = new Date(`${bill.due}T00:00:00`);
      const inDays = -daysSince(on, now);
      const lacks = accounts.inBank === undefined ? undefined : Math.max(0, bill.left - accounts.inBank);
      if (inDays < 0 || inDays > (lacks ? 7 : 2)) continue;
      const { page, task } = accountCopy[lang];
      cards.push({ id: `bill-${account}-${bill.due}`, kind: 'bill', tone: lacks ? 'low' : 'ink', why: '', title: task.title(page.bill(bankOf(account)), dueDay(inDays, on, lang)), body: task.body(bill.left, accounts.inBank === undefined ? undefined : Math.max(0, accounts.inBank)), action: { label: task.see, do: { kind: 'open', route: '/accounts?of=card' } } });
    }

    // A bill that is short says so itself.
    const said = cards.some((k) => k.kind === 'bill' && k.tone === 'low');
    for (const x of insightsOf(l, now)) {
      if (!cantWait(x) || (said && x.kind === 'short')) continue;
      const { title, note, action = '' } = insightWords(x, lang);
      cards.push({ id: x.id, kind: 'costs', insight: x.kind, tone: 'low', why: '', title, body: note, action: { label: action, do: { kind: 'open', route: x.go ?? '/' } } });
    }

    // The bank can't pay for what is owed already. Neither of the two above said so, because it isn't due this week.
    const first = comesFirst(0, l, now);
    if (first && (first.what === 'bill' || first.what === 'coming') && !cards.some((k) => (k.kind === 'bill' && k.tone === 'low') || k.insight === 'short')) {
      const { title, text } = firstWords(first, lang, now);
      const { page, task } = accountCopy[lang];
      const bill = first.what === 'bill';
      cards.push({ id: 'first', kind: 'bill', tone: 'low', why: '', title, body: text, action: { label: bill ? task.see : page.see, do: { kind: 'open', route: `/accounts?of=${bill ? 'card' : 'bank'}` } } });
    }
  }

  // Being over is only worth a word when one tap can put it right, or part of it. The largest comes first.
  const lefts = l.categories.map((c) => ({ c, left: categoryState(c, l.spends, now).left }));
  const lenders = lefts.filter((x) => x.c.goal.kind === 'limit').map((x) => ({ ...x }));
  const monthFits = monthState(l.categories, l.spends, now).left >= 0;
  for (const { c, left } of lefts.filter((x) => x.left < 0).sort((a, b) => a.left - b.left)) {
    if (l.quiet?.includes(c.id)) continue;
    const lender = lenders.sort((a, b) => b.left - a.left)[0];
    const free = lender?.left ?? 0;
    const amount = Math.min(-left, free);
    if (amount < Math.min(-left, WORTH_LENDING)) continue;
    // What one budget gets can't be promised to the next one too.
    lender.left -= amount;
    const from = words(lender.c.id);
    cards.push({
      id: `over-${c.id}`, kind: 'over', about: c.id, tone: 'low',
      why: t.over.why, title: t.over.title(words(c.id), -left), body: amount < -left ? t.over.part(from, free) : monthFits ? t.over.cover(from, free) : t.over.covers(from, free),
      action: { label: amount < -left ? t.over.coverPart(from, amount) : t.over.coverFrom(from), do: { kind: 'do', about: c.id, steps: [{ do: 'move', from: lender.c.id, to: c.id, amount, leaves: free - amount }] } },
    });
  }

  for (const h of unsure ? [] : habitsOn(l, now)) {
    const c = l.categories.find((k) => k.id === h.about);
    const s = c && categoryState(c, l.spends, now);
    if (!h.on || !c || !s || s.tone === 'ok' || s.left < 0) continue;
    // Once something is bought or planned in those hours, the question is settled for the day.
    if (l.spends.some((x) => x.categoryId === c.id && (x.source === 'plan' || countsAsSpent(x)) && dayKey(new Date(x.at)) === dayKey(now) && new Date(x.at).getHours() >= HABITS[h.id].from)) continue;
    const used = s.left === 0;
    const month = monthState(l.categories, l.spends, now).left;
    if (used && month <= 0) continue;
    cards.push({
      id: 'risk-hour', kind: 'risk_hour', about: c.id, tone: 'low', fraction: s.fraction,
      why: t.risk.why, title: used ? t.risk.usedUp(words(c.id)) : t.risk.low(words(c.id), s.left),
      body: used ? t.risk.room(month) : s.daysToGo === 1 ? t.risk.lastNight : t.risk.left(tillMonthEnd(now, lang)),
      action: { label: h.id === 'late_orders' ? t.risk.order : t.risk.buy, do: { kind: 'talk', categoryId: c.id } },
    });
  }

  const names = !light && l.same && new Date(l.same[1].at) >= new Date(now.getFullYear(), now.getMonth() - 1, 1) ? twoNames(l.same, lang) : undefined;
  if (l.same && names) {
    const [a, b] = l.same;
    const same = (yes: boolean): CardAction => ({ kind: 'same', first: a.id, second: b.id, same: yes });
    cards.push({ id: `same-${b.id}`, kind: 'same', tone: 'ink', why: t.same.why, title: t.same.title, body: t.same.body(...names, paidOf(b), onDate(new Date(b.at), lang)), choices: [{ label: t.same.no, do: same(false) }, { label: t.same.yes, do: same(true) }] });
  }

  const pay = light || unsure ? undefined : payOffer(l, now, goal);
  if (pay) {
    const say = wallet.pay;
    cards.push({
      id: pay.id, kind: 'pay', about: 'goal', tone: 'ink', why: '', title: say.title(pay.pay), body: say.body(pay.amount, l.goal.name, pay.pay - pay.amount),
      choices: [{ label: say.leave, do: { kind: 'leave', what: pay.id } }, { label: say.other, do: { kind: 'open', route: `/wallet?do=add&id=${pay.id}` } }, { label: say.put(pay.amount), do: { kind: 'do', about: 'goal', steps: [{ do: 'add', id: pay.id, by: 'pay', amount: pay.amount, goal: l.goal.name }] } }],
    });
  }

  // One question about the same money at a time: the pay first, then what the month before it left.
  if (hasGoal(l.goal) && !l.goal.paused && goal.left > 0 && !pay && now.getDate() <= LEFT_UNTIL) {
    const last = lastMonthLeft(l, now);
    const id = last && `left-${last.month}`;
    const over = !last || l.said?.[id!] || l.goal.wallet?.some((r) => r.id === id) || l.log?.some((d) => !d.undone && d.steps.some((s) => s.do === 'add' && s.id === id));
    // A notification is planned days ahead, when no balance is known yet, so it says "if anything is left".
    const amount = over ? 0 : Math.min(last.left, goal.left, light ? last.left : canAdd(l, now));
    if (last && amount >= Math.min(goal.left, WORTH_ADDING)) {
      cards.push({
        id: id!, kind: 'left', about: 'goal', tone: 'saved', why: '', title: wallet.left.title(monthName(last.end, lang), last.left), body: wallet.left.body(amount, l.goal.name),
        choices: [{ label: wallet.left.leave, do: { kind: 'leave', what: id! } }, { label: wallet.pay.put(amount), do: { kind: 'do', about: 'goal', steps: [{ do: 'add', id: id!, by: 'left', amount, goal: l.goal.name }] } }],
      });
    }
  }

  const mine = light ? undefined : maybeForGoal(l, now);
  if (mine) {
    const say = wallet.spent;
    cards.push({
      id: `spent-${mine.id}`, kind: 'spent', about: 'goal', tone: 'ink', why: '', title: say.title(mine.amount, mine.merchant || mine.item || words(mine.categoryId).name, l.goal.name), body: say.body,
      choices: [{ label: say.no, do: { kind: 'leave', what: `spent-${mine.id}` } }, { label: say.yes, do: { kind: 'do', about: 'goal', steps: [{ do: 'for_goal', spendId: mine.id, amount: mine.amount, goal: l.goal.name }] } }],
    });
  }

  const under = light ? undefined : underCushion(l, now);
  if (under) {
    const say = wallet.cushion;
    const name = under.bill ? accountCopy[lang].page.bill(bankOf(under.name)) : under.name;
    cards.push({ id: `cushion-${dayKey(under.on)}`, kind: 'cushion', tone: 'low', why: '', title: say.under(under.by, under.cushion), body: say.after(name, longDate(under.on, lang)), action: { label: say.see, do: { kind: 'open', route: '/holds' } } });
  }

  if (!light) {
    const kept = whereKept(l, now);
    const stays = kept?.inBudget.reduce((n, x) => n + x.n, 0) ?? 0;
    if (kept && stays + kept.inGoal > 0) {
      const k = say.kept;
      const lastDay = categoryState(l.categories[0], l.spends, now).daysToGo === 1;
      const goalLine = k.sent(kept.inGoal, kept.goals);
      const budgetLine = k.budget(kept.inBudget.length === 1 ? words(kept.inBudget[0].c.id) : undefined, lastDay);
      cards.push({
        id: 'kept', kind: 'kept', tone: 'saved', why: k[kept.when], title: k.title(skipAmount(lang, { amount: stays + kept.inGoal, how: kept.how })),
        body: !stays ? goalLine : !kept.inGoal ? budgetLine : `${k.sent(kept.inGoal, kept.goals)} ${k.rest(skipAmount(lang, { amount: stays, how: kept.how }))}`,
      });
    }

    if (unsure) {
      cards.push({ id: 'learn', kind: 'learn', tone: 'ink', why: l.spends.length ? t.learn.whySome : t.learn.whyNone, title: t.learn.title, body: t.learn.body, action: { label: t.learn.action, do: { kind: 'open', route: '/add' } } });
    }
    if (hasGoal(l.goal) && !l.goal.paused && !goal.left && goal.checked === 'now') {
      cards.push({ id: 'reached', kind: 'reached', about: 'goal', tone: 'saved', fraction: 1, why: '', title: wallet.reached.title(l.goal.name), body: wallet.reached.body, action: { label: wallet.reached.action, do: { kind: 'open', route: '/goal' } } });
    }
    const r = toReview(l.spends).find((s) => new Date(s.at) <= now && s.amount >= WORTH_ASKING && s.categoryId === NO_BUDGET && !placeFor(s));
    if (r && daysSince(new Date(r.at), now) <= REMEMBERED_DAYS) {
      cards.push({ id: 'review', kind: 'review', about: r.categoryId, tone: 'ink', why: t.review.why, title: t.review.title(r.merchant), body: t.review.body(r.amount, onDate(new Date(r.at), lang)), action: { label: t.review.action, do: { kind: 'open', route: '/add' } } });
    }
  }

  const today = dayKey(theirDay(now));
  const skipped = new Set(l.skips.filter((s) => isSkip(s) && dayKey(theirDay(new Date(s.at))) === today).map((s) => s.categoryId));
  const result = cards
    .filter(({ kind, about }) => !about || RULES[kind].asked || !(l.quiet?.includes(about) || (RULES[kind].rests && skipped.has(about))))
    .map((c) => ({ ...c, score: RULES[c.kind].at?.[part] ?? RULES[c.kind].score }))
    .sort((a, b) => b.score - a.score);
  if (!light) {
    const entry: CachedNow = {
      at, categories: l.categories, skips: l.skips, wishes: l.wishes, goal: l.goal, otherGoals: l.otherGoals, joinedOn: l.joinedOn,
      profile: l.profile, choices: l.choices, opened: l.opened, forgotten: l.forgotten, quiet: l.quiet,
      log: l.log, said: l.said, same: l.same, told: l.told, payday: l.payday, jobs: l.jobs, demo: l.demo, result,
    };
    const list = nowCardsCache.get(l.spends);
    if (!list) nowCardsCache.set(l.spends, [entry]);
    else {
      if (list.length >= 8) list.shift();
      list.push(entry);
    }
  }
  return result;
}

/** It asks for nothing: money they kept, or a payment that has to be made. */
export const tells = (k: NowCard) => k.kind === 'kept' || (k.kind === 'debit' && !k.charge);

/** What Home has to do: one thing that leads and at most two others. No `lead` means nothing needs them. What only tells is in `know.ts`, and a low budget is in its own tile, so only a notification says that one. */
export function homeCards(l: Ledger, now: Date): { lead?: NowCard; also: NowCard[] } {
  const [lead, ...rest] = nowCards(l, now).filter((k) => !tells(k) && k.kind !== 'risk_hour');
  return { lead, also: rest.slice(0, 2) };
}

/** Questions worth asking at this hour. */
export function ideasFor(l: Ledger, now: Date): string[] {
  const t = coachCopy[l.profile.lang].ideas;
  const next = running(l.spends, now, l.choices)[0];
  return [
    t.left,
    ...(next && next.inDays <= 3 ? [t.next] : []),
    ...(hasGoal(l.goal) ? [t.goal(l.goal.name)] : []),
    t.most,
  ].slice(0, 3);
}

/** One line that sets the scene. It changes with the hour and with how the month is going. */
export const greeting = (now: Date, monthTone: 'ok' | 'low' | 'over', lang: Lang): string => coachCopy[lang].greeting[monthTone === 'over' ? 'over' : dayPart(now)];
