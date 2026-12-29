import { router } from 'expo-router';
import { useCallback, useId, type ReactNode, type RefObject } from 'react';
import { View, type ScrollViewInstance } from 'react-native';
import Animated, { useAnimatedScrollHandler, useAnimatedStyle, useSharedValue, type SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { useCopy } from '../i18n/useCopy.ts';
import { Backdrop } from './Backdrop.tsx';
import { Icon } from './Icon.tsx';
import { T, Tap, useReducedMotion } from './kit.tsx';
import { RevealContext, usePageReveal } from './reveal.ts';
import { c, EDGE, PAD, TEXT } from './tokens.ts';

/** The colour of the top of the page comes in behind the clock once the page moves under it, so nothing is read through the time. */
export function Clock({ scroll, room = 0 }: { scroll: SharedValue<number>; /** What else stands up there, under the clock. */ room?: number }) {
  const top = useSafeAreaInsets().top + room;
  const colour = c.sky[0];
  const style = useAnimatedStyle(() => ({ opacity: Math.max(0, Math.min(1, (scroll.value - 4) / 28)) }));
  const height = top + 18;
  // On the web a name is looked up in the whole document, and the one on a hidden page draws nothing.
  const id = `clock${useId().replace(/\W/g, '')}`;
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 0, left: 0, right: 0, height }, style]}>
      <Svg width="100%" height={height}>
        <Defs><LinearGradient id={id} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={colour} stopOpacity="1" /><Stop offset={String(top / height)} stopColor={colour} stopOpacity="0.96" /><Stop offset="1" stopColor={colour} stopOpacity="0" /></LinearGradient></Defs>
        <Rect width="100%" height={height} fill={`url(#${id})`} />
      </Svg>
    </Animated.View>
  );
}

/** Puts the drawn arrow, which is narrower than its 44, on the line where words start. */
const ARROW = TEXT - EDGE - 19;

/** The top of the four main pages: the name at one size, what turns it beside it, and one line under both. As tall without that line, so the first card never moves from page to page. */
export const TabTop = ({ title, note, right }: { title: string; note?: ReactNode; right?: ReactNode }) => (
  <View style={{ minHeight: 64, marginTop: 16, paddingHorizontal: PAD }}>
    <View style={{ flexDirection: 'row', gap: 12 }}>
      <T size="title" w="s" accessibilityRole="header" style={{ flex: 1 }}>{title}</T>
      {right}
    </View>
    {note}
  </View>
);

/** A page of cards. `tab` is one of the four main pages, which share one backdrop and have the bar beneath them. Every other page opens over them and goes to the bottom edge. */
export function Screen({ title, note, back, right, children, tab, pinned, scroll }: { title?: string; /** One line under the title. */ note?: ReactNode; back?: boolean; right?: ReactNode; children: ReactNode; tab?: boolean; pinned?: ReactNode; scroll?: RefObject<ScrollViewInstance | null> }) {
  const inset = useSafeAreaInsets();
  const { copy } = useCopy();
  const y = useSharedValue(0);
  const { ref, reveal, letGo } = usePageReveal(y, useReducedMotion());
  const onScroll = useAnimatedScrollHandler({ onScroll: (e) => { y.value = e.contentOffset.y; }, onBeginDrag: letGo });
  const hold = useCallback((view: ScrollViewInstance | null) => { ref(view as never); if (scroll) scroll.current = view; }, [ref, scroll]);
  return (
    <View style={{ flex: 1, backgroundColor: tab ? 'transparent' : c.page, overflow: 'hidden' }}>
      {tab ? null : <Backdrop />}
      <Animated.ScrollView ref={hold as never} onScroll={onScroll} scrollEventThrottle={16} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: Math.max(inset.top, 12), paddingHorizontal: EDGE, paddingBottom: 24 + (tab || pinned ? 0 : inset.bottom), gap: 12, flexGrow: 1 }}>
        {title && tab ? <TabTop title={title} note={note} right={right} /> : title ? (
          <View style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: back ? 0 : 12, marginTop: back ? 0 : 16, paddingLeft: back ? 0 : PAD, paddingRight: PAD }}>
            {back ? (
              <Tap accessibilityLabel={copy.back} onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} style={{ width: 44, height: 44, marginLeft: ARROW, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name="back" size={24} />
              </Tap>
            ) : null}
            <View style={{ flex: 1 }}>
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
