import { router, type Href } from 'expo-router';
import { useEffect, useRef, type ReactNode } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { showMonth } from '../features/month.ts';
import type { ScreenCopy } from '../i18n/screens.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { Fade } from './Fade.tsx';
import { Icon, type IconName } from './Icon.tsx';
import { feedback, T, Tap, useReducedMotion } from './kit.tsx';
import { Solid, type SolidName } from './Solid.tsx';
import { c } from './tokens.ts';

/** How long one page takes to become the next. */
export const MOVE = 210;
/** The microphone sits in the middle, with two pages on each side. */
const HALF = 2;
const MIC = 54;

const TABS: { name: string; href: Href; label: keyof ScreenCopy['tabs']; icon: IconName; on: SolidName }[] = [
  { name: 'index', href: '/', label: 'home', icon: 'home', on: 'tab_home' },
  { name: 'calendar', href: '/calendar', label: 'calendar', icon: 'calendar', on: 'tab_calendar' },
  { name: 'goal', href: '/goal', label: 'goals', icon: 'target', on: 'tab_goal' },
  { name: 'more', href: '/more', label: 'more', icon: 'more', on: 'tab_more' },
];

/** The page's own picture settles into place when it is chosen. */
function Settle({ on, children }: { on: boolean; children: ReactNode }) {
  const still = useReducedMotion();
  const size = useSharedValue(1);
  const was = useRef(on);
  useEffect(() => {
    if (on && !was.current && !still) { size.value = 0.82; size.value = withSpring(1, { damping: 12, stiffness: 320, mass: 0.6 }); }
    was.current = on;
  }, [on, still, size]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: size.value }] }));
  return <Animated.View style={style}>{children}</Animated.View>;
}

/** The bar under the four main pages. There is one of it, so it never moves with a page. */
export function Nav({ at }: { at: string }) {
  const { copy } = useCopy();
  const inset = useSafeAreaInsets();
  const tab = (t: (typeof TABS)[number]) => {
    const on = t.name === at;
    return (
      <Tap key={t.name} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => { if (on) showMonth(0); else feedback('tick'); router.navigate(t.href); }} style={{ flex: 1, minHeight: 52, alignItems: 'center', justifyContent: 'center', gap: 4 }}>
        <Settle on={on}>{on ? <Solid name={t.on} size={24} color={c.ink} on={c.page} /> : <Icon name={t.icon} size={24} color={c.sub} />}</Settle>
        <T size="tiny" w={on ? 's' : 'm'} color={on ? c.ink : c.sub} numberOfLines={1} maxFontSizeMultiplier={1.1} >{copy.tabs[t.label]}</T>
      </Tap>
    );
  };
  return (
    <View accessibilityRole="tablist" style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: c.page, paddingTop: 8, paddingBottom: Math.max(inset.bottom, 12), paddingHorizontal: 8 }}>
      <Fade />
      {TABS.slice(0, HALF).map(tab)}
      <View style={{ flex: 1, alignItems: 'center' }}>
        <Tap accessibilityLabel={copy.askByVoice} onPress={() => router.push('/ask')} style={{ width: MIC, height: MIC, borderRadius: MIC / 2, backgroundColor: c.ink, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="mic" size={24} color={c.page} />
        </Tap>
      </View>
      {TABS.slice(HALF).map(tab)}
    </View>
  );
}
