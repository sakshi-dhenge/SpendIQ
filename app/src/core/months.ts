import { asOf } from './days.ts';
import type { Kind } from './merchants.ts';
import { countsAsSpent, type BudgetTone } from './money.ts';
import { skipsIn, sumOf, type SkipSum } from './skips.ts';
import type { Skip, Spend } from './types.ts';
import { apartOf, spentWhere, topPlaces, type WherePlace } from './where.ts';

export type MonthSum = {
  /** How many months ago. */
  back: number;
  /** The moment it is worked out as of: its last minute, or now. */
  at: Date;
  spent: number;
  /** The first day anything of it was seen. Left out when nothing was. */
  from?: number;
  /** Over, and seen from its start, so it can be held against another. */
  whole: boolean;
};

/** A month that starts later than this, or has payments on fewer days, was only partly seen. */
const STARTS_BY = 4;
const ENOUGH_DAYS = 10;
const index = (d: Date) => d.getFullYear() * 12 + d.getMonth();

/** Every month from the first payment to this one, newest first. `of` picks the payments to add up, such as one budget's. */
export function monthsOf(spends: Spend[], now: Date, of: (s: Spend) => boolean = () => true): MonthSum[] {
  const this_ = index(now);
  const seen = new Map<number, { spent: number; days: Set<number> }>();
  for (const s of spends) {
    if (s.source === 'plan' || !countsAsSpent(s)) continue;
    const d = new Date(s.at);
    const back = this_ - index(d);
    if (back < 0 || d > now) continue;
    const m = seen.get(back) ?? { spent: 0, days: new Set<number>() };
    seen.set(back, m);
    m.days.add(d.getDate());
    if (of(s)) m.spent += s.amount;
  }
  return Array.from({ length: Math.max(0, ...seen.keys()) + 1 }, (_, back): MonthSum => {
    const m = seen.get(back);
    const from = m && Math.min(...m.days);
    return { back, at: asOf(back, now), spent: m?.spent ?? 0, ...(from && { from }), whole: back > 0 && !!from && from <= STARTS_BY && m.days.size >= ENOUGH_DAYS };
  });
}

/** Only this month's limit is known, so only this month can be short of money. */
export const isShort = (m: Pick<MonthSum, 'back'>, tone?: BudgetTone) => !m.back && !!tone && tone !== 'ok';

/** How far a month is from the one before it. Nothing unless both were seen whole. */
export const thanBefore = (months: MonthSum[], back: number) => {
  const [a, b] = [months[back], months[back + 1]];
  return a?.whole && b?.whole ? a.spent - b.spent : undefined;
};

export type StoodOut =
  /** The budget that moved most since the month before. */
  | { kind: 'budget'; id: string; by: number; spent: number }
  /** Of the shops and apps they kept going back to, the one that got the most. */
  | { kind: 'place'; place: WherePlace & { kind: Kind } }
  | { kind: 'largest'; spend: Spend }
  | ({ kind: 'skipped' } & SkipSum)
  | { kind: 'invested'; amount: number };

const MOVED = 300;
const PART = 0.15;
const OFTEN = 3;
const LARGE = 1000;

/** What is worth remembering of a month that is over. Each says something the totals above it don't. */
export function stoodOut(l: { spends: Spend[]; skips: Skip[]; categories: { id: string }[] }, now: Date, back: number): StoodOut[] {
  const months = monthsOf(l.spends, now);
  const at = asOf(back, now);
  const out: StoodOut[] = [];
  if (thanBefore(months, back) !== undefined) {
    const moved = l.categories.map((c) => { const by = monthsOf(l.spends, now, (s) => s.categoryId === c.id); return { id: c.id, spent: by[back].spent, before: by[back + 1].spent }; })
      .filter((x) => Math.abs(x.spent - x.before) >= Math.max(MOVED, x.before * PART))
      .sort((a, b) => Math.abs(b.spent - b.before) - Math.abs(a.spent - a.before))[0];
    if (moved) out.push({ kind: 'budget', id: moved.id, by: moved.spent - moved.before, spent: moved.spent });
  }
  const place = topPlaces(spentWhere(l.spends, at)).find((p) => p.count >= OFTEN);
  if (place) out.push({ kind: 'place', place });
  const inIt = (iso: string) => index(new Date(iso)) === index(at);
  const largest = l.spends.reduce<Spend | undefined>((n, s) => (s.source !== 'plan' && countsAsSpent(s) && inIt(s.at) && s.merchant !== 'Unknown payee' && s.amount > (n?.amount ?? 0) ? s : n), undefined);
  if (largest && largest.amount >= LARGE) out.push({ kind: 'largest', spend: largest });
  const skipped = sumOf(skipsIn(l.skips, at));
  if (skipped.count) out.push({ kind: 'skipped', ...skipped });
  const invested = apartOf(l.spends, at).find((r) => r.id === 'invest')?.total;
  if (invested) out.push({ kind: 'invested', amount: invested });
  return out;
}
