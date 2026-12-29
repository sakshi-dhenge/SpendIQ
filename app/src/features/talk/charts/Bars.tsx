import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { ScrollView, View, type ScrollViewInstance } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import Animated from 'react-native-reanimated';
import type { Ledger } from '../../../core/ask.ts';
import type { Lang } from '../../../core/types.ts';
import { wayCopy } from '../../../i18n/charts.ts';
import { talkCopy } from '../../../i18n/talk.ts';
import type { IconName } from '../../../ui/Icon.tsx';
import { Icon } from '../../../ui/Icon.tsx';
import { Badge, feedback, T, Tap } from '../../../ui/kit.tsx';
import { Row } from '../../../ui/Row.tsx';
import { c, radius, RING } from '../../../ui/tokens.ts';
import { Turn as Arrow, Unfold } from '../../../ui/Unfold.tsx';
import type { Chart, Mark } from '../chart.ts';
import { Drawn, hidden, Key, Kinds, Named, Picked, Said, turnOf, type At, useDraw, useSlide, wide, Worth } from '../draw.tsx';
import { Payments } from '../Rows.tsx';

type Of = { chart: Extract<Chart, { is: 'bars' }>; ledger: Ledger; lang: Lang; still: boolean };

/** The tallest bar, and the line its amount stands on. */
const HIGH = 96;
const LABEL = 24;
/** From one bar to the next. Closer than this a finger can't choose one, so the card scrolls instead. */
const SLOT = { least: 24, roomy: 40, most: 112 };
/** The share of its place a bar fills, and the widest one: a few stand broad, and many stay apart. */
const FILLS = 0.72;
const widest = (n: number) => (n < 4 ? 64 : 48);
/** A lying bar, and the thinner one for what it was before. */
const THICK = 12;
const THIN = 8;
/** More rows than this are folded behind the first few. */
const FOLD = { over: 8, first: 6 };
/** As quiet as the bars beside the one that is chosen. */
const QUIET = 0.38;
const eases = (what: string[]) => ({ transitionProperty: what as never, transitionDuration: 180, transitionTimingFunction: 'ease-out' as const });

/** Bars on one scale from zero. Time stands upright in its order, and names lie down, where there is room to read them. */
export function Bars(all: Of) {
  const [width, setWidth] = useState(0);
  const { chart: f } = all;
  const slot = width / f.bars.length;
  // A name that can't stand under its bar even on two lines gets a row of its own.
  const cramped = f.bars.length < 8 && f.bars.some((x) => Math.max(...x.short.split(' ').map((s) => wide(s, 'tiny'))) > slot);
  return (
    <View onLayout={(e) => setWidth(Math.round(e.nativeEvent.layout.width))}>
      {!width ? <View style={{ height: HIGH + LABEL }} /> : f.lie || cramped ? <Lying {...all} width={width} /> : <Upright {...all} width={width} />}
    </View>
  );
}

function Upright({ chart: f, ledger, lang, still, width }: Of & { width: number }) {
  const at = useDraw(still);
  const n = f.bars.length;
  const first = Math.max(0, f.mark);
  const [i, setI] = useState(first);
  const view = useRef<ScrollViewInstance>(null);
  const pick = (j: number) => { if (j !== i && j >= 0 && j < n) { feedback('tick'); setI(j); } };
  const paired = f.bars.some((x) => x.before !== undefined);
  const least = paired ? SLOT.roomy : SLOT.least;
  const scrolls = width / n < least;
  const slot = scrolls ? SLOT.roomy : Math.min(SLOT.most, width / n);
  const field = Math.max(width, slot * n);
  const left = (field - slot * n) / 2;
  const slide = useSlide(left, slot, n, pick);
  const on = f.bars[i];
  const high = (x: number) => (HIGH * Math.min(x, f.most)) / Math.max(1, f.most);
  const cut = on.size > f.most;
  const broad = Math.min(slot * FILLS, widest(n) * (paired ? 1.4 : 1));
  const colour = f.colour === c.faint ? undefined : f.colour;
  /** Where the amount stands: over the bar and what may still come, and never on the line of the usual. */
  const tip = Math.max(high(on.size), high(on.before ?? 0), on.soft && !cut ? Math.max(high(on.soft), high(on.size) + 8) : 0);
  const usual = f.usual && { ...f.usual, up: high(f.usual.size) };
  const up = (usual && usual.up > tip && usual.up - tip < LABEL ? usual.up : tip) + 4;
  const words = Math.max(wide(on.right, 'small'), slot);
  /** Under narrow bars only every second or third name fits. */
  const every = Math.ceil(Math.max(...f.bars.map((x) => wide(x.short.split(' ')[0], 'tiny'))) / slot);
  const payments = on.ids.length ? talkCopy[lang].payments(on.ids.length) : undefined;
  const note = cut ? wayCopy[lang].cut : on.soft && payments ? talkCopy[lang].soFar(payments) : payments;
  const field_ = (
    <View style={{ width: field }}>
      <GestureDetector gesture={slide.gesture} touchAction="pan-y">
        <View style={{ height: HIGH + LABEL + 4 }}>
          <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: RING, backgroundColor: c.edge }} />
          <View style={{ flex: 1, flexDirection: 'row', marginLeft: left }}>
            {f.bars.map((x, j) => (
              <Tap key={x.key} accessibilityLabel={[x.name, x.right, x.was && `${f.sides?.[1] ?? ''} ${x.was}`, x.size > f.most && wayCopy[lang].cut].filter(Boolean).join(', ')} accessibilityState={{ selected: j === i }} onPress={() => slide.press(j)} style={{ width: slot, alignItems: 'center', justifyContent: 'flex-end' }}>
                <Drawn at={at} turn={turnOf(j, n)} out="bottom" style={{ width: broad, flexDirection: 'row', alignItems: 'flex-end', gap: 2 }}>
                  {x.before === undefined ? null : <View style={{ flex: 1, height: x.before ? Math.max(2, high(x.before)) : 0, ...TOP, backgroundColor: c.step }} />}
                  <Standing x={x} on={j === i} high={high} cut={x.size > f.most} colour={x.colour ?? colour} paired={paired} />
                </Drawn>
              </Tap>
            ))}
          </View>
          {usual ? <Said at={at} from={0.7} style={{ position: 'absolute', left: 0, right: 0, bottom: usual.up }}><Dashes /></Said> : null}
          <Said at={at} from={0.6} style={{ position: 'absolute', left: 0, right: 0, bottom: 0 }}>
            <Animated.View style={[{ position: 'absolute', width: words, left: Math.min(field - words, Math.max(0, left + slot * (i + 0.5) - words / 2)), bottom: up }, still ? null : eases(['left', 'bottom'])]}>
              <T size="small" w="s" numberOfLines={1} style={{ textAlign: 'center' }}>{on.right}</T>
            </Animated.View>
          </Said>
        </View>
      </GestureDetector>
      <View {...hidden} style={{ flexDirection: 'row', marginLeft: left, paddingTop: 8 }}>
        {f.bars.map((x, j) => (
          <View key={x.key} style={{ width: slot, alignItems: 'center' }}>
            {every === 1 || j === i || (j % every === i % every && Math.abs(j - i) >= every) ? <T size="tiny" w={j === i ? 's' : 'r'} color={j === i ? c.ink : c.sub} numberOfLines={every > 1 ? 1 : 2} style={{ textAlign: 'center', ...(every > 1 && { width: slot * every }) }}>{x.short}</T> : null}
          </View>
        ))}
      </View>
    </View>
  );
  // The payments of a pair are of both its bars, so their number isn't said beside the amount of one.
  return (
    <View>
      <View style={{ paddingBottom: 12, gap: 8 }}>
        {usual ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Dashes width={24} /><T size="small" color={c.sub}>{usual.text}</T></View> : null}
        {paired && f.sides ? <Key items={[{ name: f.sides[1], colour: c.step }, { name: f.sides[0], colour: colour ?? c.faint }]} /> : null}
        {scrolls ? <ScrollView ref={view} horizontal showsHorizontalScrollIndicator={false} onContentSizeChange={() => view.current?.scrollTo({ x: Math.max(0, left + slot * (first + 1) - width), animated: false })}>{field_}</ScrollView> : field_}
      </View>
      {on.pieces?.length ? <Kinds key={on.key} name={on.name} note={note} rows={inOrder(on, f.kinds)} ledger={ledger} lang={lang} />
        : <Picked key={on.key} name={on.name} note={paired && on.was && f.sides ? `${f.sides[1]}: ${on.was}` : note} ids={on.ids} ledger={ledger} lang={lang} />}
    </View>
  );
}

const TOP = { borderTopLeftRadius: radius.mark / 2, borderTopRightRadius: radius.mark / 2 };
/** The pieces of a bar in the same order in every bar, so that one kind can be followed across. */
const inOrder = (x: Mark, kinds: { key: string }[] = []) => {
  const place = new Map(kinds.map((k, i) => [k.key, i]));
  return [...(x.pieces ?? [])].filter((p) => p.size > 0).sort((a, b) => (place.get(a.key) ?? 99) - (place.get(b.key) ?? 99));
};

/** One bar on its foot: solid, in pieces, or cut short, with a dashed outline for what may still come. */
function Standing({ x, on, high, cut, colour, paired }: { x: Mark; on: boolean; high: (n: number) => number; cut: boolean; colour?: string; /** Beside a grey one, so it stays darker than that. */ paired: boolean }) {
  const own = { backgroundColor: colour ?? (on ? c.ink : paired ? c.faint : c.step), opacity: !colour || on ? 1 : paired ? 0.6 : QUIET, ...eases(['backgroundColor', 'opacity']) };
  const tall = x.size ? Math.max(4, high(x.size) - (cut ? 12 : 0)) : 0;
  const pieces = inOrder(x);
  return (
    <View style={{ flex: 1 }}>
      {x.soft && !cut ? <View style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: Math.max(high(x.soft), high(x.size) + 8), borderRadius: radius.mark / 2, borderWidth: RING, borderStyle: 'dashed', borderColor: c.faint }} /> : null}
      {cut ? <Animated.View style={[{ height: 8, marginBottom: 4, borderRadius: radius.mark / 4 }, own]} /> : null}
      {pieces.length ? (
        <Animated.View style={{ height: tall, gap: pieces.length > 1 ? 2 : 0, flexDirection: 'column-reverse', overflow: 'hidden', ...TOP, opacity: on ? 1 : QUIET + 0.12, ...eases(['opacity']) }}>
          {pieces.map((p) => <View key={p.key} style={{ flexGrow: p.size, flexBasis: 0, minHeight: 2, backgroundColor: p.colour }} />)}
        </Animated.View>
      ) : <Animated.View style={[{ height: tall, ...TOP }, own]} />}
    </View>
  );
}

function Lying({ chart: f, ledger, lang, still, width }: Of & { width: number }) {
  const at = useDraw(still);
  const [open, setOpen] = useState<string>();
  const [all, setAll] = useState(false);
  const paired = f.bars.some((x) => x.before !== undefined);
  const shown = all || f.bars.length <= FOLD.over ? f.bars : f.bars.slice(0, FOLD.first);
  const icons = f.bars.some((x) => x.icon);
  // The first row says when the thinner bars were, and the others only what they were. The longest of these has to fit after its bar.
  const was = (x: Mark, i: number) => (x.was && !i && f.sides ? `${f.sides[1]}: ${x.was}` : x.was);
  const track = width - 28 - (icons ? 52 : 0);
  const room = paired ? Math.min(...shown.map((x, i) => (x.before ? Math.min(1, ((track - 8 - wide(was(x, i) ?? '', 'tiny')) * f.most) / (Math.min(x.before, f.most) * track)) : 1))) : 1;
  return (
    <View style={{ paddingBottom: 4 }}>
      {f.kinds && f.bars.some((x) => x.pieces) ? <View style={{ paddingBottom: 4 }}><Key items={f.kinds} /></View> : null}
      {shown.map((x, i) => {
        // One payment has nothing to unfold, so it opens itself.
        const alone = x.ids.length === 1 && !x.rest;
        const opened = open === x.key;
        return (
          <View key={x.key}>
            <Tap disabled={!x.ids.length} accessibilityLabel={[x.name, x.right, x.was && `${f.sides?.[1] ?? ''} ${x.was}`].filter(Boolean).join(', ')} accessibilityState={alone ? undefined : { expanded: opened }} onPress={() => (alone ? router.push({ pathname: '/payment', params: { id: x.ids[0] } }) : setOpen(opened ? undefined : x.key))}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44, paddingVertical: 8 }}>
              {icons ? <Badge icon={(x.icon as IconName | undefined) ?? 'other'} /> : null}
              <View style={{ flex: 1, gap: 4 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <View style={{ flex: 1 }}><Named first={i === f.mark}>{x.name}</Named></View>
                  <Worth first={i === f.mark}>{x.right}</Worth>
                </View>
                {/* Everything else is many things together, so a bar for it would only make the others look small. */}
                {x.rest && x.size > f.most ? null : <Lain x={x} i={i} n={shown.length} at={at} most={f.most} kinds={f.kinds} colour={x.rest ? c.step : x.colour ?? (i === f.mark ? (f.colour === c.faint ? c.ink : f.colour) : c.step)} room={room} was={was(x, i)} />}
                {x.size > f.most && !x.rest ? <T size="tiny" color={c.sub}>{wayCopy[lang].cut}</T> : null}
              </View>
              <View style={{ width: 16 }}>{!x.ids.length ? null : alone ? <Icon name="next" size={16} color={c.faint} /> : <Arrow open={opened} />}</View>
            </Tap>
            {alone || !x.ids.length ? null : <Unfold open={opened}><View style={{ paddingTop: 4, paddingBottom: 12 }}>{x.pieces?.length ? <Kinds rows={inOrder(x, f.kinds)} ledger={ledger} lang={lang} /> : <Payments ids={x.ids} l={ledger} lang={lang} />}</View></Unfold>}
          </View>
        );
      })}
      {shown.length < f.bars.length ? <Row compact title={talkCopy[lang].more(f.bars.length - shown.length)} arrow="open" onPress={() => setAll(true)} /> : null}
    </View>
  );
}

const part = (n: number, most: number, room: number) => `${Math.max(n ? 1.5 : 0, (100 * room * Math.min(n, most)) / Math.max(1, most))}%` as const;
/** One bar on its side, and under it the thinner one for what it was. */
function Lain({ x, i, n, at, most, kinds, colour, room, was }: { x: Mark; i: number; n: number; at: At; most: number; kinds?: { key: string }[]; colour: string; /** The share of the row that the longest bar takes. */ room: number; was?: string }) {
  const pieces = inOrder(x, kinds);
  const end = { borderRadius: radius.mark / 2 };
  return (
    <View style={{ gap: 4 }}>
      <Drawn at={at} turn={turnOf(i, n)} out="left" style={{ width: part(x.size, most, room), height: THICK, flexDirection: 'row', gap: x.size > most ? 4 : 2, ...(pieces.length && { ...end, overflow: 'hidden' }) }}>
        {pieces.length ? pieces.map((p) => <View key={p.key} style={{ flexGrow: p.size, flexBasis: 0, minWidth: 2, backgroundColor: p.colour }} />) : <View style={{ flex: 1, backgroundColor: colour, ...end }} />}
        {x.size > most ? <View style={{ width: 8, backgroundColor: colour, borderRadius: radius.mark / 4 }} /> : null}
      </Drawn>
      {x.before === undefined ? null : (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, height: 16 }}>
          {x.before ? <Drawn at={at} turn={turnOf(i, n)} out="left" style={{ width: part(x.before, most, room), height: THIN, borderRadius: THIN / 2, backgroundColor: c.step }} /> : null}
          {was ? <Said at={at} from={0.6}><T size="tiny" color={c.sub} numberOfLines={1}>{was}</T></Said> : null}
        </View>
      )}
    </View>
  );
}

/** The usual amount: a quiet dashed line, across the bars and in front of its words. */
const Dashes = ({ width }: { width?: number }) => (
  <View style={{ width: width ?? '100%', height: RING, overflow: 'hidden', flexDirection: 'row', gap: 4 }}>{Array.from({ length: width ? 3 : 120 }, (_, i) => <View key={i} style={{ width: 6, height: RING, backgroundColor: c.sub }} />)}</View>
);
