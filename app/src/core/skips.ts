import { everyApp, names, type App } from './apps.ts';
import { countsAsSpent, placeFor } from './merchants.ts';
import { inMonth } from './money.ts';
import type { Skip, SkipRange, Spend, Visit } from './types.ts';

/** What a skipped thing would have cost: the middle of the range they picked, the amount they typed, or 0 when they left it out. */
export type Price = Pick<Skip, 'amount' | 'range'>;
/** How well an amount is known: to the rupee, about, or only that it was at least this much. */
export type How = 'exact' | 'about' | 'least';
export type SkipSum = { count: number; amount: number; how: How };

const DAY = 86_400_000;
/** A payment this soon after a nudge or a skip was for the same thing. */
const SOON = 2 * 3_600_000;
/** A bank may write the time without its seconds. */
const EARLY = 60_000;
/** Back at the shop within this is the same visit, as in `Visits.kt`. */
const VISIT = 15 * 60_000;

/** Money put in the goal by hand is kept in the same list, under no budget. */
export const isSkip = (s: Skip) => s.categoryId !== '';
export const skipsIn = (skips: Skip[], month: Date) => skips.filter((s) => isSkip(s) && inMonth(s.at, month));

/** A range without an end counts as its start, so a total is never more than was said. */
export const priceOf = (range: SkipRange): Price => ({ amount: Math.round(range.to === undefined ? range.from : (range.from + range.to) / 2), range });

export function sumOf(skips: Skip[]): SkipSum {
  const open = skips.some((s) => !s.amount || (s.range && s.range.to === undefined));
  return { count: skips.length, amount: skips.reduce((n, s) => n + s.amount, 0), how: open ? 'least' : skips.some((s) => s.range) ? 'about' : 'exact' };
}

/** Whether a payment went to this shop. */
const paidTo = (shop: string) => {
  const its = names(shop);
  return (s: Spend) => s.source !== 'plan' && s.amount > 0 && its(placeFor(s)?.name ?? s.merchant);
};

/** Amounts people say, so a range never starts at ₹287. */
const ROUND = [20, 50, 100, 200, 300, 500, 1000, 1500, 2000, 3000, 5000, 10_000, 15_000, 20_000, 30_000, 50_000];
const PLAIN = [100, 300, 500];
const ENOUGH = 4;
const RECENT = 180 * DAY;

/**
 * Three ranges to pick from with one tap, cut where this person's own payments at the shop fall. A shop they have hardly paid
 * borrows from its budget, and a budget with too little in it gets plain ones.
 */
export function rangesFor(spends: Spend[], { shop, categoryId }: { shop?: string; categoryId: string }, now: Date): SkipRange[] {
  const recent = spends.filter((s) => countsAsSpent(s) && Date.parse(s.at) <= +now && +now - Date.parse(s.at) < RECENT);
  const here = shop ? recent.filter(paidTo(shop)) : [];
  const paid = (here.length >= ENOUGH ? here : recent.filter((s) => s.categoryId === categoryId)).map((s) => s.amount).sort((a, b) => a - b);
  let cuts = PLAIN;
  if (paid.length >= ENOUGH) {
    const at = (part: number) => paid[Math.round((paid.length - 1) * part)];
    const nearest = (n: number) => ROUND.reduce((best, x, i) => (Math.abs(Math.log(x / n)) < Math.abs(Math.log(ROUND[best] / n)) ? i : best), 0);
    const first = Math.min(ROUND.length - 2, Math.max(1, nearest(at(1 / 3))));
    const second = Math.min(ROUND.length - 1, Math.max(first + 1, nearest(at(3 / 4))));
    const low = Math.min(first - 1, Math.max(0, ROUND.findLastIndex((x) => x <= paid[Math.floor(paid.length / 20)])));
    cuts = [ROUND[low], ROUND[first], ROUND[second]];
  }
  const [low, first, second] = cuts;
  return [{ from: low, to: first }, { from: first, to: second }, { from: second }];
}

/** The skip a second tap on the same visit belongs to. */
export const sameVisit = (skips: Skip[], shop: string | undefined, now: Date) =>
  shop === undefined ? undefined : skips.findLast((s) => s.shop === shop && +now - Date.parse(s.at) >= 0 && +now - Date.parse(s.at) < VISIT);

/** They paid there after all, so it was no skip. A statement gives only the day, which can't say which came first. */
export function withoutPaid(skips: Skip[], added: Spend[]): Skip[] {
  const kept = skips.filter(({ shop, at }) => {
    if (!shop) return true;
    const paid = paidTo(shop);
    return !added.some((p) => { const after = Date.parse(p.at) - Date.parse(at); return p.source !== 'statement' && after >= -EARLY && after <= SOON && paid(p); });
  });
  return kept.length === skips.length ? skips : kept;
}

export type Nudged = { shown: number; skipped: number; ordered: number };

/** How the month's nudges ended, each counted once: a skip, else a payment there, else neither that we saw. */
export function nudgesIn(l: { nudges: Visit[]; skips: Skip[]; spends: Spend[]; apps?: App[] }, month: Date): Nudged {
  const shops = new Map(everyApp(l.apps).map((a) => [a.pkg, a.name]));
  const shown = l.nudges.filter((v) => inMonth(new Date(v.at).toISOString(), month)).map(({ pkg, at }) => ({ at, shop: shops.get(pkg) ?? pkg }));
  /** What comes after two nudges belongs to the later one. */
  const before = (shop: string, at: number, early = 0) => shown.findLast((v) => v.shop === shop && at - v.at >= -early && at - v.at <= SOON);
  const skipped = new Set(l.skips.flatMap((s) => (s.shop && before(s.shop, Date.parse(s.at))) || []));
  const ordered = new Set([...new Set(shown.map((v) => v.shop))].flatMap((shop) => l.spends.filter((s) => inMonth(s.at, month)).filter(paidTo(shop)).flatMap((s) => before(shop, Date.parse(s.at), EARLY) ?? [])).filter((v) => !skipped.has(v)));
  return { shown: shown.length, skipped: skipped.size, ordered: ordered.size };
}
