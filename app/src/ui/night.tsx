import { useEffect, type ReactNode } from 'react';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { Icon } from './Icon.tsx';
import { T, Tap } from './kit.tsx';
import { radius, tall } from './tokens.ts';
import { useTone } from './tone.ts';

/** A button beside the coach's words, on black or on the backdrop. */
export function NightButton({ label, onPress, kind = 'dark', icon, flex }: { label: string; onPress: () => void; kind?: 'dark' | 'light' | 'save'; icon?: 'mic'; flex?: number }) {
  const tone = useTone();
  const bg = kind === 'save' ? tone.saved : kind === 'light' ? tone.ink : tone.button;
  const fg = kind === 'save' ? tone.savedInk : kind === 'light' ? tone.onInk : tone.ink;
  return (
    <Tap onPress={onPress} style={{ flex, minHeight: tall.button, borderRadius: radius.full, backgroundColor: bg, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16, paddingVertical: 8 }}>
      {icon ? <Icon name={icon} size={20} color={fg} /> : null}
      <T w="s" color={fg} style={{ textAlign: 'center', flexShrink: 1 }}>{label}</T>
    </Tap>
  );
}

/** New words come up into place. Reanimated's own `entering` takes them out of the layout on the web, so their parent shrinks. */
export function Rise({ children, still, gap, wait = 0 }: { children: ReactNode; still: boolean; gap?: number; /** How long after the first of its kind, in ms. */ wait?: number }) {
  const p = useSharedValue(still ? 1 : 0);
  useEffect(() => {
    if (!still) p.value = withDelay(wait, withTiming(1, { duration: 320, easing: Easing.out(Easing.cubic) }));
  }, [still, p]);
  const style = useAnimatedStyle(() => ({ opacity: p.value, transform: [{ translateY: 7 * (1 - p.value) }] }));
  return <Animated.View style={[gap ? { marginTop: gap, gap } : null, style]}>{children}</Animated.View>;
}
