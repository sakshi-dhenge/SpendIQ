import { useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import type { Ledger } from '../../core/ask.ts';
import { daysShort, longDate, shortDate } from '../../core/format.ts';
import { dayKey } from '../../core/money.ts';
import type { Lang } from '../../core/types.ts';
import { talkCopy } from '../../i18n/talk.ts';
import { feedback, T, Tap } from '../../ui/kit.tsx';
import { Row } from '../../ui/Row.tsx';
import { c, categoryColour, radius, RING } from '../../ui/tokens.ts';
import { hidden, Picked, Said, useDraw, type At } from './draw.tsx';
import type { Figure } from './figure.ts';
import { LineRows, opens, type Tile } from './Rows.tsx';

const TILE = 28;
/** Rows under the weeks before the rest are folded away. */
const FIRST = 4;
/** The week starts on Monday here. */
const WEEK = [1, 2, 3, 4, 5, 6, 0];

/** The names of the days, and a line of tiles for each week. The weeks come in one after another. */
function Grid({ cells, at, lang }: { cells: ReactNode[]; at: At; lang: Lang }) {
  const weeks = Array.from({ length: Math.ceil(cells.length / 7) }, (_, i) => cells.slice(i * 7, i * 7 + 7));
  return (
    <View style={{ gap: 4 }}>
      <View {...hidden} style={{ flexDirection: 'row', gap: 4 }}>{WEEK.map((d) => <T key={d} size="tiny" color={c.sub} numberOfLines={1} style={{ flex: 1, textAlign: 'center' }}>{daysShort(lang)[d]}</T>)}</View>
      {weeks.map((week, i) => (
        <Said key={i} at={at} from={(0.6 * i) / weeks.length} touch style={{ flexDirection: 'row', gap: 4 }}>
          {Array.from({ length: 7 }, (_, j) => <View key={j} style={{ flex: 1, height: TILE }}>{week[j]}</View>)}
        </Said>
      ))}
    </View>
  );
}
/** A day on which something leaves, and its row in the list: amber within two days, and otherwise the blue of the sky. */
const dayTile = (soon: boolean): Tile => (soon ? { bg: c.lowBar[0], fg: c.low } : { bg: c.mine, fg: categoryColour.bills.fg });
const tile = { flex: 1, borderRadius: radius.mark, alignItems: 'center', justifyContent: 'center' } as const;

/** The days as on a calendar, a costlier one deeper. The costliest is on show until another is touched. */
export function Days({ figure: f, ledger, lang, still }: { figure: Extract<Figure, { is: 'days' }>; ledger: Ledger; lang: Lang; still: boolean }) {
  const at = useDraw(still);
  const [day, setDay] = useState(f.top);
  const on = f.days[day];
  return (
    <View>
      <View style={{ paddingTop: 4, paddingBottom: 12 }}>
        <Grid at={at} lang={lang} cells={[...Array.from({ length: f.offset }, () => null), ...f.days.map((d, i) => (
          <Tap key={d.key} hitSlop={2} disabled={!d.size} accessibilityLabel={`${d.name}, ${d.right}`} accessibilityState={{ selected: i === day }} onPress={() => { feedback('tick'); setDay(i); }}
            style={[tile, { backgroundColor: d.heat ? c.heat[d.heat - 1] : 'transparent' }, i === day && { borderWidth: RING, borderColor: c.ink }]}>
            <T size="small" w={i === day ? 's' : 'm'} color={d.heat ? c.ink : c.sub}>{d.date}</T>
          </Tap>
        ))]} />
      </View>
      <Picked key={on.key} name={on.name} note={talkCopy[lang].payments(on.ids.length)} right={on.right} ids={on.ids} ledger={ledger} lang={lang} />
    </View>
  );
}

/** The weeks to come with the days on which something leaves, and what leaves in the order of its day. */
export function Coming({ figure: f, ledger, lang, still }: { figure: Extract<Figure, { is: 'coming' }>; ledger: Ledger; lang: Lang; still: boolean }) {
  const at = useDraw(still);
  const [on, setOn] = useState(() => Math.min(...Object.values(f.on).map((x) => x.line)));
  const [all, setAll] = useState(false);
  const shown = all || f.lines.length <= FIRST + 1 ? f.lines : f.lines.slice(0, FIRST);
  const from = new Date(`${f.from}T00:00:00`);
  const cells = Array.from({ length: f.weeks * 7 }, (_, i) => {
    const date = new Date(from.getFullYear(), from.getMonth(), from.getDate() + i);
    const key = dayKey(date);
    const it = f.on[key];
    if (key < f.today) return null;
    const now = key === f.today;
    // Where a month begins its name is said, or "1" after "31" would be a riddle.
    const words = <T size="small" w={it || now ? 's' : 'r'} color={it ? dayTile(it.soon).fg : now ? c.ink : c.sub}>{date.getDate() === 1 ? shortDate(date, lang) : date.getDate()}</T>;
    const today = now ? <View style={{ position: 'absolute', bottom: 2, width: 12, height: 2, borderRadius: radius.full, backgroundColor: c.ink }} /> : null;
    if (!it) return <View key={key} style={tile}>{words}{today}</View>;
    const line = f.lines[it.line];
    return (
      <Tap key={key} accessibilityLabel={`${longDate(date, lang)}, ${line.title}, ${line.right}`} accessibilityState={f.told ? { selected: on === it.line } : undefined} onPress={() => { const to = opens(line); if (!f.told) return to && router.push(to); feedback('tick'); setOn(it.line); }}
        style={[tile, { backgroundColor: dayTile(it.soon).bg }, f.told && on === it.line && { borderWidth: RING, borderColor: c.ink }]}>
        {words}{today}
      </Tap>
    );
  });
  const soon = new Map(Object.values(f.on).map((x) => [x.line, x.soon]));
  const rows = f.told ? [on] : shown.map((_, i) => i);
  return (
    <View>
      <View style={{ paddingTop: 4, paddingBottom: 12 }}>
        <Grid at={at} lang={lang} cells={cells} />
      </View>
      <LineRows lines={rows.map((i) => f.lines[i])} tiles={rows.map((i) => dayTile(!!soon.get(i)))} ledger={ledger} lang={lang} />
      {!f.told && shown.length < f.lines.length ? <Row compact title={talkCopy[lang].more(f.lines.length - shown.length)} arrow="open" onPress={() => setAll(true)} /> : null}
    </View>
  );
}
