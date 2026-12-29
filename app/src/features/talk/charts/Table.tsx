import { useRef, useState, type ReactNode } from 'react';
import { ScrollView, View, type ScrollViewInstance } from 'react-native';
import type { Ledger } from '../../../core/ask.ts';
import type { Lang } from '../../../core/types.ts';
import { wayCopy } from '../../../i18n/charts.ts';
import { talkCopy } from '../../../i18n/talk.ts';
import { Icon } from '../../../ui/Icon.tsx';
import { COLUMN, feedback, Hair, T, Tap, useReducedMotion } from '../../../ui/kit.tsx';
import { c, radius, RING } from '../../../ui/tokens.ts';
import type { Chart } from '../chart.ts';
import { hidden, Picked, Said, useDraw, wide } from '../draw.tsx';

/** A line of the table, which a finger can hit, and the line of its names. */
const LINE = 40;
const HEAD = 28;
/** The names stay in place and take at most this share, so that two amounts always fit beside them. */
const NAMES = { share: 0.42, least: 72 };
const CELL = { least: 56, room: 12 };

/** Names down, steps across. When there are many, the amounts slide a column at a time and the names stay. */
export function Table({ chart: f, ledger, lang, still }: { chart: Extract<Chart, { is: 'table' }>; ledger: Ledger; lang: Lang; still: boolean }) {
  const at = useDraw(still);
  const [width, setWidth] = useState(0);
  const [[row, col], setOn] = useState<[number, number]>(f.mark ?? [0, 0]);
  const on = f.rows[row]?.cells[col];
  const wanted = Math.min(width * NAMES.share, Math.max(NAMES.least, ...f.rows.map((r) => wide(r.name, 'small') + 12)));
  const need = Math.max(CELL.least, ...[...f.heads, ...f.rows.flatMap((r) => r.cells.map((x) => x.right))].map((x) => wide(x, 'small') + CELL.room));
  const room = width - wanted;
  // Only whole columns are on show, so no amount is ever cut in two.
  const fit = Math.max(1, Math.min(f.heads.length, Math.floor(room / need)));
  const each = Math.floor(room / fit);
  // The names take the odd point that is left, or the next column would show its edge.
  const names = width - each * fit;
  const slides = fit < f.heads.length;
  const far = f.heads.length - fit;
  const view = useRef<ScrollViewInstance>(null);
  // The newest step is the last one, so a long table starts at its end, unless the chosen amount is further back.
  const start = Math.min(far, col);
  const [from, setFrom] = useState(start);
  const go = (to: number) => { const next = Math.min(far, Math.max(0, to)); setFrom(next); view.current?.scrollTo({ x: next * each, animated: !reduced }); };
  const reduced = useReducedMotion();
  const line = (i: number, children: ReactNode, foot?: boolean) => <View key={f.rows[i].key} style={{ height: LINE, flexDirection: 'row', alignItems: 'center' }}><Rule strong={foot} />{children}</View>;
  return (
    <View>
      <View style={{ paddingBottom: 8, minHeight: HEAD + f.rows.length * LINE }} onLayout={(e) => setWidth(Math.round(e.nativeEvent.layout.width))}>
        {width ? (
          <Said at={at} from={0} touch style={{ flexDirection: 'row' }}>
            <View style={{ width: names }}>
              <View style={{ height: HEAD, flexDirection: 'row', alignItems: 'center', marginLeft: -8 }}>
                {slides ? [-1, 1].map((by) => {
                  const none = by < 0 ? from <= 0 : from >= far;
                  return <Tap key={by} disabled={none} accessibilityLabel={by < 0 ? wayCopy[lang].before : wayCopy[lang].after} onPress={() => go(from + by * fit)} hitSlop={{ top: 8, bottom: 8 }} style={{ width: 36, height: HEAD, alignItems: 'center', justifyContent: 'center', opacity: none ? 0.3 : 1 }}><Icon name={by < 0 ? 'back' : 'next'} size={16} color={c.ink} /></Tap>;
                }) : null}
              </View>
              {f.rows.map((r, i) => line(i, <T {...hidden} size="small" w={r.foot ? 's' : 'r'} color={r.foot ? c.ink : c.sub} numberOfLines={2} style={{ flex: 1, paddingRight: 8 }}>{r.name}</T>, r.foot))}
            </View>
            <ScrollView ref={view} horizontal scrollEnabled={slides} showsHorizontalScrollIndicator={false} snapToInterval={each} decelerationRate="fast" scrollEventThrottle={32}
              onContentSizeChange={() => view.current?.scrollTo({ x: start * each, animated: false })} onScroll={(e) => { const next = Math.round(e.nativeEvent.contentOffset.x / each); if (next !== from) setFrom(next); }} style={{ width: each * fit }}>
              <View style={{ width: each * f.heads.length }}>
                <View {...hidden} style={{ height: HEAD, flexDirection: 'row', alignItems: 'center' }}>
                  {f.heads.map((h, j) => <T key={j} size="tiny" w={j === col ? 's' : 'r'} color={j === col ? c.ink : c.sub} numberOfLines={1} style={{ width: each, paddingRight: 8, textAlign: 'right' }}>{h}</T>)}
                </View>
                {f.rows.map((r, i) => line(i, r.cells.map((x, j) => {
                  const chosen = i === row && j === col;
                  return (
                    <Tap key={j} disabled={!x.size} accessibilityLabel={`${r.name}, ${f.heads[j]}, ${x.right}`} accessibilityState={{ selected: chosen }} onPress={() => { if (chosen) return; feedback('tick'); setOn([i, j]); }} style={{ width: each, height: LINE, justifyContent: 'center' }}>
                      <View style={{ height: 28, marginLeft: 2, justifyContent: 'center', borderRadius: radius.mark, paddingRight: 8 - RING, borderWidth: RING, borderColor: chosen ? c.ink : 'transparent' }}>
                        <T size="small" w={j === col || r.foot ? 's' : 'r'} color={x.size && (j === col || r.foot) ? c.ink : c.sub} numberOfLines={1} style={[COLUMN, { textAlign: 'right' }]}>{x.right}</T>
                      </View>
                    </Tap>
                  );
                }), r.foot))}
              </View>
            </ScrollView>
          </Said>
        ) : null}
      </View>
      {on ? <Picked key={`${row} ${col}`} name={`${f.rows[row].name}, ${f.heads[col]}`} note={on.ids.length ? talkCopy[lang].payments(on.ids.length) : undefined} ids={on.ids} ledger={ledger} lang={lang} /> : null}
    </View>
  );
}
/** Over a line of the table, a little stronger over its sums. */
const Rule = ({ strong }: { strong?: boolean }) => (strong ? <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 1, backgroundColor: c.step }} /> : <Hair />);
