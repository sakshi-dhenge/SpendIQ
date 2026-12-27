import { router, type Href } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { ScreenCopy } from '../i18n/screens.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { Icon, type IconName } from './Icon.tsx';
import { feedback, T, Tap, useReducedMotion } from './kit.tsx';
import { c } from './tokens.ts';

/** How long one page takes to become the next. The mark in the bar travels with it. */
export const MOVE = 260;
const MARK = 22;

const TABS: { name: string; href: Href; label: keyof ScreenCopy['tabs']; icon: IconName }[] = [
  { name: 'index', href: '/', label: 'home', icon: 'home' },
  { name: 'calendar', href: '/calendar', label: 'calendar', icon: 'calendar' },
  { name: 'goal', href: '/goal', label: 'goals', icon: 'target' },
  { name: 'more', href: '/more', label: 'more', icon: 'more' },
];

/** The bar under the four main pages. There is one of it, so it never moves with a page. */
export function Nav({ at }: { at: string }) {
  const { copy } = useCopy();
  const inset = useSafeAreaInsets();
  const still = useReducedMotion();
  const [width, setWidth] = useState(0);
  const index = TABS.findIndex((t) => t.name === at);
  const x = useSharedValue(-1);
  useEffect(() => {
    if (!width) return;
    const to = (width / TABS.length) * (index + 0.5) - MARK / 2;
    x.value = still || x.value < 0 ? to : withTiming(to, { duration: MOVE, easing: Easing.out(Easing.cubic) });
  }, [index, width, still, x]);
  const mark = useAnimatedStyle(() => ({ opacity: x.value < 0 ? 0 : 1, transform: [{ translateX: x.value }] }));
  return (
    <View accessibilityRole="tablist" style={{ backgroundColor: c.card, borderTopWidth: 1, borderColor: c.line, paddingTop: 8, paddingBottom: Math.max(inset.bottom, 14), paddingLeft: 8, paddingRight: 16, flexDirection: 'row', alignItems: 'center' }}>
      <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ flex: 1, flexDirection: 'row' }}>
        <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: -9, left: 0, width: MARK, height: 3, borderRadius: 2, backgroundColor: c.ink }, mark]} />
        {TABS.map((t) => {
          const on = t.name === at;
          return (
            <Tap key={t.name} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => { if (!on) feedback('tick'); router.navigate(t.href); }} style={{ flex: 1, minHeight: 52, alignItems: 'center', justifyContent: 'center', gap: 4 }}>
              <Icon name={t.icon} color={on ? c.ink : c.sub} />
              <T size="tiny" w={on ? 's' : 'm'} color={on ? c.ink : c.sub}>{copy.tabs[t.label]}</T>
            </Tap>
          );
        })}
      </View>
      <Tap accessibilityLabel={copy.askByVoice} onPress={() => router.push('/ask')} style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: c.ink, alignItems: 'center', justifyContent: 'center', marginLeft: 8 }}>
        <Icon name="mic" color="#fff" />
      </Tap>
    </View>
  );
}
