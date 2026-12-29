import { router, usePathname } from 'expo-router';
import type { ReactNode } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';
import { clock, clockDigits } from '../core/format.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { useNow, useStore } from '../state/store.ts';
import { T, Tap } from '../ui/kit.tsx';
import { useLook } from '../ui/useLook.ts';
import { useStageState } from './stageState.ts';
import { c, radius } from '../ui/tokens.ts';

const SCENES = [
  { at: '2026-12-26T08:10:00', id: 'morning' },
  { at: '2026-12-26T13:15:00', id: 'lunch' },
  { at: '2026-12-26T19:30:00', id: 'evening' },
  { at: '2026-12-26T23:04:00', id: 'night' },
  { at: '2026-12-27T08:10:00', id: 'next' },
] as const;

const INSETS = { top: 44, bottom: 14, left: 0, right: 0 };

/** On a wide browser the app sits in a phone, with controls to move through the day. */
export function Stage({ children }: { children: ReactNode }) {
  const { width, height } = useWindowDimensions();
  const s = useStore();
  const { lang, copy } = useCopy();
  const say = copy.stage;
  const t = useNow();
  const covered = useStageState((x) => x.covered);
  const shopping = usePathname() === '/shop';
  const dark = useLook() === 'dark';
  if (width < 860) return <>{children}</>;
  const scale = Math.min(1, (height - 32) / 868);
  return (
    <View style={{ flex: 1, backgroundColor: dark ? '#08090b' : '#e4e7e4', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Math.min(96, width * 0.07) }}>
      <View style={{ width: 300, gap: 28 }}>
        <View style={{ gap: 10 }}>
          <T w="s" style={{ fontSize: 40, lineHeight: 44, letterSpacing: -1.6 }}>SpendIQ</T>
          <T color={c.sub} style={{ fontSize: 17, lineHeight: 25 }}>{say.tagline}</T>
        </View>
        <Tap onPress={() => (shopping ? router.replace('/') : router.push('/shop'))} style={{ minHeight: 54, borderRadius: radius.full, backgroundColor: c.ink, alignItems: 'center', justifyContent: 'center' }}>
          <T w="s" color={c.page} style={{ fontSize: 16 }}>{shopping ? say.back : say.open}</T>
        </Tap>
        <View accessibilityRole="radiogroup" accessibilityLabel={say.label} style={{ gap: 2 }}>
          <T size="small" color={c.sub} style={{ marginBottom: 6 }}>{say.title}</T>
          {SCENES.map((x) => {
            const on = x.at === s.demoClock;
            return (
              <Tap key={x.at} accessibilityRole="radio" accessibilityState={{ selected: on }} onPress={() => s.setDemoClock(x.at)} style={{ minHeight: 52, borderRadius: 12, paddingHorizontal: 14, marginHorizontal: -14, backgroundColor: !on ? 'transparent' : dark ? c.track : '#fff', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <View><T w={on ? 's' : 'm'}>{say.scenes[x.id].title}</T><T size="small" color={c.sub}>{say.scenes[x.id].note}</T></View>
                <T size="small" color={c.sub}>{clock(new Date(x.at), lang)}</T>
              </Tap>
            );
          })}
        </View>
      </View>
      <View style={{ width: 414 * scale, height: 868 * scale }}>
        <View style={{ width: 414, height: 868, borderRadius: 58, backgroundColor: dark ? '#25272c' : '#101211', padding: 12, transformOrigin: '0 0', transform: [{ scale }], boxShadow: '0 40px 80px -30px rgba(17,20,19,.45)' }}>
          <View style={{ flex: 1, borderRadius: 46, overflow: 'hidden', backgroundColor: c.page }}>
            <SafeAreaInsetsContext.Provider value={INSETS}>{children}</SafeAreaInsetsContext.Provider>
            <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 44, opacity: covered ? 0 : 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 26 }}>
              <T w="s" style={{ fontSize: 14, opacity: shopping ? 0 : 1 }}>{clockDigits(t)}</T>
              <View style={{ width: 24, height: 12, borderRadius: 4, borderWidth: 1.5, borderColor: c.ink, padding: 1.5 }}><View style={{ width: '72%', height: '100%', borderRadius: 1.5, backgroundColor: c.ink }} /></View>
            </View>
            <View pointerEvents="none" style={{ position: 'absolute', top: 17, left: 188, width: 14, height: 14, borderRadius: 7, backgroundColor: '#0b0d0f', borderWidth: 3, borderColor: '#1b2025' }} />
          </View>
        </View>
      </View>
    </View>
  );
}
