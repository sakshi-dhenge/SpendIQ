import { drawnFor } from '../../ai/agent/tools/look.ts';
import type { ToolCtx } from '../../ai/agent/context.ts';
import { range } from '../../core/ask.ts';
import { bookOf, groupOf, type Entry } from '../../core/book.ts';
import { daysShort, monthName, monthShort, rupees, shortDate, weekdayName } from '../../core/format.ts';
import { categoryState, dayKey } from '../../core/money.ts';
import { monthsOf } from '../../core/months.ts';
import { DAY_PARTS, draw, monthsBack, paymentsFor, REST, sizeOf, type DayPart, type Drawn, type Money, type Part, type Show } from '../../core/screen.ts';
import { formCopy } from '../../i18n/forms.ts';
import { pictureCopy } from '../../i18n/pictures.ts';
import { partName } from '../../i18n/screen.ts';
import { categoryWords } from '../../i18n/words.ts';
import { talkCopy } from '../../i18n/talk.ts';
import { whereCopy } from '../../i18n/where.ts';
import { c } from '../../ui/tokens.ts';
import type { Axis, Chart, Mark, Spec } from './chart.ts';
import { between, budgetColour, capital, climb, colourFor, inTime, versus, whole, type Ctx, type Figure, type Touch } from './figure.ts';
import { sideName } from './look.ts';

/**
 * Fits what was asked for to the money it is about. A spec says how to show, a look says which payments, and every number is
 * added up here from those payments. What can't be drawn well comes back as nothing, and `figure.ts` then takes the next best.
 */

type Drawing = Figure | Chart;
type Versus = Extract<Drawn, { as: 'versus' }>;
/** Payments that belong together: a month, a weekday, a budget, a shop. */
type Group = { key: string; name: string; short: string; rows: Entry[]; colour?: string; icon?: string; rest?: true };
type Window = [from: Date, to: Date];

const MOST = { months: 6, weeks: 8, days: 31, bars: 8, places: 6, pieces: 4, lines: 4, rows: 6, columns: 6, slices: 6 };
/** One step this many times the next one would press all the others flat. */
const GIANT = 3;
export const isTime = (x?: Axis) => !!x && x !== 'budget' && x !== 'place';

const sum = (ns: number[]) => ns.reduce((n, x) => n + x, 0);
const sizeIn = (rows: Entry[]) => ({ amount: sum(rows.map((e) => e.s.amount)), count: rows.length });
const idsOf = (rows: Entry[]) => rows.map((e) => e.s.id);
const plus = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const dateOf = (key: string) => new Date(`${key}T00:00:00`);
const monthStart = (now: Date, back: number) => new Date(now.getFullYear(), now.getMonth() - back, 1);

/** The money a drawn look is about, and the other side when it compares two different things. */
export const moneyOf = (d: Drawn): Money | undefined => (d.as === 'repeats' || d.as === 'odd' || d.as === 'sum' || (d.as === 'list' && d.title) ? undefined : d.of);
/** Two different things, and not one thing at two times. */
export const twoThings = (d: Drawn): d is Versus => d.as === 'versus' && d.than !== 'last_month' && !d.movers.length;

/** The stretch a chart covers. Steps of a month need several of them, whatever the question named. */
function windowOf(of: Money, months: boolean, top: number | undefined, { l, now }: Ctx): Window {
  const [from, to] = range(of.period, of.span, now);
  const end = new Date(Math.min(+to, +plus(now, 1)));
  if (!months || +from < +new Date(end.getFullYear(), end.getMonth() - 1, 1)) return [from, end];
  const seen = monthsOf(l.spends, now).length;
  return [monthStart(now, Math.min(seen, Math.max(2, Math.min(top ?? MOST.months, 12))) - 1), plus(now, 1)];
}
const keyFor: Record<Axis, (e: Entry, ctx: Ctx) => string> = {
  month: (e) => e.day.slice(0, 7), week: (e) => dayKey(plus(dateOf(e.day), -((e.weekday + 6) % 7))), day: (e) => e.day, weekday: (e) => String(e.weekday), hour: (e) => e.part,
  budget: (e, { l }) => (e.apart ? 'bills' : groupOf(e, l.categories)), place: (e) => e.key,
};
function stepsIn(by: Axis, [from, to]: Window, rows: Entry[]): string[] | undefined {
  const keys: string[] = [];
  if (by === 'weekday') return ['1', '2', '3', '4', '5', '6', '0'];
  if (by === 'hour') return DAY_PARTS.filter((k) => k !== 'no_time' || rows.some((e) => e.part === k));
  for (let d = by === 'week' ? plus(from, -((from.getDay() + 6) % 7)) : from; +d < +to; d = by === 'month' ? new Date(d.getFullYear(), d.getMonth() + 1, 1) : plus(d, by === 'week' ? 7 : 1)) {
    if (keys.length > 366) return undefined;
    keys.push(by === 'month' ? dayKey(d).slice(0, 7) : dayKey(d));
  }
  return keys;
}
/** "7–13 Dec", cut to the stretch they asked about. */
function weekName(key: string, [from, to]: Window, { lang }: Ctx) {
  const [a, b] = [new Date(Math.max(+dateOf(key), +from)), new Date(Math.min(+plus(dateOf(key), 6), +plus(to, -1)))];
  const days = a.getMonth() === b.getMonth() ? (+a === +b ? String(a.getDate()) : `${a.getDate()}–${b.getDate()}`) : undefined;
  return { name: days ? `${days} ${monthShort(b, lang)}` : `${shortDate(a, lang)} – ${shortDate(b, lang)}`, short: days ?? `${a.getDate()}–${b.getDate()}` };
}
/** Payments by one step. Time keeps its own order with the empty steps in it. Everything else has the largest first and the long tail as one. */
function groupsOf(by: Axis, rows: Entry[], when: Window, most: number, show: Show | undefined, ctx: Ctx): Group[] {
  const { l, lang } = ctx;
  const of = new Map<string, Entry[]>();
  for (const e of rows) { const k = keyFor[by](e, ctx); const own = of.get(k); if (own) own.push(e); else of.set(k, [e]); }
  if (isTime(by)) return (stepsIn(by, when, rows) ?? []).slice(-most).map((key): Group => {
    const own = of.get(key) ?? [];
    if (by === 'week') return { key, rows: own, ...weekName(key, when, ctx) };
    if (by === 'month') return { key, rows: own, name: monthName(dateOf(`${key}-01`), lang), short: monthShort(dateOf(`${key}-01`), lang) };
    const name = partName({ key, name: '', amount: 0, count: 0, ids: [] }, by as 'day' | 'weekday' | 'hour', l, lang);
    return { key, rows: own, name, short: by === 'weekday' ? daysShort(lang)[Number(key)] : by === 'day' ? String(Number(key.slice(8))) : name };
  });
  const all = [...of].map(([key, own]): Group => {
    const part: Part = { key, name: by === 'place' ? own[0].name : '', ...sizeIn(own), ids: [] };
    const icon = by === 'budget' ? l.categories.find((x) => x.id === key)?.icon ?? key : undefined;
    const name = by === 'budget' && key === 'unsorted' ? whereCopy[lang].loose.unsorted : partName(part, by as 'budget' | 'place', l, lang);
    return { key, name, short: name, rows: own, ...(icon && { icon, colour: budgetColour(icon) ?? c.step }) };
  }).sort((a, b) => sizeOf(sizeIn(b.rows), show) - sizeOf(sizeIn(a.rows), show) || sizeIn(b.rows).amount - sizeIn(a.rows).amount);
  return all.length > most ? [...all.slice(0, most - 1), restOf(all.slice(most - 1).flatMap((x) => x.rows), ctx)] : all;
}
function restOf(rows: Entry[], { l, lang }: Ctx): Group {
  const name = partName({ key: REST, name: '', amount: 0, count: 0, ids: [] }, 'budget', l, lang);
  return { key: REST, name, short: name, rows, rest: true, colour: c.step };
}
/** The same groups as somewhere else, so that a colour and a column mean one thing on the whole chart. */
function sortedInto(groups: Group[], by: Axis, rows: Entry[], ctx: Ctx): Entry[][] {
  const at = new Map(groups.map((g, i) => [g.key, i]));
  const out = groups.map(() => [] as Entry[]);
  for (const e of rows) (out[at.get(keyFor[by](e, ctx)) ?? at.get(REST) ?? -1])?.push(e);
  return out;
}

/** What each budget has left, the most first. It isn't spending, so a bar opens nothing. */
export function leftChart({ l, now, lang }: Ctx): Chart | undefined {
  const all = l.categories.filter((x) => x.limit > 0).map((x) => ({ x, left: Math.max(0, categoryState(x, l.spends, now).left), name: categoryWords(lang, x).name })).sort((a, b) => b.left - a.left);
  if (all.length < 2 || !all[0].left) return undefined;
  const bars = all.map(({ x, left, name }): Mark => ({ key: x.id, short: name, name, size: left, right: rupees(left), ids: [], icon: x.icon, colour: budgetColour(x.icon) ?? c.step }));
  return { is: 'bars', lie: true, title: formCopy[lang].mostLeft(all[0].name), bars, mark: 0, most: all[0].left, colour: c.saved };
}

/** Every number of a chart: the payments in its stretch, in the steps of `by`, and again in the steps of `split`. */
export function chartOf(spec: Spec, d: Drawn, ctx: Ctx): Drawing | undefined {
  const { l, now, lang } = ctx;
  const of = moneyOf(d);
  if (!of || spec.as === 'none') return undefined;
  const show: Show | undefined = spec.measure === 'count' ? 'times' : spec.measure === 'average' ? 'average' : undefined;
  const text = (x: { amount: number; count: number }) => (show === 'times' ? talkCopy[lang].payments(x.count) : rupees(sizeOf(x, show)));
  const touch = (name: string, rows: Entry[]): Touch & { size: number } => { const x = sizeIn(rows); return { name, size: sizeOf(x, show), right: text(x), ids: idsOf(rows) }; };
  const say = pictureCopy[lang];
  const own = formCopy[lang];
  const two = twoThings(d) ? d : undefined;
  const past = !two && (spec.against || d.as === 'versus') ? (d.as === 'versus' ? d : draw({ as: 'versus', of, than: 'last_month', ...(show && { show }) }, l, now)) : undefined;
  const than = past?.as === 'versus' && past.whole ? past : undefined;

  // Parts, a calendar or a list hold one side only, and the sentence is about both.
  if (d.as === 'versus' && ['parts', 'pie', 'calendar', 'list'].includes(spec.as)) return undefined;
  if (spec.as === 'steps') { if (two) return undefined; const v = than ?? draw({ as: 'versus', of, than: 'last_month', ...(show && { show }) }, l, now); const f = v?.as === 'versus' && v.whole ? versus(v, ctx) : undefined; return f?.is === 'steps' ? f : undefined; }
  if (spec.as === 'list') { const x = d.as === 'list' ? d : draw({ as: 'list', of, order: spec.top ? 'largest' : 'latest', ...(spec.top && { top: spec.top }) }, l, now); return x?.as === 'list' && x.ids.length ? { is: 'payments', ids: x.ids } : undefined; }
  if (!spec.by) return d.as === 'versus' && spec.as === 'bars' && d.whole ? versus(d, ctx, true) : undefined;
  const { by } = spec;
  if (spec.as === 'parts' || spec.as === 'calendar') {
    const split = drawnFor({ as: 'split', of, by: spec.as === 'calendar' ? 'day' : by === 'budget' && of.budget ? 'place' : (by as 'budget' | 'place'), ...(show && { show }) }, { l, now } as ToolCtx);
    if (split?.as !== 'split') return undefined;
    const f = spec.as === 'calendar' ? inTime(split, ctx) : !isTime(by) ? whole(split, ctx) : undefined;
    return f?.is === 'days' || f?.is === 'whole' ? f : undefined;
  }
  const split = two ? undefined : spec.split;
  if (spec.as === 'line' && by === 'day' && !split && !two && !show) {
    const all = d.as === 'forecast' ? d : draw({ as: 'total', of }, l, now);
    const f = all?.as === 'total' || (all?.as === 'forecast' && all.months && all.middle > all.amount) ? climb(all, ctx) : undefined;
    if (f) return f;
  }

  const months = by === 'month' || split === 'month';
  const when = windowOf(of, months, isTime(by) ? spec.top : undefined, ctx);
  // A rent day is no habit, so weekdays and hours leave out what comes every month, as they do in the words.
  const habit = !of.names && (by === 'weekday' || by === 'hour' || split === 'weekday' || split === 'hour');
  const skip = habit ? new Set(idsOf(paymentsFor(of, l, when))) : undefined;
  if (skip) { const x = drawnFor({ as: 'split', of, by: 'weekday' }, { l, now } as ToolCtx); if (x?.as === 'split') for (const p of x.parts) for (const id of p.ids) skip.delete(id); }
  const read = (m: Money, w = when) => paymentsFor(m, l, w).filter((e) => !skip?.has(e.s.id) || months);
  const rows = read(of);
  const { byId } = bookOf(l.spends);
  const known = (ids: string[]) => ids.flatMap((id) => byId.get(id) ?? []);
  const most = by === 'month' ? 12 : by === 'week' ? MOST.weeks : by === 'day' ? MOST.days : isTime(by) ? 7 : 0;
  const cut = (n: number, from = rows) => groupsOf(by, from, when, isTime(by) ? most : Math.max(2, Math.min(spec.top ? spec.top + 1 : n, 12)), show, ctx);
  const filled = (all: Group[]) => all.filter((g) => g.rows.length).length;
  const largest = (sizes: number[], all: Group[]) => sizes.reduce((best, x, i) => (!all[i].rest && (all[best].rest || x > sizes[best]) ? i : best), 0);
  const named = (all: Group[]) => { const m = spec.mark?.trim().toLowerCase(); return m ? all.findIndex((g) => g.key.toLowerCase() === m || g.name.toLowerCase().startsWith(m) || (m.length > 2 && m.startsWith(g.short.toLowerCase()))) : -1; };
  const titleOf = (g: Group, share: number): string => {
    const times = show === 'times';
    if (show === 'average') return own.dearest(g.name);
    if (by === 'month') return g.key === dayKey(now).slice(0, 7) ? say.already(g.name) : say.topMonth(g.name, times);
    if (by === 'weekday') return say.topWeekday(weekdayName(Number(g.key), lang), times);
    if (by === 'hour') return say.topHour(g.key as DayPart, times);
    if (by === 'day') return say.topDay(g.name, g.name, times);
    return by === 'week' ? own.topWeek(g.name, times) : say.most(g.key === 'unsorted' ? partName({ key: g.key, name: '', amount: 0, count: 0, ids: [] }, 'budget', l, lang) : g.name, share > 0.5);
  };

  if (spec.as === 'pie') {
    const all = cut(MOST.slices).filter((g) => g.rows.length);
    if (all.length < 2 || all.length > MOST.slices || show === 'average' || two) return undefined;
    const base = colourFor(idsOf(all[0].rows), l);
    const slices = all.map((g, i): Mark => ({ key: g.key, short: g.short, ...touch(g.name, g.rows), colour: g.colour ?? (i ? between(base, c.track) : base), ...(g.icon && { icon: g.icon }), ...(g.rest && { rest: true as const }) }));
    const total = sum(slices.map((x) => x.size));
    const top = largest(slices.map((x) => x.size), all);
    const share = slices[top].size / Math.max(1, total);
    return { is: 'pie', title: titleOf(all[top], share), slices, all: text(sizeIn(rows)), share: `${Math.round(100 * share)}%` };
  }

  // The second step: a month beside a budget, two shops, or this month and the one before.
  const sides: { key: string; name: string; rows: Entry[] }[] | undefined = two ? two.slices.map((x, i) => ({ key: String(i), name: capital(sideName(two, i as 0 | 1, l, now, lang)), rows: months ? read(x.of) : known(x.ids) }))
    : than && !months ? than.slices.map((x, i) => ({ key: String(i), name: sideName(than, i as 0 | 1, l, now, lang), rows: known(x.ids) })) : undefined;
  /** Two different things are named by the one that comes to more over all the steps. */
  const more = two && sides ? sides.reduce((a, b) => (sizeOf(sizeIn(b.rows), show) > sizeOf(sizeIn(a.rows), show) ? b : a)) : undefined;
  if (sides && (by === 'day' || by === 'week') && (than || spec.as !== 'bars')) return undefined;

  // Swiggy has nothing on Zomato's side. Things that share no step are one bar each.
  const steps = two && sides && !isTime(by) ? sides.map((x) => new Set(x.rows.map((e) => keyFor[by](e, ctx)))) : undefined;
  const apart = !!steps && ![...steps[0]].some((k) => steps[1].has(k));
  if (apart && spec.as === 'bars') return versus(two!, ctx, true);

  if (spec.as === 'table') {
    // Time goes across, so that a row can be read from then to now.
    if (split && isTime(split) === false && isTime(by)) return chartOf({ ...spec, by: split, split: by }, d, ctx);
    const everyone = sides ? sides.flatMap((x) => x.rows) : rows;
    const down = apart ? sides!.map((x): Group => ({ ...x, short: x.name })) : cut(spec.top ?? MOST.rows, everyone);
    if (filled(down) < 2) return undefined;
    const shown = isTime(by) && down.length > 12 ? down.filter((g) => g.rows.length).slice(-12) : down;
    const across = apart ? undefined : sides ?? (split ? groupsOf(split, rows, when, MOST.columns, show, ctx) : undefined);
    if (across && across.length < 2) return undefined;
    const cellsOf = (name: string, own_: Entry[]): (Touch & { size: number })[] => {
      if (!across) { const x = sizeIn(own_); return [{ name, size: x.amount, right: rupees(x.amount), ids: idsOf(own_) }, { name, size: x.count, right: String(x.count), ids: idsOf(own_) }]; }
      const mine = new Set(own_);
      const parts = sides ? sides.map((x) => x.rows.filter((e) => mine.has(e))) : sortedInto(across as Group[], split!, own_, ctx);
      const each = parts.map((p, i) => touch(`${name}, ${across[i].name}`, p));
      return sides || show === 'average' ? each : [...each, touch(name, own_)];
    };
    const body = shown.map((g) => ({ key: g.key, name: g.name, ...(g.icon && { icon: g.icon }), cells: cellsOf(g.name, g.rows) }));
    const inside = across ? across.length : 1;
    let mark: [number, number] = [0, 0];
    body.forEach((r, i) => r.cells.slice(0, inside).forEach((x, j) => { if (!shown[i].rest && !(across?.[j] as Group | undefined)?.rest && x.size > body[mark[0]].cells[mark[1]].size) mark = [i, j]; }));
    const best = shown[mark[0]];
    // Beside the month before, what changed most is the finding.
    const moved = than && !two ? [...shown].filter((g) => !g.rest).sort((a, b) => { const by_ = (g: Group) => { const r = body.find((x) => x.key === g.key)!; return Math.abs(r.cells[0].size - r.cells[1].size); }; return by_(b) - by_(a); })[0] : undefined;
    const heads = across ? [...across.map((x) => ('short' in x ? (x as Group).short : x.name)), ...(sides || show === 'average' ? [] : [own.all])] : [own.spent, own.count];
    return {
      is: 'table', heads, mark, title: moved ? say.reason(moved.name) : across ? own.cell(...(isTime(by) ? [across[mark[1]].name, best.name] : [best.name, across[mark[1]].name]) as [string, string]) : titleOf(best, sizeIn(best.rows).amount / Math.max(1, sizeIn(everyone).amount)),
      rows: [...body, ...(show === 'average' ? [] : [{ key: '=', name: own.all, cells: cellsOf(own.all, shown.flatMap((g) => g.rows)), foot: true as const }])],
    };
  }

  if (spec.as === 'line') {
    if (!isTime(by)) return undefined;
    const steps = cut(0, sides ? sides.flatMap((x) => x.rows) : rows);
    if (filled(steps) < 2 || steps.length < 3) return undefined;
    const lines = sides ?? (split ? groupsOf(split, rows, when, MOST.lines + 1, show, ctx).filter((g) => !g.rest).slice(0, MOST.lines) : [{ key: 'all', name: '', rows }]);
    const drawn = lines.map((x, i) => {
      const parts = sortedInto(steps, by, x.rows, ctx);
      let all: Entry[] = [];
      const colour = (x as Group).colour ?? (i === 0 ? (lines.length > 1 && !split ? c.ink : colourFor(idsOf(x.rows), l)) : [c.faint, c.step, c.sub][i - 1] ?? c.faint);
      // Day by day the money adds up, because single days only jump about.
      return { key: x.key, name: x.name, colour, points: parts.map((p, j) => { all = by === 'day' ? [...all, ...p] : p; const t = touch(steps[j].name, all); return { ...t, ids: idsOf(p) }; }) };
    });
    const sizes = drawn[0].points.map((p) => p.size);
    const mark = by === 'day' ? sizes.length - 1 : largest(sizes, steps);
    const title = more ? say.most(more.name, false) : drawn.length > 1 ? say.most(drawn[0].name, false) : by === 'day' ? titleOf(steps[largest(steps.map((g) => sizeOf(sizeIn(g.rows), show)), steps)], 0) : titleOf(steps[mark], 0);
    const last = dateOf(by === 'month' ? `${steps.at(-1)!.key}-01` : steps.at(-1)!.key);
    const ends = by === 'month' ? new Date(last.getFullYear(), last.getMonth() + 1, 1) : plus(last, 7);
    const open = by !== 'day' && +ends > +plus(now, 1);
    return { is: 'lines', ...(open && { open: true as const }), title, steps: steps.map(({ key, name, short }) => ({ key, name, short })), lines: drawn, mark, most: Math.max(1, ...drawn.flatMap((x) => x.points.map((p) => p.size))) };
  }

  // Bars.
  const all = cut(by === 'place' ? MOST.places : MOST.bars, sides ? sides.flatMap((x) => x.rows) : rows);
  if (filled(all) < 2) return undefined;
  const kinds = split && show !== 'average' ? groupsOf(split, rows, when, MOST.pieces + 1, show, ctx) : undefined;
  const ahead = by === 'month' && !show && !sides && monthsBack({ period: 'this_month' }, now) === 0 ? draw({ as: 'forecast', of }, l, now) : undefined;
  const inSide = sides?.map((x) => new Set(x.rows));
  const bars = all.map((g): Mark => {
    const now_ = inSide ? g.rows.filter((e) => inSide[0].has(e)) : g.rows;
    const was = inSide && touch(g.name, g.rows.filter((e) => inSide[1].has(e)));
    const mark = touch(g.name, now_);
    const soft = ahead?.as === 'forecast' && ahead.months && g.key === dayKey(now).slice(0, 7) && ahead.amount === mark.size && ahead.middle > mark.size ? ahead.middle : undefined;
    return {
      key: g.key, short: g.short, ...mark, ...(was && { ids: idsOf(g.rows), before: was.size, was: was.right }),
      ...(g.colour && { colour: g.colour }), ...(g.icon && { icon: g.icon }), ...(g.rest && { rest: true as const }), ...(soft && { soft }),
      ...(kinds && { pieces: sortedInto(kinds, split!, now_, ctx).flatMap((p, i) => (p.length ? [{ key: kinds[i].key, colour: kinds[i].colour ?? (i ? [c.faint, c.sub, c.step, c.track][i - 1] : colourFor(idsOf(kinds[0].rows), l)), ...touch(kinds[i].name, p) }] : [])) }),
    };
  });
  const sizes = bars.map((x) => x.size);
  const at = named(all);
  const mark = at >= 0 ? at : sides && than ? largest(bars.map((x) => Math.abs(x.size - (x.before ?? 0))), all) : largest(sizes, all);
  const wholeMonths = by === 'month' && !show && !sides ? monthsOf(l.spends, now).filter((m) => m.whole).flatMap((m) => bars.find((b) => b.key === dayKey(monthStart(now, m.back)).slice(0, 7)) ?? []) : [];
  const usualSize = Math.round(sum(wholeMonths.map((x) => x.size)) / Math.max(1, wholeMonths.length));
  const usual = wholeMonths.length > 1 ? { size: usualSize, text: say.usual(usualSize) } : undefined;
  // Everything else together is often more than any one of them. It is drawn cut, so that the others can still be told apart.
  const tall = bars.filter((x) => !x.rest).map((x) => Math.max(x.size, x.soft ?? 0, x.before ?? 0)).sort((a, b) => b - a);
  const cutAt = tall[1] && tall[0] > tall[1] * GIANT ? Math.max(tall[1] * 2, Math.min(usual?.size ?? 0, tall[0])) : tall[0];
  const finding = all[sides && than ? mark : largest(sizes, all)];
  return {
    is: 'bars', lie: !isTime(by), bars, mark, most: cutAt, colour: colourFor(idsOf(rows), l), ...(usual && { usual }),
    title: more ? say.most(more.name, false) : sides && than ? say.reason(finding.name) : titleOf(finding, sizes[largest(sizes, all)] / Math.max(1, sum(sizes))),
    ...(sides && { sides: [sides[0].name, sides[1].name] as [string, string] }),
    ...(kinds && { kinds: kinds.map((k, i) => ({ key: k.key, name: k.name, colour: k.colour ?? (i ? [c.faint, c.sub, c.step, c.track][i - 1] : colourFor(idsOf(kinds[0].rows), l)) })) }),
  };
}
