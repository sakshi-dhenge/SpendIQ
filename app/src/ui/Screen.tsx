import { router } from 'expo-router';
import { useCallback, useEffect, type ReactNode, type RefObject } from 'react';
import { View, type ScrollViewInstance } from 'react-native';
import Animated, { useAnimatedScrollHandler, useAnimatedStyle, useSharedValue, type SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { Sky } from '../features/Sky.tsx';
import { dayPassed, useSky } from '../features/sky.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { Icon } from './Icon.tsx';
import { T, Tap, useReducedMotion } from './kit.tsx';
import { RevealContext, usePageReveal } from './reveal.ts';
import { c } from './tokens.ts';

/** Cards keep this far from the edge of the screen, and words on the sky 8 more, so they start close to the words on a card. */
export const EDGE = 16;

/** The colour of the sky comes in behind the clock once the page moves under it, so nothing is read through the time. */
export function Clock({ scroll }: { scroll: SharedValue<number> }) {
  const { top } = useSafeAreaInsets();
  const sky = useSky();
  const style = useAnimatedStyle(() => ({ opacity: Math.max(0, Math.min(1, (scroll.value - 4) / 28)) }));
  const height = top + 18;
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 0, left: 0, right: 0, height }, style]}>
      <Svg width="100%" height={height}>
        <Defs><LinearGradient id={`clock-${sky.part}`} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={sky.top} stopOpacity="1" /><Stop offset={String(top / height)} stopColor={sky.top} stopOpacity="0.96" /><Stop offset="1" stopColor={sky.top} stopOpacity="0" /></LinearGradient></Defs>
        <Rect width="100%" height={height} fill={`url(#clock-${sky.part})`} />
      </Svg>
    </Animated.View>
  );
}

/** A page of cards on the sky. `tab` is one of the four main pages, which share one sky and have the bar beneath them. Every other page opens over them and goes to the bottom edge. */
export function Screen({ title, note, back, right, children, tab, pinned, scroll }: { title?: string; /** One line under the title. */ note?: ReactNode; back?: boolean; right?: ReactNode; children: ReactNode; tab?: boolean; pinned?: ReactNode; scroll?: RefObject<ScrollViewInstance | null> }) {
  const inset = useSafeAreaInsets();
  const { copy } = useCopy();
  const { part } = useSky();
  // The opening through the day belongs to Home. Any other page shows the hour it is.
  useEffect(() => { if (tab) dayPassed.value = 1; }, [tab]);
  const y = useSharedValue(0);
  const { ref, reveal, letGo } = usePageReveal(y, useReducedMotion());
  const onScroll = useAnimatedScrollHandler({ onScroll: (e) => { y.value = e.contentOffset.y; }, onBeginDrag: letGo });
  const hold = useCallback((view: ScrollViewInstance | null) => { ref(view as never); if (scroll) scroll.current = view; }, [ref, scroll]);
  return (
    <View style={{ flex: 1, backgroundColor: tab ? 'transparent' : c.page, overflow: 'hidden' }}>
      {tab ? null : <Sky part={part} />}
      <Animated.ScrollView ref={hold as never} onScroll={onScroll} scrollEventThrottle={16} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: Math.max(inset.top, 12), paddingHorizontal: EDGE, paddingBottom: 28 + (tab || pinned ? 0 : inset.bottom), gap: 12, flexGrow: 1 }}>
        {title ? (
          <View style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: back ? 0 : 14, paddingLeft: back ? 0 : 8, paddingRight: 8 }}>
            {back ? (
              <Tap accessibilityLabel={copy.back} onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} style={{ width: 44, height: 44, marginLeft: -4, marginRight: -8, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name="back" />
              </Tap>
            ) : null}
            <View style={{ flex: 1, gap: 2 }}>
              <T size={back ? 'h1' : 'title'} w="s" accessibilityRole="header">{title}</T>
              {note}
            </View>
            {right}
          </View>
        ) : null}
        <RevealContext.Provider value={reveal}>{children}</RevealContext.Provider>
      </Animated.ScrollView>
      <Clock scroll={y} />
      {pinned}
    </View>
  );
}
