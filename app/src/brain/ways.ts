import { cardWay, platformFees } from '../core/cards.ts';
import { asOf } from '../core/days.ts';
import { rupees } from '../core/format.ts';
import { placeFor, type Kind } from '../core/merchants.ts';
import { dayKey } from '../core/money.ts';
import { mayStop, monthlyTotal, standing, upcoming, type Upcoming } from '../core/repeats.ts';
import type { AskAnswer } from '../core/ask.ts';
import type { Lang } from '../core/types.ts';
import { wayWords, waysCopy } from '../i18n/ways.ts';
import { cabs } from './insights/cabs.ts';
import { orders } from './insights/orders.ts';
import { twice } from './insights/twice.ts';
import type { Insight } from './insights/index.ts';
import type { Ledger } from './now.ts';

/** One change that would keep money every month, with the sum it keeps. */
export type Way = {
  id: string;
  kind: 'orders' | 'cabs' | 'twice' | 'plan' | 'card';
  /** Rupees a month. */
  saves: number;
  /** The month it was seen in. */
  at: Date;
  facts: Insight['facts'];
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
const YOUNG = 10;
/** A plan is worth a thought when its next payment is close. */
const NEAR = 14;
const SOON = 2;
/** What they put aside for now stays away until the month ends. */
export const wayKey = (id: string, now: Date) => `way-${id}-${dayKey(now).slice(0, 7)}`;

/** Its money leaves before there is time to think about it later. */
export const isSoon = (w: Way) => !!w.charge && w.charge.inDays <= SOON;

/** The shop of one kind that took the most of these payments' money. */
function mostPaid(l: Ledger, proof: string[], kind: Kind): string | undefined {
  const paid = new Map<string, number>();
  for (const s of l.spends) {
    const place = proof.includes(s.id) ? placeFor(s) : undefined;
    if (place?.kind === kind) paid.set(place.name, (paid.get(place.name) ?? 0) + s.amount);
  }
  return [...paid].sort((a, b) => b[1] - a[1])[0]?.[0];
}

const feesOf = (l: Ledger, w: Way, now: Date) => platformFees(orders.look(l, w.at).flatMap((x) => l.spends.filter((s) => x.proof.includes(s.id))), now);

/** Every change that would keep money, the one that can't wait first and then the largest. */
export function waysOf(l: Ledger, now: Date): Way[] {
  const last = asOf(1, now);
  const habit = (rule: typeof orders, saves: (x: Insight) => number, budget: string, kind: Kind): Way[] => {
    const at = rule.look(l, now).length || now.getDate() > YOUNG ? now : last;
    return rule.look(l, at).map((x) => ({ id: x.id, kind: rule.kind as Way['kind'], saves: saves(x), at, facts: x.facts, budget, about: mostPaid(l, x.proof, kind), go: x.go! }));
  };
  const plans = twice.look(l, now).map((x): Way => ({ id: x.id, kind: 'twice', saves: x.saves!, at: now, facts: x.facts, about: String(x.facts.least), go: x.go! }));
  const doubled = twice.look(l, now).map((x) => x.about);
  const next = upcoming(l.spends, now).find((u) => u.inDays <= NEAR && mayStop(u, l.profile.rent) && standing(u, l.choices) === 'open' && !doubled.includes(u.key));
  const card = cardWay(l, now);
  const cards: Way[] = card ? [{
    id: `card:${card.card.id}`, kind: 'card', saves: card.saves, at: card.at, about: card.card.name, go: `/accounts?of=${encodeURIComponent(card.account)}`,
    facts: { name: card.card.name, percent: card.rate.percent, missed: card.missed, ...(card.rate.where !== 'online' && { places: card.places.slice(0, 2).join('|') }) },
  }] : [];
  const all: Way[] = [
    ...(next ? [{ id: `plan:${next.key}`, kind: 'plan' as const, saves: monthlyTotal([next]), at: now, facts: { name: next.merchant }, about: next.merchant, charge: next, go: '/repeats' }] : []),
    ...plans,
    ...habit(orders, (x) => x.saves!, 'food', 'food_app').map((w) => { const fees = feesOf(l, w, now); return fees ? { ...w, facts: { ...w.facts, fees } } : w; }),
    ...cards,
    // One suggestion of this size is enough, and the card changes nothing about how they travel.
    ...(card ? [] : habit(cabs, (x) => Number(x.facts.keeps), 'travel', 'cab')),
  ];
  return all.filter((w) => w.saves > 0 && !l.said?.[wayKey(w.id, now)] && ![w.id, w.kind, w.budget].some((x) => x && l.quiet?.includes(x)))
    .sort((a, b) => Number(isSoon(b)) - Number(isSoon(a)) || b.saves - a.saves);
}
export const waysTotal = (ways: Way[]) => ways.reduce((n, w) => n + w.saves, 0);

/** "How can I save more?" The same ways as the page, so the coach never says another number. */
export function waysAnswer(l: Ledger, now: Date, lang: Lang): AskAnswer | undefined {
  const ways = waysOf(l, now);
  if (!ways.length) return undefined;
  return {
    headline: rupees(waysTotal(ways)), after: waysCopy[lang].keep, fraction: 0, tone: 'plain', text: '', open: '/ways',
    lines: ways.slice(0, 3).map((w) => `${wayWords(w, lang).title}: ${rupees(w.saves)}`),
  };
}
