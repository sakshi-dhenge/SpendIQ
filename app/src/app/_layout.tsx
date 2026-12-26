import { useGuard } from '../guard/useGuard.ts';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useAppFonts } from '../ui/fonts.ts';
import { Stage } from '../features/Stage';
import { c } from '../ui/tokens.ts';

export default function Layout() {
  const ready = useAppFonts();
  useGuard();
  if (!ready) return null;
  return (
    <Stage>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.page } }}>
        <Stack.Screen name="moment" options={{ presentation: 'transparentModal', animation: 'fade', contentStyle: { backgroundColor: 'transparent' } }} />
      </Stack>
    </Stage>
  );
}
