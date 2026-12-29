import type { Ledger } from '../../core/ask.ts';
import { rupees, shortDate } from '../../core/format.ts';
import { moversOf, partsOf } from '../../core/marks.ts';
import type { Drawn } from '../../core/screen.ts';
import type { Lang } from '../../core/types.ts';
import { partName } from '../../i18n/screen.ts';
import { talkCopy } from '../../i18n/talk.ts';
import { whereCopy } from '../../i18n/where.ts';
import type { IconName } from '../../ui/Icon.tsx';
import { sideName } from './look.ts';

const LOOSE: Record<string, keyof (typeof whereCopy)['en-IN']['loose']> = { person: 'people', rent: 'bills' };
/** What a month takes whatever they do: "People, invested and cash". The largest three. */
export function anywayText(of: string[], lang: Lang): string {
  const { loose, apart } = whereCopy[lang];
  const names = of.map((id) => (id in apart ? apart[id as keyof typeof apart] : loose[LOOSE[id] ?? (id as keyof typeof loose)] ?? apart.subscription));
  return [...new Set(names)].slice(0, 3).join(', ');
}

/** One line under the picture, and the payments it stands for. */
export type Line = { key: string; title: string; note: string; right: string; ids: string[]; icon?: IconName; /** A charge that repeats, by its key. It opens where it can be kept or stopped, and not its last payment. */ charge?: string; /** A card's bill, which opens the cards. */ card?: true };
/** What is worth opening in an answer: its parts, its reasons, its two sides or the payments themselves. Four at most. */
export function linesOf(d: Drawn, split: Drawn | undefined, l: Ledger, now: Date, lang: Lang): Line[] {
  const say = talkCopy[lang];
  const counts = 'show' in d && d.show === 'times';
  if (d.as === 'list') return [];
  if (d.as === 'versus') {
    const movers = moversOf(d).filter((m) => m.now !== m.before || m.nowCount !== m.beforeCount);
    if (movers.length) return movers.map((m) => {
      const more = counts ? m.nowCount - m.beforeCount : m.now - m.before;
      return { key: m.key, title: partName(m, 'reason', l, lang), note: say.often(m.nowCount, m.beforeCount), right: (counts ? say.timesThan : say.than)(Math.abs(more), more > 0), ids: m.ids };
    });
    // Without a fair comparison, what they asked about is still worth opening.
    if (!d.whole) return linesOf({ as: 'split', of: d.of, show: d.show, by: d.by, amount: d.slices[0].amount, count: d.slices[0].count, parts: d.slices[0].parts }, undefined, l, now, lang);
    return d.slices.filter((x) => x.count).map((x, i) => ({ key: String(i), title: sideName(d, i as 0 | 1, l, now, lang), note: say.payments(x.count), right: rupees(x.amount), ids: x.ids }));
  }
  // Everything a sum was made from, even when that is one shop.
  if (d.as === 'sum') return split ? linesOf(split, undefined, l, now, lang) : [];
  if (d.as === 'months') return [...d.months].reverse().flatMap((m) => (m.count ? [{ key: m.key, title: partName({ ...m, name: '' }, 'month', l, lang), note: m.whole ? say.payments(m.count) : say.soFar(say.payments(m.count)), right: rupees(m.amount), ids: m.ids, icon: 'calendar' as const }] : []));
  if (d.as === 'repeats') return d.list.map((r) => ({ key: r.key, title: r.name, note: r.was ? say.wasBefore(rupees(r.was)) : say.next(shortDate(new Date(r.on), lang)), right: rupees(r.amount), ids: r.ids, charge: r.key }));
  if (d.as === 'odd') return d.found.map((o, i) => ({ key: String(i), title: o.name, note: say.odd[o.kind](o.was === undefined ? '' : rupees(o.was)), right: rupees(o.amount), ids: o.ids }));
  if (d.as === 'forecast') return [];
  if (d.as === 'total') return split?.as === 'split' && split.parts.length > 1 ? linesOf(split, undefined, l, now, lang) : [];
  return partsOf(d).map((p) => {
    const one = p.count === 1 ? l.spends.find((s) => s.id === p.ids[0]) : undefined;
    return {
      key: p.key, title: partName(p, d.by, l, lang), ids: p.ids, right: rupees(p.amount),
      note: one ? shortDate(new Date(one.at), lang) : whereCopy[lang].times(p.kind ?? 'local', p.count),
      ...((d.by === 'day' || d.by === 'weekday') && { icon: 'calendar' as const }), ...(d.by === 'hour' && { icon: 'clock' as const }),
    };
  });
}
