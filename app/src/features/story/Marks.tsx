import { useEffect, useState } from 'react';
import { View } from 'react-native';
import Animated, { Easing, interpolate, ReduceMotion, useAnimatedStyle, useSharedValue, withDelay, withTiming, type SharedValue } from 'react-native-reanimated';
import { scheduleOnUI } from 'react-native-worklets';
import { rupees } from '../../core/format.ts';
import type { Notes } from '../../brain/story.ts';
import { MOST, seat, TO_LABEL, type Placed, type PlacedMark } from '../../core/marks.ts';
import { T } from '../../ui/kit.tsx';
import { c } from '../../ui/tokens.ts';
import type { Paint } from './paint.ts';

const TICK = 3;
const CORNER = 4;
/** One block's own movement. With the longest wait for its turn, everything is at rest after `ALL`. */
const MOVES = 620;
const WAITS = 320;
/** What isn't needed any more leaves first, and what is new comes after it. */
const LEAVES = 160;
export const ALL = MOVES + WAITS + LEAVES;
/** Each block has two views, and the hidden one is laid out for the next picture. By now it is ready to take over. */
const READY = 40;
const PAINTS = 320;

type Shape = { x: number; y: number; w: number; h: number; o: number; paint: Paint };
/** Where a block goes. `gone` leaves from where it is, and `fresh` comes up where nothing of its own was. */
type Going = Shape & { late: number; gone?: true; fresh?: true };
type Layout = { w: number; h: number; cut?: PlacedMark['cut']; colour: string };
type Scene = { n: number; key: string; to: Going[]; /** The payments of each block, which it keeps from one picture to the next. */ own: string[][]; layers: [Layout[], Layout[]] };

const css = ([r, g, b, a]: Paint) => { 'worklet'; return `rgba(${Math.round(r)},${Math.round(g)},${Math.round(b)},${Math.round(a * 1000) / 1000})`; };
const NOWHERE: Shape = { x: 0, y: 0, w: TICK, h: TICK, o: 0, paint: [0, 0, 0, 0] };
const NONE: Layout = { w: TICK, h: TICK, colour: 'transparent' };
const EMPTY: Scene = { n: 0, key: '', to: Array.from({ length: MOST }, () => ({ ...NOWHERE, late: 0, gone: true })), own: Array.from({ length: MOST }, () => []), layers: [Array(MOST).fill(NONE), Array(MOST).fill(NONE)] };

/** The next scene, from the one on show. A block follows its payments, and one whose payments are all new rises where it stands. */
function nextOf(was: Scene, key: string, { marks }: Placed, paint: (m: PlacedMark) => Paint): Scene {
  const n = was.n + 1;
  const seats = seat(marks, was.own);
  const of = new Map(seats.map((slot, i) => [slot, i]));
  const step = Math.min(14, WAITS / Math.max(1, marks.length));
  const own = was.own.map((_, slot) => { const i = of.get(slot); return i === undefined ? [] : marks[i].ids; });
  const to = was.to.map((_, slot): Going => {
    const i = of.get(slot);
    if (i === undefined) return { ...NOWHERE, late: 0, gone: true };
    const { x, y, w, h, ids } = marks[i];
    const fresh = !was.own[slot].some((id) => ids.includes(id));
    return { x, y, w, h, o: 1, paint: paint(marks[i]), late: i * step, ...(fresh && { fresh }) };
  });
  const layers: Scene['layers'] = [was.layers[0], was.layers[1]];
  layers[n % 2] = to.map((g, slot) => { const i = of.get(slot); return i === undefined ? was.layers[was.n % 2][slot] : { w: g.w, h: g.h, colour: css(g.paint), ...(marks[i].cut && { cut: marks[i].cut }) }; });
  return { n, key, to, own, layers };
}

const ease = Easing.bezierFn(0.32, 0.72, 0, 1);
const mix = (a: number, b: number, p: number) => { 'worklet'; return a + (b - a) * p; };

/** Where one block is, `t` ms into a change. */
function shapeAt(from: Shape, to: Going, t: number): Shape {
  'worklet';
  if (to.gone) return { ...from, o: from.o * Math.max(0, 1 - t / LEAVES) };
  if (to.fresh) {
    if (t < LEAVES) return { ...from, o: from.o * (1 - t / LEAVES) };
    const p = ease(Math.max(0, Math.min(1, (t - LEAVES - to.late) / MOVES)));
    const h = mix(to.h * 0.4, to.h, p);
    return { x: to.x, y: to.y + to.h - h, w: to.w, h, o: p, paint: to.paint };
  }
  const p = ease(Math.max(0, Math.min(1, (t - to.late) / MOVES)));
  const q = Math.max(0, Math.min(1, (t - to.late) / PAINTS));
  const [a, b] = [from.paint, to.paint];
  const paint: Paint = q >= 1 ? b : [mix(a[0], b[0], q), mix(a[1], b[1], q), mix(a[2], b[2], q), mix(a[3], b[3], q)];
  return { x: mix(from.x, to.x, p), y: mix(from.y, to.y, p), w: mix(from.w, to.w, p), h: mix(from.h, to.h, p), o: mix(from.o, to.o, q), paint };
}

type Clock = { t: SharedValue<number>; from: SharedValue<Shape[]>; to: SharedValue<Going[]>; turn: SharedValue<number> };

/** One of the two views of a block. It is laid out at the size the block comes to rest at, so its corners are true there. */
function Layer({ i, side, layout: { w, h, cut, colour }, clock: { t, from, to, turn } }: { i: number; side: 0 | 1; layout: Layout; clock: Clock }) {
  const corner = Math.min(CORNER, w / 2, h / 2);
  const style = useAnimatedStyle(() => {
    const going = to.value[i];
    const swapped = going.gone ? false : t.value >= (going.fresh ? LEAVES : READY);
    if ((swapped ? turn.value % 2 : (turn.value + 1) % 2) !== side) return { opacity: 0 };
    const s = shapeAt(from.value[i], going, t.value);
    const [sx, sy] = [s.w / w, s.h / h];
    // While it is stretched, the radius shrinks with it, so a corner is never drawn longer than it is.
    const round = corner / Math.max(1, sx, sy);
    return { opacity: s.o, borderRadius: round, transform: [{ translateX: s.x }, { translateY: s.y }, { scaleX: sx }, { scaleY: sy }], ...(!cut && { backgroundColor: css(s.paint) }) };
  }, [w, h, cut, corner, side, i]);
  const piece = { backgroundColor: colour, borderRadius: CORNER / 2 };
  return (
    <Animated.View style={[{ position: 'absolute', left: 0, top: 0, width: w, height: h, transformOrigin: [0, 0, 0], overflow: 'hidden' }, cut && { flexDirection: cut === 'up' ? 'column' : 'row-reverse', gap: 4 }, style]}>
      {cut ? <><View style={[piece, cut === 'up' ? { height: 12 } : { width: 12 }]} /><View style={[piece, { flex: 1 }]} /></> : null}
    </Animated.View>
  );
}

/** The room the tallest payment's amount and name take beside it. */
const NAMED = { least: 88, most: 160, high: 40 };

/**
 * The payments of a month as blocks, from the first sentence of its story to the last. One clock moves them all on the UI
 * thread, by transforms, opacity and colour, and a new picture starts from wherever they are, so any movement can be cut short.
 */
export function Marks({ at, placed, width, height, paint, said, still, notes }: {
  /** Names the picture, so the blocks only move when it changes. */
  at: string; placed: Placed; width: number; height: number; paint: (m: PlacedMark) => Paint;
  /** The sentence over it. An amount it already says isn't written again. */
  said: string; still: boolean; notes?: Notes;
}) {
  const tallest = notes && placed.marks.find((m) => m.ids.includes(notes.top.id));
  // Its name stands beside it, where the days next to it cost less. With no room there it is left out.
  const room = tallest ? width - tallest.x - tallest.w - 8 : 0;
  const beside = tallest && room >= NAMED.least && !placed.marks.some((m) => m !== tallest && m.x + m.w > tallest.x && m.x < tallest.x + tallest.w + 8 + NAMED.most && m.y < tallest.y + NAMED.high) ? tallest : undefined;
  const [scene, setScene] = useState(EMPTY);
  const key = `${at} ${width} ${height}`;
  if (scene.key !== key) setScene(nextOf(scene, key, placed, paint));

  const clock: Clock = { t: useSharedValue(ALL), from: useSharedValue<Shape[]>(EMPTY.to), to: useSharedValue(EMPTY.to), turn: useSharedValue(0) };
  const { t, from, to, turn } = clock;
  const { n } = scene;
  useEffect(() => {
    if (!n) return;
    scheduleOnUI((next: Going[], turned: number, still: boolean) => {
      'worklet';
      from.value = next.map((_, i) => shapeAt(from.value[i], to.value[i], t.value));
      to.value = next;
      turn.value = turned;
      t.value = 0;
      // Without motion they change places at once, as soon as the other view is ready.
      t.value = still ? withDelay(LEAVES, withTiming(ALL, { duration: 1, reduceMotion: ReduceMotion.Never }), ReduceMotion.Never) : withTiming(ALL, { duration: ALL, easing: Easing.linear, reduceMotion: ReduceMotion.Never });
    }, scene.to, n, still);
  }, [n]);

  const words = useAnimatedStyle(() => ({ opacity: turn.value !== n ? 0 : interpolate(t.value, [420, 720], [0, 1], 'clamp') }), [n]);
  return (
    <View accessible={false} importantForAccessibility="no-hide-descendants" aria-hidden pointerEvents="none" style={{ width, height: height + TO_LABEL + 24 }}>
      {scene.to.map((_, i) => [0, 1].map((side) => <Layer key={`${i}${side}`} i={i} side={side as 0 | 1} layout={scene.layers[side][i]} clock={clock} />))}
      <Animated.View key={n} style={[{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }, words]}>
        {/* Only one payment's own amount is written. A block of several would read as a total. */}
        {placed.marks.map((m) => (m.written && m.ids.length === 1 && !said.includes(rupees(m.size)) ? <T key={m.ids[0]} size="tiny" w="s" numberOfLines={1} style={{ position: 'absolute', top: m.y - 18, ...(m.x > width - 64 ? { right: width - m.x - m.w } : { left: m.x }) }}>{rupees(m.size)}</T> : null))}
        {notes && beside ? (
          <View style={{ position: 'absolute', left: beside.x + beside.w + 8, top: beside.y - 2, maxWidth: Math.min(room, NAMED.most) }}>
            <T size="small" w="s" numberOfLines={1}>{notes.top.amount}</T>
            <T size="tiny" color={c.onSky} numberOfLines={1}>{notes.top.name}</T>
          </View>
        ) : null}
        {notes?.ends.map((day, i) => <T key={day} size="small" w="m" color={c.onSky} style={{ position: 'absolute', top: placed.height + TO_LABEL, ...(i ? { right: 0 } : { left: 0 }) }}>{day}</T>)}
        {placed.sides.map((s) => { const [name, amount] = s.text.split('\n'); return (
          <View key={s.text} style={{ position: 'absolute', left: 0, top: s.y - 20 }}>
            <T size="tiny" w="m" color={c.onSky} numberOfLines={1}>{name}</T>
            <T size="small" w="s" numberOfLines={1}>{amount}</T>
          </View>
        ); })}
        {placed.labels.map((l) => <T key={l.key} size="small" w={l.strong ? 's' : 'm'} color={l.strong ? c.ink : c.onSky} numberOfLines={1} style={{ position: 'absolute', top: placed.height + TO_LABEL, left: l.x, width: Math.ceil(l.room) + 2, textAlign: l.mid ? 'center' : 'left' }}>{l.text}</T>)}
      </Animated.View>
    </View>
  );
}
