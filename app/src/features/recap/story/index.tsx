import { AnekDevanagari_700Bold } from '@expo-google-fonts/anek-devanagari/700Bold';
import { useFonts } from 'expo-font';
import type { ReactNode } from 'react';
import { View } from 'react-native';
import type { Page, Recap } from '../../../brain/recap/index.ts';
import type { Lang } from '../../../core/types.ts';
import { storyCopy, storyWords, type Words } from '../../../i18n/recap/story.ts';
import { T, Tap } from '../../../ui/kit.tsx';
import { radius, RING, tall } from '../../../ui/tokens.ts';
import type { Look, PageProps } from '../look.ts';
import { Scene, type With } from './Scene.tsx';
import { sceneOf } from './scenes.ts';
import { COUNTED, EDGE_OF_BUTTON, GROUND, headline, HEADLINE, READING, SIDE } from './style.ts';

type PillProps = { label: string; onPress: () => void; ground: string; quiet?: boolean; wide?: boolean };
/** Pale for the likely answer, dark with an edge for the other. */
function Pill({ label, onPress, ground, quiet, wide }: PillProps) {
  const { ink } = GROUND.night;
  return (
    <Tap onPress={onPress} style={{ minHeight: tall.button, ...(wide && { flex: 1 }), borderRadius: radius.full, paddingHorizontal: wide ? 12 : 24, paddingVertical: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: quiet ? ground : ink, boxShadow: quiet ? `inset 0 0 0 ${RING}px ${EDGE_OF_BUTTON}` : undefined }}>
      <T size="big" w="s" color={quiet ? ink : ground} style={{ textAlign: 'center' }}>{label}</T>
    </Tap>
  );
}

type Told = Omit<PageProps, 'acts'> & { words: Words; shows?: With; foot?: ReactNode };
function Tale({ words, shows, foot, ...x }: Told) {
  const scene = sceneOf(x.page);
  const { ink } = GROUND[scene];
  const title = headline(words.title, x.width - 2 * SIDE, x.page.is === 'cover' ? 64 : 52);
  // Tall phones have sky to spare above the words.
  const air = Math.max(8, Math.min(36, (x.height - 740) * 0.32));
  return (
    <Scene {...x} scene={scene} shows={shows}>
      <View style={{ position: 'absolute', left: SIDE, right: SIDE, top: x.top + air, gap: 12 }}>
        <T size="hero" color={ink} accessibilityRole="header" accessibilityLabel={words.title} style={title.style}>{title.lines}</T>
        {words.counted ? <T w="s" color={ink} style={COUNTED}>{words.counted}</T> : null}
        {words.line ? <T size="big" w="m" color={ink} style={[READING, { maxWidth: 292 }]}>{words.line}</T> : null}
      </View>
      {foot ? <View style={{ position: 'absolute', left: SIDE, right: SIDE, bottom: x.bottom + 12, flexDirection: 'row', justifyContent: 'center', gap: 12 }}>{foot}</View> : null}
    </Scene>
  );
}

const Tells = (x: Omit<PageProps, 'acts'>) => <Tale {...x} words={storyWords(x.page, x.recap, x.lang)} />;
const Cover = (x: PageProps<'cover'>) => <Tale {...x} words={storyWords(x.page, x.recap, x.lang)} shows={{ star: x.recap.at.getMonth() === 11 }} />;
const Unbought = (x: PageProps<'unbought'>) => <Tale {...x} words={storyWords(x.page, x.recap, x.lang)} shows={{ sunglasses: x.page.largest.thing === 'sunglasses' }} />;

function Decide({ acts, ...x }: PageProps<'decide'>) {
  const { standing, steps, choices } = acts;
  const ground = GROUND[sceneOf(x.page)].page;
  const done = standing === 'kept' || standing === 'cancelled';
  const words = done ? storyCopy[x.lang].decided(x.page, standing) : steps ? { title: steps.title, line: steps.body } : storyWords(x.page, x.recap, x.lang);
  return <Tale {...x} words={words} foot={done ? null : choices.map((c, i) => <Pill key={c.label} wide quiet={i > 0} ground={ground} {...c} />)} />;
}

function Ahead({ acts, ...x }: PageProps<'ahead'>) {
  const ground = GROUND[sceneOf(x.page)].page;
  const { plan, ways } = acts;
  return (
    <Tale
      {...x} words={storyWords(x.page, x.recap, x.lang)}
      foot={plan || ways ? <>{plan ? <Pill wide ground={ground} {...plan} /> : null}{ways ? <Pill wide={!!plan} quiet ground={ground} {...ways} /> : null}</> : null}
    />
  );
}

const say = (page: Page, recap: Recap, lang: Lang): string => { const { title, counted, line } = storyWords(page, recap, lang); return [title, counted && `${counted}.`, line].filter(Boolean).join(' '); };

/** The month as scenes: one picture and one short line on a page. */
export const story: Look = {
  id: 'story',
  drawn: true,
  bleed: true,
  colours: GROUND.city,
  coloursOf: (page) => GROUND[sceneOf(page)],
  useReady() { const [loaded, error] = useFonts({ [HEADLINE]: AnekDevanagari_700Bold }); return loaded || !!error; },
  pages: { cover: Cover, story: Tells, habit: Tells, unbought: Unbought, decide: Decide, ahead: Ahead },
  say: { cover: say, story: say, habit: say, unbought: say, decide: say, ahead: say },
};
