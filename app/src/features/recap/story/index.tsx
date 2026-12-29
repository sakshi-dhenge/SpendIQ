import { AnekDevanagari_700Bold } from '@expo-google-fonts/anek-devanagari/700Bold';
import { useFonts } from 'expo-font';
import { View } from 'react-native';
import { aloud, told } from '../../../i18n/recap/plain.ts';
import { T } from '../../../ui/kit.tsx';
import type { Look, PageProps } from '../look.ts';
import { sceneOf } from './scenes.ts';
import { GROUND, HEADLINE } from './style.ts';

/** Stands in for a page until it is drawn. */
function Soon({ page, recap, top, bottom }: Pick<PageProps, 'page' | 'recap' | 'top' | 'bottom'>) {
  const { ink, page: ground } = GROUND[sceneOf(page)];
  const { title, lines } = told(page, recap);
  return (
    <View style={{ flex: 1, backgroundColor: ground, paddingHorizontal: 24, paddingTop: top + 24, paddingBottom: bottom + 24, gap: 12 }}>
      <T size="title" w="s" color={ink} accessibilityRole="header">{title}</T>
      {lines.map((x) => <T key={x} size="big" color={ink}>{x}</T>)}
    </View>
  );
}

/** The month as scenes: one picture and one short line on a page. */
export const story: Look = {
  id: 'story',
  drawn: true,
  bleed: true,
  colours: GROUND.city,
  coloursOf: (page) => GROUND[sceneOf(page)],
  useReady() { const [loaded, error] = useFonts({ [HEADLINE]: AnekDevanagari_700Bold }); return loaded || !!error; },
  pages: { headline: Soon, danger: Soon, loyal: Soon, leak: Soon, veto: Soon, goal: Soon, badge: Soon },
  say: { headline: aloud, danger: aloud, loyal: aloud, leak: aloud, veto: aloud, goal: aloud, badge: aloud },
};
