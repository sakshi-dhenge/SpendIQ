import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { interpolate, useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

/** Half of the microphone in the bar. The opening starts exactly behind it. */
const FROM = 27;

/**
 * A page opens out of the microphone. The circle grows over a picture that stands still, so the picture shrinks by as much
 * as the circle grows, and it rises into place meanwhile. `open` goes from 0 to 1, and back to close.
 */
export function Bloom({ open, x, y, width, height, children }: { open: SharedValue<number>; x: number; y: number; width: number; height: number; children: ReactNode }) {
  const reach = Math.hypot(Math.max(x, width - x), Math.max(y, height - y)) + 12;
  const size = (v: number) => {
    'worklet';
    return interpolate(v, [0, 0.9], [FROM / reach, 1], 'clamp');
  };
  const disc = useAnimatedStyle(() => ({ transform: [{ scale: size(open.value) }] }), [reach]);
  const inside = useAnimatedStyle(() => ({ transform: [{ scale: 1 / size(open.value) }] }), [reach]);
  // The bottom of the backdrop is the colour of the page. Lower down, its colour is behind the microphone from the start.
  const rise = useAnimatedStyle(() => ({ transform: [{ translateY: height * 0.42 * (1 - open.value) }] }), [height]);
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]}>
      <Animated.View style={[{ position: 'absolute', left: x - reach, top: y - reach, width: reach * 2, height: reach * 2, borderRadius: reach, overflow: 'hidden' }, disc]}>
        <Animated.View style={[{ position: 'absolute', left: reach - x, top: reach - y, width, height, transformOrigin: [x, y, 0] }, inside]}>
          <Animated.View style={[{ width, height }, rise]}>{children}</Animated.View>
        </Animated.View>
      </Animated.View>
    </View>
  );
}
