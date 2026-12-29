import { bookOf } from '../core/book.ts';
import { cardWay } from '../core/cards.ts';
import { asOf } from '../core/days.ts';
import { rupees } from '../core/format.ts';
import type { Kind } from '../core/merchants.ts';
import { daysCloser, goalState } from '../core/goal.ts';
import { dayKey, hasGoal } from '../core/money.ts';
import { comesFirst, moneyNow } from '../core/moneyNow.ts';
import { mayStop, monthlyTotal, standing, upcoming, type Upcoming } from '../core/repeats.ts';
import type { AskAnswer } from '../core/ask.ts';
import type { Lang } from '../core/types.ts';
import { firstWords } from '../i18n/accounts.ts';
import { wayWords, waysCopy } from '../i18n/ways.ts';
import { fewerAMonth, habitsOf } from './habits.ts';
import { cabs } from './insights/cabs.ts';
import { planName } from './insights/look.ts';
import { twice } from './insights/twice.ts';
import type { Insight } from './insights/index.ts';
import type { Ledger } from './now.ts';

/** One change that would keep money every month, with the sum it keeps. */
export type Way = {
  id: string;
  kind: 'habit' | 'cabs' | 'twice' | 'plan' | 'card';
  /** Rupees a month. */
  saves: number;
  /** The month it was seen in. */
  at: Date;
  facts: Insight['facts'];
  /** The payments it is about, and how many of them it would spare. */
  proof?: string[];
  fewer?: number;
  /** The budget it comes out of. */
  budget?: string;
  /** The name of the plan that would go, or of the shop they pay most. A tip from AI is about this. */
  about?: string;
  /** The plan that could stop. */
  charge?: Upcoming;
  /** Where its payments are. */
  go: string;
};

/** Until here a month is too young to show a habit, so the one before it speaks. */
export const YOUNG = 10;
/** A plan is worth a thought when its next payment is close. */
const NEAR = 14;
const SOON = 2;
/** What they put aside for now stays away until the month ends. */
export const wayKey = (id: string, now: Date) => `way-${id}-${dayKey(now).slice(0, 7)}`;

/** Its money leaves before there is time to think about it later. */
export const isSoon = (w: Way) => !!w.charge && w.charge.inDays <= SOON;

/** The shop of one kind that took the most of these payments' money. */
function mostPaid(l: Ledger, proof: string[], kind: Kind): string | undefined {
  const { byId } = bookOf(l.spends);
  const paid = new Map<string, number>();
  for (const id of proof) {
    const e = byId.get(id);
    if (e?.kind === kind) paid.set(e.name, (paid.get(e.name) ?? 0) + e.s.amount);
  }
  return [...paid].sort((a, b) => b[1] - a[1])[0]?.[0];
}

/** With more, the list is a wall and none of them gets started. */
const HABITS = 3;
/** Food by app has its own name, because its tips and what they put aside are kept under it. */
const idOf = (kind: Kind) => (kind === 'food_app' ? 'orders' : `habit:${kind}`);

/** Home, the agent and its hints ask for the same day's list several times over. */
let lastWays: { of: Ledger; day: string; result: Way[] } | undefined;

/** Every change that would keep money, the one that can't wait first and then the largest. */
export function waysOf(l: Ledger, now: Date): Way[] {
  const day = dayKey(now);
  const same = lastWays?.day === day && [...new Set([...Object.keys(l), ...Object.keys(lastWays.of)])].every((k) => l[k as keyof Ledger] === lastWays!.of[k as keyof Ledger]);
  if (same) return lastWays!.result;
  const at = now.getDate() > YOUNG ? now : asOf(1, now);
  const before = at === now ? '' : '&back=1';
  const rides = cabs.look(l, at).map((x): Way => ({ id: x.id, kind: 'cabs', saves: Number(x.facts.keeps), at, facts: x.facts, budget: 'travel', about: mostPaid(l, x.proof, 'cab'), proof: x.proof, fewer: Number(x.facts.swaps), go: `${x.go}?kind=cab${before}` }));
  const doubledList = twice.look(l, now);
  // Netflix can't be stopped on its own and again as one of two: the one that renews tomorrow speaks for both, and otherwise the pair does.
  const inPair = (x: Insight, u: Upcoming) => String(x.facts.names).split(', ').includes(planName(u));
  const next = upcoming(l.spends, now).find((u) => u.inDays <= NEAR && mayStop(u, l.profile.rent) && standing(u, l.choices) === 'open' && (u.inDays <= SOON || !doubledList.some((x) => inPair(x, u))));
  const plans = doubledList.filter((x) => !next || !inPair(x, next)).map((x): Way => ({ id: x.id, kind: 'twice', saves: x.saves!, at: now, facts: x.facts, about: String(x.facts.least), proof: x.proof, go: x.go! }));
  const card = cardWay(l, now);
  const cards: Way[] = card ? [{
    id: `card:${card.card.id}`, kind: 'card', saves: card.saves, at: card.at, about: card.card.name, go: `/accounts?of=${encodeURIComponent(card.account)}`,
    facts: { name: card.card.name, percent: card.rate.percent, missed: card.missed, ...(card.rate.where !== 'online' && { places: card.places.slice(0, 2).join('|') }) },
  }] : [];
  const habits = habitsOf(l, at).filter((h) => !(h.of === 'cab' && rides.length)).slice(0, HABITS).map((h): Way => {
    const proof = h.rows.map((e) => e.s.id);
    const own = l.categories.some((c) => c.id === h.budget);
    return { id: idOf(h.of), kind: 'habit', saves: h.saves, at, facts: { of: h.of, n: h.n, every: h.every, count: h.count, all: h.all, each: h.each }, ...(own && { budget: h.budget }), about: mostPaid(l, proof, h.of), proof, fewer: fewerAMonth(h), go: own ? `/category/${h.budget}?kind=${h.of}${before}` : '/where' };
  });
  const all: Way[] = [
    ...(next ? [{ id: `plan:${next.key}`, kind: 'plan' as const, saves: monthlyTotal([next]), at: now, facts: { name: next.merchant }, about: next.merchant, charge: next, go: '/repeats' }] : []),
    ...plans,
    ...habits,
    ...cards,
    // One suggestion of this size is enough, and the card changes nothing about how they travel.
    ...(card ? [] : rides),
  ];
  const result = all.filter((w) => w.saves > 0 && !l.said?.[wayKey(w.id, now)] && ![w.id, w.kind, w.budget].some((x) => x && l.quiet?.includes(x)))
    .sort((a, b) => Number(isSoon(b)) - Number(isSoon(a)) || b.saves - a.saves);
  lastWays = { of: l, day, result };
  return result;
}
const LEAST_FREE = 500;
/** "How can I spend less on food?" is about the changes to food, when there are any. */
export function waysFor(l: Ledger, now: Date, budget?: string): Way[] {
  const all = waysOf(l, now);
  const own = budget ? all.filter((w) => w.budget === budget) : [];
  return own.length ? own : all;
}
export const waysTotal = (ways: Way[]) => ways.reduce((n, w) => n + w.saves, 0);

/** "How can I save more?" The same ways as the page, so the coach never says another number. */
export function waysAnswer(l: Ledger, now: Date, lang: Lang, budget?: string): AskAnswer | undefined {
  const ways = waysFor(l, now, budget);
  if (!ways.length) return undefined;
  // With a bill the bank can't pay yet, putting money away is the second thing to do.
  const first = comesFirst(0, l, now);
  const free = first ? 0 : moneyNow({ ...l, told: l.told ?? [] }, now, l.choices).free?.free ?? 0;
  const total = waysTotal(ways);
  const days = hasGoal(l.goal) ? Math.floor(daysCloser(total, goalState(l, now))) : 0;
  const text = first ? firstWords(first, lang, now).text : [days > 0 && waysCopy[lang].sooner(l.goal.name, days), free >= LEAST_FREE && waysCopy[lang].now(free)].filter(Boolean).join(' ');
  return {
    headline: rupees(total), after: waysCopy[lang].keep, fraction: 0, tone: 'plain', text, open: '/ways',
    ways: ways.map((w) => ({ ...wayWords(w, lang), saves: w.saves, to: w.go })),
  };
}
