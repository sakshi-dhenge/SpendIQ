import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useCopy } from '../i18n/useCopy.ts';
import { Moment } from '../moment/Moment.tsx';
import { useStore } from '../state/store.ts';
import { outside } from '../ui/tokens.ts';

const leave = () => (router.canGoBack() ? router.back() : router.replace('/'));

export default function MomentScreen() {
  const { categoryId = 'food', buying } = useLocalSearchParams<{ categoryId?: string; buying?: string }>();
  const inset = useSafeAreaInsets();
  const { copy } = useCopy();
  // A tap on the iPhone's Dynamic Island can start the app right here, before the saved ledger is back.
  const [loaded, setLoaded] = useState(useStore.persist.hasHydrated());
  useEffect(() => useStore.persist.onFinishHydration(() => setLoaded(true)), []);
  return (
    <View style={{ flex: 1 }}>
      <Animated.View entering={FadeIn.duration(160)} style={{ position: 'absolute', inset: 0, backgroundColor: outside.veil }}><Pressable accessibilityLabel={copy.close} onPress={leave} style={{ flex: 1 }} /></Animated.View>
      <View style={{ paddingTop: Math.max(inset.top, 8), paddingHorizontal: 8 }}>
        {loaded ? <Moment key={`${categoryId}${buying}`} categoryId={categoryId} start={buying === '1' ? 'buy' : undefined} onClose={leave} onAsk={() => router.replace('/ask')} /> : null}
      </View>
    </View>
  );
}
