import { type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { interpolate, useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

/** How large the microphone in the bar is. The colour starts exactly behind it. */
const FROM = 54;

/** The page's colour opens out of the microphone, and its picture comes up behind it. `open` goes from 0 to 1, and back to close. */
export function Bloom({ open, x, y, width, height, colour, children }: { open: SharedValue<number>; x: number; y: number; width: number; height: number; colour: string; children: ReactNode }) {
  const reach = Math.hypot(Math.max(x, width - x), Math.max(y, height - y)) + 12;
  const disc = useAnimatedStyle(() => ({ transform: [{ scale: interpolate(open.value, [0, 0.8], [FROM / 2 / reach, 1], 'clamp') }] }), [reach]);
  const picture = useAnimatedStyle(() => ({ opacity: interpolate(open.value, [0.4, 0.95], [0, 1], 'clamp') }));
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]}>
      <Animated.View style={[{ position: 'absolute', left: x - reach, top: y - reach, width: reach * 2, height: reach * 2, borderRadius: reach, backgroundColor: colour }, disc]} />
      <Animated.View style={[StyleSheet.absoluteFill, picture]}>{children}</Animated.View>
    </View>
  );
}
