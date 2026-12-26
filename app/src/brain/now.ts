import { longDate, rupees } from '../core/format.ts';
import { categoryState, coverFor, dailyPlan, dayKey, goalState, missingStart, monthState } from '../core/money.ts';
import { upcoming } from '../core/repeats.ts';
import type { Category, Goal, Profile, Skip, Spend, Wish } from '../core/types.ts';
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
  | { kind: 'open'; route: '/calendar' | '/goal' | '/repeats' | '/wishlist' | '/add' | '/setup?step=4' }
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
};

export type Ledger = { categories: Category[]; spends: Spend[]; skips: Skip[]; wishes: Wish[]; goal: Goal; profile: Profile };

export { upcoming, type Upcoming } from '../core/repeats.ts';

export type DayPart = 'morning' | 'day' | 'evening' | 'night';
export const dayPart = (d: Date): DayPart => {
  const h = d.getHours();
  return h >= 5 && h < 11 ? 'morning' : h >= 11 && h < 17 ? 'day' : h >= 17 && h < 21 ? 'evening' : 'night';
};

/** Shows the plan moving: what yesterday did to today's amount. */
function sinceYesterday(l: Ledger, now: Date, perDay: number): string {
  const rolls = 'Whatever you don’t use rolls into tomorrow.';
  if (now.getDate() === 1) return rolls;
  const y = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  const before = monthState(l.categories, l.spends.filter((s) => new Date(s.at) < y), y).perDay;
  if (!before || before === perDay) return rolls;
  return perDay > before ? `Up from ${rupees(before)} yesterday, because you spent less than planned.` : `Yesterday ran a little over, so it’s down from ${rupees(before)}.`;
}

export function nowCards(l: Ledger, now: Date): NowCard[] {
  const cards: NowCard[] = [];
  const part = dayPart(now);
  const month = monthState(l.categories, l.spends, now);
  const goal = goalState(l.goal, l.skips, now);
  const traits = learn(l.spends, l.skips, l.categories);
  const today = dayKey(now);
  const unsure = missingStart(l, now);

  if (unsure) {
    cards.push({
      id: 'learn', kind: 'learn', score: l.spends.length ? 73 : 99, tone: 'ink',
      why: l.spends.length ? 'Something is missing' : 'Let’s get to know your month', title: 'What’s already gone?',
      body: 'Add a statement or a few screenshots. Then I can tell you what’s safe to spend, what repeats and where your money goes.',
      action: { label: 'Add my spending', do: { kind: 'open', route: '/add' } },
    });
  }

  for (const w of l.wishes) {
    if (new Date(w.readyAt) > now) continue;
    cards.push({
      id: `wish-${w.id}`, kind: 'wish', score: 95, tone: 'ink', amount: w.amount,
      why: 'You waited 24 hours', title: `Still want the ${w.item.toLowerCase()}?`,
      body: `If the urge has passed, ${rupees(w.amount)} goes to ${l.goal.name}.`,
      action: { label: 'Decide', do: { kind: 'open', route: '/wishlist' } },
    });
  }

  const next = upcoming(l.spends, now)[0];
  if (next && next.inDays <= 2) {
    const when = next.inDays === 0 ? 'today' : next.inDays === 1 ? 'tomorrow' : `on ${longDate(next.on)}`;
    cards.push({
      id: `debit-${next.merchant}`, kind: 'debit', score: 82 - next.inDays * 4, tone: 'ink', amount: next.amount,
      why: 'Repeats every month', title: `${next.merchant} takes ${rupees(next.amount)} ${when}`,
      body: 'Still using it? There is time to stop it in your UPI or card app.',
      action: { label: 'See repeat charges', do: { kind: 'open', route: '/repeats' } },
    });
  }

  const tight = l.categories
    .map((c) => ({ c, s: categoryState(c, l.spends, now) }))
    .filter((x) => x.s.tone !== 'ok')
    // An overspent budget outranks one that is only used up: it is the one we can offer to fix.
    .sort((a, b) => Math.min(0, a.s.left) - Math.min(0, b.s.left) || a.s.fraction - b.s.fraction)[0];
  const lateOrders = traits.find((t) => t.id === 'late_orders');

  const cover = tight && coverFor(tight.c.id, l.categories, l.spends, now);
  if (tight && tight.s.left < 0) {
    cards.push({
      id: 'over', kind: 'tight', score: 92, tone: 'low', amount: -tight.s.left, fraction: 0,
      why: 'It happens', title: `${tight.c.name} is ${rupees(-tight.s.left)} over`,
      body: cover ? `${cover.from.name} has ${rupees(categoryState(cover.from, l.spends, now).left)} free. Use some of it and your month stays on plan.` : month.left > 0 ? `Your month as a whole still has ${rupees(month.left)}.` : 'Let’s keep the next few days light.',
      action: cover ? { label: `Cover it from ${cover.from.name}`, do: { kind: 'move', from: cover.from.id, to: tight.c.id, amount: cover.amount } } : { label: 'See where it went', do: { kind: 'open_category', categoryId: tight.c.id } },
    });
  } else if (tight && tight.s.perDay === 0) {
    cards.push({
      id: 'spent', kind: 'tight', score: 84, tone: 'low', amount: 0, fraction: 0,
      why: `${tight.s.daysToGo} days to go`, title: tight.s.left === 0 ? `${tight.c.name} is used up for this month` : `Only ${rupees(tight.s.left)} left for ${tight.c.name.toLowerCase()}`,
      body: `Your month still has ${rupees(Math.max(0, month.left))}. Ask me before the next one and we’ll find room.`,
      action: { label: 'I want to buy something', do: { kind: 'talk', categoryId: tight.c.id } },
    });
  } else if (tight && (part === 'evening' || part === 'night') && lateOrders?.categoryId === tight.c.id) {
    cards.push({
      id: 'risk-hour', kind: 'risk_hour', score: 90, tone: 'low', amount: Math.max(0, tight.s.left), fraction: tight.s.fraction,
      why: 'This is your usual ordering time',
      title: `${rupees(tight.s.left)} for ${tight.c.name.toLowerCase()} till the month ends`,
      body: `Skipping tonight’s order leaves ${rupees(Math.floor(Math.max(0, tight.s.left) / Math.max(1, tight.s.daysToGo - 1)))} a day from tomorrow.`,
      action: { label: 'I’m about to order', do: { kind: 'talk', categoryId: tight.c.id } },
    });
  } else if (tight) {
    cards.push({
      id: 'tight', kind: 'tight', score: 74, tone: 'low', amount: Math.max(0, tight.s.left), fraction: tight.s.fraction,
      why: `${tight.s.daysToGo} days to go`, title: `${tight.c.name} is getting tight`,
      body: `${rupees(tight.s.left)} left, about ${rupees(tight.s.perDay)} a day.`,
      action: { label: 'See where it went', do: { kind: 'open_category', categoryId: tight.c.id } },
    });
  }

  if (!unsure && (part === 'morning' || part === 'day')) {
    cards.push({
      id: 'today', kind: 'today', score: part === 'morning' ? 86 : 60, tone: 'ink', amount: month.perDay,
      why: part === 'morning' ? 'Your day' : 'Today', title: `${rupees(month.perDay)} is comfortable today`,
      body: sinceYesterday(l, now, month.perDay),
    });
  }

  const step = [0.25, 0.5, 0.75, 1].find((f) => goal.fraction < f);
  if (step) {
    const gap = Math.ceil(l.goal.target * step - goal.saved);
    const name = step === 1 ? 'the finish' : step === 0.5 ? 'halfway' : step === 0.25 ? 'the first quarter' : 'three quarters';
    const days = Math.ceil(gap / dailyPlan(l.goal));
    cards.push({
      id: 'milestone', kind: 'milestone', score: days <= 10 ? 70 : 48, tone: 'saved', amount: gap, fraction: goal.fraction,
      why: l.goal.name, title: `${rupees(gap)} to ${name}`,
      body: days <= 1 ? 'You could reach it today.' : `${days} days at your usual pace, or sooner with a skip or two.`,
      action: { label: 'See the goal', do: { kind: 'open', route: '/goal' } },
    });
  }

  if (!step) {
    cards.push({
      id: 'reached', kind: 'milestone', score: 71, tone: 'saved', amount: l.goal.target, fraction: 1,
      why: 'You did it', title: `${l.goal.name} is fully saved`,
      body: 'Pick what comes next while the habit is warm.',
      action: { label: 'Set the next goal', do: { kind: 'open', route: '/setup?step=4' } },
    });
  }

  const review = l.spends.filter((s) => s.needsReview);
  if (review.length) {
    const r = review[0];
    cards.push({
      id: 'review', kind: 'review', score: part === 'night' ? 40 : 58, tone: 'ink', amount: r.amount,
      why: 'I wasn’t sure', title: `Where does ${r.merchant} belong?`, body: `${rupees(r.amount)} on ${longDate(new Date(r.at))}. One tap and I’ll remember it.`,
      action: { label: 'Sort it', do: { kind: 'open', route: '/add' } },
    });
  }

  const saved = l.skips.filter((s) => dayKey(new Date(s.at)) === today).reduce((n, s) => n + s.amount, 0);
  if (saved > 0) {
    cards.push({
      id: 'quiet-win', kind: 'quiet_win', score: 78, tone: 'saved', amount: saved, fraction: goal.fraction,
      why: 'Today', title: `${rupees(saved)} kept`, body: `${l.goal.name} is now ${goal.daysLeft} days away.`,
      action: { label: 'See the goal', do: { kind: 'open', route: '/goal' } },
    });
  }

  return cards.sort((a, b) => b.score - a.score);
}

/** Questions worth asking at this hour. */
export function ideasFor(l: Ledger, now: Date): string[] {
  const part = dayPart(now);
  const next = upcoming(l.spends, now)[0];
  return [
    part === 'evening' || part === 'night' ? 'Can I order dinner?' : 'What can I spend today?',
    ...(next && next.inDays <= 3 ? ['What leaves my account next?'] : []),
    `How far is my ${l.goal.name}?`,
    'Where did I spend the most?',
  ].slice(0, 3);
}

/** One line that sets the scene. It changes with the hour and with how the month is going. */
export function greeting(now: Date, monthTone: 'ok' | 'low' | 'over'): string {
  const part = dayPart(now);
  if (monthTone === 'over') return 'Over for now, and fixable';
  if (part === 'morning') return 'Good morning';
  if (part === 'day') return 'Good afternoon';
  if (part === 'evening') return 'Good evening';
  return 'Winding down';
}
