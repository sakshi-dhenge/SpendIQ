import type { ReactNode } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

/** Uncovers a drawing from left to right. Only two transforms change, so the drawing itself is never drawn again. */
export function Reveal({ at, width, height, children }: { at: SharedValue<number>; width: number; height: number; children: ReactNode }) {
  const pane = useAnimatedStyle(() => ({ transform: [{ translateX: width * (at.value - 1) }] }), [width]);
  const back = useAnimatedStyle(() => ({ transform: [{ translateX: width * (1 - at.value) }] }), [width]);
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width, height, overflow: 'hidden' }}>
      <Animated.View style={[{ width, height, overflow: 'hidden' }, pane]}><Animated.View style={[{ width, height }, back]}>{children}</Animated.View></Animated.View>
    </View>
  );
}
