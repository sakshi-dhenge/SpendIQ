import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { GestureDetector, useTapGesture } from 'react-native-gesture-handler';
import Animated, { Easing, interpolate, ReduceMotion, useAnimatedStyle, useFrameCallback, useSharedValue, withDelay, withTiming, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets';
import { rupees } from '../../core/format.ts';
import { MOST, seat, TO_LABEL, type Placed, type PlacedMark, type Tone } from '../../core/marks.ts';
import { T } from '../../ui/kit.tsx';
import { c } from '../../ui/tokens.ts';

/** `line` is the voice at rest, `voice` follows it, and `think` lets one wave run through. */
export type Doing = 'none' | 'line' | 'voice' | 'think' | 'show';

/** The room the blocks have, whatever they show. The voice runs through its middle. */
export const HEIGHT = 132;
const VOICE = 60;
const TICK = 3;
const CORNER = 4;
/** One block's own movement. With the longest wait for its turn, everything is at rest after `ALL`. */
const MOVES = 520;
const WAITS = 240;
/** What isn't needed any more leaves first, and what is new comes after it. */
const LEAVES = 160;
const ALL = MOVES + WAITS + LEAVES;
/** Each block has two views, and the hidden one is laid out for the next picture. By now it is ready to take over. */
const READY = 40;
const PAINTS = 280;

type Paint = [number, number, number, number];
type Shape = { x: number; y: number; w: number; h: number; o: number; paint: Paint };
/** Where a block goes. `gone` leaves from where it is, and `fresh` comes up where nothing of its own was. */
type Going = Shape & { late: number; gone?: true; fresh?: true };
type Layout = { w: number; h: number; cut?: PlacedMark['cut']; colour: string };
type Scene = { n: number; key: string; doing: Doing; to: Going[]; /** The payments of each block. They stay its own while it is a voice. */ own: string[][]; /** Where each mark sits. */ seats: number[]; layers: [Layout[], Layout[]] };

const paintOf = (hex: string, alpha = 1): Paint => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).concat(alpha) as Paint;
const css = ([r, g, b, a]: Paint) => { 'worklet'; return `rgba(${Math.round(r)},${Math.round(g)},${Math.round(b)},${Math.round(a * 1000) / 1000})`; };
/** One colour, a lighter shade of it, and white. What is only held against the rest is half as strong. */
function toneOf(tone: Tone, colour: string, soft?: boolean): Paint {
  const [r, g, b] = paintOf(colour);
  if (tone === 'rest') return [255, 255, 255, soft ? 0.48 : 0.82];
  return [r, g, b, (tone === 'near' ? 0.55 : 1) * (soft ? 0.55 : 1)];
}

const NOWHERE: Shape = { x: 0, y: HEIGHT / 2, w: TICK, h: TICK, o: 0, paint: [0, 0, 0, 0] };
const NONE: Layout = { w: TICK, h: VOICE, colour: 'transparent' };
const EMPTY: Scene = { n: 0, key: '', doing: 'none', to: Array.from({ length: MOST }, () => ({ ...NOWHERE, late: 0, gone: true })), own: Array.from({ length: MOST }, () => []), seats: [], layers: [Array(MOST).fill(NONE), Array(MOST).fill(NONE)] };

/** The next scene, from the one on show. */
function nextOf(was: Scene, key: string, doing: Doing, placed: Placed | undefined, width: number, colour: string): Scene {
  const n = was.n + 1;
  const layers: Scene['layers'] = [was.layers[0], was.layers[1]];
  if (doing !== 'show' || !placed) {
    const gone = doing === 'none' || doing === 'show';
    const paint = paintOf(colour);
    layers[n % 2] = was.to.map(() => ({ ...NONE, colour }));
    const to = was.to.map((_, i): Going => (gone ? { ...NOWHERE, late: 0, gone: true } : { x: (i * (width - TICK)) / (MOST - 1), y: HEIGHT / 2 - TICK, w: TICK, h: TICK * 2, o: 1, paint, late: Math.abs(i - MOST / 2) * 4 }));
    return { n, key, doing, to, own: gone ? EMPTY.own : was.own, seats: [], layers };
  }
  const { marks } = placed;
  const seats = seat(marks, was.own);
  const of = new Map(seats.map((slot, i) => [slot, i]));
  const step = Math.min(16, WAITS / marks.length);
  const own = was.own.map((_, slot) => { const i = of.get(slot); return i === undefined ? [] : marks[i].ids; });
  const to = was.to.map((_, slot): Going => {
    const i = of.get(slot);
    if (i === undefined) return { ...NOWHERE, late: 0, gone: true };
    const { x, y, w, h, tone, soft, ids } = marks[i];
    // Out of the voice every block becomes a payment. After that one belongs to its payments, and others only take its place.
    const fresh = was.doing === 'show' && !was.own[slot].some((id) => ids.includes(id));
    return { x, y, w, h, o: 1, paint: toneOf(tone, colour, soft), late: i * step, ...(fresh && { fresh }) };
  });
  layers[n % 2] = to.map((g, slot) => { const i = of.get(slot); return i === undefined ? was.layers[was.n % 2][slot] : { w: g.w, h: g.h, colour: css(g.paint), ...(marks[i].cut && { cut: marks[i].cut }) }; });
  return { n, key, doing, to, own, seats, layers };
}

const ease = Easing.bezierFn(0.32, 0.72, 0, 1);
const mix = (a: number, b: number, p: number) => { 'worklet'; return a + (b - a) * p; };

/** Where one block is, `t` ms into a change. */
function shapeAt(from: Shape, to: Going, t: number, live: number, level: number): Shape {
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
  const h = mix(mix(from.h, to.h, p), TICK + level * (VOICE - TICK), live);
  const middle = mix(from.y + from.h / 2, to.y + to.h / 2, p);
  const y = mix(from.y, to.y, p);
  return { x: mix(from.x, to.x, p), y: live ? mix(y, middle - h / 2, live) : y, w: mix(from.w, to.w, p), h, o: mix(from.o, to.o, q), paint };
}

/** What the sample voice looks like at a moment in time. A real one comes from the microphone. */
const sampleAt = (i: number, t: number) => { 'worklet'; return 0.09 + 0.88 * Math.min(1, t * 3) * Math.abs(Math.sin(i * 1.7 + t * 5.2) * Math.cos(i * 0.6 - t * 2.1)); };
/** One soft wave from left to right, and then a breath. */
const waveAt = (i: number, t: number) => { 'worklet'; return 0.14 + 0.34 * Math.max(0, 1 - Math.abs(i - ((t * 46) % (MOST + 16))) / 6); };

type Clock = { t: SharedValue<number>; from: SharedValue<Shape[]>; to: SharedValue<Going[]>; turn: SharedValue<number>; live: SharedValue<number>; levels: SharedValue<number[]>; picked: SharedValue<number>; dim: SharedValue<number> };

/** One of the two views of a block. It is laid out at the size the block comes to rest at, so its corners are true there. */
function Layer({ i, side, layout: { w, h, cut, colour }, clock: { t, from, to, turn, live, levels, picked, dim } }: { i: number; side: 0 | 1; layout: Layout; clock: Clock }) {
  const corner = Math.min(CORNER, w / 2, h / 2);
  const style = useAnimatedStyle(() => {
    const going = to.value[i];
    const swapped = going.gone ? false : t.value >= (going.fresh ? LEAVES : READY);
    if ((swapped ? turn.value % 2 : (turn.value + 1) % 2) !== side) return { opacity: 0 };
    const s = shapeAt(from.value[i], going, t.value, live.value, levels.value[i]);
    const [sx, sy] = [s.w / w, s.h / h];
    // While it is stretched, the radius shrinks with it, so a corner is never drawn longer than it is.
    const round = corner / Math.max(1, sx, sy);
    return {
      opacity: s.o * (picked.value < 0 || picked.value === i ? 1 : 1 - 0.55 * dim.value),
      borderRadius: round,
      transform: [{ translateX: s.x }, { translateY: s.y }, { scaleX: sx }, { scaleY: sy }],
      ...(!cut && { backgroundColor: css(s.paint) }),
    };
  }, [w, h, cut, corner, side, i]);
  const piece = { backgroundColor: colour, borderRadius: CORNER / 2 };
  return (
    <Animated.View style={[{ position: 'absolute', left: 0, top: 0, width: w, height: h, transformOrigin: [0, 0, 0], overflow: 'hidden' }, cut && { flexDirection: cut === 'up' ? 'column' : 'row-reverse', gap: 4 }, style]}>
      {cut ? <><View style={[piece, cut === 'up' ? { height: 12 } : { width: 12 }]} /><View style={[piece, { flex: 1 }]} /></> : null}
    </Animated.View>
  );
}

/**
 * The same blocks from the first word to the last answer. They are the voice while someone speaks, a wave while it thinks,
 * and then the payments of any placed picture. One clock moves them all on the UI thread, by transforms, opacity and colour,
 * and a new picture starts from wherever they are.
 */
export function Marks({ at, doing, placed, width, colour, levels, picked, still, onPick, onRest }: {
  /** Names the picture, so the blocks only move when it changes. */
  at: string; doing: Doing; placed?: Placed; width: number; colour: string;
  /** From the microphone, the newest last. */
  levels?: SharedValue<number[]>;
  /** The mark they tapped. */
  picked?: number;
  still: boolean; onPick?: (mark: number | undefined) => void;
  /** Everything has come to rest. */
  onRest?: (at: string) => void;
}) {
  const [scene, setScene] = useState(EMPTY);
  const key = doing === 'show' ? `${at} ${width} ${colour}` : `${doing === 'none' ? 'none' : 'line'} ${width} ${colour}`;
  if (scene.key !== key || scene.doing !== doing) setScene(scene.key === key ? { ...scene, doing } : nextOf(scene, key, doing, placed, width, colour));

  const clock: Clock = {
    t: useSharedValue(ALL), from: useSharedValue<Shape[]>(EMPTY.to), to: useSharedValue(EMPTY.to), turn: useSharedValue(0),
    live: useSharedValue(0), levels: useSharedValue<number[]>(Array(MOST).fill(0)), picked: useSharedValue(-1), dim: useSharedValue(0),
  };
  const { t, from, to, turn, live } = clock;
  const { n } = scene;
  useEffect(() => {
    if (!n) return;
    const rested = () => onRest?.(at);
    scheduleOnUI((next: Going[], turned: number, still: boolean) => {
      'worklet';
      from.value = next.map((_, i) => shapeAt(from.value[i], to.value[i], t.value, live.value, clock.levels.value[i]));
      to.value = next;
      turn.value = turned;
      // The next effect starts the voice again, after this has run.
      live.value = 0;
      t.value = 0;
      const done = (finished?: boolean) => { 'worklet'; if (finished) scheduleOnRN(rested); };
      // Without motion they change places at once, as soon as the other view is ready.
      t.value = still ? withDelay(LEAVES, withTiming(ALL, { duration: 1, reduceMotion: ReduceMotion.Never }, done), ReduceMotion.Never) : withTiming(ALL, { duration: ALL, easing: Easing.linear, reduceMotion: ReduceMotion.Never }, done);
    }, scene.to, n, still);
  }, [n]);

  const moves = (doing === 'voice' || doing === 'think') && !still;
  const began = useSharedValue(0);
  const frame = useFrameCallback(({ timeSinceFirstFrame, timeSincePreviousFrame }) => {
    if (!began.value) began.value = timeSinceFirstFrame || 1;
    const s = (timeSinceFirstFrame - began.value) / 1000;
    // The microphone reports in steps, so every level follows its own a little behind.
    const follow = Math.min(1, (timeSincePreviousFrame ?? 16) / 60);
    const heard = levels?.value;
    clock.levels.value = clock.levels.value.map((v, i) => v + ((doing === 'think' ? waveAt(i, s) : heard ? 0.06 + 0.94 * (heard[Math.round((i * (heard.length - 1)) / (MOST - 1))] ?? 0) : sampleAt(i, s)) - v) * follow);
  }, false);
  useEffect(() => {
    began.value = 0;
    frame.setActive(moves);
    // Through the same queue as a new picture, so that one can't stop it.
    scheduleOnUI((to: number) => { 'worklet'; live.value = withTiming(to, { duration: 360, reduceMotion: ReduceMotion.Never }); }, moves ? 1 : 0);
    return () => frame.setActive(false);
  }, [moves, doing, n]);

  const slot = picked === undefined ? -1 : scene.seats[picked] ?? -1;
  useEffect(() => {
    if (slot >= 0) clock.picked.value = slot;
    clock.dim.value = withTiming(slot >= 0 ? 1 : 0, { duration: 180 });
  }, [slot]);

  const words = useAnimatedStyle(() => ({ opacity: turn.value !== n ? 0 : interpolate(t.value, [360, 620], [0, 1], 'clamp') }), [n]);
  const shows = doing === 'show' && !!placed;
  const find = (x: number, y: number) => {
    let [best, near] = [-1, 24];
    placed?.marks.forEach((m, i) => {
      const away = Math.max(m.x - x, 0, x - m.x - m.w) + Math.max(m.y - y, 0, y - m.y - m.h) * 0.2;
      if (away < near) [best, near] = [i, away];
    });
    onPick?.(best < 0 ? undefined : best);
  };
  const tap = useTapGesture({ enabled: shows && !!onPick, onActivate: (e) => { 'worklet'; scheduleOnRN(find, e.x, e.y); } });
  return (
    <GestureDetector gesture={tap}>
      <View accessible={false} importantForAccessibility="no-hide-descendants" aria-hidden style={{ width, height: HEIGHT }}>
        {scene.to.map((_, i) => [0, 1].map((side) => <Layer key={`${i}${side}`} i={i} side={side as 0 | 1} layout={scene.layers[side][i]} clock={clock} />))}
        {shows ? (
          <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }, words]}>
            {placed.marks.map((m) => (m.written ? <T key={m.ids[0]} size="tiny" w="s" numberOfLines={1} style={{ position: 'absolute', top: m.y - 18, ...(m.x > width - 64 ? { right: width - m.x - m.w } : { left: m.x }) }}>{rupees(m.size)}</T> : null))}
            {placed.sides.map((s) => <T key={s.text} size="small" w={s.strong ? 's' : 'm'} color={s.strong ? c.ink : c.onSky} numberOfLines={1} style={{ position: 'absolute', left: 0, top: s.y - 10 }}>{s.text}</T>)}
          </Animated.View>
        ) : null}
      </View>
    </GestureDetector>
  );
}

/** The names under a picture. They come in as the blocks arrive, and `line` is how high they are. */
export function MarkNames({ placed, at, still }: { placed: Placed; at: string; still: boolean }) {
  const p = useSharedValue(still ? 1 : 0);
  useEffect(() => { p.value = 0; p.value = still ? 1 : withDelay(360, withTiming(1, { duration: 260 })); }, [at, still, p]);
  const style = useAnimatedStyle(() => ({ opacity: p.value }));
  return (
    <Animated.View key={at} pointerEvents="none" style={[{ position: 'absolute', top: TO_LABEL, left: 0, right: 0 }, style]}>
      {placed.labels.map((l) => <T key={l.key} size="small" w={l.strong ? 's' : 'm'} color={l.strong ? c.ink : c.onSky} numberOfLines={1} style={{ position: 'absolute', left: l.x, width: Math.ceil(l.room) + 2, textAlign: l.mid ? 'center' : 'left' }}>{l.text}</T>)}
    </Animated.View>
  );
}
