import { View } from 'react-native';
import type { Pill as PillData } from '../../guard/types.ts';
import { Pill } from '../../moment/Pill.tsx';
import { T, Tap } from '../../ui/kit.tsx';
import { PAD, radius } from '../../ui/tokens.ts';
import { SwiggyLogo } from '../SwiggyLogo.tsx';
import { useSwiggy, payBar, Plate } from '../Swiggy.tsx';

/** The top of a food app with the month's money beside the camera, so the first screen shows what the app does. A tap opens that app to try it. */
export function Peek({ data, line, order, says, onPress }: { data: PillData; line: string; order: string; /** Read out in place of the drawing. */ says: string; onPress: () => void }) {
  const swiggy = useSwiggy();
  return (
    <Tap accessibilityLabel={says} onPress={onPress} style={{ minHeight: 156, paddingBottom: 12, borderRadius: radius.card, backgroundColor: swiggy.warm, overflow: 'hidden' }}>
      <View style={{ position: 'absolute', right: -12, top: 36 }}><Plate dish="biryani" size={124} /></View>
      <View style={{ alignItems: 'center', paddingTop: 2 }}><Pill data={data} hold onPress={onPress} /></View>
      <View style={{ paddingHorizontal: PAD, paddingTop: 2, width: '68%', gap: 2 }}>
        <SwiggyLogo height={24} />
        <T size="small" color={swiggy.sub}>{line}</T>
        <View style={{ alignSelf: 'flex-start', marginTop: 8, minHeight: 32, borderRadius: radius.mark, backgroundColor: payBar, justifyContent: 'center', paddingHorizontal: 12 }}><T size="small" w="s" color="#fff">{order}</T></View>
      </View>
    </Tap>
  );
}
