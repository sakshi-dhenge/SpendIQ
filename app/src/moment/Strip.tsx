import { useEffect, useMemo } from 'react';
import { PixelRatio, View } from 'react-native';
import Animated, { cancelAnimation, Easing, FadeIn, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import { T } from '../ui/kit.tsx';
import { air } from '../ui/tokens.ts';
import { useTone } from '../ui/tone.ts';
import { BARS, barShape, LABEL_H, stripHeight, TIME_H, type BarShape, type StripMode } from './strip.ts';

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

function Bar({ i, to, colour, mode, clock, levels, still }: { i: number; to: BarShape; colour: string; mode: StripMode['m']; clock: SharedValue<number>; levels?: SharedValue<number[]>; still: boolean }) {
  const speaks = mode === 'voice' || mode === 'think';
  // While someone speaks the bars keep one height and only stretch, because a changing height lays the page out again on every frame.
  const shape = useAnimatedStyle(() => {
    const go = (v: number) => (still ? v : withDelay(to.delay, withSpring(v, SPRING)));
    const tall = (v: number) => (still ? v : speaks ? withTiming(v, { duration: 110 }) : go(v));
    return {
      left: go(to.x), width: go(to.w), top: tall(speaks ? 22 - MAX / 2 : to.y), height: tall(speaks ? MAX : to.h),
      borderTopLeftRadius: go(to.left), borderBottomLeftRadius: go(to.left), borderTopRightRadius: go(to.right), borderBottomRightRadius: go(to.right),
    };
  }, [to, speaks, still]);
  const stretch = useAnimatedStyle(() => {
    if (!speaks) return { transform: [{ scaleY: still ? 1 : withDelay(to.delay, withSpring(1, SPRING)) }] };
    const level = still ? 0.2 : mode === 'think' ? thinkLevel(i, clock.value) : levels ? 0.08 + 0.92 * (levels.value[i] ?? 0) : sampleLevel(i, clock.value);
    // The microphone reports in steps, so those are smoothed. The other two already change every frame, and a new animation each frame never gets anywhere.
    return { transform: [{ scaleY: !still && mode === 'voice' && levels ? withTiming(level, { duration: 110 }) : level }] };
  }, [to, mode, speaks, levels, still]);
  const paint = useAnimatedStyle(() => ({ backgroundColor: still ? colour : withDelay(to.colourDelay, withTiming(colour, { duration: 240 })) }), [to, colour, still]);
  return <Animated.View style={[{ position: 'absolute' }, shape, stretch, paint]} />;
}

/** A word under the bar where its part begins. The last one of a split sits at the right edge. */
export type Mark = { text: string; bar: number; end?: boolean };

/** The marks that fit. One that would run into the next is left out, because the next is the larger part. */
function placed(marks: Mark[], shapes: BarShape[], width: number) {
  const wide = (m: Mark) => m.text.length * 7 * PixelRatio.getFontScale();
  const at = marks.map((m) => ({ m, x: m.end ? width - wide(m) : shapes[m.bar].x }));
  return at.filter(({ m, x }, i) => !at[i + 1] || x + wide(m) <= at[i + 1].x).map(({ m, x }) => ({ ...m, x }));
}

/** The card's one drawing. It stays mounted from the first word to the last answer, so its bars move between meanings. */
export function Strip({ mode, width, levels, labels, marks, still, light }: { mode: StripMode; width: number; levels?: SharedValue<number[]>; labels?: string[]; marks?: Mark[]; still: boolean; light?: boolean }) {
  const around = useTone();
  const tone = light ? air : around;
  const words = tone.sub;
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
  const shapes = useMemo(() => Array.from({ length: BARS }, (_, i) => barShape(mode, i, width)), [key, width]);
  return (
    <View accessible={false} importantForAccessibility="no-hide-descendants" style={{ height: stripHeight(mode) }}>
      {shapes.map((to, i) => <Bar key={i} i={i} to={to} colour={tone[to.colour]} mode={mode.m} clock={clock} levels={levels} still={still} />)}
      {mode.m === 'time' && labels ? (
        <Animated.View key={labels.length} entering={still ? undefined : FadeIn.delay(260).duration(260)} style={{ position: 'absolute', top: TIME_H + 5, left: 0, right: 0, flexDirection: 'row', justifyContent: 'space-between' }}>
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
