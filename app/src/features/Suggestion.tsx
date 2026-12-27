import { useEffect, type ReactNode } from 'react';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { Icon, type IconName } from '../ui/Icon.tsx';
import { T, Tap, useReducedMotion } from '../ui/kit.tsx';
import { c, radius } from '../ui/tokens.ts';

/** What the app suggests on a page, on the same card as everything else. */
export function Suggestion({ children }: { children: ReactNode }) {
  const still = useReducedMotion();
  const p = useSharedValue(still ? 1 : 0);
  useEffect(() => { if (!still) p.value = withDelay(120, withTiming(1, { duration: 420, easing: Easing.out(Easing.cubic) })); }, [still, p]);
  const rise = useAnimatedStyle(() => ({ opacity: p.value, transform: [{ translateY: 10 * (1 - p.value) }] }));
  return <Animated.View style={[{ borderRadius: radius.card, backgroundColor: c.panel, paddingTop: 18, paddingBottom: 12, paddingHorizontal: 12, gap: 14 }, rise]}>{children}</Animated.View>;
}

export function SkyButton({ label, icon, onPress }: { label: string; icon?: IconName; onPress: () => void }) {
  return (
    <Tap onPress={onPress} style={{ minHeight: 56, borderRadius: 19, backgroundColor: c.ink, flexDirection: 'row', gap: 9, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 }}>
      {icon ? <Icon name={icon} size={20} weight={1.8} color="#fff" /> : null}
      <T w="s" color="#fff" style={{ fontSize: 17, lineHeight: 22, letterSpacing: -0.15 }}>{label}</T>
    </Tap>
  );
}
