import { AnekDevanagari_700Bold } from '@expo-google-fonts/anek-devanagari/700Bold';
import { useFonts } from 'expo-font';
import { useState, type ReactNode } from 'react';
import { Text, View } from 'react-native';
import type { Page, Recap } from '../../../brain/recap/index.ts';
import { stopOf } from '../../../core/langs.ts';
import type { Lang } from '../../../core/types.ts';
import { display, spokenRows } from '../../../i18n/recap/features.ts';
import { Evidence } from '../Evidence.tsx';
import { biggest, storyWords } from '../../../i18n/recap/story.ts';
import { T, Tap } from '../../../ui/kit.tsx';
import { radius, RING, tall } from '../../../ui/tokens.ts';
import type { Look, PageProps } from '../look.ts';
import { Scene, type With } from './Scene.tsx';
import { isBeach, placed, sceneOf } from './scenes.ts';
import { COUNTED, EDGE_OF_BUTTON, GAP, GOLD, GROUND, headline, HEADLINE, MEASURE, NAME, NEAR, READING, readingHeight, SIDE } from './style.ts';
import { Voyage } from './Voyage.tsx';

type PillProps = { label: string; onPress: () => void; quiet?: boolean; wide?: boolean };
/** Pale for the likely answer, dark with an edge for the other. */
function Pill({ label, onPress, quiet, wide }: PillProps) {
  const { ink, page } = GROUND.roof;
  return (
    <Tap onPress={onPress} style={{ minHeight: tall.button, ...(wide && { flexGrow: 1, flexShrink: 1 }), borderRadius: radius.full, paddingHorizontal: wide ? 12 : 24, paddingVertical: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: quiet ? page : ink, boxShadow: quiet ? `inset 0 0 0 ${RING}px ${EDGE_OF_BUTTON}` : undefined }}>
      <T size="big" w="s" color={quiet ? ink : page} style={{ textAlign: 'center' }}>{label}</T>
    </Tap>
  );
}

const LARGEST: Partial<Record<Page['is'], number>> = { feature: 76, headline: 88, badge: 64 };
type Told = Omit<PageProps, 'acts'> & { shows?: Omit<With, 'star'>; star?: boolean; foot?: ReactNode };
function Tale({ shows, star, foot, ...x }: Told) {
  const words = storyWords(x.page, x.recap, x.lang);
  const data = x.page.is === 'feature' ? display(x.page, x.recap.at, x.lang) : undefined;
  const scene = sceneOf(x.page, x.recap);
  const { ink } = GROUND[scene];
  // Tall phones have sky to spare above the words.
  const air = Math.max(4, Math.min(28, (x.height - 740) * 0.27));
  const { sky, drop } = placed(scene, x.width, x.height);
  const name = readingHeight(words.name, NAME) + NEAR;
  const below = (data?.running ? 80 : (data?.rows?.length ?? 0) * 32) + (words.counted ? GAP + readingHeight(words.counted, COUNTED) : 0) + GAP + readingHeight(words.line);
  const title = headline(words.title, { width: x.width - 2 * SIDE, height: sky + drop - x.top - air - name - below, largest: LARGEST[x.page.is] ?? 52 });
  const [end, setEnd] = useState(x.top + air + name + title.lines.split('\n').length * title.style.lineHeight! + below);
  return (
    <Scene {...x} scene={scene} shows={{ ...shows, ...(star && { star: end - 8 }) }} end={end}>
      <View onLayout={(e) => setEnd(e.nativeEvent.layout.y + e.nativeEvent.layout.height)} style={{ position: 'absolute', left: SIDE, right: SIDE, top: x.top + air }}>
        <T w="s" color={GOLD} style={NAME}>{words.name}</T>
        <Text maxFontSizeMultiplier={1.2} accessibilityRole="header" accessibilityLabel={words.title} style={[title.style, { color: ink, marginTop: NEAR + title.style.marginTop }]}>{title.lines}</Text>
        {data ? <Evidence data={data} ink={ink} height={72} label={(s, amount) => <T w={amount ? 's' : 'm'} color={ink} style={READING}>{s}</T>} /> : null}
        {words.counted ? <T w="s" color={ink} style={[COUNTED, { marginTop: GAP }]}>{words.counted}</T> : null}
        <T size="big" w="m" color={ink} style={[READING, { maxWidth: MEASURE, marginTop: words.counted ? NEAR : GAP }]}>{words.line}</T>
      </View>
      {foot ? <View style={{ position: 'absolute', left: SIDE, right: SIDE, bottom: x.bottom + 12, flexDirection: 'row', justifyContent: 'center', gap: 12 }}>{foot}</View> : null}
    </Scene>
  );
}

const Tells = (x: Omit<PageProps, 'acts'>) => <Tale {...x} />;
const Headline = ({ acts: _, ...x }: PageProps<'headline'>) => <Tale {...x} star={x.recap.at.getMonth() === 11} />;
const Loyal = ({ acts: _, ...x }: PageProps<'loyal'>) => <Tale {...x} shows={{ prize: 'bag' }} />;
const Veto = ({ acts: _, ...x }: PageProps<'veto'>) => <Tale {...x} shows={{ prize: biggest(x.page)?.thing === 'sunglasses' ? 'worn' : 'cup' }} />;
const Goal = ({ acts: _, ...x }: PageProps<'goal'>) => {
  const { was, now, goal } = x.page;
  return <Tale {...x} foot={<Voyage was={was} now={now} rider={isBeach(goal) ? 'boat' : 'train'} width={x.width - 2 * SIDE} here={x.here} still={x.still} />} />;
};
function Badge({ acts: { plan, ways }, ...x }: PageProps<'badge'>) {
  return (
    <Tale
      {...x} shows={{ badge: x.page.who }}
      foot={plan || ways ? <>{plan ? <Pill wide {...plan} /> : null}{ways ? <Pill wide={!!plan} quiet {...ways} /> : null}</> : null}
    />
  );
}

const say = (page: Page, recap: Recap, lang: Lang) => {
  const { name, title, counted, line } = storyWords(page, recap, lang);
  const stop = stopOf(lang);
  return [name, title, ...(page.is === 'feature' ? spokenRows(display(page, recap.at, lang)) : []), counted, line].filter((x) => x !== undefined).map((x) => (/[.।]$/.test(x) ? x : x + stop)).join(' ').replaceAll('\n', ' ');
};

/** The month as scenes: one picture and one short line on a page. */
export const story: Look = {
  id: 'story',
  drawn: true,
  bleed: true,
  colours: GROUND.city,
  coloursOf: (page, recap) => GROUND[sceneOf(page, recap)],
  useReady() { const [loaded, error] = useFonts({ [HEADLINE]: AnekDevanagari_700Bold }); return loaded || !!error; },
  pages: { feature: Tells, headline: Headline, danger: Tells, loyal: Loyal, leak: Tells, veto: Veto, goal: Goal, badge: Badge },
  say: { feature: say, headline: say, danger: say, loyal: say, leak: say, veto: say, goal: say, badge: say },
};
