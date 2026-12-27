import { useEffect, type ReactNode } from 'react';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { Icon } from './Icon.tsx';
import { T, Tap } from './kit.tsx';
import { night, radius } from './tokens.ts';

/** A button on black, where the coach speaks. */
export function NightButton({ label, onPress, kind = 'dark', icon, flex }: { label: string; onPress: () => void; kind?: 'dark' | 'light' | 'save'; icon?: 'mic'; flex?: number }) {
  const bg = kind === 'save' ? night.saved : kind === 'light' ? night.ink : night.button;
  const fg = kind === 'save' ? night.savedInk : kind === 'light' ? '#111413' : night.ink;
  return (
    <Tap onPress={onPress} style={{ flex, minHeight: 50, borderRadius: radius.button, backgroundColor: bg, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 }}>
      {icon ? <Icon name={icon} size={18} color={fg} /> : null}
      <T w="s" color={fg} style={{ textAlign: 'center' }}>{label}</T>
    </Tap>
  );
}

/** New words come up into place. Reanimated's own `entering` takes them out of the layout on the web, so their parent shrinks. */
export function Rise({ children, still, gap }: { children: ReactNode; still: boolean; gap?: number }) {
  const p = useSharedValue(still ? 1 : 0);
  useEffect(() => {
    if (!still) p.value = withTiming(1, { duration: 320, easing: Easing.out(Easing.cubic) });
  }, [still, p]);
  const style = useAnimatedStyle(() => ({ opacity: p.value, transform: [{ translateY: 7 * (1 - p.value) }] }));
  return <Animated.View style={[gap ? { marginTop: gap, gap } : null, style]}>{children}</Animated.View>;
}
