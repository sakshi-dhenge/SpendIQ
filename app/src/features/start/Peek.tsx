import { View } from 'react-native';
import type { Pill as PillData } from '../../guard/types.ts';
import { Pill } from '../../moment/Pill.tsx';
import { T, Tap } from '../../ui/kit.tsx';
import { PAD, radius } from '../../ui/tokens.ts';
import { khaana, MENU, Plate } from '../Khaana.tsx';

/** The top of a food app with the month's money beside the camera, so the first screen shows what the app does. A tap opens that app to try it. */
export function Peek({ data, line, order, says, onPress }: { data: PillData; line: string; order: string; /** Read out in place of the drawing. */ says: string; onPress: () => void }) {
  return (
    <Tap accessibilityLabel={says} onPress={onPress} style={{ height: 148, borderRadius: radius.card, backgroundColor: khaana.warm, overflow: 'hidden' }}>
      <View style={{ position: 'absolute', right: -26, top: 34 }}><Plate m={MENU[0]} size={148} /></View>
      <View style={{ alignItems: 'center', paddingTop: 2 }}><Pill data={data} hold onPress={onPress} /></View>
      <View style={{ paddingHorizontal: PAD, paddingTop: 2, width: '68%', gap: 2 }}>
        <T w="s" size="big" color={khaana.red}>Khaana</T>
        <T size="small" color={khaana.sub} numberOfLines={1}>{line}</T>
        <View style={{ alignSelf: 'flex-start', marginTop: 8, minHeight: 32, borderRadius: radius.mark, backgroundColor: khaana.red, justifyContent: 'center', paddingHorizontal: 12 }}><T size="small" w="s" color="#fff">{order}</T></View>
      </View>
    </Tap>
  );
}
