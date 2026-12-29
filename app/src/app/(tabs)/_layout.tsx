import { router, Tabs } from 'expo-router';
import { useEffect } from 'react';
import { Easing, View } from 'react-native';
import { useStore } from '../../state/store.ts';
import { Backdrop } from '../../ui/Backdrop.tsx';
import { useReducedMotion } from '../../ui/kit.tsx';
import { MOVE, Nav } from '../../ui/Nav.tsx';
import { c } from '../../ui/tokens.ts';

/** The old page leaves quickly and the new one arrives from the side its tab is on, so two pages are never read at once. */
const page = {
  transitionSpec: { animation: 'timing', config: { duration: MOVE, easing: Easing.out(Easing.cubic) } },
  sceneStyleInterpolator: ({ current: { progress } }: { current: { progress: import('react-native').Animated.Value } }) => ({
    sceneStyle: {
      opacity: progress.interpolate({ inputRange: [-1, -0.5, 0, 0.5, 1], outputRange: [0, 0, 1, 0, 0] }),
      transform: [{ translateX: progress.interpolate({ inputRange: [-1, 0, 1], outputRange: [-12, 0, 12] }) }],
    },
  }),
} as const;

/** With less motion a page changes at once. It still has to fade, because the other pages are loaded and see-through, and would show through this one. */
const stillPage = { ...page, transitionSpec: { animation: 'timing', config: { duration: 0 } } } as const;

/** The four main pages. They stay loaded, and the backdrop and the bar stay still, so changing between them only moves what is different. */
export default function TabsLayout() {
  const still = useReducedMotion();
  const ready = useStore((s) => s.ready);
  useEffect(() => {
    if (!ready) return;
    // Built once Home has settled, so the first visit is as quick as the next.
    const id = setTimeout(() => (['/calendar', '/goal', '/more'] as const).forEach((x) => router.prefetch(x)), 2400);
    return () => clearTimeout(id);
  }, [ready]);
  return (
    <View style={{ flex: 1, backgroundColor: c.page, overflow: 'hidden' }}>
      <Backdrop />
      <Tabs tabBar={({ state }) => <Nav at={state.routes[state.index].name} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: 'transparent' }, ...(still ? stillPage : page) }}>
        <Tabs.Screen name="index" />
        <Tabs.Screen name="calendar" />
        <Tabs.Screen name="goal" />
        <Tabs.Screen name="more" />
      </Tabs>
    </View>
  );
}
