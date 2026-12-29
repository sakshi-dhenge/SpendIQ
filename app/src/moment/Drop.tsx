import { useEffect, type ReactNode } from 'react';
import type { ViewStyle } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { FadeOutUp, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { useReducedMotion } from '../ui/kit.tsx';

const SPRING = { damping: 24, stiffness: 230, mass: 0.9 };

/** Comes out of the camera over the open app and takes no room in it. A swipe up sends it back. */
export function Drop({ style, onAway, children }: { style: ViewStyle; onAway?: () => void; children: ReactNode }) {
  const still = useReducedMotion();
  const at = useSharedValue(still ? 1 : 0);
  const up = useSharedValue(0);
  useEffect(() => { at.value = still ? 1 : withSpring(1, SPRING); }, [still, at]);
  const swipe = usePanGesture({
    enabled: !!onAway, activeOffsetY: [-6, 6], failOffsetX: [-14, 14],
    onUpdate: (e) => { 'worklet'; up.value = Math.min(0, e.translationY); },
    onDeactivate: (e) => { 'worklet'; if (onAway && (e.translationY < -24 || e.velocityY < -500)) scheduleOnRN(onAway); else up.value = withSpring(0, SPRING); },
  });
  const comes = useAnimatedStyle(() => ({ opacity: Math.min(1, Math.max(0, at.value * 1.8)), transform: [{ translateY: up.value - 40 * (1 - at.value) }, { scale: 0.56 + 0.44 * at.value }] }));
  return (
    <GestureDetector gesture={swipe}>
      <Animated.View accessibilityLiveRegion="polite" exiting={still ? undefined : FadeOutUp.duration(180)} style={[{ transformOrigin: 'top' }, style, comes]}>{children}</Animated.View>
    </GestureDetector>
  );
}
