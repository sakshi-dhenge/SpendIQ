import { View } from 'react-native';
import type { Pill as PillData } from '../../guard/types.ts';
import { Pill } from '../../moment/Pill.tsx';
import { T } from '../../ui/kit.tsx';
import { khaana, MENU, Plate } from '../Khaana.tsx';

/** The top of a food app with today's money beside the camera, so the first screen shows what the app does. */
export function Peek({ data, line, order, says }: { data: PillData; line: string; order: string; /** Read out in place of the drawing. */ says: string }) {
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={says} pointerEvents="none" style={{ height: 136, borderRadius: 24, backgroundColor: '#fff1e3', overflow: 'hidden' }}>
      <View style={{ position: 'absolute', right: -26, top: 34 }}><Plate m={MENU[0]} size={148} /></View>
      <View style={{ alignItems: 'center', paddingTop: 2 }}><Pill data={data} hold onPress={() => {}} /></View>
      <View style={{ paddingHorizontal: 18, paddingTop: 2, width: '68%', gap: 2 }}>
        <T w="s" size="big" color={khaana.red}>Khaana</T>
        <T size="small" color={khaana.sub} numberOfLines={1}>{line}</T>
        <View style={{ alignSelf: 'flex-start', marginTop: 6, minHeight: 30, borderRadius: 10, backgroundColor: khaana.red, justifyContent: 'center', paddingHorizontal: 14 }}><T w="s" color="#fff" style={{ fontSize: 13 }}>{order}</T></View>
      </View>
    </View>
  );
}
