import { useFonts } from 'expo-font';
import { View } from 'react-native';
import { aloud, told } from '../../../i18n/recap/plain.ts';
import { T } from '../../../ui/kit.tsx';
import type { Look, PageProps } from '../look.ts';
import { ground as grounds, HEAD, SMALL } from './style.ts';

/** Stands in for a page until it is drawn. */
function Soon({ page, recap, top, bottom }: Pick<PageProps, 'page' | 'recap' | 'top' | 'bottom'>) {
  const { ink, page: ground } = grounds[page.is];
  const { title, lines } = told(page, recap);
  return (
    <View style={{ flex: 1, backgroundColor: ground, paddingHorizontal: 24, paddingTop: top + 24, paddingBottom: bottom + 24, gap: 12 }}>
      <T size="title" w="s" color={ink} accessibilityRole="header">{title}</T>
      {lines.map((x) => <T key={x} size="big" color={ink}>{x}</T>)}
    </View>
  );
}

/** Every page is a magazine's cover: one thing, or one line of type, as large as the page. */
export const magazine: Look = {
  id: 'magazine',
  drawn: true,
  bleed: true,
  colours: grounds.headline,
  coloursOf: (page) => grounds[page.is],
  font: SMALL.s,
  useReady() { const [loaded, error] = useFonts({ [HEAD]: require('../../../../assets/recap/magazine/RozhaOne.ttf') }); return loaded || !!error; },
  pages: { headline: Soon, danger: Soon, loyal: Soon, leak: Soon, veto: Soon, goal: Soon, badge: Soon },
  say: { headline: aloud, danger: aloud, loyal: aloud, leak: aloud, veto: aloud, goal: aloud, badge: aloud },
};
