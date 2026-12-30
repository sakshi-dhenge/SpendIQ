import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { jobOf } from '../../brain/insights/twice.ts';
import type { Ledger } from '../../core/ask.ts';
import { bookOf } from '../../core/book.ts';
import { REST } from '../../core/screen.ts';
import { looseOf } from '../../core/book.ts';
import type { Lang, Spend } from '../../core/types.ts';
import { talkCopy } from '../../i18n/talk.ts';
import type { IconName } from '../../ui/Icon.tsx';
import type { SolidName } from '../../ui/Solid.tsx';
import { Badge, CategoryBadge, T } from '../../ui/kit.tsx';
import { Row } from '../../ui/Row.tsx';
import { SpendRow } from '../SpendRow.tsx';
import { looseBadge } from '../Where.tsx';
import { c } from '../../ui/tokens.ts';
import { Named, Swatch, Worth } from './draw.tsx';
import type { Line } from './lines.ts';

/** The picture of a plan by what it is for. */
const PLANS: Record<string, SolidName> = { music: 'music', video: 'video', storage: 'cloud' };
export type Tile = { bg: string; fg: string };

/** Opening a line shows this many at first. */
const FIRST = 6;

const categoryOf = (s: Spend, l: Ledger) => l.categories.find((k) => k.id === s.categoryId);
/** The picture of the budget most of it is in. `mixed` is for everything that is left, which has none of its own. */
function Picture({ ids, icon, mixed, name, tile, l }: { ids: string[]; icon?: IconName; mixed?: boolean; name: string; /** The colours of its day on the calendar over it. */ tile?: Tile; l: Ledger }) {
  if (icon) return <Badge icon={icon} tile={tile} />;
  const { byId } = bookOf(l.spends);
  const by = new Map<string, Spend[]>();
  for (const id of ids) { const s = byId.get(id)?.s; if (s) by.set(s.categoryId, [...(by.get(s.categoryId) ?? []), s]); }
  const most = [...by.values()].sort((a, b) => b.reduce((n, s) => n + s.amount, 0) - a.reduce((n, s) => n + s.amount, 0))[0]?.[0];
  if (!most) return null;
  if (mixed && by.size > 1) return <Badge icon="other" />;
  const own = categoryOf(most, l);
  if (tile) return <Badge icon={PLANS[jobOf(name) ?? ''] ?? own?.icon ?? looseOf(most) ?? 'bills'} tile={tile} />;
  return own ? <CategoryBadge icon={own.icon} /> : looseBadge(most);
}

export function Payments({ ids, l, lang }: { ids: string[]; l: Ledger; lang: Lang }) {
  const [all, setAll] = useState(false);
  const rows = ids.flatMap((id) => bookOf(l.spends).byId.get(id)?.s ?? []).sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
  const shown = all || rows.length <= FIRST + 1 ? rows : rows.slice(0, FIRST);
  return (
    <View style={{ marginBottom: -12 }}>
      {shown.map((s) => <SpendRow key={s.id} s={s} plain withDate />)}
      {shown.length < rows.length ? <Row compact title={talkCopy[lang].more(rows.length - shown.length)} onPress={() => setAll(true)} arrow="open" /> : null}
    </View>
  );
}

/** The page of its own that a line has. */
export const opens = (x: Line): Href | undefined => (x.charge ? { pathname: '/repeats', params: { of: x.charge } } : x.card ? '/accounts' : undefined);
/** The parts of a picture as rows. `open` is the one on show, which a touch on the picture can set too. */
export function LineRows({ lines, ledger: l, lang, open, onOpen, first: top, colours, best, tiles }: { lines: Line[]; ledger: Ledger; lang: Lang; open?: string; onOpen?: (key: string | undefined) => void; /** Nothing stands above them on the card. */ first?: boolean; /** Each part's colour in the picture, which then stands before its name in place of a tile and a second line. */ colours?: string[]; /** The first one leads, with its share beside its name. */ best?: string; /** The colours of each line in the picture over them, when a colour there says when and not what. */ tiles?: Tile[] }) {
  return (
    <>
      {lines.map((x, i) => {
        const row = {
          first: top && !i, note: colours ? undefined : x.note, label: [x.title, !i && best, x.right, x.note].filter(Boolean).join(', '),
          right: <Worth first={!!best && !i}>{x.right}</Worth>,
          title: colours ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Swatch colour={colours[i]} /><Named first={!!best && !i}>{x.title}</Named>{best && !i ? <T size="small" color={c.sub}>{best}</T> : null}
            </View>
          ) : <Named>{x.title}</Named>,
          icon: colours ? undefined : <Picture ids={x.ids} icon={x.icon} mixed={x.key === REST} name={x.title} tile={tiles?.[i]} l={l} />,
        };
        const to = opens(x);
        if (to) return <Row compact key={x.key} {...row} onPress={() => router.push(to)} />;
        // One payment has nothing to unfold, so it opens itself.
        if (x.ids.length === 1 && x.key !== REST) return <Row compact key={x.key} {...row} onPress={() => router.push({ pathname: '/payment', params: { id: x.ids[0] } })} />;
        return <Row compact key={x.key} {...row} open={open === x.key} onPress={() => onOpen?.(open === x.key ? undefined : x.key)}><Payments ids={x.ids} l={l} lang={lang} /></Row>;
      })}
    </>
  );
}
