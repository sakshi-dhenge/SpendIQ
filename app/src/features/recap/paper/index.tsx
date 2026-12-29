import { useFonts } from 'expo-font';
import { View } from 'react-native';
import { aloud, told } from '../../../i18n/recap/plain.ts';
import { T } from '../../../ui/kit.tsx';
import type { Look, PageProps } from '../look.ts';
import { FONTS, INK, PAPER, TRACK } from './style.ts';

/** Stands in for a page until it is drawn. */
function Soon({ page, recap, top, bottom }: Pick<PageProps, 'page' | 'recap' | 'top' | 'bottom'>) {
  const [ink, ground] = [INK, PAPER];
  const { title, lines } = told(page, recap);
  return (
    <View style={{ flex: 1, backgroundColor: ground, paddingHorizontal: 24, paddingTop: top + 24, paddingBottom: bottom + 24, gap: 12 }}>
      <T size="title" w="s" color={ink} accessibilityRole="header">{title}</T>
      {lines.map((x) => <T key={x} size="big" color={ink}>{x}</T>)}
    </View>
  );
}

const LATIN = { [FONTS.head]: require('../../../../assets/recap/paper/PaperHead.ttf'), [FONTS.text]: require('../../../../assets/recap/paper/PaperText.ttf'), [FONTS.italic]: require('../../../../assets/recap/paper/PaperTextItalic.ttf'), [FONTS.mast]: require('../../../../assets/recap/paper/PaperMast.ttf') };
const NATIVE = { [FONTS.headDeva]: require('../../../../assets/recap/paper/PaperHeadDeva.ttf'), [FONTS.textDeva]: require('../../../../assets/recap/paper/PaperTextDeva.ttf') };

/** The month as a newspaper: grey paper, black and red, and pictures in dots. */
export const paper: Look = {
  id: 'paper',
  drawn: true,
  colours: { page: PAPER, ink: INK, track: TRACK },
  font: FONTS.button,
  useReady() {
    // Names typed in Devanagari turn up in English too, so both are loaded.
    const [ready, failed] = useFonts({ ...LATIN, ...NATIVE });
    return ready || !!failed;
  },
  pages: { headline: Soon, danger: Soon, loyal: Soon, leak: Soon, veto: Soon, goal: Soon, badge: Soon },
  say: { headline: aloud, danger: aloud, loyal: aloud, leak: aloud, veto: aloud, goal: aloud, badge: aloud },
};
