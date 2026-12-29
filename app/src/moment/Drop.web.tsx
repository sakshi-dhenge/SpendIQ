import { useEffect, useRef, type ReactNode } from 'react';
import type { ViewStyle } from 'react-native';
import Animated, { FadeOutUp, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useReducedMotion } from '../ui/kit.tsx';

const SPRING = { damping: 24, stiffness: 230, mass: 0.9 };

/** Web variant avoids pulling react-native-gesture-handler into the initial bundle while keeping the same spring and swipe-up dismissal. */
export function Drop({ style, onAway, children }: { style: ViewStyle; onAway?: () => void; children: ReactNode }) {
  const still = useReducedMotion();
  const at = useSharedValue(still ? 1 : 0);
  const up = useSharedValue(0);
  const drag = useRef<{ y: number; t: number } | null>(null);
  useEffect(() => { at.value = still ? 1 : withSpring(1, SPRING); }, [still, at]);
  const comes = useAnimatedStyle(() => ({ opacity: Math.min(1, Math.max(0, at.value * 1.8)), transform: [{ translateY: up.value - 40 * (1 - at.value) }, { scale: 0.56 + 0.44 * at.value }] }));
  const touch = onAway ? {
    onPointerDown: (e: { nativeEvent?: { pageY?: number }; pageY?: number }) => { drag.current = { y: e.nativeEvent?.pageY ?? e.pageY ?? 0, t: Date.now() }; },
    onPointerMove: (e: { nativeEvent?: { pageY?: number }; pageY?: number }) => {
      if (!drag.current) return;
      const dy = (e.nativeEvent?.pageY ?? e.pageY ?? drag.current.y) - drag.current.y;
      if (dy < -6) up.value = dy;
    },
    onPointerUp: (e: { nativeEvent?: { pageY?: number }; pageY?: number }) => {
      if (!drag.current) return;
      const dy = (e.nativeEvent?.pageY ?? e.pageY ?? drag.current.y) - drag.current.y;
      const dt = Math.max(1, Date.now() - drag.current.t);
      drag.current = null;
      if (dy < -24 || (dy / dt) * 1000 < -500) onAway();
      else up.value = withSpring(0, SPRING);
    },
    onPointerCancel: () => { drag.current = null; up.value = withSpring(0, SPRING); },
  } : undefined;
  return (
    <Animated.View {...(touch as object)} accessibilityLiveRegion="polite" exiting={still ? undefined : FadeOutUp.duration(180)} style={[{ transformOrigin: 'top' }, style, comes]}>{children}</Animated.View>
  );
}
