import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useEffect } from 'react';
import { Platform } from 'react-native';
import { ReadError } from '../moment/ReadError.tsx';
import { useSaved } from '../moment/saved.ts';
import { startGuardSync } from '../guard/sync.ts';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useAppFonts } from '../ui/fonts';
import { JustDid } from '../features/JustDid.tsx';
import { NudgeBanner } from '../features/NudgeBanner.tsx';
import { Stage } from '../features/Stage';
import { useNudgeTaps } from '../nudges';
import { worldTag } from '../core/langs.ts';
import { useAbout } from '../state/about.ts';
import { useChats } from '../state/chats.ts';
import { useLateWords } from '../state/language.ts';
import { useMail } from '../state/mail.ts';
import { useStore } from '../state/store.ts';
import { c, wear } from '../ui/tokens.ts';
import { useLook } from '../ui/useLook.ts';

/** Puts Home beneath whatever a link opens, so the budget card never sits over an empty page and closing it leads somewhere. */
export const unstable_settings = { anchor: '(tabs)' };

// The first thing they see after the icon is a finished page, never an empty one.
void SplashScreen.preventAutoHideAsync();
SplashScreen.setOptions({ duration: 220, fade: true });

const stores = [useStore.persist, useAbout.persist, useMail.persist, useChats.persist];

let worn: string | undefined;

export default function Layout() {
  const look = useLook();
  // Before anything under it is drawn. The new key below then draws all of it again.
  if (worn !== look) { wear(look); worn = look; }
  const fonts = useAppFonts();
  const { status, retry } = useSaved(stores);
  const ready = fonts && status === 'ready';
  const late = useLateWords();
  useEffect(startGuardSync, []);
  useNudgeTaps(ready);
  // A screen reader on the web takes its voice from this.
  const lang = useStore((s) => s.profile.lang);
  useEffect(() => { if (Platform.OS === 'web') document.documentElement.lang = worldTag(lang); }, [lang]);
  const shown = ready || status === 'failed';
  useEffect(() => {
    if (!shown) return;
    const id = requestAnimationFrame(() => requestAnimationFrame(() => void SplashScreen.hideAsync()));
    return () => cancelAnimationFrame(id);
  }, [shown]);
  if (status === 'failed') return <ReadError retry={retry} />;
  if (!ready) return null;
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: c.page }}>
      <Stage key={`${look}${late}`}>
        <StatusBar style={look === 'dark' ? 'light' : 'dark'} />
        <Stack screenOptions={{ headerShown: false, animation: Platform.OS === 'android' ? 'ios_from_right' : 'default', contentStyle: { backgroundColor: c.page } }}>
          <Stack.Screen name="ask" options={{ presentation: 'transparentModal', animation: 'none', contentStyle: { backgroundColor: 'transparent' } }} />
          <Stack.Screen name="story" options={{ presentation: 'transparentModal', animation: 'none', contentStyle: { backgroundColor: 'transparent' } }} />
          {/* It moves up by itself, so a swipe from the edge would only close it by accident. */}
          <Stack.Screen name="recap" options={{ animation: 'fade', gestureEnabled: false }} />
          <Stack.Screen name="payment" options={{ presentation: 'transparentModal', animation: 'none', contentStyle: { backgroundColor: 'transparent' } }} />
          <Stack.Screen name="skip" options={{ presentation: 'transparentModal', animation: 'none', contentStyle: { backgroundColor: 'transparent' } }} />
          <Stack.Screen name="money" options={{ presentation: 'transparentModal', animation: 'none', contentStyle: { backgroundColor: 'transparent' } }} />
          <Stack.Screen name="language" options={{ presentation: 'transparentModal', animation: 'none', contentStyle: { backgroundColor: 'transparent' } }} />
          <Stack.Screen name="wallet" options={{ presentation: 'transparentModal', animation: 'none', contentStyle: { backgroundColor: 'transparent' } }} />
          <Stack.Screen name="mail" options={{ presentation: 'transparentModal', animation: 'none', contentStyle: { backgroundColor: 'transparent' } }} />
          <Stack.Screen name="how" options={{ presentation: 'transparentModal', animation: 'none', contentStyle: { backgroundColor: 'transparent' } }} />
          <Stack.Screen name="moment" options={{ presentation: 'transparentModal', animation: 'none', contentStyle: { backgroundColor: 'transparent' } }} />
        </Stack>
        <JustDid />
        <NudgeBanner />
      </Stage>
    </GestureHandlerRootView>
  );
}
