import type { Period } from '../i18n/plan.ts';
import { budgetIn } from '../services/asked.ts';
import { hasForeignSpend } from './accounts.ts';
import { range, type AskRoute, type Ledger } from './ask.ts';
import { countsAsSpent, placeFor, type Kind } from './merchants.ts';
import { dayKey } from './money.ts';
import { monthsOf } from './months.ts';
import { plain } from './subscriptions.ts';
import { matching } from './things.ts';
import type { Category, Spend } from './types.ts';
import { spelled, type Span } from './when.ts';
import { splitOf } from './where.ts';

/**
 * What the person sees when they ask something. The model, or the phone's own reader, only plans it: which money, and how
 * to look at it. It never sees or writes an amount. The phone works out every number, draws it and writes the words.
 */

/** Which payments. Everything but `period` narrows it, and nothing set means all spending. */
export type Money = {
  period: Period;
  /** A day or stretch no period has a name for. The phone reads it from what they said. */
  span?: Span;
  /** A budget's id. */
  budget?: string;
  /** Shops or things, in their words: only these. */
  names?: string[];
  /** In their words: leave these out. */
  without?: string[];
  /** "Five hundred se upar." An amount they said themselves. */
  above?: number;
};
export type By = 'budget' | 'place' | 'day' | 'weekday' | 'hour';
export type Look =
  /** One amount. */
  | { as: 'total'; of: Money }
  /** What it is made of. */
  | { as: 'split'; of: Money; by: By }
  /** Beside the month before, up to the same day, and what made the difference. */
  | { as: 'versus'; of: Money; than: 'last_month' }
  /** The payments themselves. */
  | { as: 'list'; of: Money; order: 'largest' | 'latest' }
  /** Everything that isn't a look at spending: what is left, the goal, the bank, a plan, a payment to add, a quiet subject. */
  | { as: 'route'; route: AskRoute };
/** One to three looks at one question, in the order it was asked. The first one leads. */
export type Screen = { looks: Look[] };
export const MOST_LOOKS = 3;

/** The key of the last part, which holds everything too small for its own. */
export const REST = '*';
export const DAY_PARTS = ['morning', 'afternoon', 'evening', 'night', 'no_time'] as const;
/**
 * A part of a split. Its payments are `ids`, so opening it always adds up. `name` is set only for a shop or a person: every other
 * part is named in the person's language by `partName` in `i18n/screen.ts`. `key` is a budget's id or a group of "Where it went",
 * a day (2026-12-05), a weekday (0 is Sunday) or one of `DAY_PARTS`.
 */
export type Part = { key: string; name: string; amount: number; count: number; ids: string[]; kind?: Kind; budget?: string };
/**
 * Something that made this month more or less than the one before: a kind of place, or one place when `name` is set. `now` and
 * `before` are both up to the same day. `ids` holds this month's `nowCount` payments first, then the ones before.
 */
export type Mover = { key: string; name: string; now: number; before: number; nowCount: number; beforeCount: number; ids: string[]; kind?: Kind };

/** A look with its numbers. Parts and movers always add up to the amount above them. */
export type Drawn =
  | { as: 'total'; of: Money; amount: number; count: number }
  | { as: 'split'; of: Money; by: By; amount: number; count: number; parts: Part[] }
  /** `whole` is false when the month before isn't all here, so nothing is explained. `till` is the last day counted in both. */
  | { as: 'versus'; of: Money; now: number; before: number; till: number; whole: boolean; movers: Mover[] }
  | { as: 'list'; of: Money; order: 'largest' | 'latest'; amount: number; ids: string[] };

/** The one amount that leads, which `wordsFor` finishes: how far apart two months are, or else what was spent. */
export const leading = (d: Drawn) => (d.as !== 'versus' ? d.amount : d.whole && d.now !== d.before ? Math.abs(d.now - d.before) : d.now);

const sum = (rows: Spend[]) => rows.reduce((n, s) => n + s.amount, 0);

type Seat = { group?: string; key: string; name: string; kind?: Kind };
/** Where "Where it went" puts each payment, so an amount is the same on both pages. */
function seatsOf(rows: Spend[], categories: Category[]): (s: Spend) => Seat {
  const seats = new Map<string, Seat>();
  const seat = (name: string, kind?: Kind, group?: string): Seat => ({ key: plain(name) || name, name, kind, group });
  const months = new Map(rows.map((s) => { const d = new Date(s.at); return [d.getFullYear() * 12 + d.getMonth(), d]; }));
  for (const on of months.values()) for (const g of splitOf(rows, categories, on)) for (const p of g.places) for (const id of p.ids) seats.set(id, seat(p.name, p.kind, g.id));
  // A regular charge they named is in no group there.
  return (s) => seats.get(s.id) ?? seat(placeFor(s)?.name ?? s.merchant, placeFor(s)?.kind);
}

/** The payments a question is about, between two moments. */
function paymentsFor(of: Money, l: Ledger, [from, to]: [Date, Date]): Spend[] {
  const rows = l.spends.filter((s) => { const at = new Date(s.at); return s.source !== 'plan' && s.amount > 0 && at >= from && at < to; });
  const seat = seatsOf(rows, l.categories);
  // Something they named is looked for everywhere, regular charges too: "how much on gym?"
  const named = of.names && new Set(of.names.flatMap((n) => matching(n, rows)));
  const out = new Set((of.without ?? []).flatMap((n) => {
    const budget = budgetIn(spelled(n), l.categories);
    return budget ? rows.filter((s) => seat(s).group === budget) : matching(n, rows);
  }));
  return rows.filter((s) => (named ? named.has(s) : countsAsSpent(s)) && (!of.budget || seat(s).group === of.budget) && !out.has(s) && s.amount > (of.above ?? 0));
}

const MOST_PARTS = 6;
/** The largest first, and the long tail as one, so nothing is lost. */
function folded<T>(sorted: T[], rest: (tail: T[]) => T): T[] {
  return sorted.length > MOST_PARTS ? [...sorted.slice(0, MOST_PARTS - 1), rest(sorted.slice(MOST_PARTS - 1))] : sorted;
}
const grouped = <T>(all: T[], key: (x: T) => string) => { const by = new Map<string, T[]>(); for (const x of all) by.set(key(x), [...(by.get(key(x)) ?? []), x]); return [...by]; };

/** A statement gives only the day, and that is kept as noon exactly. */
const dayPart = (at: string): (typeof DAY_PARTS)[number] => {
  const d = new Date(at);
  const h = d.getHours();
  if (h === 12 && !d.getMinutes() && !d.getSeconds()) return 'no_time';
  return h < 5 || h >= 21 ? 'night' : h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening';
};

function partsOf(rows: Spend[], by: By, l: Ledger): Part[] {
  const seat = seatsOf(rows, l.categories);
  const keys: Record<By, (s: Spend) => string> = {
    budget: (s) => seat(s).group ?? 'bills', place: (s) => seat(s).key, day: (s) => dayKey(new Date(s.at)), weekday: (s) => String(new Date(s.at).getDay()), hour: (s) => dayPart(s.at),
  };
  const part = (key: string, all: Spend[]): Part => ({ key, name: '', amount: sum(all), count: all.length, ids: all.map((s) => s.id) });
  const parts = grouped(rows, keys[by]).map(([key, all]): Part => {
    const { name, kind } = seat(all[0]);
    return { ...part(key, all), ...(by === 'place' && { name, kind }), ...(by === 'budget' && l.categories.some((c) => c.id === key) && { budget: key }) };
  }).sort((a, b) => b.amount - a.amount);
  return folded(parts, (tail) => ({ key: REST, name: '', amount: tail.reduce((n, p) => n + p.amount, 0), count: tail.reduce((n, p) => n + p.count, 0), ids: tail.flatMap((p) => p.ids) }));
}

/** How many months ago a question's month was. Undefined for a day, a week or any other stretch. */
export function monthsBack(of: Money, now: Date): number | undefined {
  if (!of.span) return of.period === 'this_month' ? 0 : of.period === 'last_month' ? 1 : undefined;
  const [from, end] = range(of.period, of.span, now);
  const month = (d: Date) => d.getFullYear() * 12 + d.getMonth();
  return !of.span.days && from.getDate() === 1 && end.getDate() === 1 && month(end) - month(from) === 1 ? month(now) - month(from) : undefined;
}

const change = (m: Mover) => m.now - m.before;
/** One place is the reason only when nearly all of the change is its own. */
const explains = (place: Mover, all: Mover) => change(all) !== 0 && Math.abs(change(place) / change(all) - 1) <= 0.4;

function moversOf(now: Spend[], before: Spend[], l: Ledger): Mover[] {
  const seat = seatsOf([...now, ...before], l.categories);
  const this_ = new Set(now);
  const mover = (key: string, rows: Spend[], about: Partial<Mover> = {}): Mover => {
    const [a, b] = [rows.filter((s) => this_.has(s)), rows.filter((s) => !this_.has(s))];
    return { key, name: '', now: sum(a), before: sum(b), nowCount: a.length, beforeCount: b.length, ids: [...a, ...b].map((s) => s.id), ...about };
  };
  const tail: Spend[] = [];
  const found = grouped([...now, ...before], (s) => seat(s).kind ?? 'local').map(([kind, rows]) => {
    const whole = mover(kind, rows, { kind: kind as Kind });
    const places = grouped(rows, (s) => seat(s).key);
    const one = places.map(([key, of]) => ({ of, m: mover(key, of, { name: seat(of[0]).name, kind: kind as Kind }) })).filter((x) => explains(x.m, whole))
      .sort((a, b) => Math.abs(change(b.m)) - Math.abs(change(a.m)))[0];
    if (!one) return { rows, m: whole };
    const own = new Set(one.of);
    tail.push(...rows.filter((s) => !own.has(s)));
    return { rows: one.of, m: one.m };
  }).sort((a, b) => Math.abs(change(b.m)) - Math.abs(change(a.m)));
  if (!tail.length && found.length <= MOST_PARTS) return found.map((x) => x.m);
  const kept = found.slice(0, MOST_PARTS - 1);
  return [...kept.map((x) => x.m), mover(REST, [...found.slice(MOST_PARTS - 1).flatMap((x) => x.rows), ...tail])];
}

function versus(of: Money, l: Ledger, now: Date): Drawn | undefined {
  const back = monthsBack(of, now);
  if (back === undefined) return undefined;
  const till = back ? 31 : now.getDate();
  const month = (ago: number): [Date, Date] => {
    const [y, m] = [now.getFullYear(), now.getMonth() - ago];
    return [new Date(y, m, 1), new Date(Math.min(new Date(y, m, till + 1).getTime(), new Date(y, m + 1, 1).getTime()))];
  };
  const [mine, theirs] = [paymentsFor(of, l, month(back)), paymentsFor(of, l, month(back + 1))];
  const months = monthsOf(l.spends, now);
  const whole = !!months[back + 1]?.whole && (!back || months[back].whole) && ![back, back + 1].some((n) => hasForeignSpend(l.told ?? [], month(n)[0]));
  return { as: 'versus', of, now: sum(mine), before: sum(theirs), till, whole, movers: whole ? moversOf(mine, theirs, l) : [] };
}

/** Works a look out from the payments. Undefined for a route, and for a stretch that has no month before it to stand beside. */
export function draw(look: Look, l: Ledger, now: Date): Drawn | undefined {
  if (look.as === 'route') return undefined;
  const { of } = look;
  if (look.as === 'versus') return versus(of, l, now);
  const rows = paymentsFor(of, l, range(of.period, of.span, now));
  const amount = sum(rows);
  if (look.as === 'total') return { as: 'total', of, amount, count: rows.length };
  if (look.as === 'list') {
    const latest = (a: Spend, b: Spend) => Date.parse(b.at) - Date.parse(a.at);
    return { as: 'list', of, order: look.order, amount, ids: rows.sort(look.order === 'latest' ? latest : (a, b) => b.amount - a.amount || latest(a, b)).map((s) => s.id) };
  }
  // One budget split by budget is one part.
  const by = look.by === 'budget' && of.budget ? 'place' : look.by;
  return { as: 'split', of, by, amount, count: rows.length, parts: partsOf(rows, by, l) };
}
