import { useEffect } from 'react';
import Animated, { useAnimatedStyle, useFrameCallback, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import { BARS } from '../../voice/useListen.ts';
import { radius } from '../../ui/tokens.ts';

const STICK = 3;
const REST = 0.12;

/** What the sample voice looks like at a moment in time. A real one comes from the microphone. */
const sampleAt = (i: number, t: number) => { 'worklet'; return 0.09 + 0.88 * Math.min(1, t * 3) * Math.abs(Math.sin(i * 1.7 + t * 5.2) * Math.cos(i * 0.6 - t * 2.1)); };
/** One soft wave from left to right, and then a breath. */
const waveAt = (i: number, t: number, n: number) => { 'worklet'; return REST + 0.7 * Math.max(0, 1 - Math.abs(i - ((t * n * 0.9) % (n * 1.5))) / (n * 0.16)); };

function Stick({ i, heights, tall, color }: { i: number; heights: SharedValue<number[]>; tall: number; color: string }) {
  const style = useAnimatedStyle(() => ({ transform: [{ scaleY: Math.max(STICK / tall, heights.value[i]) }] }), [tall]);
  return <Animated.View style={[{ width: STICK, height: tall, borderRadius: radius.full, backgroundColor: color }, style]} />;
}

/**
 * Fine sticks that are the voice while somebody speaks, and one calm wave while she works. They rest when nothing is going
 * on, so nothing keeps the screen drawing.
 */
export function Voice({ doing, levels, count = BARS, height, color, still }: { doing: 'voice' | 'think'; /** From the microphone, the newest last. */ levels?: SharedValue<number[]>; count?: number; height: number; color: string; still: boolean }) {
  const heights = useSharedValue<number[]>(Array(count).fill(REST));
  const began = useSharedValue(0);
  const frame = useFrameCallback(({ timeSinceFirstFrame, timeSincePreviousFrame }) => {
    if (!began.value) began.value = timeSinceFirstFrame || 1;
    const s = (timeSinceFirstFrame - began.value) / 1000;
    // The microphone reports in steps, so every stick follows its own a little behind.
    const follow = Math.min(1, (timeSincePreviousFrame ?? 16) / 60);
    const heard = levels?.value;
    heights.value = heights.value.map((v, i) => v + ((doing === 'think' ? waveAt(i, s, count) : heard ? 0.08 + 0.92 * (heard[Math.round((i * (heard.length - 1)) / (count - 1))] ?? 0) : sampleAt(i, s)) - v) * follow);
  }, false);
  useEffect(() => { began.value = 0; frame.setActive(!still); return () => frame.setActive(false); }, [doing, still]);
  const shown = useSharedValue(0);
  useEffect(() => { shown.value = withTiming(1, { duration: 160 }); }, [shown]);
  const style = useAnimatedStyle(() => ({ opacity: shown.value }));
  return (
    <Animated.View accessible={false} importantForAccessibility="no-hide-descendants" aria-hidden style={[{ height, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, style]}>
      {Array.from({ length: count }, (_, i) => <Stick key={i} i={i} heights={heights} tall={height} color={color} />)}
    </Animated.View>
  );
}
