import { keptApart, NO_BUDGET, placeFor, type Apart, type Kind } from './merchants.ts';
import { dayKey } from './money.ts';
import { plain } from './subscriptions.ts';
import type { Category, Spend, Told } from './types.ts';

/** `no_time` is for a payment that came with a day only. */
export const DAY_PARTS = ['morning', 'afternoon', 'evening', 'night', 'no_time'] as const;
export type DayPart = (typeof DAY_PARTS)[number];

/** What money went on when no budget covers it. `unsorted` is a payee nothing could place yet. */
export type Loose = 'health' | 'fun' | 'bills' | 'people' | 'cash' | 'local' | 'unsorted';

/** One payment, with everything the pages ask about it worked out. */
export type Entry = {
  s: Spend;
  ts: number;
  /** 2026-12-05 */
  day: string;
  /** 0 is Sunday. */
  weekday: number;
  part: DayPart;
  /** The shop or person, and one key for every way its name is written. */
  key: string;
  name: string;
  kind?: Kind;
  /** The money really left, so it isn't a plan or something fully refunded. */
  paid: boolean;
  /** An investment, a loan, insurance or a regular charge, which spending leaves out. */
  apart?: Apart;
  /** Its group when no budget of theirs claims it. */
  outside: string;
};
export type Book = { rows: Entry[]; /** By `monthOf`, each in the ledger's own order. */ months: Map<number, Entry[]>; byId: Map<string, Entry> };

export const monthOf = (d: Date) => d.getFullYear() * 12 + d.getMonth();

const BUDGET: Partial<Record<Kind, string>> = { food_app: 'food', eating_out: 'food', quick: 'groceries', grocery: 'groceries', online: 'shopping', store: 'shopping', cab: 'travel', travel: 'travel', fuel: 'travel' };
const LOOSE: Partial<Record<Kind, Loose>> = { health: 'health', fun: 'fun', subscription: 'bills', bills: 'bills', person: 'people', cash: 'cash' };
export const looseOf = (s: Spend): Loose | undefined => { const at = placeFor(s); return (at && LOOSE[at.kind]) ?? (s.place ? 'local' : undefined); };
/** Where a payment goes that has no budget of its own. */
export function outside(s: Spend): string {
  const none = s.categoryId === NO_BUDGET && s.needsReview === false;
  const at = placeFor(s);
  return (!none && at && BUDGET[at.kind]) || (looseOf(s) ?? (none ? 'local' : 'unsorted'));
}

/** A statement gives only the day, and that is kept as noon exactly. */
export function dayPart(d: Date): DayPart {
  const h = d.getHours();
  if (h === 12 && !d.getMinutes() && !d.getSeconds()) return 'no_time';
  return h < 5 || h >= 21 ? 'night' : h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening';
}

const books = new WeakMap<Spend[], Book>();
/** Read once for each version of the ledger. The stores replace the list on every edit, so this can't go stale. */
export function bookOf(spends: Spend[]): Book {
  const known = books.get(spends);
  if (known) return known;
  const months = new Map<number, Entry[]>();
  const keys = new Map<string, string>();
  const rows = spends.map((s): Entry => {
    const d = new Date(s.at);
    const at = placeFor(s);
    const name = at?.name ?? (s.merchant.trim() || 'Unknown payee');
    let key = keys.get(name);
    if (key === undefined) keys.set(name, (key = plain(name) || name));
    const e: Entry = { s, ts: d.getTime(), day: dayKey(d), weekday: d.getDay(), part: dayPart(d), key, name, kind: at?.kind, paid: s.source !== 'plan' && s.amount > 0, apart: keptApart(s), outside: outside(s) };
    const month = months.get(monthOf(d));
    if (month) month.push(e); else months.set(monthOf(d), [e]);
    return e;
  });
  const book = { rows, months, byId: new Map(rows.map((e) => [e.s.id, e])) };
  books.set(spends, book);
  return book;
}

/** What counts as spent, everywhere. */
export const isSpent = (e: Entry) => e.paid && !e.apart;
/** A budget the person chose always wins over what the name says. */
export const groupOf = (e: Entry, categories: Category[]): string => (categories.some((c) => c.id === e.s.categoryId) ? e.s.categoryId : e.outside);

/** The importer keeps a timestamp and an amount per credit, even when several reduced one purchase. */
export function refundsOf(s: Spend): { amount: number; ts?: number }[] {
  if (!s.refunded) return [];
  const credits = s.refunded.ids.map((id) => {
    const [ts, amount] = id.split('-').map(Number);
    return { amount, ts: ts > 0 && Number.isFinite(+new Date(ts)) && !id.endsWith('-shop') ? ts : undefined };
  });
  return credits.every((x) => x.amount > 0) && credits.reduce((n, x) => n + x.amount, 0) === s.refunded.amount ? credits : [{ amount: s.refunded.amount }];
}

/** A bank alert can supply both a balance movement and a separate record for payday detection. */
export function creditsOf(seen: Told[]) {
  const credits = seen.filter((r) => r.kind === 'came');
  const key = (r: Told) => JSON.stringify([r.account, Date.parse(r.at), r.amount]);
  const unmatched = new Map<string, number>();
  for (const c of credits) unmatched.set(key(c), (unmatched.get(key(c)) ?? 0) + 1);
  for (const r of seen) if (r.kind === 'in') {
    const count = unmatched.get(key(r)) ?? 0;
    if (count) unmatched.set(key(r), count - 1); else credits.push(r);
  }
  const transfers = new Set<Told>();
  for (const o of seen) if (o.kind === 'own' || o.kind === 'out') {
    const gap = (r: Told) => Math.abs(Date.parse(o.at) - Date.parse(r.at));
    const match = credits.filter((r) => !r.pay && !transfers.has(r) && r.account !== o.account && r.amount === o.amount && gap(r) <= 2 * 86_400_000).sort((a, b) => gap(a) - gap(b))[0];
    if (match) transfers.add(match);
  }
  return credits.map((r) => ({ ...r, transfer: transfers.has(r) }));
}
