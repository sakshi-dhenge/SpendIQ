import type { Card } from '../../ai/agent/types.ts';
import { range, type BarPart, type Ledger } from '../../core/ask.ts';
import { bookOf } from '../../core/book.ts';
import { DAYS_SHORT, rupees } from '../../core/format.ts';
import { partsOf } from '../../core/marks.ts';
import { looseOf } from '../../core/where.ts';
import { dayKey } from '../../core/money.ts';
import { DAY_PARTS, type Drawn, type Part } from '../../core/screen.ts';
import type { Lang } from '../../core/types.ts';
import { c, categoryColour, partColour } from '../../ui/tokens.ts';
import { planCopy } from '../../i18n/plan.ts';
import { partName } from '../../i18n/screen.ts';
import { talkCopy } from '../../i18n/talk.ts';
import { sideName } from './look.ts';
import { linesOf, type Line } from './lines.ts';

/**
 * What an answer looks like, as plain data. There are five pictures, each for one kind of question, and `Figure.tsx` draws
 * them. A new kind of answer picks one of these, so the chat never grows a chart that has to be learned.
 */

/** One payment as a piece of a bar, or several that are too small to draw apart. */
export type Piece = { id: string; size: number };
/** One row with a bar under its name. */
export type Bar = Line & { size: number; pieces: Piece[]; colour: string };
export type Column = { key: string; name: string; /** Under it, where there is little room. */ short: string; size: number; right: string; ids: string[]; /** Named under it, when there are too many for all. */ named: boolean };
export type Figure =
  /** Parts of one amount. The longest bar is the largest part. */
  | { is: 'bars'; bars: Bar[] }
  /** Steps of time, in their order. `top` is the tallest, and `most` what a full column stands for. */
  | { is: 'columns'; columns: Column[]; top: number; most: number; colour: string }
  /** Two amounts on one scale, and what made the difference. */
  | { is: 'pair'; sides: { name: string; size: number; right: string }[]; why: Line[] }
  /** One whole and its parts. */
  | { is: 'whole'; parts: BarPart[] }
  | { is: 'rows'; lines: Line[] }
  | { is: 'payments'; ids: string[] };

/** More pieces than this in one bar can't be told apart. */
const MOST_PIECES = 24;
/** Payments shown in the chat itself. All of them are behind the line of sources. */
export const SHOWN = 4;
/** With more columns than this, only some of them have a name. */
const ALL_NAMED = 7;

/** The largest first, and the smallest together as the last. */
export function piecesOf(ids: string[], amount: (id: string) => number): Piece[] {
  const all = ids.map((id) => ({ id, size: amount(id) })).filter((x) => x.size > 0).sort((a, b) => b.size - a.size);
  if (all.length <= MOST_PIECES) return all;
  const rest = all.slice(MOST_PIECES - 1);
  return [...all.slice(0, MOST_PIECES - 1), { id: rest[0].id, size: rest.reduce((n, x) => n + x.size, 0) }];
}

/** Between the light colour of a budget and the dark one of its icon, so a thin bar can be seen on white. */
const between = (light: string, dark: string) => `#${[1, 3, 5].map((i) => { const [a, b] = [light, dark].map((x) => parseInt(x.slice(i, i + 2), 16)); return Math.round((a + b) / 2).toString(16).padStart(2, '0'); }).join('')}`;
/** The colour of the one budget these payments are in, and grey when they are of several. */
export function colourFor(ids: string[], l: Ledger): string {
  const here = new Set(ids);
  const kinds = new Set(l.spends.filter((s) => here.has(s.id)).map((s) => l.categories.find((x) => x.id === s.categoryId)?.icon ?? looseOf(s) ?? 'local'));
  const [only] = kinds;
  if (kinds.size !== 1) return c.faint;
  return only in categoryColour ? between(partColour[only] ?? partColour.other ?? partColour.local, categoryColour[only as keyof typeof categoryColour].fg) : c.faint;
}

/** Days, weekdays, hours and months stand in their own order, with the empty ones too. */
function columnsOf(d: Extract<Drawn, { as: 'split' | 'months' }>, l: Ledger, now: Date, lang: Lang): Figure | undefined {
  const by = d.as === 'months' ? 'month' : d.by;
  const of = new Map<string, { amount: number; count: number; ids: string[] }>();
  if (d.as === 'months') d.months.forEach((m) => of.set(m.key, m));
  else {
    // A split keeps only its largest parts apart, and here every step has a place of its own.
    const { byId } = bookOf(l.spends);
    for (const id of d.parts.flatMap((p) => p.ids)) {
      const e = byId.get(id);
      if (!e) continue;
      const key = by === 'weekday' ? String(new Date(e.ts).getDay()) : by === 'hour' ? e.part : by === 'day' ? e.day : e.day.slice(0, 7);
      const was = of.get(key) ?? { amount: 0, count: 0, ids: [] };
      of.set(key, { amount: was.amount + e.s.amount, count: was.count + 1, ids: [...was.ids, id] });
    }
  }
  const own = [...of.keys()].sort();
  const keys = by === 'weekday' ? ['1', '2', '3', '4', '5', '6', '0'] : by === 'hour' ? DAY_PARTS.filter((k) => k !== 'no_time' || of.has(k)) : by === 'day' ? daysOf(d, now) ?? own : own;
  const counts = 'show' in d && d.show === 'times';
  const step = keys.length > ALL_NAMED ? Math.ceil(keys.length / 5) : 1;
  const columns = keys.map((key, i): Column => {
    const x = of.get(key) ?? { amount: 0, count: 0, ids: [] };
    const name = partName({ key, name: '', ...x } as Part, by, l, lang);
    return { key, name, short: by === 'day' ? String(Number(key.slice(8))) : by === 'weekday' ? DAYS_SHORT[lang][Number(key)] : name, size: counts ? x.count : x.amount, ids: x.ids, right: counts ? talkCopy[lang].payments(x.count) : rupees(x.amount), named: i % step === 0 };
  });
  const top = columns.reduce((best, x, i) => (x.size > columns[best].size ? i : best), 0);
  const used = columns.filter((x) => x.size);
  // One very large day would press all the others flat, so it is drawn cut, at twice the next one.
  const next = Math.max(...columns.filter((_, i) => i !== top).map((x) => x.size));
  const most = columns[top].size > next * 3 ? next * 2 : columns[top].size;
  return used.length > 1 ? { is: 'columns', columns, top, most, colour: colourFor(used.flatMap((x) => x.ids), l) } : undefined;
}
/** Every day they asked about until today, or nothing when there are too many to draw. */
function daysOf(d: Drawn, now: Date): string[] | undefined {
  const [from, to] = range(d.of.period, d.of.span, now);
  const end = Math.min(+to, +new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1));
  const keys: string[] = [];
  for (let day = from; +day < end; day = new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1)) keys.push(dayKey(day));
  return keys.length <= 31 ? keys : undefined;
}

/** The picture of what a look found, or nothing when the words have already said all of it. */
function ofLook(d: Drawn, inside: Drawn | undefined, l: Ledger, now: Date, lang: Lang): Figure | undefined {
  const paid = new Map(l.spends.map((s) => [s.id, s.amount]));
  const amount = (id: string) => paid.get(id) ?? 0;
  const payments = (ids: string[]): Figure | undefined => (ids.length ? { is: 'payments', ids } : undefined);
  const bars = (x: Drawn): Figure | undefined => {
    const lines = linesOf(x, undefined, l, now, lang);
    if (x.as !== 'split' || lines.length < 2) return undefined;
    const counts = x.show === 'times';
    const size = new Map(partsOf(x).map((p) => [p.key, counts ? p.count : p.amount]));
    return { is: 'bars', bars: lines.map((line) => ({ ...line, size: size.get(line.key) ?? 0, colour: colourFor(line.ids, l), pieces: counts ? line.ids.slice(0, MOST_PIECES).map((id) => ({ id, size: 1 })) : piecesOf(line.ids, amount) })) };
  };
  const latest = (ids: string[]) => { const at = new Map(l.spends.map((s) => [s.id, s.at])); return [...ids].sort((a, b) => ((at.get(a) ?? '') < (at.get(b) ?? '') ? 1 : -1)); };
  switch (d.as) {
    case 'list': return payments(d.ids);
    case 'split': return d.by === 'place' || d.by === 'budget' ? bars(d) ?? payments(latest(d.parts.flatMap((p) => p.ids))) : columnsOf(d, l, now, lang);
    case 'months': return columnsOf(d, l, now, lang);
    case 'total': return (inside && bars(inside)) ?? payments(inside?.as === 'split' ? latest(inside.parts.flatMap((p) => p.ids)) : inside?.as === 'list' ? inside.ids : []);
    case 'sum': return inside && bars(inside);
    case 'repeats': case 'odd': { const lines = linesOf(d, undefined, l, now, lang); return lines.length ? { is: 'rows', lines } : undefined; }
    case 'forecast': {
      const say = planCopy[lang].bar;
      return d.months && d.middle > d.amount ? { is: 'whole', parts: [{ text: say.spent(d.amount), size: d.amount, is: 'gone' }, { text: talkCopy[lang].likely(d.middle - d.amount), size: d.middle - d.amount, is: 'left' }] } : undefined;
    }
    case 'versus': {
      if (!d.whole) return bars({ as: 'split', of: d.of, show: d.show, by: d.by, amount: d.slices[0].amount, count: d.slices[0].count, parts: d.slices[0].parts });
      const counts = d.show === 'times';
      const sides = d.slices.map((x, i) => ({ name: sideName(d, i as 0 | 1, l, now, lang), size: counts ? x.count : d.show === 'average' ? Math.round(x.amount / Math.max(1, x.count)) : x.amount, right: counts ? talkCopy[lang].payments(x.count) : rupees(d.show === 'average' ? Math.round(x.amount / Math.max(1, x.count)) : x.amount) }));
      return { is: 'pair', sides, why: d.movers.length ? linesOf(d, undefined, l, now, lang) : [] };
    }
  }
}

export function figureOf(card: Card, l: Ledger, now: Date, lang: Lang): Figure | undefined {
  if (card.is === 'look') return ofLook(card.drawn, card.inside, l, now, lang);
  if (card.is === 'answer') return card.a.bar && !card.a.plan ? { is: 'whole', parts: card.a.bar } : undefined;
  return undefined;
}

