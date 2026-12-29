import { useFonts } from 'expo-font';
import { View } from 'react-native';
import Svg from 'react-native-svg';
import { dataLabel, display } from '../../../i18n/recap/features.ts';
import { Evidence } from '../Evidence.tsx';
import type { PageKind } from '../../../brain/recap/index.ts';
import { rupees } from '../../../core/format.ts';
import { insideOf, paperCopy, percentOf, saidOf, told, type PaperWords } from '../../../i18n/recap/paper.ts';
import type { Look, PageProps } from '../look.ts';
import { Dripping, Packing } from './Moving.tsx';
import { Deck, Engraved, Figure, Head, Kick, Leaf, Line, Mast, Picture, Press, Rule, useSheet, Words } from './Print.tsx';
import { FONTS, INK, OPEN, PAPER, RED, TRACK } from './style.ts';

type Named = keyof PaperWords['sections'];
/** An inside page, with its name beside the name of the paper. */
const inside = <K extends PageKind & Named>(is: K, Page: (props: PageProps<K>) => React.ReactNode) =>
  function Inside(props: PageProps<K>) {
    return <Leaf {...props} section={('edit' in props.page && props.page.edit?.title) || paperCopy[props.lang].sections[is]}><Page {...props} /></Leaf>;
  };
/** White words on a black strip, over what they announce. */
const Strip = ({ children }: { children: string }) => <View style={{ minHeight: 32, backgroundColor: INK, justifyContent: 'center' }}><Kick size={20} color={PAPER} center style={OPEN}>{children}</Kick></View>;

const Headline = (props: PageProps<'headline'>) => <Leaf {...props}><Front {...props} /></Leaf>;
function Front({ page, recap, lang }: PageProps<'headline'>) {
  const { tight } = useSheet();
  const [t, x] = [paperCopy[lang], insideOf(recap, lang)];
  const { title, lines } = told(page, recap, lang);
  return (
    <>
      <Mast>{t.paper(x.month)}</Mast>
      <Rule style={{ marginTop: tight ? 2 : 4 }} />
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: tight ? 2 : 4 }}>
        <Words size={18} line={1.3}>{recap.soFar ? t.on(recap.at) : t.from(recap.at)}</Words>
        <Words size={18} line={1.3}>{t.edition(recap.soFar)}</Words>
      </View>
      <Line style={{ marginBottom: tight ? 8 : 16 }} />
      <Head size={17.2} short={15.2} line={0.97}>{title}</Head>
      <Figure most={1.5} style={{ marginTop: tight ? 4 : 12 }}>{rupees(page.total)}</Figure>
      <Deck style={{ marginTop: 8 }}>{lines[0]}</Deck>
      {lines[1] ? <Words style={{ marginTop: 4 }}>{lines[1]}</Words> : null}
      <Line style={{ marginTop: tight ? 8 : 12 }} />
      <Words size={18} line={1.28} style={{ marginTop: 8 }}>{t.regular}</Words>
    </>
  );
}

function Feature(props: PageProps<'feature'>) {
  const d = display(props.page, props.recap.at, props.lang);
  return (
    <Leaf {...props} section={dataLabel(props.lang)}>
      <Head size={16} short={13.6} lines={2}>{d.title}</Head>
      <Line style={{ marginTop: 16 }} />
      {/^[₹0-9,%]+$/.test(d.hero) ? <Figure style={{ marginVertical: 16 }}>{d.hero}</Figure> : (
        <View style={{ flex: 1, justifyContent: 'center' }}><Head size={25} short={20} color={RED} lines={1}>{d.hero}</Head></View>
      )}
      <Evidence data={d} ink={RED} height={120} label={(s, amount) => amount ? <Kick>{s}</Kick> : <Words>{s}</Words>} />
      <Rule style={{ marginVertical: 16 }} />
      <Deck style={{ marginBottom: 12 }}>{d.line}</Deck>
    </Leaf>
  );
}

function Danger({ page, recap, lang }: PageProps<'danger'>) {
  const { cq, tight } = useSheet();
  const { title, lines } = told(page, recap, lang);
  return (
    <>
      <Strip>{paperCopy[lang].warning}</Strip>
      <Picture name="storm" style={{ marginVertical: tight ? 4 : 12 }} />
      <Head size={16} short={13.6} line={0.94}>{title}</Head>
      <Line style={{ marginTop: tight ? 8 : 16 }} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: tight ? 4 : 8 }}>
        <Head size={21} short={18} line={1.1} color={RED} lines={1} room={cq * 42}>{`${page.percent}%`}</Head>
        <Words style={{ flex: 1 }}>{lines[0]}</Words>
      </View>
      <Line thick={5} />
    </>
  );
}

/** The front of the bag as it lies in the picture: its middle, and its two sides. */
const BAG = { size: 300, at: 'matrix(81 10.7 0.4 84.8 124.5 277)' };
function Loyal({ page, recap, lang }: PageProps<'loyal'>) {
  const { tight } = useSheet();
  const { title, lines } = told(page, recap, lang);
  return (
    <>
      <Head size={16} short={13.6} line={0.94}>{title}</Head>
      <Picture name="carrier" style={{ marginVertical: tight ? 4 : 12 }}>
        {(w) => <Svg width={w} height={w * 425 / BAG.size} viewBox={`0 0 ${BAG.size} 425`} style={{ position: 'absolute' }}><Engraved at={BAG.at} width={2.3} height={1.7}>{String(page.visits)}</Engraved></Svg>}
      </Picture>
      <Line />
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', paddingTop: tight ? 4 : 8 }}>
        <Kick size={26}>{lines[0]}</Kick>{!page.edit?.line && <Kick size={26}>{rupees(page.spent)}</Kick>}
      </View>
      <Words style={{ marginTop: 4, marginBottom: tight ? 0 : 8 }}>{page.edit?.line ?? `${lines[1]}${paperCopy[lang].end}`}</Words>
    </>
  );
}

function Leak({ page, recap, lang }: PageProps<'leak'>) {
  const { tight } = useSheet();
  const { title, lines } = told(page, recap, lang);
  return (
    <>
      <Dripping />
      <Head size={17.2} short={14} line={0.94} lines={2} style={{ marginTop: tight ? 4 : 16 }}>{title}</Head>
      <Words style={{ marginTop: tight ? 8 : 12 }}>{lines[0]}</Words>
      {lines[1] ? <><Line style={{ marginTop: tight ? 8 : 12 }} /><Words style={{ marginTop: 8, marginBottom: tight ? 0 : 8 }}>{lines[1]}</Words></> : null}
    </>
  );
}

const CUP = 300;
function Veto({ page, recap, lang }: PageProps<'veto'>) {
  const { tight } = useSheet();
  const { title, lines } = told(page, recap, lang);
  return (
    <>
      <Picture name="trophy" style={{ marginBottom: tight ? 8 : 16 }}>
        {(w) => <Svg width={w} height={w * 360 / CUP} viewBox={`0 0 ${CUP} 360`} style={{ position: 'absolute' }}><Engraved at="translate(150 300)" width={176} height={42}>{`${page.how ? '~' : ''}${rupees(page.amount)}`}</Engraved></Svg>}
      </Picture>
      <Head size={14.6} short={12.4} center lines={2}>{title}</Head>
      {lines.map((x) => <Words key={x} center style={{ marginTop: tight ? 4 : 12, marginBottom: tight ? 0 : 8 }}>{x}</Words>)}
    </>
  );
}

function Goal({ page, recap, lang }: PageProps<'goal'>) {
  const { tight } = useSheet();
  const [t, x] = [paperCopy[lang], insideOf(recap, lang)];
  const { title, lines } = told(page, recap, lang);
  const hasCase = page.thing === 'trip';
  return (
    <>
      <Head size={16} short={13.6} line={0.94}>{title}</Head>
      {hasCase ? null : <Figure style={{ marginVertical: tight ? 4 : 12 }}>{`${percentOf(page.now)}%`}</Figure>}
      <Packing was={page.was} now={page.now} hasCase={hasCase} />
      <Words size={18} line={1.3} style={{ marginTop: 4 }}>{t.began(percentOf(page.was), x)}</Words>
      <Kick size={page.edit?.line ? 18 : 26} style={{ marginTop: tight ? 4 : 12 }}>{lines[0]}</Kick>
      <Words style={{ marginTop: 4, marginBottom: tight ? 0 : 8 }}>{lines[1]}</Words>
    </>
  );
}

/** The white middle of the rosette, in parts of the picture's width. */
const MIDDLE = { y: 0.49, across: 0.53 };
function Badge({ page, recap, lang, acts }: PageProps<'badge'>) {
  const { tight } = useSheet();
  const [t, x] = [paperCopy[lang], insideOf(recap, lang)];
  const { title, lines } = told(page, recap, lang);
  return (
    <>
      <Strip>{t.winner(x)}</Strip>
      <Picture name="rosette" style={{ marginTop: tight ? 4 : 12, marginBottom: tight ? 4 : 8 }}>
        {(w) => {
          const d = w * MIDDLE.across;
          return (
            <View style={{ position: 'absolute', left: (w - d) / 2, top: w * MIDDLE.y - d / 2, width: d, height: d, alignItems: 'center', justifyContent: 'center' }}>
              <Svg width={d} height={d * (page.of ? 0.5 : 0.7)} viewBox={`-50 ${page.of ? -25 : -35} 100 ${page.of ? 50 : 70}`}><Engraved at="translate(0 0)" width={74} height={44}>{String(page.count)}</Engraved></Svg>
              {page.of ? <Kick size={Math.max(16, d * 0.17)} center>{t.outOf(page.of)}</Kick> : null}
            </View>
          );
        }}
      </Picture>
      <Head size={15.4} short={12.8} line={0.94} center lines={2}>{title}</Head>
      <Words center style={{ marginTop: tight ? 4 : 8 }}>{lines[0]}</Words>
      <View style={{ marginTop: tight ? 8 : 12, gap: 8 }}>
        {acts.plan ? <Press dark {...acts.plan} /> : null}
        {acts.ways ? <Press {...acts.ways} /> : null}
      </View>
    </>
  );
}

const LETTERS = {
  [FONTS.head]: require('../../../../assets/recap/paper/PaperHead.ttf'), [FONTS.text]: require('../../../../assets/recap/paper/PaperText.ttf'), [FONTS.italic]: require('../../../../assets/recap/paper/PaperTextItalic.ttf'),
  [FONTS.mast]: require('../../../../assets/recap/paper/PaperMast.ttf'), [FONTS.headDeva]: require('../../../../assets/recap/paper/PaperHeadDeva.ttf'), [FONTS.textDeva]: require('../../../../assets/recap/paper/PaperTextDeva.ttf'),
};

/** The month as a newspaper: grey paper, black and red, and pictures in dots. */
export const paper: Look = {
  id: 'paper',
  drawn: true,
  colours: { page: PAPER, ink: INK, track: TRACK },
  font: FONTS.button,
  useReady() {
    const [ready, failed] = useFonts(LETTERS);
    return ready || !!failed;
  },
  pages: { feature: Feature, headline: Headline, danger: inside('danger', Danger), loyal: inside('loyal', Loyal), leak: inside('leak', Leak), veto: inside('veto', Veto), goal: inside('goal', Goal), badge: inside('badge', Badge) },
  say: { feature: saidOf, headline: saidOf, danger: saidOf, loyal: saidOf, leak: saidOf, veto: saidOf, goal: saidOf, badge: saidOf },
};
