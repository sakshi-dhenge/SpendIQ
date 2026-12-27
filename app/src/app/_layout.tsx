import { useEffect, useState } from 'react';
import { startGuardSync } from '../guard/sync.ts';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useAppFonts } from '../ui/fonts.ts';
import { NudgeBanner } from '../features/NudgeBanner.tsx';
import { Stage } from '../features/Stage';
import { useNudgeTaps } from '../nudges';
import { useAbout } from '../state/about.ts';
import { useStore } from '../state/store.ts';
import { c } from '../ui/tokens.ts';

/** Puts Home beneath whatever a link opens, so the budget card never sits over an empty page and closing it leads somewhere. */
export const unstable_settings = { anchor: 'index' };

/** Nothing is drawn until what the phone has saved is read back, or someone who has set up would see the first run flash by. */
function useSaved() {
  const [read, setRead] = useState(useStore.persist.hasHydrated() && useAbout.persist.hasHydrated());
  useEffect(() => {
    const check = () => setRead(useStore.persist.hasHydrated() && useAbout.persist.hasHydrated());
    const stop = [useStore, useAbout].map((s) => s.persist.onFinishHydration(check));
    check();
    return () => stop.forEach((f) => f());
  }, []);
  return read;
}

export default function Layout() {
  const [fonts, saved] = [useAppFonts(), useSaved()];
  const ready = fonts && saved;
  useEffect(startGuardSync, []);
  useNudgeTaps(ready);
  if (!ready) return null;
  return (
    <Stage>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.page } }}>
        <Stack.Screen name="ask" options={{ presentation: 'transparentModal', animation: 'none', contentStyle: { backgroundColor: 'transparent' } }} />
        <Stack.Screen name="moment" options={{ presentation: 'transparentModal', animation: 'fade', contentStyle: { backgroundColor: 'transparent' } }} />
      </Stack>
      <NudgeBanner />
    </Stage>
  );
}
