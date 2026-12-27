import { router } from 'expo-router';
import type { ReactNode, Ref } from 'react';
import { ScrollView, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useCopy } from '../i18n/useCopy.ts';
import { Icon } from './Icon.tsx';
import { T, Tap } from './kit.tsx';
import { c } from './tokens.ts';

/** `tab` is one of the four main pages, which has the bar beneath it. Every other page opens over them and goes to the bottom edge. */
export function Screen({ title, back, right, children, tab, bg = c.page, pinned, onScrollY, scroll }: { title?: string; back?: boolean; right?: ReactNode; children: ReactNode; tab?: boolean; bg?: string; pinned?: ReactNode; onScrollY?: (y: number) => void; scroll?: Ref<ScrollViewInstance> }) {
  const inset = useSafeAreaInsets();
  const { copy } = useCopy();
  return (
    <View style={{ flex: 1, backgroundColor: bg, paddingTop: inset.top }}>
      <ScrollView ref={scroll} onScroll={onScrollY && ((e) => onScrollY(e.nativeEvent.contentOffset.y))} scrollEventThrottle={32} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: Math.max(12 - inset.top, 0), paddingHorizontal: 24, paddingBottom: 28 + (tab || pinned ? 0 : inset.bottom), gap: 12, flexGrow: 1 }}>
        {title ? (
          <View style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', marginTop: back ? 0 : 12 }}>
            {back ? (
              <Tap accessibilityLabel={copy.back} onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} style={{ width: 44, height: 44, marginLeft: -12, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name="back" />
              </Tap>
            ) : null}
            <T size={back ? 'h1' : 'title'} w="s" accessibilityRole="header" style={{ flex: 1 }}>{title}</T>
            {right}
          </View>
        ) : null}
        {children}
      </ScrollView>
      {pinned}
    </View>
  );
}
