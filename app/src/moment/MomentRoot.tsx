import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { guard } from '../guard';
import { startGuardSync } from '../guard/sync.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { useStore } from '../state/store.ts';
import { useAppFonts } from '../ui/fonts.ts';
import { Moment } from './Moment.tsx';

const close = () => void guard.closeMoment();
const leaveApp = () => void guard.leaveApp();

function Card({ categoryId, buying }: { categoryId: string; buying: boolean }) {
  const inset = useSafeAreaInsets();
  const { copy } = useCopy();
  return (
    <View style={{ flex: 1 }}>
      <Pressable accessibilityLabel={copy.close} onPress={close} style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(8,10,9,.5)' }} />
      <View style={{ paddingTop: Math.max(inset.top, 8), paddingHorizontal: 8 }}><Moment categoryId={categoryId} buying={buying} onClose={close} onLeaveApp={leaveApp} /></View>
    </View>
  );
}

/** Second React root, mounted by Android over the watched app when the budget at the top is tapped. */
export function MomentRoot({ categoryId = 'food', buying = false }: { pkg?: string; categoryId?: string; buying?: boolean }) {
  const fonts = useAppFonts();
  const [loaded, setLoaded] = useState(useStore.persist.hasHydrated());
  useEffect(startGuardSync, []);
  useEffect(() => useStore.persist.onFinishHydration(() => setLoaded(true)), []);
  return fonts && loaded ? <SafeAreaProvider><Card categoryId={categoryId} buying={buying} /></SafeAreaProvider> : null;
}
