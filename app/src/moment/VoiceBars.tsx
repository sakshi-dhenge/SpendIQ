import { useEffect } from 'react';
import type { SharedValue } from 'react-native-reanimated';
import { View } from 'react-native';
import Animated, { cancelAnimation, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { night } from '../ui/tokens.ts';

function Voice({ i, active }: { i: number; active: boolean }) {
  const h = useSharedValue(0.15);
  useEffect(() => {
    if (!active) { h.value = 0.15; return; }
    const peak = 0.35 + 0.65 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.6));
    h.value = withDelay((i % 7) * 60, withRepeat(withSequence(withTiming(peak, { duration: 260 + (i % 5) * 50 }), withTiming(0.18, { duration: 300 })), -1, true));
    return () => cancelAnimation(h);
  }, [active, h, i]);
  const style = useAnimatedStyle(() => ({ transform: [{ scaleY: h.value }] }));
  return <Animated.View style={[{ width: 3, height: 40, borderRadius: 2, backgroundColor: night.ink }, style]} />;
}

/** One moment of the person's own voice. */
function Level({ i, levels }: { i: number; levels: SharedValue<number[]> }) {
  const style = useAnimatedStyle(() => ({ transform: [{ scaleY: withTiming(0.08 + 0.92 * (levels.value[i] ?? 0), { duration: 90 }) }] }));
  return <Animated.View style={[{ width: 3, height: 40, borderRadius: 2, backgroundColor: night.ink }, style]} />;
}

/** With `levels` it draws what the microphone really hears. Without, it plays along with the sample sentence. */
export const VoiceBars = ({ active, levels }: { active: boolean; levels?: SharedValue<number[]> }) => (
  <View accessible={false} style={{ height: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
    {Array.from({ length: 36 }, (_, i) => (active && levels ? <Level key={i} i={i} levels={levels} /> : <Voice key={i} i={i} active={active} />))}
  </View>
);
