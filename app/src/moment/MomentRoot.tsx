import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useEffect } from 'react';
import { Linking, Pressable, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { everyApp } from '../core/apps.ts';
import { guard } from '../guard';
import { checkMessages } from '../guard/messages.ts';
import { startGuardSync } from '../guard/sync.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { useStore } from '../state/store.ts';
import { useVisits } from '../state/visits.ts';
import { useAppFonts } from '../ui/fonts';
import { outside } from '../ui/tokens.ts';
import { ReadError } from './ReadError.tsx';
import { useSaved } from './saved.ts';
import { Moment, type MomentStart } from './Moment.tsx';

const stores = [useStore.persist];
const close = () => void guard.closeMoment();
const leaveApp = () => void guard.leaveApp();
const ask = () => {
  void Linking.openURL('spendiq://ask');
  close();
};

function Card({ categoryId, start, shop }: { categoryId: string; start?: MomentStart; shop?: string }) {
  const inset = useSafeAreaInsets();
  const { copy } = useCopy();
  return (
    <View style={{ flex: 1 }}>
      <Pressable accessibilityLabel={copy.close} onPress={close} style={{ position: 'absolute', inset: 0, backgroundColor: outside.veil }} />
      <View style={{ paddingTop: Math.max(inset.top, 8), paddingHorizontal: 8 }}><Moment categoryId={categoryId} start={start} shop={shop ? { place: shop } : undefined} onClose={close} onAsk={ask} onLeaveApp={leaveApp} /></View>
    </View>
  );
}

/** Second React root, mounted by Android over the watched app when the budget at the top is tapped. */
export function MomentRoot({ pkg, categoryId = 'food', typing, skip }: { pkg?: string; categoryId?: string; typing?: boolean; /** They tapped "Skip it" on the banner. */ skip?: boolean }) {
  const fonts = useAppFonts();
  const { status, retry } = useSaved(stores);
  const ready = useStore((s) => s.ready);
  const apps = useVisits((v) => v.apps);
  const shop = everyApp(apps).find((a) => a.pkg === pkg)?.name;
  useEffect(startGuardSync, []);
  // After a restart nothing else has read the last bank messages yet, and this card is where a stale number hurts most.
  useEffect(() => void checkMessages().catch(() => console.warn('Bank messages could not be checked')), []);
  if (!fonts || status === 'loading') return null;
  if (status === 'failed' || !ready) return <ReadError retry={retry} close={close} />;
  // A shop outside our own list has its name only once the phone has said it, and a skip is kept under that name.
  if (pkg && !shop && !apps) return null;
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider><Card categoryId={categoryId} shop={shop} start={skip ? 'skip' : typing ? 'type' : undefined} /></SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
