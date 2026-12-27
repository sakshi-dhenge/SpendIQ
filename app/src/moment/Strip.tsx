import { useEffect, useMemo } from 'react';
import { PixelRatio, View } from 'react-native';
import Animated, { cancelAnimation, Easing, FadeIn, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import { T } from '../ui/kit.tsx';
import { c, night } from '../ui/tokens.ts';
import { BARS, barShape, dayHeight, LABEL_H, QUIET, stripHeight, type BarShape, type StripMode } from './strip.ts';

const SPRING = { damping: 19, stiffness: 190, mass: 0.8 };
const MAX = 42;

/** What the sample voice looks like at a moment in time. A real one comes from the microphone. */
function sampleLevel(i: number, t: number) {
  'worklet';
  return 0.09 + 0.88 * Math.min(1, t * 3) * Math.abs(Math.sin(i * 1.7 + t * 5.2) * Math.cos(i * 0.6 - t * 2.1));
}

/** The voice settles, then one soft wave crosses the bars while the words are being understood. */
function thinkLevel(i: number, t: number) {
  'worklet';
  const at = (t * 46) % (BARS + 14);
  return 0.09 + 0.3 * Math.max(0, 1 - Math.abs(i - at) / 5) + 0.6 * Math.exp(-t * 8) * Math.abs(Math.sin(i * 1.7));
}

function Bar({ i, to, mode, clock, levels, still }: { i: number; to: BarShape; mode: StripMode['m']; clock: SharedValue<number>; levels?: SharedValue<number[]>; still: boolean }) {
  const style = useAnimatedStyle(() => {
    const go = (v: number) => (still ? v : withDelay(to.delay, withSpring(v, SPRING)));
    const colour = still ? to.colour : withDelay(to.colourDelay, withTiming(to.colour, { duration: 240 }));
    const round = { borderTopLeftRadius: go(to.left), borderBottomLeftRadius: go(to.left), borderTopRightRadius: go(to.right), borderBottomRightRadius: go(to.right) };
    if (mode !== 'voice' && mode !== 'think') return { left: go(to.x), top: go(to.y), width: go(to.w), height: go(to.h), backgroundColor: colour, ...round };
    const level = still ? 0.2 : mode === 'think' ? thinkLevel(i, clock.value) : levels ? 0.08 + 0.92 * (levels.value[i] ?? 0) : sampleLevel(i, clock.value);
    const h = Math.max(3, level * MAX);
    // The microphone reports in steps, so those are smoothed. The other two already change every frame, and a new animation each frame never gets anywhere.
    const ease = (v: number) => (!still && mode === 'voice' && levels ? withTiming(v, { duration: 110 }) : v);
    return { left: go(to.x), width: go(to.w), backgroundColor: colour, ...round, height: ease(h), top: ease(22 - h / 2) };
  }, [to, mode, levels, still]);
  return <Animated.View style={[{ position: 'absolute' }, style]} />;
}

/** A word under the bar where its part begins. The last one of a split sits at the right edge. */
export type Mark = { text: string; bar: number; end?: boolean };

/** The marks that fit. One that would run into the next is left out, because the next is the larger part. */
function placed(marks: Mark[], shapes: BarShape[], width: number) {
  const wide = (m: Mark) => m.text.length * 7 * PixelRatio.getFontScale();
  const at = marks.map((m) => ({ m, x: m.end ? width - wide(m) : shapes[m.bar].x }));
  return at.filter(({ m, x }, i) => !at[i + 1] || x + wide(m) <= at[i + 1].x).map(({ m, x }) => ({ ...m, x }));
}

/** The same drawing on a white card inside the app. */
const ON_WHITE: Record<string, string> = { [night.ink]: c.ink, [night.sub]: c.sub, [night.ring]: c.track, [QUIET]: '#b2bab6' };

/** The card's one drawing. It stays mounted from the first word to the last answer, so its bars move between meanings. */
export function Strip({ mode, width, levels, labels, marks, still, light }: { mode: StripMode; width: number; levels?: SharedValue<number[]>; labels?: string[]; marks?: Mark[]; still: boolean; light?: boolean }) {
  const words = light ? c.sub : night.sub;
  const clock = useSharedValue(0);
  const busy = mode.m === 'voice' || mode.m === 'think';
  useEffect(() => {
    if (!busy || still) return;
    clock.value = 0;
    clock.value = withRepeat(withTiming(600, { duration: 600_000, easing: Easing.linear }), -1);
    return () => cancelAnimation(clock);
  }, [busy, mode.m, clock, still]);
  const key = JSON.stringify(mode);
  // `key` stands for `mode`, which is a new object on every render.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const shapes = useMemo(() => Array.from({ length: BARS }, (_, i) => {
    const s = barShape(mode, i, width);
    return light ? { ...s, colour: ON_WHITE[s.colour] ?? s.colour } : s;
  }), [key, width, light]);
  return (
    <View accessible={false} importantForAccessibility="no-hide-descendants" style={{ height: stripHeight(mode) }}>
      {shapes.map((to, i) => <Bar key={i} i={i} to={to} mode={mode.m} clock={clock} levels={levels} still={still} />)}
      {mode.m === 'days' && labels ? (
        <Animated.View key={labels.length} entering={still ? undefined : FadeIn.delay(260).duration(260)} style={{ position: 'absolute', top: dayHeight(mode.slim) + 4, left: 0, right: 0, flexDirection: 'row', justifyContent: 'space-between' }}>
          {labels.map((x) => <T key={x} size="tiny" color={words} style={labels.length > 2 ? { flex: 1, textAlign: 'center' } : undefined}>{x}</T>)}
        </Animated.View>
      ) : null}
      {marks && (mode.m === 'split' || mode.m === 'hours') ? (
        <Animated.View key={key} entering={still ? undefined : FadeIn.delay(260).duration(260)} style={{ position: 'absolute', top: stripHeight(mode) - LABEL_H + 4, left: 0, right: 0 }}>
          {placed(marks, shapes, width).map((m) => <T key={m.text} size="tiny" color={words} numberOfLines={1} style={[{ position: 'absolute' }, m.end ? { right: 0 } : { left: m.x }]}>{m.text}</T>)}
        </Animated.View>
      ) : null}
    </View>
  );
}
