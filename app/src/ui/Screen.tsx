import { router, usePathname, type Href } from 'expo-router';
import type { ReactNode, Ref } from 'react';
import { ScrollView, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { ScreenCopy } from '../i18n/screens.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { Icon, type IconName } from './Icon.tsx';
import { T, Tap } from './kit.tsx';
import { c } from './tokens.ts';

export function Screen({ title, back, right, children, nav = true, bg = c.page, pinned, onScrollY, scroll }: { title?: string; back?: boolean; right?: ReactNode; children: ReactNode; nav?: boolean; bg?: string; pinned?: ReactNode; onScrollY?: (y: number) => void; scroll?: Ref<ScrollViewInstance> }) {
  const inset = useSafeAreaInsets();
  const { copy } = useCopy();
  return (
    <View style={{ flex: 1, backgroundColor: bg }}>
      <ScrollView ref={scroll} onScroll={onScrollY && ((e) => onScrollY(e.nativeEvent.contentOffset.y))} scrollEventThrottle={32} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: Math.max(inset.top, 12), paddingHorizontal: 16, paddingBottom: 28, gap: 12, flexGrow: 1 }}>
        {title ? (
          <View style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', paddingLeft: back ? 0 : 4 }}>
            {back ? (
              <Tap accessibilityLabel={copy.back} onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} style={{ width: 44, height: 44, marginLeft: -10, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name="back" />
              </Tap>
            ) : null}
            <T size="h1" w="s" accessibilityRole="header" style={{ flex: 1 }}>{title}</T>
            {right}
          </View>
        ) : null}
        {children}
      </ScrollView>
      {pinned}
      {nav ? <Nav /> : null}
    </View>
  );
}

const TABS: { href: Href; label: keyof ScreenCopy['tabs']; icon: IconName }[] = [
  { href: '/', label: 'home', icon: 'home' },
  { href: '/calendar', label: 'calendar', icon: 'calendar' },
  { href: '/goal', label: 'goals', icon: 'target' },
  { href: '/more', label: 'more', icon: 'more' },
];

function Nav() {
  const path = usePathname();
  const { copy } = useCopy();
  const inset = useSafeAreaInsets();
  const at = TABS.some((t) => t.href === path) ? path : path.startsWith('/category') || path === '/moment' ? '/' : '/more';
  return (
    <View accessibilityRole="tablist" style={{ backgroundColor: c.card, borderTopWidth: 1, borderColor: c.line, paddingTop: 8, paddingBottom: Math.max(inset.bottom, 14), paddingLeft: 8, paddingRight: 16, flexDirection: 'row', alignItems: 'center' }}>
      {TABS.map((t) => {
        const on = t.href === at;
        return (
          <Tap key={t.label} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => router.navigate(t.href)} style={{ flex: 1, minHeight: 52, alignItems: 'center', justifyContent: 'center', gap: 4 }}>
            <Icon name={t.icon} color={on ? c.ink : c.sub} />
            <T size="tiny" w={on ? 's' : 'm'} color={on ? c.ink : c.sub}>{copy.tabs[t.label]}</T>
          </Tap>
        );
      })}
      <Tap accessibilityLabel={copy.askByVoice} onPress={() => router.push('/ask')} style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: c.ink, alignItems: 'center', justifyContent: 'center', marginLeft: 8 }}>
        <Icon name="mic" color="#fff" />
      </Tap>
    </View>
  );
}
