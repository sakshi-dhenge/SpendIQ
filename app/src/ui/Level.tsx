import { useEffect, useState } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { useReducedMotion } from './kit.tsx';
import { c, radius } from './tokens.ts';

/** How full something is. It fills as the page opens, and moves when the amount behind it does. */
export function Level({ fraction, color = c.ink, delay = 260 }: { fraction: number; color?: string; delay?: number }) {
  const [width, setWidth] = useState(0);
  const still = useReducedMotion();
  const to = Math.max(0, Math.min(1, fraction));
  const at = useSharedValue(still ? to : 0);
  useEffect(() => { at.value = still ? to : withDelay(delay, withTiming(to, { duration: 700, easing: Easing.out(Easing.cubic) })); }, [to, still, delay, at]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: width * (at.value - 1) }] }), [width]);
  const shape = { height: 4, borderRadius: radius.full };
  return <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={[shape, { backgroundColor: c.track, overflow: 'hidden' }]}>{width ? <Animated.View style={[shape, { width, backgroundColor: color }, style]} /> : null}</View>;
}
