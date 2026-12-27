import { useEffect } from 'react';
import { startGuardSync } from '../guard/sync.ts';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useAppFonts } from '../ui/fonts.ts';
import { NudgeBanner } from '../features/NudgeBanner.tsx';
import { Stage } from '../features/Stage';
import { useNudgeTaps } from '../nudges';
import { c } from '../ui/tokens.ts';

/** Puts Home beneath whatever a link opens, so the budget card never sits over an empty page and closing it leads somewhere. */
export const unstable_settings = { anchor: 'index' };

export default function Layout() {
  const ready = useAppFonts();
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
