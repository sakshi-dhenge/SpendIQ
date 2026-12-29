import type { Entry } from '../core/book.ts';
import { bookOf } from '../core/book.ts';
import { dayKey } from '../core/money.ts';
import { monthlyTotal, running } from '../core/repeats.ts';
import type { Drawn, Odd, Repeat } from '../core/screen.ts';
import { double } from './insights/double.ts';
import { fees } from './insights/fees.ts';
import { chargesOf, DAY, planName, recentAll } from './insights/look.ts';
import { priceUp } from './insights/priceUp.ts';
import { repeatIs } from './nextMonth.ts';
import type { Ledger } from './now.ts';

/** The two looks that need more than the payments themselves: what comes back by itself, and what looks odd. */

const OF = { period: 'this_month' } as const;

/** Every charge still running, the soonest first, or only the subscriptions among them. */
export function drawRepeats(l: Ledger, now: Date, only?: 'plans'): Drawn {
  const rose = new Map(priceUp.look(l, now).map((x) => [x.about, Number(x.facts.was)]));
  const all = running(l.spends, now, l.choices).filter((u) => !only || repeatIs(u, l) === 'plan');
  const list = all.map((u): Repeat => {
    const last = chargesOf(u, l.spends).findLast((s) => s.amount === u.amount);
    const was = rose.get(u.key);
    return { key: u.key, name: planName(u), amount: u.amount, every: u.every, on: dayKey(u.on), owed: u.owed, ...(was && { was }), ids: last ? [last.id] : [] };
  });
  return { as: 'repeats', of: OF, ...(only && { only }), list, amount: monthlyTotal(all), count: list.length };
}

/** How far back a payment can still be asked about, and how much of a shop's past its usual amount is worked out from. */
const NEWS_DAYS = 31;
const PAST_DAYS = 365;
/** A usual amount needs this many payments behind it. */
const ENOUGH = 5;
/** Iglewicz and Hoaglin's cut for a modified z-score. */
const FAR = 3.5;
const LARGE = 1000;
const MOST = 6;

const middle = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
/** Whether an amount is far above what is usual, and what is usual. One very large payment doesn't move either. */
export function farAbove(amount: number, all: number[]): number | undefined {
  if (all.length < ENOUGH) return undefined;
  const usual = middle(all);
  const spread = middle(all.map((x) => Math.abs(x - usual)));
  const far = spread ? (0.6745 * (amount - usual)) / spread > FAR : amount >= 2 * usual && amount - usual >= 200;
  return far ? usual : undefined;
}

/** What is worth a look: paid twice, a price that rose, what the bank took, an amount far from usual, a first large payment. */
export function drawOdd(l: Ledger, now: Date): Drawn {
  const found: Odd[] = [
    ...double.look(l, now).map((x): Odd => ({ kind: 'double', name: String(x.facts.place), amount: Number(x.facts.amount), on: String(x.facts.on), ids: x.proof })),
    ...priceUp.look(l, now).map((x): Odd => ({ kind: 'price_up', name: String(x.facts.name), amount: Number(x.facts.now), was: Number(x.facts.was), on: x.on ?? dayKey(now), ids: x.proof.slice(-1) })),
    ...fees.look(l, now).map((x): Odd => ({ kind: 'fees', name: String(x.facts.name), amount: Number(x.facts.all), on: String(x.facts.on), ids: x.proof })),
  ];
  const taken = new Set(found.flatMap((x) => x.ids));
  const mine = (rows: Entry[]) => rows.filter((e) => e.paid && !e.apart && e.name !== 'Unknown payee' && e.kind !== 'cash');
  const past = new Map<string, Entry[]>();
  for (const e of mine(recentAll(l.spends, now, PAST_DAYS))) past.set(e.key, [...(past.get(e.key) ?? []), e]);
  const recent = mine(recentAll(l.spends, now, NEWS_DAYS)).filter((e) => !taken.has(e.s.id)).sort((a, b) => b.s.amount - a.s.amount);
  const odd = (kind: Odd['kind'], e: Entry, was?: number): Odd => ({ kind, name: e.name, amount: e.s.amount, ...(was && { was: Math.round(was) }), on: e.day, ids: [e.s.id] });
  for (const e of recent) {
    const usual = farAbove(e.s.amount, past.get(e.key)!.map((x) => x.s.amount));
    if (usual !== undefined) { found.push(odd('unusual', e, usual)); taken.add(e.s.id); }
  }
  // On the first day of a ledger every place is new.
  const began = Math.min(...bookOf(l.spends).rows.map((e) => e.ts));
  if (+now - began >= (NEWS_DAYS + 30) * DAY) for (const e of recent) {
    if (!taken.has(e.s.id) && e.s.amount >= LARGE && past.get(e.key)!.every((x) => x.ts >= e.ts)) found.push(odd('first_large', e));
  }
  const shown = found.slice(0, MOST);
  return { as: 'odd', of: OF, found: shown, amount: shown.reduce((n, x) => n + x.amount, 0), count: shown.length };
}
