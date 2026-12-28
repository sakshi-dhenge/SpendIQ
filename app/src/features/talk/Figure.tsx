import { router } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import type { BarPart, Ledger } from '../../core/ask.ts';
import { REST } from '../../core/screen.ts';
import { rupees } from '../../core/format.ts';
import type { Lang } from '../../core/types.ts';
import { talkCopy } from '../../i18n/talk.ts';
import { COLUMN, Hair, Panel, T, Tap, Wide } from '../../ui/kit.tsx';
import { Row } from '../../ui/Row.tsx';
import { c, PAD, radius, tall } from '../../ui/tokens.ts';
import { Turn as Arrow, Unfold } from '../../ui/Unfold.tsx';
import { SpendRow } from '../SpendRow.tsx';
import { SHOWN, type Bar, type Figure } from './figure.ts';
import { Lines, Payments } from './Rows.tsx';

/** How thick a bar is, and a taller one for a picture that is nothing but its bar. */
const THIN = 8;
export const THICK = 12;
/** The tallest column. */
const TALL = 88;
const GROWS = { duration: 460, easing: Easing.bezier(0.2, 0.7, 0.1, 1) } as const;

/** A bar comes out from its start and a column up from its foot, one shortly after the other. */
function Grow({ i, up, still, children, style }: { i: number; up?: boolean; still: boolean; children: ReactNode; style?: object }) {
  const p = useSharedValue(still ? 1 : 0);
  useEffect(() => { if (!still) p.value = withDelay(120 + Math.min(i, 8) * 50, withTiming(1, GROWS)); }, [still, i, p]);
  const grow = useAnimatedStyle(() => ({ transform: [up ? { scaleY: Math.max(0.001, p.value) } : { scaleX: Math.max(0.001, p.value) }] }), [up]);
  return <Animated.View style={[{ transformOrigin: up ? 'bottom' : 'left' }, style, grow]}>{children}</Animated.View>;
}
const hidden = { accessible: false, importantForAccessibility: 'no-hide-descendants', 'aria-hidden': true } as const;

/** Parts of one amount: a name, what it came to, and a bar with a piece for every payment. A tap opens the payments. */
function Bars({ bars, ledger, lang, still }: { bars: Bar[]; ledger: Ledger; lang: Lang; still: boolean }) {
  const [open, setOpen] = useState<string>();
  const most = Math.max(1, ...bars.map((x) => x.size));
  return (
    <Panel>
      {bars.map((x, i) => {
        const one = x.ids.length === 1 && x.key !== REST;
        const press = () => (one ? router.push({ pathname: '/payment', params: { id: x.ids[0] } }) : setOpen(open === x.key ? undefined : x.key));
        return (
          <View key={x.key}>
            {i ? <Hair /> : null}
            <Tap onPress={press} accessibilityLabel={`${x.title}, ${x.right}, ${x.note}`} accessibilityState={one ? undefined : { expanded: open === x.key }} style={{ minHeight: tall.row, justifyContent: 'center', gap: 8, paddingVertical: 12 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <T numberOfLines={2} style={{ flex: 1 }} words={[{ text: x.title }]} w="m" />
                <T w="s" style={COLUMN}>{x.right}</T>
                {one ? <View style={{ width: 16 }} /> : <Arrow open={open === x.key} />}
              </View>
              <View {...hidden} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <View style={{ flex: 1 }}>
                  <Grow i={i} still={still} style={{ width: `${Math.max(2, (100 * x.size) / most)}%`, height: THIN, flexDirection: 'row', gap: 2 }}>
                    {x.pieces.map((p) => <View key={p.id} style={{ flexGrow: p.size, flexBasis: 0, minWidth: 1, borderRadius: radius.mark / 4, backgroundColor: x.colour }} />)}
                  </Grow>
                </View>
                <T size="small" color={c.sub}>{x.note}</T>
              </View>
            </Tap>
            {one ? null : <Unfold open={open === x.key}><View style={{ paddingBottom: 12 }}><Payments ids={x.ids} l={ledger} lang={lang} /></View></Unfold>}
          </View>
        );
      })}
    </Panel>
  );
}

/** How wide the name under one of many columns may be. */
const NAME = 32;
/** Steps of time side by side. The tallest is the answer, so it has the colour and its amount, until another one is touched. */
function Columns({ columns, top, most, colour, ledger, lang, still }: Extract<Figure, { is: 'columns' }> & { ledger: Ledger; lang: Lang; still: boolean }) {
  const [at, setAt] = useState(top);
  const [open, setOpen] = useState(false);
  const many = columns.length > 12;
  const on = columns[at];
  const corner = many ? radius.mark / 4 : radius.mark / 2;
  return (
    <Panel>
      <View style={{ paddingTop: 16, paddingBottom: 12, gap: 8 }}>
        <View style={{ flexDirection: 'row', height: TALL }}>
          {columns.map((x, i) => {
            const cut = x.size > most;
            return (
              <Tap key={x.key} accessibilityLabel={`${x.name}, ${x.right}`} accessibilityState={{ selected: i === at }} disabled={!x.size} onPress={() => setAt(i)} style={{ flex: 1, height: TALL, justifyContent: 'flex-end', paddingHorizontal: many ? 2 : 4 }}>
                <Grow i={many ? i / 4 : i} up still={still} style={{ height: x.size ? Math.max(4, (TALL * Math.min(x.size, most)) / most) : 2, gap: 4, opacity: !x.size || i === at ? 1 : 0.4 }}>
                  {cut ? <View style={{ height: 8, borderRadius: corner, backgroundColor: colour }} /> : null}
                  <View style={{ flex: 1, borderRadius: corner, backgroundColor: x.size ? colour : c.track }} />
                </Grow>
              </Tap>
            );
          })}
        </View>
        <View {...hidden} style={{ height: 16 }}>
          {columns.map((x, i) => (many ? x.named : true) ? (
            <View key={x.key} style={{ position: 'absolute', left: `${((i + 0.5) * 100) / columns.length}%`, width: many ? NAME : `${100 / columns.length}%`, transform: [{ translateX: '-50%' }] }}>
              <T size="tiny" w={i === at ? 's' : 'r'} color={i === at ? c.ink : c.sub} numberOfLines={1} style={{ textAlign: 'center' }}>{x.short}</T>
            </View>
          ) : null)}
        </View>
      </View>
      <Row title={on.name} note={on.ids.length ? talkCopy[lang].payments(on.ids.length) : undefined} right={<T w="s" style={COLUMN}>{on.right}</T>} open={open} onPress={() => setOpen(!open)}><Payments key={on.key} ids={on.ids} l={ledger} lang={lang} /></Row>
    </Panel>
  );
}

/** Two amounts on one scale, what they asked about first. */
function Pair({ sides, still }: { sides: { name: string; size: number; right: string }[]; still: boolean }) {
  const most = Math.max(1, ...sides.map((x) => x.size));
  return (
    <Panel style={{ paddingVertical: 16, gap: 16 }}>
      {sides.map((x, i) => (
        <View key={i} accessible accessibilityLabel={`${x.name}, ${x.right}`} style={{ gap: 8 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}><T w="m" style={{ flexShrink: 1 }}>{x.name}</T><T w="s" style={COLUMN}>{x.right}</T></View>
          <Grow i={i} still={still} style={{ width: `${Math.max(1, (100 * x.size) / most)}%`, height: THICK, borderRadius: radius.mark / 2, backgroundColor: i ? c.step : c.ink }}>{null}</Grow>
        </View>
      ))}
    </Panel>
  );
}

const FILL: Record<BarPart['is'], string> = { gone: c.ink, kept: c.step, left: c.track, low: c.fast, saved: c.saved };
const WORD: Record<BarPart['is'], string> = { gone: c.ink, kept: c.sub, left: c.sub, low: c.low, saved: c.saved };
/** One whole. Each part is named under its own end of the bar. */
export function Whole({ parts, still }: { parts: BarPart[]; still: boolean }) {
  const shown = parts.filter((x) => x.size > 0);
  const all = shown.reduce((n, x) => n + x.size, 0) || 1;
  return (
    <View accessible accessibilityLabel={parts.map((x) => x.text).join(', ')} style={{ gap: 8 }}>
      <Grow i={0} still={still} style={{ flexDirection: 'row', height: THICK, gap: 2, borderRadius: radius.mark / 2, overflow: 'hidden' }}>
        {shown.map((x) => <View key={x.text} style={{ flexGrow: Math.max(0.015, x.size / all), flexBasis: 0, backgroundColor: FILL[x.is] }} />)}
      </Grow>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
        {parts.map((x, i) => {
          const amount = rupees(x.size);
          const align = !i ? 'left' : i === parts.length - 1 ? 'right' : 'center';
          return (
            <View key={x.text} style={{ flexShrink: 1 }}>
              <T w="s" color={WORD[x.is]} style={{ textAlign: align }}>{x.text.includes(amount) ? amount : x.text}</T>
              {x.text.includes(amount) ? <T size="small" color={c.sub} style={{ textAlign: align }}>{x.text.replace(amount, '').trim()}</T> : null}
            </View>
          );
        })}
      </View>
    </View>
  );
}

function Few({ ids, ledger, lang, onAll }: { ids: string[]; ledger: Ledger; lang: Lang; onAll: () => void }) {
  const rows = ids.flatMap((id) => ledger.spends.find((s) => s.id === id) ?? []);
  // One more than fits is shown too, rather than a row that says there is one more.
  const shown = rows.length <= SHOWN + 1 ? rows : rows.slice(0, SHOWN);
  if (!rows.length) return null;
  return (
    <Panel>
      {shown.map((s, i) => <SpendRow key={s.id} s={s} category={ledger.categories.find((x) => x.id === s.categoryId)} withDate first={!i} />)}
      {shown.length < rows.length ? <Row title={<T w="m">{talkCopy[lang].all(rows.length)}</T>} onPress={onAll} /> : null}
    </Panel>
  );
}

/** Draws any picture of `figure.ts`, on a card. */
export function FigureView({ figure: f, ledger, lang, still, onAll }: { figure: Figure; ledger: Ledger; lang: Lang; still: boolean; onAll: () => void }) {
  const [open, setOpen] = useState<string>();
  const lines = (all: Parameters<typeof Lines>[0]['lines']) => <Lines lines={all} ledger={ledger} lang={lang} open={open} onOpen={setOpen} />;
  return (
    <Wide style={{ gap: 8 }}>
      {f.is === 'bars' ? <Bars bars={f.bars} ledger={ledger} lang={lang} still={still} />
        : f.is === 'columns' ? <Columns {...f} ledger={ledger} lang={lang} still={still} />
          : f.is === 'pair' ? <Pair sides={f.sides} still={still} />
            : f.is === 'rows' ? lines(f.lines)
            : f.is === 'whole' ? <Panel style={{ paddingVertical: 16 }}><Whole parts={f.parts} still={still} /></Panel>
              : <Few ids={f.ids} ledger={ledger} lang={lang} onAll={onAll} />}
      {f.is === 'pair' && f.why.length ? <><T size="small" w="m" color={c.onSky} accessibilityRole="header" style={{ paddingHorizontal: PAD, paddingTop: 8 }}>{talkCopy[lang].changed}</T>{lines(f.why)}</> : null}
    </Wide>
  );
}
