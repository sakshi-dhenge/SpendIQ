import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { rupees, shortDate } from '../../core/format.ts';
import { partsOf, moversOf, LISTED } from '../../core/marks.ts';
import { placeFor } from '../../core/merchants.ts';
import type { Ledger } from '../../core/ask.ts';
import { REST, type Drawn } from '../../core/screen.ts';
import type { Lang, Spend } from '../../core/types.ts';
import { partName } from '../../i18n/screen.ts';
import { talkCopy } from '../../i18n/talk.ts';
import { whereCopy } from '../../i18n/where.ts';
import type { IconName } from '../../ui/Icon.tsx';
import { Badge, CategoryBadge, COLUMN, Panel, T, Wide } from '../../ui/kit.tsx';
import { Row } from '../../ui/Row.tsx';
import { SpendRow } from '../SpendRow.tsx';
import { looseBadge } from '../Where.tsx';
import { sideName } from './look.ts';

/** One line under the picture, and the payments it stands for. */
export type Line = { key: string; title: string; note: string; right: string; ids: string[]; icon?: IconName };
/** Opening a line shows this many at first. */
const FIRST = 6;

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
  if (d.as === 'repeats') return d.list.map((r) => ({ key: r.key, title: r.name, note: r.was ? say.wasBefore(rupees(r.was)) : say.next(shortDate(new Date(r.on), lang)), right: rupees(r.amount), ids: r.ids }));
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

const categoryOf = (s: Spend, l: Ledger) => l.categories.find((c) => c.id === s.categoryId);
/** The picture of the budget most of it is in. `mixed` is for everything that is left, which has none of its own. */
function Picture({ ids, icon, mixed, l }: { ids: string[]; icon?: IconName; mixed?: boolean; l: Ledger }) {
  if (icon) return <Badge icon={icon} />;
  const by = new Map<string, Spend[]>();
  for (const s of l.spends) if (ids.includes(s.id)) by.set(s.categoryId, [...(by.get(s.categoryId) ?? []), s]);
  const most = [...by.values()].sort((a, b) => b.reduce((n, s) => n + s.amount, 0) - a.reduce((n, s) => n + s.amount, 0))[0]?.[0];
  if (!most) return null;
  if (mixed && by.size > 1) return <Badge icon="other" />;
  const c = categoryOf(most, l);
  return c ? <CategoryBadge icon={c.icon} /> : looseBadge(most);
}

function Payments({ ids, l, lang }: { ids: string[]; l: Ledger; lang: Lang }) {
  const [all, setAll] = useState(false);
  const rows = ids.flatMap((id) => l.spends.find((s) => s.id === id) ?? []).sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
  const shown = all || rows.length <= FIRST + 1 ? rows : rows.slice(0, FIRST);
  return (
    <View style={{ marginBottom: -12 }}>
      {shown.map((s) => <SpendRow key={s.id} s={s} plain withDate />)}
      {shown.length < rows.length ? <Row title={talkCopy[lang].more(rows.length - shown.length)} onPress={() => setAll(true)} arrow="open" /> : null}
    </View>
  );
}

/** The card under the picture. `open` is the line on show, which a tap on a block can set too. */
export function Lines({ lines, ledger: l, lang, open, onOpen }: { lines: Line[]; ledger: Ledger; lang: Lang; open?: string; onOpen: (key: string | undefined) => void }) {
  if (!lines.length) return null;
  return (
    <Wide>
      <Panel>
        {lines.map((x, i) => {
          const amount = <T w="s" style={COLUMN}>{x.right}</T>;
          const icon = <Picture ids={x.ids} icon={x.icon} mixed={x.key === REST} l={l} />;
          const title = <T w="m" numberOfLines={2}>{x.title}</T>;
          // One payment has nothing to unfold, so it opens itself.
          if (x.ids.length === 1 && x.key !== REST) return <Row key={x.key} first={!i} icon={icon} title={title} note={x.note} right={amount} onPress={() => router.push({ pathname: '/payment', params: { id: x.ids[0] } })} />;
          return <Row key={x.key} first={!i} icon={icon} title={title} note={x.note} right={amount} open={open === x.key} onPress={() => onOpen(open === x.key ? undefined : x.key)}><Payments ids={x.ids} l={l} lang={lang} /></Row>;
        })}
      </Panel>
    </Wide>
  );
}

/** The payments of a list, each with its own row. */
export function Listed({ d, ledger: l }: { d: Extract<Drawn, { as: 'list' }>; ledger: Ledger }) {
  const rows = d.ids.slice(0, LISTED).flatMap((id) => l.spends.find((s) => s.id === id) ?? []);
  return rows.length ? <Wide><Panel>{rows.map((s, i) => <SpendRow key={s.id} s={s} category={categoryOf(s, l)} withDate first={!i} />)}</Panel></Wide> : null;
}

export const nameOf = (s: Spend) => placeFor(s)?.name ?? s.merchant;
