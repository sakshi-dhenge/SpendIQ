import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useCopy } from '../i18n/useCopy.ts';
import { Moment } from '../moment/Moment.tsx';
import { useStore } from '../state/store.ts';

const leave = () => (router.canGoBack() ? router.back() : router.replace('/'));

export default function MomentScreen() {
  const { categoryId = 'food', buying } = useLocalSearchParams<{ categoryId?: string; buying?: string }>();
  const inset = useSafeAreaInsets();
  const { copy } = useCopy();
  // A tap on the iPhone's Dynamic Island can start the app right here, before the saved ledger is back.
  // Once it is, Home goes underneath, so the card never opens over an empty page.
  const [loaded, setLoaded] = useState(useStore.persist.hasHydrated());
  useEffect(() => useStore.persist.onFinishHydration(() => setLoaded(true)), []);
  const ready = useStore((s) => s.ready);
  const [alone] = useState(() => !router.canGoBack());
  const reopen = loaded && alone && ready;
  useEffect(() => {
    if (!reopen) return;
    router.replace('/');
    router.push({ pathname: '/moment', params: { categoryId, ...(buying ? { buying } : null) } });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reopen]);
  return (
    <View style={{ flex: 1 }}>
      <Pressable accessibilityLabel={copy.close} onPress={leave} style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(8,10,9,.5)' }} />
      <View style={{ paddingTop: Math.max(inset.top, 8), paddingHorizontal: 8 }}>
        {loaded && !reopen ? <Moment key={`${categoryId}${buying}`} categoryId={categoryId} buying={buying === '1'} onClose={leave} /> : null}
      </View>
    </View>
  );
}
