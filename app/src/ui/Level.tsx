import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { useReducedMotion } from './kit.tsx';
import { c } from './tokens.ts';

/** How full something is. It fills as the page opens, and moves when the amount behind it does. */
export function Level({ fraction, width, height = 4, color = c.ink, delay = 260 }: { fraction: number; width: number; height?: number; color?: string; delay?: number }) {
  const still = useReducedMotion();
  const to = Math.max(0, Math.min(1, fraction));
  const at = useSharedValue(still ? to : 0);
  useEffect(() => { at.value = still ? to : withDelay(delay, withTiming(to, { duration: 700, easing: Easing.out(Easing.cubic) })); }, [to, still, delay, at]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: width * (at.value - 1) }] }), [width]);
  const shape = { width, height, borderRadius: height / 2 };
  return <View style={[shape, { backgroundColor: c.track, overflow: 'hidden' }]}><Animated.View style={[shape, { backgroundColor: color }, style]} /></View>;
}
