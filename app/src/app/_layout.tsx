import { useEffect } from 'react';
import { startGuardSync } from '../guard/sync.ts';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useAppFonts } from '../ui/fonts.ts';
import { Stage } from '../features/Stage';
import { c } from '../ui/tokens.ts';

export default function Layout() {
  const ready = useAppFonts();
  useEffect(startGuardSync, []);
  if (!ready) return null;
  return (
    <Stage>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.page } }}>
        <Stack.Screen name="ask" options={{ presentation: 'transparentModal', animation: 'none', contentStyle: { backgroundColor: 'transparent' } }} />
        <Stack.Screen name="moment" options={{ presentation: 'transparentModal', animation: 'fade', contentStyle: { backgroundColor: 'transparent' } }} />
      </Stack>
    </Stage>
  );
}
