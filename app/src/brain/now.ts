import { onDate } from '../core/format.ts';
import { categoryState, coverFor, dailyPlan, dayKey, goalName, goalState, hasGoal, missingStart, monthState } from '../core/money.ts';
import { mustPay, running, standing, upcoming, type Choices, type Upcoming } from '../core/repeats.ts';
import type { Category, Goal, Lang, Profile, Skip, Spend, Wish } from '../core/types.ts';
import { coachCopy } from '../i18n/coach.ts';
import { categoryWords } from '../i18n/words.ts';
import { learn } from './traits.ts';

/**
 * Decides what the person most needs to see right now. Pure and on-device: every candidate is a typed
 * card with a score, and the home screen renders the top few. The model may later reword a card, but it
 * never invents one, so nothing appears that the ledger can't back up.
 */
export type CardAction =
  | { kind: 'open_category'; categoryId: string }
  | { kind: 'talk'; categoryId: string }
  | { kind: 'move'; from: string; to: string; amount: number }
  | { kind: 'open'; route: '/calendar' | '/goal' | '/repeats' | '/helper' | '/add' | '/setup?step=4' }
  | { kind: 'ask'; question: string };

export type NowCard = {
  id: string;
  kind: 'today' | 'tight' | 'risk_hour' | 'debit' | 'wish' | 'milestone' | 'review' | 'learn' | 'quiet_win';
  score: number;
  /** Short reason shown above the title, so a suggestion never feels random. */
  why: string;
  title: string;
  body: string;
  amount?: number;
  fraction?: number;
  tone: 'ink' | 'low' | 'saved';
  action?: { label: string; do: CardAction };
  /** A plan that can be kept or cancelled from the card. `asking` once they are back from cancelling it. */
  charge?: { due: Upcoming; asking: boolean };
};

/** From this score up, a card can't wait: a renewal tomorrow, the usual ordering hour, an overspent budget. */
export const URGENT = 88;

export type Ledger = { categories: Category[]; spends: Spend[]; skips: Skip[]; wishes: Wish[]; goal: Goal; joinedOn?: string; profile: Profile; choices?: Choices; opened?: Record<string, Date> };

export { upcoming, type Upcoming } from '../core/repeats.ts';

const byAmount = (a: Upcoming, b: Upcoming) => b.amount - a.amount;

/** Tomorrow's charges that are still worth a word, largest first. */
export const leavingTomorrow = (l: Pick<Ledger, 'spends' | 'choices'>, now: Date) =>
  upcoming(l.spends, now).filter((u) => u.inDays === 1 && standing(u, l.choices) === 'open').sort(byAmount);

const daysSince = (then: Date, now: Date) =>
  Math.round((new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime() - new Date(then.getFullYear(), then.getMonth(), then.getDate()).getTime()) / 86_400_000);

/** Payments to check, newest first: yesterday's is easier to remember than one from October. */
export const toReview = (spends: Spend[]) =>
  spends.filter((s) => s.needsReview).sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());

export type DayPart = 'morning' | 'day' | 'evening' | 'night';
export const dayPart = (d: Date): DayPart => {
  const h = d.getHours();
  return h >= 5 && h < 11 ? 'morning' : h >= 11 && h < 17 ? 'day' : h >= 17 && h < 21 ? 'evening' : 'night';
};

/** Shows the plan moving: what yesterday did to today's amount. */
function sinceYesterday(l: Ledger, now: Date, perDay: number): string {
  const t = coachCopy[l.profile.lang].cards.today;
  if (now.getDate() === 1) return t.rolls;
  const y = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  const before = monthState(l.categories, l.spends.filter((s) => new Date(s.at) < y), y).perDay;
  if (!before || before === perDay) return t.rolls;
  return perDay > before ? t.up(before) : t.down(before);
}

/** `forgotten` holds the traits the person removed. A card must never bring one back. */
export function nowCards(l: Ledger & { forgotten?: string[] }, now: Date): NowCard[] {
  const lang = l.profile.lang;
  const t = coachCopy[lang].cards;
  const words = (c: Category) => categoryWords(lang, c);
  const cards: NowCard[] = [];
  const part = dayPart(now);
  const month = monthState(l.categories, l.spends, now);
  const goal = goalState(l.goal, l.skips, now);
  const traits = learn(l.spends, l.skips, l.categories, lang).filter((x) => !l.forgotten?.includes(x.id));
  const today = dayKey(now);
  const unsure = missingStart(l, now);

  if (unsure) {
    cards.push({
      id: 'learn', kind: 'learn', score: l.spends.length ? 73 : 99, tone: 'ink',
      why: l.spends.length ? t.learn.whySome : t.learn.whyNone, title: t.learn.title,
      body: t.learn.body,
      action: { label: t.learn.action, do: { kind: 'open', route: '/add' } },
    });
  }

  for (const w of l.wishes) {
    if (new Date(w.readyAt) > now) continue;
    cards.push({
      id: `wish-${w.id}`, kind: 'wish', score: 95, tone: 'ink', amount: w.amount,
      why: t.wish.why, title: t.wish.title(w.item),
      body: t.wish.body(w.amount, goalName(l.goal)),
      action: { label: t.wish.action, do: { kind: 'open', route: '/helper' } },
    });
  }

  const asked = upcoming(l.spends, now).find((u) => u.inDays <= 1 && standing(u, l.choices) === 'asking');
  const next = asked ?? leavingTomorrow(l, now)[0];
  if (next) {
    const owed = mustPay(next, l.profile.rent);
    const opened = l.opened?.[next.key];
    const words = asked
      ? { why: t.debit.name(next.merchant, next.amount), title: t.debit.asked, body: t.debit.askedBody }
      : { why: owed ? t.debit.leaves : t.debit.why, title: t.debit.title(next.merchant, next.amount), body: owed ? t.debit.ready : opened ? t.debit.opened(daysSince(opened, now)) : t.debit.body };
    cards.push({
      id: `${asked ? 'asked' : 'debit'}-${next.key}`, kind: 'debit', score: asked ? 96 : 88, tone: 'ink', amount: next.amount, ...words,
      action: { label: t.debit.action, do: { kind: 'open', route: '/repeats' } },
      ...(!owed && { charge: { due: next, asking: !!asked } }),
    });
  }

  const tight = l.categories
    .map((c) => ({ c, s: categoryState(c, l.spends, now) }))
    .filter((x) => x.s.tone !== 'ok')
    // An overspent budget outranks one that is only used up: it is the one we can offer to fix.
    .sort((a, b) => Math.min(0, a.s.left) - Math.min(0, b.s.left) || a.s.fraction - b.s.fraction)[0];
  const lateOrders = traits.find((x) => x.id === 'late_orders');

  const cover = tight && coverFor(tight.c.id, l.categories, l.spends, now);
  if (tight && tight.s.left < 0) {
    cards.push({
      id: 'over', kind: 'tight', score: 92, tone: 'low', amount: -tight.s.left, fraction: 0,
      why: t.over.why, title: t.over.title(words(tight.c), -tight.s.left),
      body: cover ? t.over.cover(words(cover.from), categoryState(cover.from, l.spends, now).left) : month.left > 0 ? t.over.monthLeft(month.left) : t.over.light,
      action: cover ? { label: t.over.coverFrom(words(cover.from)), do: { kind: 'move', from: cover.from.id, to: tight.c.id, amount: cover.amount } } : { label: t.whereItWent, do: { kind: 'open_category', categoryId: tight.c.id } },
    });
  } else if (tight && tight.s.perDay === 0) {
    cards.push({
      id: 'spent', kind: 'tight', score: 84, tone: 'low', amount: 0, fraction: 0,
      why: t.daysToGo(tight.s.daysToGo), title: tight.s.left === 0 ? t.spent.usedUp(words(tight.c)) : t.spent.onlyLeft(words(tight.c), tight.s.left),
      body: t.spent.body(Math.max(0, month.left)),
      action: { label: t.spent.action, do: { kind: 'talk', categoryId: tight.c.id } },
    });
  } else if (tight && (part === 'evening' || part === 'night') && lateOrders?.categoryId === tight.c.id) {
    cards.push({
      id: 'risk-hour', kind: 'risk_hour', score: 90, tone: 'low', amount: Math.max(0, tight.s.left), fraction: tight.s.fraction,
      why: t.risk.why,
      title: t.risk.title(words(tight.c), tight.s.left),
      body: t.risk.body(Math.floor(Math.max(0, tight.s.left) / Math.max(1, tight.s.daysToGo - 1))),
      action: { label: t.risk.action, do: { kind: 'talk', categoryId: tight.c.id } },
    });
  } else if (tight) {
    cards.push({
      id: 'tight', kind: 'tight', score: 74, tone: 'low', amount: Math.max(0, tight.s.left), fraction: tight.s.fraction,
      why: t.daysToGo(tight.s.daysToGo), title: t.tight.title(words(tight.c)),
      body: t.tight.body(tight.s.left, tight.s.perDay),
      action: { label: t.whereItWent, do: { kind: 'open_category', categoryId: tight.c.id } },
    });
  }

  if (!unsure && (part === 'morning' || part === 'day')) {
    cards.push({
      id: 'today', kind: 'today', score: part === 'morning' ? 86 : 60, tone: 'ink', amount: month.perDay,
      why: part === 'morning' ? t.today.whyMorning : t.today.why, title: t.today.title(month.perDay),
      body: sinceYesterday(l, now, month.perDay),
    });
  }

  const saving = hasGoal(l.goal);
  const step = saving && [0.25, 0.5, 0.75, 1].find((f) => goal.fraction < f);
  if (step) {
    const gap = Math.ceil(l.goal.target * step - goal.saved);
    const title = step === 1 ? t.milestone.finish : step === 0.5 ? t.milestone.half : step === 0.25 ? t.milestone.quarter : t.milestone.threeQuarters;
    const days = Math.ceil(gap / dailyPlan(l.goal));
    cards.push({
      id: 'milestone', kind: 'milestone', score: days <= 10 ? 70 : 48, tone: 'saved', amount: gap, fraction: goal.fraction,
      why: l.goal.name, title: title(gap),
      body: days <= 1 ? t.milestone.soon : t.milestone.days(days),
      action: { label: t.seeGoal, do: { kind: 'open', route: '/goal' } },
    });
  }

  if (saving && !step) {
    cards.push({
      id: 'reached', kind: 'milestone', score: 71, tone: 'saved', amount: l.goal.target, fraction: 1,
      why: t.reached.why, title: t.reached.title(l.goal.name),
      body: t.reached.body,
      action: { label: t.reached.action, do: { kind: 'open', route: '/setup?step=4' } },
    });
  }

  const review = toReview(l.spends);
  if (review.length) {
    const r = review[0];
    cards.push({
      id: 'review', kind: 'review', score: part === 'night' ? 40 : 58, tone: 'ink', amount: r.amount,
      why: t.review.why, title: t.review.title(r.merchant), body: t.review.body(r.amount, onDate(new Date(r.at), lang)),
      action: { label: t.review.action, do: { kind: 'open', route: '/add' } },
    });
  }

  const saved = l.skips.filter((s) => dayKey(new Date(s.at)) === today).reduce((n, s) => n + s.amount, 0);
  if (saved > 0) {
    cards.push({
      id: 'quiet-win', kind: 'quiet_win', score: 78, tone: 'saved', amount: saved,
      why: t.quietWin.why, title: t.quietWin.title(saved), body: saving ? t.quietWin.body(l.goal.name, goal.daysLeft) : t.quietWin.inBudget,
      ...(saving && { fraction: goal.fraction, action: { label: t.seeGoal, do: { kind: 'open', route: '/goal' } } }),
    });
  }

  // Late at night with no goal, nothing above may apply, and Home always leads with one card.
  if (!cards.length) cards.push({ id: 'today', kind: 'today', score: 10, tone: 'ink', amount: month.perDay, why: t.today.why, title: t.today.title(month.perDay), body: sinceYesterday(l, now, month.perDay) });
  return cards.sort((a, b) => b.score - a.score);
}

/** Questions worth asking at this hour. */
export function ideasFor(l: Ledger, now: Date): string[] {
  const t = coachCopy[l.profile.lang].ideas;
  const part = dayPart(now);
  const next = running(l.spends, now, l.choices)[0];
  return [
    part === 'evening' || part === 'night' ? t.dinner : t.today,
    ...(next && next.inDays <= 3 ? [t.next] : []),
    ...(hasGoal(l.goal) ? [t.goal(l.goal.name)] : []),
    t.most,
  ].slice(0, 3);
}

/** One line that sets the scene. It changes with the hour and with how the month is going. */
export const greeting = (now: Date, monthTone: 'ok' | 'low' | 'over', lang: Lang): string => coachCopy[lang].greeting[monthTone === 'over' ? 'over' : dayPart(now)];
