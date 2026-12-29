import type { Card } from '../../ai/agent/types.ts';
import { drawRepeats } from '../../brain/looks.ts';
import type { Ledger as Known } from '../../brain/now.ts';
import { leavingNext, range, type AskAnswer, type BarPart, type Ledger } from '../../core/ask.ts';
import { bookOf } from '../../core/book.ts';
import { daysShort, dayName, dueDay, longDate, monthName, monthShort, onDate, rupees, shortDate, weekdayName } from '../../core/format.ts';
import { heatOf } from '../../core/heat.ts';
import { moversOf, partsOf } from '../../core/marks.ts';
import { dayKey } from '../../core/money.ts';
import type { Plan } from '../../core/plan.ts';
import { DAY_PARTS, draw, leading, monthsBack, REST, sameMoney, sizeOf, type DayPart, type Drawn, type Money, type Part } from '../../core/screen.ts';
import type { Lang } from '../../core/types.ts';
import { looseOf } from '../../core/where.ts';
import { pictureCopy } from '../../i18n/pictures.ts';
import { partName } from '../../i18n/screen.ts';
import { talkCopy } from '../../i18n/talk.ts';
import { c, categoryColour, partColour } from '../../ui/tokens.ts';
import { linesOf, type Line } from './lines.ts';
import { sideName } from './look.ts';
import { filled, keyOf, others, usual } from '../../ai/agent/charts.ts';
import type { ToolCtx } from '../../ai/agent/context.ts';
import { drawnFor } from '../../ai/agent/tools/look.ts';
import { formCopy } from '../../i18n/forms.ts';
import { chartOf, leftChart, moneyOf, twoThings } from './fit.ts';
import type { Chart, Spec, Way } from './chart.ts';

/**
 * What an answer looks like, as plain data. Each kind of question has one picture, `figureOf` picks it from what the tools
 * found, and `Figure.tsx` draws it. A picture has a title that says what it found, one number on it, and parts that open
 * their payments. Its sizes always add up to the amount in the sentence. When they can't, there is no picture.
 */

/** Something on a picture that can be touched: what it is, what it came to, and its payments. */
export type Touch = { name: string; right: string; ids: string[] };
export type Column = Touch & { key: string; /** Under it, where there is little room. */ short: string; size: number; /** How far an unfinished month may still go. */ soft?: number };
export type DayCell = Touch & { key: string; date: number; size: number; /** 0 for nothing spent, then 1 to 5. */ heat: number };
export type StepRow = Touch & { key: string; is: 'before' | 'less' | 'more' | 'now'; from: number; to: number };
export type Side = Touch & { key: string; size: number };
export type Slab = { key: string; size: number; colour: string };

export type Figure =
  /** The month as a line that climbs. `now[d]` is what was spent by the end of day `d`, and `before` is the same for last month. */
  | { is: 'climb'; title: string; days: number; now: number[]; each: Touch[]; ids: string[]; amount: number; /** The first day, today and the last. */ ends: [string, string, string]; before?: { line: number[]; name: string; gap?: { text: string; more: boolean } }; ahead?: { low: number; middle: number; high: number; text: string } }
  /** Whole days on a calendar, a costlier one deeper. `top` is the costliest. `offset` is how many weekdays come before the first. */
  | { is: 'days'; title: string; offset: number; days: DayCell[]; top: number }
  /** Steps of time in their order. `most` is what a full column stands for, and one that is larger is drawn cut. */
  | { is: 'columns'; title: string; columns: Column[]; top: number; most: number; colour: string; usual?: { size: number; text: string } }
  /** From one amount to another, with everything that went up or down between them. */
  | { is: 'steps'; title: string; steps: StepRow[]; most: number }
  /** Two amounts on one scale. `more` is how much further the larger one goes. */
  | { is: 'pair'; title: string; sides: [Side, Side]; more?: { at: 0 | 1; size: number; text: string } }
  /** One amount and the parts it is made of, the largest first. */
  | { is: 'whole'; title: string; share: string; parts: Slab[]; lines: Line[]; /** A budget's row wears its picture. */ badges: boolean }
  /** The weeks to come, with the days on which something leaves. */
  | { is: 'coming'; title: string; from: string; today: string; weeks: number; on: Record<string, { soon: boolean; line: number }>; lines: Line[]; /** His words list them already, so only one is shown at a time. */ told?: true }
  /** One budget, the goal or the bank as one bar with named parts. */
  | { is: 'bar'; title: string; parts: BarPart[] }
  | { is: 'rows'; lines: Line[] }
  | { is: 'payments'; ids: string[] };

/** Payments shown in the chat itself. All of them are behind the line of sources. */
export const SHOWN = 4;
/** More days than a month can't stand on one calendar, and up to a week they are columns. */
const DAYS = { week: 7, month: 31 };
/** A line needs a few payments and a few days before it says anything. */
const CLIMBS = { payments: 3, days: 4 };
/** Closer than this to last month, or for no longer than this on one side of it, is close to it. */
const NEAR = { by: 0.05, days: 2 };
/** As far ahead as the weeks to come are drawn. */
const AHEAD = 34;
/** Money that leaves within this many days is amber, here as everywhere. */
const SOON = 2;

const sum = (ns: number[]) => ns.reduce((n, x) => n + x, 0);
const percent = (part: number, all: number) => (all > 0 ? Math.round((100 * part) / all) : 0);
const dateOf = (key: string) => new Date(`${key}T00:00:00`);
const plus = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
/** Monday first. */
const place = (d: Date) => (d.getDay() + 6) % 7;

/** Between the light colour of a budget and the dark one of its icon, so a thin bar can be seen on white. */
export const between = (light: string, dark: string) => `#${[1, 3, 5].map((i) => { const [a, b] = [light, dark].map((x) => parseInt(x.slice(i, i + 2), 16)); return Math.round((a + b) / 2).toString(16).padStart(2, '0'); }).join('')}`;
/** A budget's own colour, deep enough for a bar. */
export const budgetColour = (icon: string) => (icon in categoryColour ? between(partColour[icon] ?? partColour.local, categoryColour[icon as keyof typeof categoryColour].fg) : undefined);
/** The colour of the one budget these payments are in, and grey when they are of several. */
export function colourFor(ids: string[], l: Ledger): string {
  const { byId } = bookOf(l.spends);
  const kinds = new Set(ids.flatMap((id) => { const s = byId.get(id)?.s; return s ? [l.categories.find((x) => x.id === s.categoryId)?.icon ?? looseOf(s) ?? 'local'] : []; }));
  const [only] = kinds;
  return (kinds.size === 1 && budgetColour(only)) || c.faint;
}

export type Ctx = { l: Ledger; now: Date; lang: Lang };
/** "delivery apps", as they said it, begins like any other name. */
export const capital = (s: string) => s.replace(/^\p{Ll}/u, (x) => x.toUpperCase());
const countOf = (n: number, lang: Lang) => talkCopy[lang].payments(n);

/** What was spent by the end of each day, from nothing on day 0. */
function climbing(ids: string[], days: number, l: Ledger) {
  const { byId } = bookOf(l.spends);
  const on = Array.from({ length: days + 1 }, () => ({ amount: 0, ids: [] as string[] }));
  for (const id of ids) {
    const e = byId.get(id);
    if (!e) continue;
    const day = on[Math.min(days, Number(e.day.slice(8)))];
    day.amount += e.s.amount;
    day.ids.push(id);
  }
  let all = 0;
  return { on, line: on.map((x) => (all += x.amount)) };
}
const listed = (of: Money, l: Ledger, now: Date) => { const d = draw({ as: 'list', of, order: 'latest' }, l, now); return d?.as === 'list' ? d.ids : []; };

/** This month as a line: beside last month's when the two can be compared, or on to where it may end. */
export function climb(d: Extract<Drawn, { as: 'total' | 'forecast' }>, { l, now, lang }: Ctx): Figure | undefined {
  const till = now.getDate();
  if (d.count < CLIMBS.payments || till < CLIMBS.days || monthsBack(d.of, now) !== 0) return undefined;
  const say = pictureCopy[lang];
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  const ids = listed(d.of, l, now);
  const { on, line } = climbing(ids, end.getDate(), l);
  // A payment that came or went since would tell another story than the sentence.
  if (line[till] !== d.amount || line[end.getDate()] !== d.amount) return undefined;
  const each = on.slice(0, till + 1).map((x, day): Touch => ({ name: longDate(new Date(now.getFullYear(), now.getMonth(), day || 1), lang), right: rupees(x.amount), ids: x.ids }));
  const base = { is: 'climb' as const, days: end.getDate(), now: line.slice(0, till + 1), each, ids, amount: d.amount, ends: [shortDate(new Date(now.getFullYear(), now.getMonth(), 1), lang), shortDate(now, lang), shortDate(end, lang)] as [string, string, string] };
  if (d.as === 'forecast') return { ...base, title: say.ahead(d.middle - d.amount, longDate(end, lang)), ahead: { low: d.low, middle: d.middle, high: d.high, text: say.about(d.middle) } };
  if (d.by === undefined) return undefined;
  const { period: _, span: __, ...rest } = d.of;
  const before = climbing(listed({ ...rest, period: 'last_month' }, l, now), end.getDate(), l).line;
  if (d.amount - before[till] !== d.by) return undefined;
  const month = monthName(new Date(now.getFullYear(), now.getMonth() - 1, 1), lang);
  const way = (day: number) => Math.sign(line[day] - before[day]);
  let since = till;
  while (since > 1 && way(since - 1) === way(till)) since--;
  // Two lines that lie on each other, or that crossed a day or two ago, have no side worth naming.
  const near = Math.abs(d.by) < NEAR.by * before[till] || till - since < NEAR.days;
  const title = near ? say.near(month) : (d.by > 0 ? say.above : say.below)(month, since > 1 ? longDate(new Date(now.getFullYear(), now.getMonth(), since), lang) : undefined);
  return { ...base, title, before: { line: before, name: month, ...(d.by && { gap: { text: talkCopy[lang].than(Math.abs(d.by), d.by > 0), more: d.by > 0 } }) } };
}

/** Every day they asked about until today, or nothing when there are too many to draw. */
function daysOf(d: Drawn, now: Date): string[] | undefined {
  const [from, to] = range(d.of.period, d.of.span, now);
  const end = Math.min(+to, +plus(now, 1));
  const keys: string[] = [];
  for (let day = from; +day < end; day = plus(day, 1)) { if (keys.length >= DAYS.month) return undefined; keys.push(dayKey(day)); }
  return keys;
}
const middle = (all: number[]) => [...all].sort((a, b) => a - b)[Math.floor(all.length / 2)] ?? 0;

/** Days, weekdays, hours and months stand in their own order, with the empty ones too. */
export function inTime(d: Extract<Drawn, { as: 'split' | 'months' }>, { l, now, lang }: Ctx): Figure | undefined {
  const say = pictureCopy[lang];
  const by = d.as === 'months' ? 'month' : d.by;
  const of = new Map<string, { amount: number; count: number; ids: string[] }>();
  if (d.as === 'months') d.months.forEach((m) => of.set(m.key, m));
  else {
    // A split keeps only its largest parts apart, and here every step has a place of its own.
    const { byId } = bookOf(l.spends);
    for (const id of d.parts.flatMap((p) => p.ids)) {
      const e = byId.get(id);
      if (!e) continue;
      const key = by === 'weekday' ? String(e.weekday) : by === 'hour' ? e.part : by === 'day' ? e.day : e.day.slice(0, 7);
      const was = of.get(key) ?? { amount: 0, count: 0, ids: [] };
      was.amount += e.s.amount; was.count++; was.ids.push(id);
      of.set(key, was);
    }
  }
  const own = [...of.keys()].sort();
  const days = by === 'day' ? daysOf(d, now) : undefined;
  if (by === 'day' && !days) return undefined;
  const keys = by === 'weekday' ? ['1', '2', '3', '4', '5', '6', '0'] : by === 'hour' ? DAY_PARTS.filter((k) => k !== 'no_time' || of.has(k)) : days ?? own;
  const times = 'show' in d && d.show === 'times';
  const show = 'show' in d ? d.show : undefined;
  const cells = keys.map((key) => {
    const x = of.get(key) ?? { amount: 0, count: 0, ids: [] };
    return { key, name: by === 'month' ? monthName(dateOf(`${key}-01`), lang) : partName({ key, name: '', ...x } as Part, by, l, lang), ids: x.ids, size: sizeOf(x, show), right: times ? countOf(x.count, lang) : rupees(sizeOf(x, show)) };
  });
  const top = cells.reduce((best, x, i) => (x.size > cells[best].size ? i : best), 0);
  if (cells.filter((x) => x.size).length < 2) return undefined;
  const { key, name } = cells[top];
  const title = by === 'day' ? say.topDay(name, onDate(dateOf(key), lang), times) : by === 'weekday' ? say.topWeekday(weekdayName(Number(key), lang), times)
    : by === 'hour' ? say.topHour(key as DayPart, times) : key === dayKey(now).slice(0, 7) ? say.already(name) : say.topMonth(name, times);
  if (days && days.length > DAYS.week) {
    const usual = middle(cells.map((x) => x.size).filter(Boolean));
    return { is: 'days', title, offset: place(dateOf(days[0])), top, days: cells.map((x) => ({ ...x, name: `${dayName(dateOf(x.key), lang)}, ${x.name}`, date: Number(x.key.slice(8)), heat: heatOf(x.size, usual) })) };
  }
  // This month isn't over, so its column says how far it may still go.
  const later = d.as === 'months' ? draw({ as: 'forecast', of: d.of }, l, now) : undefined;
  const columns = cells.map((x, i): Column => ({
    ...x, short: by === 'day' ? daysShort(lang)[dateOf(x.key).getDay()] : by === 'weekday' ? daysShort(lang)[Number(x.key)] : by === 'month' ? monthShort(dateOf(`${x.key}-01`), lang) : x.name,
    ...(later?.as === 'forecast' && later.months && later.amount === x.size && later.middle > x.size && i === cells.length - 1 && { soft: later.middle }),
  }));
  const usual = d.as === 'months' && d.months.filter((m) => m.whole).length > 1 ? { size: d.amount, text: say.usual(d.amount) } : undefined;
  // One very large step would press all the others flat, so it is drawn cut, at twice the next one.
  const next = Math.max(...columns.filter((_, i) => i !== top).map((x) => x.soft ?? x.size));
  const tallest = Math.max(...columns.map((x) => x.soft ?? x.size));
  const most = columns[top].size > next * 3 ? Math.max(next * 2, Math.min(usual?.size ?? 0, columns[top].size)) : tallest;
  return { is: 'columns', title, columns, top, most, colour: colourFor(columns.flatMap((x) => x.ids), l), ...(usual && { usual }) };
}

/** One amount and its parts. A budget has its own colour, and among shops only the largest has one. */
export function whole(d: Drawn, { l, now, lang }: Ctx): Figure | undefined {
  const lines = linesOf(d, undefined, l, now, lang);
  if (d.as !== 'split' || lines.length < 2) return undefined;
  const times = d.show === 'times';
  const size = new Map(partsOf(d).map((p) => [p.key, times ? p.count : p.amount]));
  const all = sum([...size.values()]);
  const first = lines.find((x) => x.key !== REST)!;
  const parts = lines.map((x): Slab => {
    const icon = l.categories.find((k) => k.id === x.key)?.icon ?? x.key;
    const colour = d.by === 'budget' ? budgetColour(icon) ?? partColour[icon] ?? c.step : x === first ? colourFor(x.ids, l) : c.step;
    return { key: x.key, size: size.get(x.key) ?? 0, colour: x.key === REST ? c.step : colour };
  });
  const share = size.get(first.key)! / Math.max(1, all);
  return {
    is: 'whole', title: pictureCopy[lang].most(first.title, share > 0.5), share: `${Math.round(100 * share)}%`, parts, badges: d.by === 'budget',
    lines: times ? lines.map((x) => ({ ...x, right: x.note, note: x.right })) : lines,
  };
}

/** Two amounts. When they are the same money at two times, the steps that lead from one to the other. */
export function versus(d: Extract<Drawn, { as: 'versus' }>, { l, now, lang }: Ctx, /** Only the two amounts. */ plain = false): Figure | undefined {
  const [say, talk] = [pictureCopy[lang], talkCopy[lang]];
  const times = d.show === 'times';
  const text = (n: number) => (times ? countOf(n, lang) : rupees(n));
  const sides = d.slices.map((x, i): Side => ({ key: String(i), name: capital(sideName(d, i as 0 | 1, l, now, lang)), size: sizeOf(x, d.show), right: text(sizeOf(x, d.show)), ids: x.ids })) as [Side, Side];
  const [mine, other] = sides;
  const movers = moversOf(d).map((m) => ({ m, by: times ? m.nowCount - m.beforeCount : m.now - m.before })).filter((x) => x.by);
  if (!plain && movers.length && mine.size && other.size && sum(movers.map((x) => x.by)) === mine.size - other.size) {
    let at = other.size;
    let most = Math.max(mine.size, other.size);
    const steps = movers.map(({ m, by }): StepRow => {
      const from = at;
      at += by;
      most = Math.max(most, at);
      return { key: m.key, name: partName(m, 'reason', l, lang), is: by > 0 ? 'more' : 'less', from, to: at, right: (times ? talk.timesThan : talk.than)(Math.abs(by), by > 0), ids: m.ids };
    });
    const [main] = [...movers].filter((x) => x.m.key !== REST).sort((a, b) => Math.abs(b.by) - Math.abs(a.by));
    if (at >= 0 && steps.every((x) => x.to >= 0)) return {
      is: 'steps', most, title: main ? say.reason(partName(main.m, 'reason', l, lang)) : say.higher((mine.size > other.size ? mine : other).name),
      steps: [{ ...other, is: 'before', from: 0, to: other.size }, ...steps, { ...mine, is: 'now', from: 0, to: mine.size }],
    };
  }
  if (!mine.size && !other.size) return undefined;
  const at = mine.size >= other.size ? 0 : 1;
  const [more, less] = [sides[at], sides[1 - at]];
  /** The same money at two times: a month is higher, and a shop took more. */
  const twice = d.than === 'last_month' || (['names', 'budget', 'days', 'time'] as const).every((k) => JSON.stringify(d.slices[0].of[k]) === JSON.stringify(d.slices[1].of[k]));
  const exact = less.size ? more.size / less.size : 0;
  const half = Math.round(2 * exact) / 2;
  // "Twice as much" has to be nearly true, so a ratio between two halves isn't named.
  const ratio = Math.abs(half - exact) <= 0.05 * exact ? half : 0;
  const size = more.size - less.size;
  return {
    is: 'pair', sides, title: !less.size ? say.only(more.name) : more.size / less.size < 1.05 ? say.alike : ratio >= 1.5 && !d.show ? say.times(more.name, ratio) : twice ? say.higher(more.name) : say.most(more.name, false),
    ...(size && less.size && { more: { at: at as 0 | 1, size, text: (times ? talk.timesThan : talk.than)(size, true) } }),
  };
}

/** Charges in the order of their days, on the weeks to come. */
function coming(lines: (Line & { on: string; amount: number })[], said: string, { now, lang }: Ctx): Figure | undefined {
  const all = lines.map((x, i) => ({ ...x, i })).sort((a, b) => (a.on < b.on ? -1 : a.on > b.on ? 1 : a.i - b.i));
  const [today, last] = [dayKey(now), dayKey(plus(now, AHEAD))];
  const near = all.filter((x) => x.on >= today && x.on <= last);
  if (near.length < 2) return undefined;
  const from = plus(now, -place(now));
  const weeks = Math.floor(Math.round((+dateOf(near.at(-1)!.on) - +dateOf(dayKey(from))) / 86_400_000) / 7) + 1;
  const [n, date] = [sum(near.map((x) => x.amount)), longDate(dateOf(near.at(-1)!.on), lang)];
  const on: Extract<Figure, { is: 'coming' }>['on'] = {};
  for (const x of near) on[x.on] ??= { soon: x.on <= dayKey(plus(now, SOON)), line: all.indexOf(x) };
  // An amount the sentence has said isn't said again.
  return { is: 'coming', title: rupees(n) === said ? pictureCopy[lang].allLeaves(date) : pictureCopy[lang].leaves(n, date), from: dayKey(from), today, weeks, on, lines: all.map(({ i: _, on: __, amount: ___, ...x }) => x) };
}

/** The picture of what a look found, or nothing when the words have already said all of it. */
function ofLook(d: Drawn, inside: Drawn | undefined, say: string, ctx: Ctx): Figure | undefined {
  const { l, now, lang } = ctx;
  const payments = (ids: string[]): Figure | undefined => (ids.length ? { is: 'payments', ids } : undefined);
  const at = (id: string) => bookOf(l.spends).byId.get(id)?.ts ?? 0;
  const latest = (ids: string[]) => [...ids].sort((a, b) => at(b) - at(a));
  const rows = (): Figure | undefined => { const lines = linesOf(d, undefined, l, now, lang); return lines.length ? { is: 'rows', lines } : undefined; };
  switch (d.as) {
    case 'list': return payments(d.ids);
    case 'split': return d.by === 'place' || d.by === 'budget' ? whole(d, ctx) ?? payments(latest(d.parts.flatMap((p) => p.ids))) : inTime(d, ctx) ?? (d.parts.length > 1 ? rows() : undefined);
    case 'months': return inTime(d, ctx);
    case 'total': {
      const parts = inside && whole(inside, ctx);
      const line = d.show ? undefined : climb(d, ctx);
      // The picture goes with the sentence: one that names the largest part gets the parts, and any other the month's line.
      const names = inside?.as === 'split' && !!d.by && !say.includes(rupees(Math.abs(d.by))) && inside.parts.some((p) => say.includes(rupees(p.amount)));
      return (parts && names ? parts : line ?? parts) ?? payments(inside?.as === 'split' ? latest(inside.parts.flatMap((p) => p.ids)) : inside?.as === 'list' ? inside.ids : []);
    }
    case 'sum': return inside && whole(inside, ctx);
    case 'forecast': return d.months && d.middle > d.amount ? climb(d, ctx) : undefined;
    case 'odd': return rows();
    case 'repeats': return coming(linesOf(d, undefined, l, now, lang).map((x, i) => ({ ...x, on: d.list[i].on, amount: d.list[i].amount })), rupees(d.amount), ctx) ?? rows();
    // Without a fair comparison, what they asked about is still worth opening.
    case 'versus': return d.whole ? versus(d, ctx) : whole({ as: 'split', of: d.of, show: d.show, by: d.by, amount: d.slices[0].amount, count: d.slices[0].count, parts: d.slices[0].parts }, ctx);
  }
}

/** What a bar in parts says about its whole. */
export function barTitle(parts: BarPart[], lang: Lang): string {
  const say = pictureCopy[lang];
  const all = sum(parts.map((x) => x.size));
  const [first, last] = [parts[0], parts[parts.length - 1]];
  if (last.is === 'over') return say.over(percent(last.size, first.size));
  if (last.is === 'saved') return say.free(percent(last.size, all));
  if (first.is === 'saved') return parts.length > 2 ? say.goes(percent(first.size, all), percent(first.size + parts[1].size, all)) : say.saved(percent(first.size, all));
  return say.left(last.size ? Math.max(1, percent(last.size, all)) : 0);
}

/** The bills an answer lists, when each of its lines is one we know is coming. */
function bills(a: AskAnswer, say: string, ctx: Ctx): Figure | undefined {
  const { l, now, lang } = ctx;
  if (!a.lines || a.lines.length < 2 || a.plan || a.whatIf) return undefined;
  const last = new Map((drawRepeats(l as Known, now) as Extract<Drawn, { as: 'repeats' }>).list.map((r) => [r.key, r.ids]));
  const all = leavingNext(l, now, lang).map((u, i) => {
    const key = (u as { key?: string }).key;
    const line: Line = { key: key ?? `card${i}`, title: u.merchant, note: talkCopy[lang].next(shortDate(u.on, lang)), right: rupees(u.amount), ids: (key && last.get(key)) || [], ...(key ? { charge: key } : { card: true, icon: 'bills' as const }) };
    return { ...line, on: dayKey(u.on), amount: u.amount, days: [longDate(u.on, lang), dueDay(u.inDays, u.on, lang)] };
  });
  // The day has to be the one to come: a list of what was already charged names the same shops.
  const says = (text: string, x: (typeof all)[number]) => text.includes(x.title) && text.includes(x.right);
  if (!a.lines.every((line) => all.some((x) => says(line, x) && x.days.some((day) => line.includes(day))))) return undefined;
  const lead = [a.headline, a.after, a.text].join(' ');
  const f = coming(all.filter((x) => says(lead, x) || a.lines!.some((line) => says(line, x))).map(({ days: _, ...x }) => x), a.headline, ctx);
  return f?.is === 'coming' && a.lines.every((line) => say.includes(line)) ? { ...f, told: true } : f;
}

/** `say` is his sentence, which decides between two pictures of the same result. */
export function figureOf(card: Card, l: Ledger, now: Date, lang: Lang, say = ''): Figure | undefined {
  const ctx = { l, now, lang };
  if (card.is === 'look') return ofLook(card.drawn, card.inside, say, ctx);
  if (card.is !== 'answer') return undefined;
  if (card.a.bar && !card.a.plan) return { is: 'bar', title: barTitle(card.a.bar, lang), parts: card.a.bar };
  return bills(card.a, say, ctx);
}

/** The pictures of one answer. The same money split a second way is behind the rows of the first, so it isn't drawn again. */
export function figuresOf(cards: Card[], l: Ledger, now: Date, lang: Lang, say: string): Map<string, Figure | undefined> {
  const splits: Money[] = [];
  return new Map(cards.map((card) => {
    const split = card.is === 'look' && card.drawn.as === 'split' && (card.drawn.by === 'budget' || card.drawn.by === 'place') ? card.drawn.of : undefined;
    const again = split && splits.some((x) => sameMoney(x, split));
    if (split) splits.push(split);
    return [card.id, again ? undefined : figureOf(card, l, now, lang, say)];
  }));
}

/** One result as it is on the page: the picture, and the other ways to see the same money. */
export type Shown = { figure: Figure | Chart; /** The key of the one on show, and of each it can change to. */ way?: string; ways: Way[] };
const MOST_WAYS = 4;
/** An old answer whose payments changed since would tell another story than its sentence. */
const still = (card: Extract<Card, { is: 'look' }>, { l, now }: Ctx) => { const again = drawnFor(card.look, { l, now } as ToolCtx); return !again || (leading(again) === leading(card.drawn) && ('count' in again && 'count' in card.drawn ? again.count === card.drawn.count : true)); };
type Try = { spec: Spec; key: string; figure: Figure | Chart };
/** Every way this money can be drawn well: the one that was chosen, the phone's own, and the others the catalogue knows. */
function triesOf(card: Extract<Card, { is: 'look' }>, own: Figure | undefined, ctx: Ctx): Try[] {
  const d = card.drawn;
  const of = moneyOf(d);
  if (!of || ('count' in d && !d.count) || !still(card, ctx)) return [];
  const about = { narrow: !!of.budget || !!of.names, two: twoThings(d) };
  const first = card.draw && card.draw.as !== 'none' ? filled(card.draw, d, about) : filled(own?.is === 'whole' ? { as: 'parts' } : usual(d, about.two), d, about);
  const months = (s: Spec) => s.by === 'month' || s.split === 'month';
  const all: Try[] = [];
  const seen = new Set<string>();
  for (const [i, x] of [first, ...others(first, d, about)].entries()) {
    const spec = i ? filled(x, d, about) : x;
    // What it falls back to can be the same picture under another name.
    const figure = (!card.draw && !i && own) || chartOf(spec, d, ctx);
    const key = keyOf(spec);
    if (!figure || seen.has(key) || all.some((t) => JSON.stringify(t.figure) === JSON.stringify(figure))) continue;
    // What was asked for can't be drawn, and other months than they asked about are no answer to it.
    if (!all.length && i && months(spec) && !months(first)) continue;
    seen.add(key);
    all.push({ spec, key, figure });
  }
  return all.slice(0, MOST_WAYS);
}
/** The pictures of one answer with the ways each can change. `draw` on a card is what was asked for, and `way` what they changed it to. */
export function shownOf(cards: Card[], l: Ledger, now: Date, lang: Lang, say: string): Map<string, Shown | undefined> {
  const ctx = { l, now, lang };
  const own = figuresOf(cards, l, now, lang, say);
  const amounts = new Set((say.match(/₹\s?\d[\d,]*/g) ?? []).map((x) => x.replace(/\s/g, '')));
  const drawn = new Set<string>();
  /** Two results can come to one picture, and it is there once. */
  const once = ([id, x]: [string, Shown | undefined]): [string, Shown | undefined] => { const key = x && JSON.stringify(x.figure); if (!key || drawn.has(key)) return [id, undefined]; drawn.add(key); return [id, x]; };
  return new Map(cards.map((card): [string, Shown | undefined] => {
    if (card.draw?.as === 'none' && !card.way) return [card.id, undefined];
    const figure = own.get(card.id);
    if (card.is === 'answer' && card.draw?.as === 'bars' && figure?.is === 'bar') {
      // Every budget with what is left, but only for words that say what is left.
      const all = leftChart(ctx);
      return [card.id, { figure: all?.is === 'bars' && all.bars.some((b) => amounts.has(b.right)) ? all : figure, ways: [] }];
    }
    if (card.is !== 'look' || (!figure && !card.draw && !card.way)) return [card.id, figure && { figure, ways: [] }];
    const all = triesOf(card, figure, ctx);
    const on = (card.way && all.find((t) => t.key === keyOf(card.way!))) ?? all[0];
    if (!on) return [card.id, figure && { figure, ways: [] }];
    const copy = formCopy[lang];
    const ways = all.map((t): Way => ({ key: t.key, form: t.spec.as, name: all.some((x) => x !== t && x.spec.as === t.spec.as) && t.spec.by ? copy.by[t.spec.split ?? t.spec.by] : '' }));
    return [card.id, { figure: on.figure, way: on.key, ways: ways.length > 1 ? ways : [] }];
  }).map(once));
}
/** The card as it is once they chose another way. */
export function changedTo(card: Card, key: string, l: Ledger, now: Date, lang: Lang, say: string): Card {
  if (card.is !== 'look') return card;
  const own = figureOf({ ...card, draw: undefined }, l, now, lang, say);
  const to = triesOf(card, own, { l, now, lang }).find((t) => t.key === key);
  return to ? { ...card, way: to.spec } : card;
}

/** A budget before and after something they want. `lent` is the part of its price that other budgets pay, and `own` what this one does. */
export type PlanDrawn = { spent: number; left: number; /** How far over it was already. */ over: number; wants: number; own: number; /** Every budget that gives something for it. */ from: string[]; lent: { id: string; amount: number }[]; stays: number; short: number };
/** `moved` when the money has been moved already, so the budget is larger by it. Nothing when the bank has something to pay first. */
export function planOf({ want, left, short, steps, verdict }: Plan, limit: number, moved = false): PlanDrawn | undefined {
  if (verdict === 'first') return undefined;
  const lent = steps.flatMap((s) => (s.do === 'move' ? [{ id: s.from, amount: s.amount }] : []));
  const all = sum(lent.map((x) => x.amount));
  const own = limit - (moved ? all : 0);
  // What is left after it, less what was lent and with what is missing, is what there was before it.
  const before = want.amount + left - all - short;
  const [had, over] = [Math.max(0, before), Math.max(0, -before)];
  const pays = Math.min(had, want.amount);
  let rest = want.amount - pays;
  const used = lent.map((x) => { const amount = Math.min(rest, x.amount); rest -= amount; return { ...x, amount }; }).filter((x) => x.amount > 0);
  return { spent: Math.max(own, had) - had, left: had, over, wants: want.amount, own: pays, from: lent.map((x) => x.id), lent: used, stays: left, short };
}
