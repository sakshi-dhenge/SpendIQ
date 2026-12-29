import { useState, type ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import type { Ledger } from '../../../core/ask.ts';
import type { Lang } from '../../../core/types.ts';
import { talkCopy } from '../../../i18n/talk.ts';
import { COLUMN, feedback, Hair, T, Tap } from '../../../ui/kit.tsx';
import { c, radius } from '../../../ui/tokens.ts';
import type { Chart } from '../chart.ts';
import { hidden, Picked, Said, useDraw, wide } from '../draw.tsx';

/** A line of the table, which a finger can hit, and the line of its names. */
const LINE = 44;
const HEAD = 28;
/** The names stay in place and take at most this share, so that two amounts always fit beside them. */
const NAMES = { share: 0.42, least: 72 };
const CELL = { least: 56, room: 16 };

/** Names down, steps across. The amounts slide under a finger when there are many, the names stay, and a touched one opens its payments. */
export function Table({ chart: f, ledger, lang, still }: { chart: Extract<Chart, { is: 'table' }>; ledger: Ledger; lang: Lang; still: boolean }) {
  const at = useDraw(still);
  const [width, setWidth] = useState(0);
  const [[row, col], setOn] = useState<[number, number]>(f.mark ?? [0, 0]);
  const on = f.rows[row]?.cells[col];
  const names = Math.min(width * NAMES.share, Math.max(NAMES.least, ...f.rows.map((r) => wide(r.name, 'small') + 12)));
  const needs = f.heads.map((h, j) => Math.max(CELL.least, wide(h, 'small') + CELL.room, ...f.rows.map((r) => wide(r.cells[j]?.right ?? '', 'small') + CELL.room)));
  const wanted = needs.reduce((n, x) => n + x, 0);
  const room = width - names;
  const slides = wanted > room;
  // What is left over is shared out, so the last amount ends where the card's words end.
  const wides = slides ? needs : needs.map((x) => x + (room - wanted) / needs.length);
  const field = Math.max(room, wanted);
  const line = (i: number, children: ReactNode, foot?: boolean) => <View key={f.rows[i].key} style={{ height: LINE, flexDirection: 'row', alignItems: 'center' }}><Rule strong={foot} />{children}</View>;
  return (
    <View>
      <View style={{ paddingBottom: 8, minHeight: HEAD + f.rows.length * LINE }} onLayout={(e) => setWidth(Math.round(e.nativeEvent.layout.width))}>
        {width ? (
          <Said at={at} from={0} touch style={{ flexDirection: 'row' }}>
            <View {...hidden} style={{ width: names }}>
              <View style={{ height: HEAD }} />
              {f.rows.map((r, i) => line(i, <T size="small" w={r.foot ? 's' : 'm'} numberOfLines={2} style={{ flex: 1, paddingRight: 8 }}>{r.name}</T>, r.foot))}
            </View>
            {/* The newest step is the last one, so a long table starts at its end. */}
            <ScrollView horizontal scrollEnabled={slides} showsHorizontalScrollIndicator={false} contentOffset={{ x: slides ? field - room : 0, y: 0 }} style={{ width: room }}>
              <View style={{ width: field }}>
                <View {...hidden} style={{ height: HEAD, flexDirection: 'row', alignItems: 'center' }}>
                  {f.heads.map((h, j) => <T key={j} size="small" w={j === col ? 's' : 'r'} color={j === col ? c.ink : c.sub} numberOfLines={1} style={{ width: wides[j], paddingRight: 8, textAlign: 'right' }}>{h}</T>)}
                </View>
                {f.rows.map((r, i) => line(i, r.cells.map((x, j) => {
                  const chosen = i === row && j === col;
                  return (
                    <Tap key={j} disabled={!x.size} accessibilityLabel={`${r.name}, ${f.heads[j]}, ${x.right}`} accessibilityState={{ selected: chosen }} onPress={() => { if (chosen) return; feedback('tick'); setOn([i, j]); }} style={{ width: wides[j], height: LINE, justifyContent: 'center' }}>
                      <View style={{ height: 32, justifyContent: 'center', borderRadius: radius.mark, paddingRight: 8, backgroundColor: chosen ? c.ink : 'transparent' }}>
                        <T size="small" w={chosen || r.foot ? 's' : 'r'} color={chosen ? c.page : x.size ? c.ink : c.sub} numberOfLines={1} style={[COLUMN, { textAlign: 'right' }]}>{x.right}</T>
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
