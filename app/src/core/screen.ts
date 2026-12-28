import type { Period } from '../i18n/plan.ts';
import { budgetIn } from '../services/asked.ts';
import { hasForeignSpend } from './accounts.ts';
import { range, type AskRoute, type Ledger } from './ask.ts';
import { bookOf, groupOf, isSpent, monthOf, type DayPart, type Entry } from './book.ts';
import type { Kind } from './merchants.ts';
import { rupees } from './format.ts';
import { categoryState, dayKey, goalState, hasGoal, monthState } from './money.ts';
import { monthsOf } from './months.ts';
import { slotsIn, workOut, written, type SumSlot } from './sum.ts';
import { matching } from './things.ts';
import { spelled, type Span } from './when.ts';

export { DAY_PARTS, type DayPart } from './book.ts';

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
  /** Monday to Friday, or Saturday and Sunday. */
  days?: 'weekdays' | 'weekends';
  /** "Raat ko." A payment whose time we don't know is in none of them. */
  time?: Exclude<DayPart, 'no_time'>;
};
/** A follow-up says only what changed. Null takes a filter away. */
export type Edit = { [K in keyof Money]?: Money[K] | null };
/** A new period ends the old stretch, and a new budget ends the shops that were in the old one. */
export function edited(last: Money, but: Edit): Money {
  const next: Record<string, unknown> = { ...last };
  if ('period' in but) delete next.span;
  if ('budget' in but) for (const k of ['names', 'without']) delete next[k];
  for (const [k, v] of Object.entries(but)) if (v === null) delete next[k]; else if (v !== undefined) next[k] = v;
  return { ...next, period: (next.period as Period | undefined) ?? last.period } as Money;
}
export type By = 'budget' | 'place' | 'day' | 'weekday' | 'hour';
/** "Kitni baar?" counts the payments. Left out, a look adds up rupees. */
export type Show = 'times';
export type Look =
  /** One amount. */
  | { as: 'total'; of: Money; show?: Show }
  /** What it is made of. */
  | { as: 'split'; of: Money; by: By; show?: Show }
  /** Two slices side by side. `last_month` is the month before the one in `of`, up to the same day. */
  | { as: 'versus'; of: Money; than: 'last_month' | Money; show?: Show }
  /** The payments themselves. */
  | { as: 'list'; of: Money; order: 'largest' | 'latest' }
  /**
   * An amount worked out from the ones above it: "Rapido between four of us", "food for a whole year". `title` says what the
   * result is, and `unit` is `number` when it isn't rupees. Without `of` it starts from the goal or from what they said.
   */
  | { as: 'sum'; of?: Money; sum: string; title: string; unit?: 'number' }
  /** Payments the model picked out, by their ids. Only the phone makes one, and it is never sent. */
  | { as: 'picked'; title: string; ids: string[] }
  /** Everything that isn't a look at spending: what is left, the goal, the bank, a plan, a payment to add, a quiet subject. */
  | { as: 'route'; route: AskRoute };
/** One to three looks at one question, in the order it was asked. The first one leads. */
export type Screen = { looks: Look[] };
export const MOST_LOOKS = 3;

/** The key of the last part, which holds everything too small for its own. */
export const REST = '*';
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

/** Why two slices can't be compared: a month `back` months ago that was seen only `from` a day, or not at all. */
export type Gap = 'abroad' | 'no_time' | { back: number; from?: number };
/** One side of a comparison. */
export type Slice = { of: Money; amount: number; count: number; ids: string[]; parts: Part[] };

/** A look with its numbers. Parts and movers always add up to the amount above them. */
export type Drawn = (
  /** `top` is its largest payment. `by` is how much more it is than by this day last month, when the two can be compared. */
  | { as: 'total'; of: Money; show?: Show; amount: number; count: number; top?: string; by?: number }
  | { as: 'split'; of: Money; show?: Show; by: By; amount: number; count: number; parts: Part[] }
  /**
   * `slices` are what they asked about and what it stands beside, with their parts split `by`. `whole` is false when a month in
   * either isn't all here or can't be compared, and `gap` says why. `movers` explain the same money at two times, and are empty
   * for anything else. `till` is the last day counted in both, and matters only against last month.
   */
  | { as: 'versus'; of: Money; than: 'last_month' | Money; show?: Show; by: By; slices: [Slice, Slice]; till: number; whole: boolean; gap?: Gap; movers: Mover[] }
  /** `working` is the sum with its amounts in it. `ids` is empty when no payments are in it, and then so are `amount` and `count`. */
  | { as: 'sum'; of: Money; sum: string; title: string; unit?: 'number'; value: number; working: string; amount: number; count: number; ids: string[] }
  /** `title` is the name of the payments the model picked out. */
  | { as: 'list'; of: Money; order: 'largest' | 'latest'; amount: number; ids: string[]; title?: string }) & {
  /** Payments left out because nobody knows what time they were, when a part of the day was asked for. */
  untimed?: number;
};

/** What a look measures: rupees, or how many payments when it counts them. */
export const sizeOf = (x: { amount: number; count: number }, show?: Show) => (show === 'times' ? x.count : x.amount);
/** The one number that leads, which `wordsFor` finishes: how far apart two slices are, or else what was spent. It is a count when `show` is `times`. */
export function leading(d: Drawn): number {
  if (d.as === 'list') return d.amount;
  // Seven and a bit months of saving are eight months.
  if (d.as === 'sum') return d.unit ? Math.ceil(d.value) : Math.round(d.value);
  if (d.as !== 'versus') return sizeOf(d, d.show);
  const [a, b] = d.slices.map((x) => sizeOf(x, d.show));
  return d.whole && a !== b ? Math.abs(a - b) : a;
}

const sum = (rows: Entry[]) => rows.reduce((n, e) => n + e.s.amount, 0);
const idsOf = (rows: Entry[]) => rows.map((e) => e.s.id);

const HOUR = 3_600_000;
/** The payments a question is about, between two moments. */
function paymentsFor(of: Money, l: Ledger, [start, end]: [Date, Date]): Entry[] {
  // "Friday night" goes on after midnight. In a longer stretch, a night belongs to the date it is on.
  const oneDay = of.span ? of.span.from === of.span.to : of.period === 'today' || of.period === 'yesterday';
  const [from, to] = of.time === 'night' && oneDay ? [+start + 5 * HOUR, +end + 5 * HOUR] : [+start, +end];
  const rows = bookOf(l.spends).rows.filter((e) => e.paid && e.ts >= from && e.ts < to);
  const find = (n: string) => matching(n, rows.map((e) => e.s));
  // Something they named is looked for everywhere, regular charges too: "how much on gym?"
  const named = of.names && new Set(of.names.flatMap(find));
  const out = (of.without ?? []).map((n) => ({ budget: budgetIn(spelled(n), l.categories), n })).map(({ budget, n }) => (budget ? { budget } : { rows: new Set(find(n)) }));
  return rows.filter((e) => (named ? named.has(e.s) : isSpent(e))
    && (!of.budget || (isSpent(e) && groupOf(e, l.categories) === of.budget))
    && !out.some((x) => (x.rows ? x.rows.has(e.s) : isSpent(e) && groupOf(e, l.categories) === x.budget))
    && e.s.amount > (of.above ?? 0)
    && (!of.days || (of.days === 'weekends') === (e.weekday === 0 || e.weekday === 6))
    && (!of.time || e.part === of.time));
}

const MOST_PARTS = 6;
/** The largest first, and the long tail as one, so nothing is lost. */
function folded<T>(sorted: T[], rest: (tail: T[]) => T): T[] {
  return sorted.length > MOST_PARTS ? [...sorted.slice(0, MOST_PARTS - 1), rest(sorted.slice(MOST_PARTS - 1))] : sorted;
}
const grouped = <T>(all: T[], key: (x: T) => string) => { const by = new Map<string, T[]>(); for (const x of all) { const k = key(x); const own = by.get(k); if (own) own.push(x); else by.set(k, [x]); } return [...by]; };

function partsOf(rows: Entry[], by: By, l: Ledger, show?: Show): Part[] {
  const keys: Record<By, (e: Entry) => string> = {
    // A regular charge they named is in no group of "Where it went".
    budget: (e) => (e.apart ? 'bills' : groupOf(e, l.categories)), place: (e) => e.key, day: (e) => e.day, weekday: (e) => String(e.weekday), hour: (e) => e.part,
  };
  const parts = grouped(rows, keys[by]).map(([key, all]): Part => ({
    key, name: '', amount: sum(all), count: all.length, ids: idsOf(all), ...(by === 'place' && { name: all[0].name, kind: all[0].kind }), ...(by === 'budget' && l.categories.some((c) => c.id === key) && { budget: key }),
  })).sort((a, b) => sizeOf(b, show) - sizeOf(a, show) || b.amount - a.amount);
  return folded(parts, (tail) => ({ key: REST, name: '', amount: tail.reduce((n, p) => n + p.amount, 0), count: tail.reduce((n, p) => n + p.count, 0), ids: tail.flatMap((p) => p.ids) }));
}

/** How many months ago a question's month was. Undefined for a day, a week or any other stretch. */
export function monthsBack(of: Money, now: Date): number | undefined {
  if (!of.span) return of.period === 'this_month' ? 0 : of.period === 'last_month' ? 1 : undefined;
  const [from, end] = range(of.period, of.span, now);
  return !of.span.days && from.getDate() === 1 && end.getDate() === 1 && monthOf(end) - monthOf(from) === 1 ? monthOf(now) - monthOf(from) : undefined;
}

/** How far apart its two sides are, in what the look measures. */
export const changeOf = (m: Mover, show?: Show) => (show === 'times' ? m.nowCount - m.beforeCount : m.now - m.before);
/** One place is the reason only when nearly all of the change is its own. */
const explains = (place: Mover, all: Mover, show?: Show) => changeOf(all, show) !== 0 && Math.abs(changeOf(place, show) / changeOf(all, show) - 1) <= 0.4;

function moversOf(now: Entry[], before: Entry[], show?: Show): Mover[] {
  const change = (m: Mover) => changeOf(m, show);
  const this_ = new Set(now);
  const mover = (key: string, rows: Entry[], about: Partial<Mover> = {}): Mover => {
    const [a, b] = [rows.filter((s) => this_.has(s)), rows.filter((s) => !this_.has(s))];
    return { key, name: '', now: sum(a), before: sum(b), nowCount: a.length, beforeCount: b.length, ids: idsOf([...a, ...b]), ...about };
  };
  const tail: Entry[] = [];
  const found = grouped([...now, ...before], (e) => e.kind ?? 'local').map(([kind, rows]) => {
    const whole = mover(kind, rows, { kind: kind as Kind });
    const places = grouped(rows, (e) => e.key);
    const one = places.map(([key, of]) => ({ of, m: mover(key, of, { name: of[0].name, kind: kind as Kind }) })).filter((x) => explains(x.m, whole, show))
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

const seenFrom = (l: Ledger, now: Date, backs: number[]): Gap | undefined => {
  const months = monthsOf(l.spends, now);
  // This month is still going on, so it is never whole.
  const back = backs.find((n) => n > 0 && !months[n]?.whole);
  if (back !== undefined) return { back, ...(months[back]?.from && { from: months[back].from }) };
  return backs.some((n) => hasForeignSpend(l.told ?? [], new Date(now.getFullYear(), now.getMonth() - n, 1))) ? 'abroad' : undefined;
};
const untimedIn = (of: Money, l: Ledger, when: [Date, Date]) => (of.time ? paymentsFor({ ...of, time: undefined }, l, when).filter((e) => e.part === 'no_time').length : 0);

/** A month and the one before it, both up to the same day. Undefined for a day, a week or any other stretch. */
function monthBeside(of: Money, l: Ledger, now: Date) {
  const back = monthsBack(of, now);
  if (back === undefined) return undefined;
  const till = back ? 31 : now.getDate();
  const month = (ago: number): [Date, Date] => {
    const [y, m] = [now.getFullYear(), now.getMonth() - ago];
    return [new Date(y, m, 1), new Date(Math.min(new Date(y, m, till + 1).getTime(), new Date(y, m + 1, 1).getTime()))];
  };
  const start = month(back + 1)[0];
  const { period: _, span: __, ...rest } = of;
  const than: Money = back ? { period: 'this_month', span: { from: dayKey(start), to: dayKey(new Date(start.getFullYear(), start.getMonth() + 1, 0)) }, ...rest } : { period: 'last_month', ...rest };
  return { back, till, than, gap: seenFrom(l, now, [back + 1, back]), when: [month(back), month(back + 1)] as [[Date, Date], [Date, Date]] };
}

const flat = (m: Money, without: (keyof Money)[] = []) => JSON.stringify(Object.entries(m).filter(([k, v]) => v !== undefined && !without.includes(k as keyof Money)).sort(([x], [y]) => (x < y ? -1 : 1)));
export const sameMoney = (a: Money, b: Money) => flat(a) === flat(b);

function versus({ of, than, show }: Extract<Look, { as: 'versus' }>, l: Ledger, now: Date): Drawn | undefined {
  const month = than === 'last_month' ? monthBeside(of, l, now) : undefined;
  if (than === 'last_month' && !month) return undefined;
  const ofs: [Money, Money] = [of, than === 'last_month' ? month!.than : than];
  if (sameMoney(...ofs)) return undefined;
  const when = month?.when ?? [range(of.period, of.span, now), range(ofs[1].period, ofs[1].span, now)];
  const [mine, theirs] = ofs.map((x, i) => paymentsFor(x, l, when[i]));
  const untimed = ofs.reduce((n, x, i) => n + untimedIn(x, l, when[i]), 0);
  const backs = when.flatMap(([from, to]) => { const [a, b] = [from, new Date(+to - 1)].map((d) => monthOf(now) - monthOf(d)); return Array.from({ length: a - b + 1 }, (_, i) => a - i); });
  const together = +when[0][0] === +when[1][0] && +when[0][1] === +when[1][1];
  const gap = untimed ? 'no_time' : month ? month.gap : together ? undefined : seenFrom(l, now, backs);
  const by: By = ofs.some((x) => x.budget || x.names) ? 'place' : 'budget';
  const slice = (x: Money, rows: Entry[]): Slice => ({ of: x, amount: sum(rows), count: rows.length, ids: idsOf(rows), parts: partsOf(rows, by, l, show) });
  const twoTimes = flat(ofs[0], ['period', 'span']) === flat(ofs[1], ['period', 'span']);
  return { as: 'versus', of, than, ...(show && { show }), by, slices: [slice(ofs[0], mine), slice(ofs[1], theirs)], till: month?.till ?? 31, whole: !gap, ...(gap && { gap }), movers: !gap && twoTimes ? moversOf(mine, theirs, show) : [], ...(untimed && { untimed }) };
}

function total({ of, show }: Extract<Look, { as: 'total' }>, rows: Entry[], l: Ledger, now: Date): Drawn {
  const size = { amount: sum(rows), count: rows.length };
  const month = rows.length ? monthBeside(of, l, now) : undefined;
  const before = month && !month.back && !month.gap && !untimedIn(of, l, month.when[1]) && paymentsFor(of, l, month.when[1]);
  const top = rows.reduce<Entry | undefined>((a, b) => (!a || b.s.amount > a.s.amount || (b.s.amount === a.s.amount && b.ts > a.ts) ? b : a), undefined);
  return { as: 'total', of, ...(show && { show }), ...size, ...(top && { top: top.s.id }), ...(before && { by: sizeOf(size, show) - sizeOf({ amount: sum(before), count: before.length }, show) }) };
}

function sumUp({ of = { period: 'this_month' }, sum: asked, title, unit }: Extract<Look, { as: 'sum' }>, l: Ledger, now: Date): Drawn | undefined {
  const rows = slotsIn(asked).some((s) => s === 'total' || s === 'count') ? paymentsFor(of, l, range(of.period, of.span, now)) : [];
  const [amount, count] = [sum(rows), rows.length];
  const budget = l.categories.find((c) => c.id === of.budget);
  const goal = hasGoal(l.goal) ? goalState(l.goal, l.skips, now) : undefined;
  const month = () => (budget ? categoryState(budget, l.spends, now) : monthState(l.categories, l.spends, now));
  const valueOf = (slot: SumSlot): number | undefined => {
    if (slot === 'total') return amount;
    if (slot === 'count') return count;
    if (slot === 'left') return Math.max(0, month().left);
    if (slot === 'limit') return budget ? budget.limit : l.categories.reduce((n, c) => n + c.limit, 0);
    if (slot === 'days.left') return new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate() - now.getDate() + 1;
    return !goal ? undefined : slot === 'goal' ? l.goal.target : slot === 'goal.left' ? goal.left : slot === 'goal.saved' ? goal.saved : Math.max(1, Math.round(goal.daysLeft / 30.4));
  };
  const value = workOut(asked, valueOf);
  if (value === undefined) return undefined;
  const plain = (n: number) => (n >= 400 ? rupees(n) : String(n));
  const working = written(asked, (s) => (s === 'count' || s === 'days.left' || s === 'goal.months' ? String(valueOf(s)) : rupees(valueOf(s) ?? 0)), plain);
  return { as: 'sum', of, sum: asked, title, ...(unit && { unit }), value, working, amount, count, ids: idsOf(rows) };
}

const latest = (a: Entry, b: Entry) => b.ts - a.ts;
/** Works a look out from the payments. Undefined for a route, and for a stretch that has no month before it to stand beside. */
export function draw(look: Look, l: Ledger, now: Date): Drawn | undefined {
  if (look.as === 'route') return undefined;
  if (look.as === 'picked') {
    const { byId } = bookOf(l.spends);
    const rows = [...new Set(look.ids)].flatMap((id) => byId.get(id) ?? []).sort(latest);
    return { as: 'list', of: { period: 'this_month' }, order: 'latest', amount: sum(rows), ids: idsOf(rows), title: look.title };
  }
  if (look.as === 'sum') return sumUp(look, l, now);
  const { of } = look;
  if (look.as === 'versus') return versus(look, l, now);
  const when = range(of.period, of.span, now);
  const rows = paymentsFor(of, l, when);
  const missed = untimedIn(of, l, when);
  const untimed = missed ? { untimed: missed } : {};
  if (look.as === 'total') return { ...total(look, rows, l, now), ...untimed };
  if (look.as === 'list') return { ...untimed, as: 'list', of, order: look.order, amount: sum(rows), ids: idsOf(rows.sort(look.order === 'latest' ? latest : (a, b) => b.s.amount - a.s.amount || latest(a, b))) };
  // One budget split by budget is one part.
  const by = look.by === 'budget' && of.budget ? 'place' : look.by;
  return { as: 'split', of, ...(look.show && { show: look.show }), by, amount: sum(rows), count: rows.length, parts: partsOf(rows, by, l, look.show), ...untimed };
}

/** Everything a screen draws, in order. A total and then a split of the same money are one answer, because a split has its total. */
export const drawAll = (screen: Screen, l: Ledger, now: Date): Drawn[] =>
  screen.looks.filter((x, i, all) => { const next = all[i + 1]; return !(x.as === 'total' && next?.as === 'split' && x.show === next.show && sameMoney(x.of, next.of)); }).flatMap((x) => draw(x, l, now) ?? []);
