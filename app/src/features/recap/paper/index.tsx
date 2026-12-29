import { useFonts } from 'expo-font';
import { useState } from 'react';
import { View } from 'react-native';
import type { AheadPage, CabsPage, CoverPage, HabitPage, OrdersPage, Refused, Thing, UnboughtPage } from '../../../brain/recap/index.ts';
import { longDate, rupees, shortDate } from '../../../core/format.ts';
import type { Lang } from '../../../core/types.ts';
import { figureOf, insideOf, isFine, paperCopy, saidOf, told } from '../../../i18n/recap/paper.ts';
import { categoryWords } from '../../../i18n/words.ts';
import { useStore } from '../../../state/store.ts';
import type { Look, PageProps } from '../look.ts';
import { Chart } from './Chart.tsx';
import { Bags, Cloud, Sun } from './Drawn.tsx';
import { FONTS, INK, OPEN, PAPER, TRACK } from './style.ts';
import { Deck, Figure, Head, Kick, Leaf, Line, Mast, Pair, Picture, Press, Rule, Swap, useSheet, Words } from './Print.tsx';

const Gap = () => <View style={{ flex: 1, minHeight: 4 }} />;

function Weather({ budgets, lang }: { budgets: NonNullable<CoverPage['budgets']>; lang: Lang }) {
  const t = paperCopy[lang];
  const over = budgets.over.length;
  return (
    <View>
      <Line />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingTop: 8, paddingBottom: 2 }}>
        {over ? <Cloud /> : <Sun />}
        <View style={{ flex: 1 }}><Kick>{t.weather(over)}</Kick><Words size={18} line={1.28}>{t.budgets(budgets.count, over)}</Words></View>
      </View>
    </View>
  );
}

/** Pictures that go with a cover. A subscription or a goal has one too, but a bill is told by its price. */
const thingOf = ({ lead }: CoverPage): Thing | undefined => (lead.is === 'story' ? (lead.big.thing === 'headphones' || lead.big.thing === 'sunglasses' ? lead.big.thing : undefined)
  : lead.is === 'unbought' ? lead.largest.thing : lead.is === 'ahead' && lead.end.how !== 'left' ? lead.end.thing : undefined);

const Cover = (props: PageProps<'cover'>) => <Leaf {...props}><Front {...props} /></Leaf>;
function Front({ page, recap, lang, now }: PageProps<'cover'>) {
  const { cq, tight } = useSheet();
  const t = paperCopy[lang];
  const { title, lines } = told(page, recap, lang, now);
  const thing = thingOf(page);
  return (
    <>
      <Mast>{t.paper(insideOf(recap, lang).month)}</Mast>
      <Rule style={{ marginTop: tight ? 2 : 4 }} />
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: tight ? 2 : 4 }}>
        <Words size={18} line={1.3}>{recap.soFar ? t.on(recap.at) : t.from(recap.at)}</Words>
        <Words size={18} line={1.3}>{t.edition(recap.soFar)}</Words>
      </View>
      <Line />
      <Kick size={22} center lines={1} style={{ paddingVertical: tight ? 2 : 4 }}>{t.payments(page.count, page.total)}</Kick>
      <Line style={{ marginBottom: tight ? 8 : 12 }} />
      <Head size={17.2} short={15.2} line={0.92}>{title}</Head>
      {thing ? (
        <View style={{ flex: 1, flexDirection: 'row', gap: 4, marginVertical: tight ? 8 : 12 }}>
          <View style={{ width: cq * 36, justifyContent: 'space-between' }}>
            <Words line={1.25}>{lines[0]}</Words>
            {tight ? null : <Words size={18} line={1.22}>{t.picture}</Words>}
          </View>
          <Picture thing={thing} right style={{ marginRight: -8 }} />
        </View>
      ) : (
        <>
          <Figure style={{ marginTop: tight ? 4 : 12 }}>{figureOf(page.lead)}</Figure>
          <Words style={{ marginTop: 4, marginBottom: tight ? 8 : 12 }}>{lines.join(' ')}</Words>
        </>
      )}
      {page.budgets ? <Weather budgets={page.budgets} lang={lang} /> : null}
    </>
  );
}

const Story = (props: PageProps<'story'>) => {
  const t = paperCopy[props.lang].sections;
  return <Leaf {...props} section={props.recap.soFar ? t.story : t.whole}><Lines {...props} /></Leaf>;
};
function Lines({ page, recap, lang, acts }: PageProps<'story'>) {
  const [out, setOut] = useState(false);
  const { tight } = useSheet();
  const [t, x] = [paperCopy[lang], insideOf(recap, lang)];
  return (
    <>
      <Swap on={out} first={<Head>{t.lower(page.less, x)}</Head>} second={<Head>{t.higher(page.without.more, x)}</Head>} />
      <Swap on={out} style={{ marginTop: 8 }} first={<Words>{t.against(page, x)}</Words>} second={<Words>{t.without(page, x, isFine(recap))}</Words>} />
      <Chart page={page} out={out} months={{ now: x.month, before: x.before }} lang={lang} />
      {tight ? null : <Words size={18} line={1.22} style={{ marginBottom: 12 }}>{t.regular}</Words>}
      <Press label={out ? t.putBack(page.big) : t.takeOut(page.big)} onPress={() => { setOut(!out); acts.restart(); }} />
    </>
  );
}

const Habit = (props: PageProps<'habit'>) => <Leaf {...props} section={paperCopy[props.lang].sections.habit}><Often {...props} /></Leaf>;
function Often({ page, recap, lang, now }: PageProps<'habit'>) {
  const { title, lines } = told(page as HabitPage, recap, lang, now);
  return (
    <>
      <Head lines={2}>{title}</Head>
      <Deck style={{ marginTop: 8 }}>{lines[0]}</Deck>
      <Gap />
      {page.of === 'orders' ? <Orders page={page} recap={recap} lang={lang} /> : <Rides page={page} lang={lang} />}
      <Gap />
      <Words>{lines[1]}</Words>
      <View style={{ flex: 0.4 }} />
    </>
  );
}
function Orders({ page: { count, late, before }, recap, lang }: { page: OrdersPage } & Pick<PageProps, 'recap' | 'lang'>) {
  const [t, x] = [paperCopy[lang], insideOf(recap, lang)];
  if (late === undefined) return <Bags rows={[{ label: x.month, n: count, full: true }, ...(before?.count ? [{ label: x.before, n: before.count, full: false }] : [])]} />;
  return <Bags rows={[{ label: t.after, n: late, full: true }, { label: t.earlier, n: count - late, full: false }].filter((r) => r.n)} />;
}
function Rides({ page, lang }: { page: CabsPage; lang: Lang }) {
  const t = paperCopy[lang];
  const row = (label: string, x: CabsPage['metro']) => (
    <View key={label}>
      <Line />
      <View style={{ paddingVertical: 12 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}><Kick>{label}</Kick><Kick size={38} line={1.1}>{rupees(x.spent)}</Kick></View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Words size={18} line={1.3}>{t.rides(x.count)}</Words><Words size={18} line={1.3}>{t.each(x.each)}</Words></View>
      </View>
    </View>
  );
  return <View>{row(t.cab, page)}{row(t.metro, page.metro)}<Line thick={5} /></View>;
}

const Unbought = (props: PageProps<'unbought'>) => <Leaf {...props} section={paperCopy[props.lang].sections.unbought}><Refusals {...props} /></Leaf>;
const ADS = 3;
/** The largest one of each quiet day, or of the month when there were no such days. */
function wanted({ quiet, skips, largest }: UnboughtPage): Refused[] {
  const most = (of: Refused[]) => of.reduce((a, b) => (b.amount > a.amount ? b : a));
  const all = quiet.length ? quiet.map((d) => most(d.skips)) : skips;
  const picked = [largest, ...all.filter((s) => s.id !== largest.id).sort((a, b) => b.amount - a.amount)].slice(0, ADS);
  return picked.sort((a, b) => +a.on - +b.on);
}
function Refusals({ page, recap, lang, now }: PageProps<'unbought'>) {
  const { tight } = useSheet();
  const t = paperCopy[lang];
  const categories = useStore((s) => s.categories);
  const { title, lines } = told(page, recap, lang, now);
  const { thing } = page.largest;
  const nameOf = (x: Refused) => { const c = categories.find((k) => k.id === x.budget); return x.item ? t.ad(x.item) : (c ? categoryWords(lang, c).name : ''); };
  return (
    <>
      {thing ? <Picture thing={thing} style={{ marginHorizontal: -8, marginBottom: 8 }} /> : <Figure most={1.25} style={{ marginBottom: 8 }}>{figureOf(page)}</Figure>}
      <Head>{title}</Head>
      <Words style={{ marginTop: 8, marginBottom: tight ? 8 : 12 }}>{lines[0]}</Words>
      <View style={{ height: 31, backgroundColor: INK, justifyContent: 'center' }}><Kick size={20} color={PAPER} center style={OPEN}>{t.notWanted}</Kick></View>
      <View style={{ flexDirection: 'row', boxShadow: `inset 0 0 0 1.5px ${INK}` }}>
        {wanted(page).map((x, i) => (
          <View key={x.id} style={{ flex: 1, flexDirection: 'row' }}>
            {i ? <View style={{ width: 1.5, backgroundColor: INK }} /> : null}
            <View style={{ flex: 1, paddingLeft: 8, paddingRight: 4, paddingVertical: tight ? 4 : 8 }}>
              <Kick size={24} line={1.15} lines={1}>{rupees(x.amount)}</Kick>
              <Words size={18} line={1.24} lines={1}>{nameOf(x)}</Words>
              <Words size={18} line={1.24} lines={1}>{shortDate(x.on, lang)}</Words>
            </View>
          </View>
        ))}
      </View>
      <Words style={{ marginTop: tight ? 4 : 12 }} lines={1}>{lines[1]}</Words>
    </>
  );
}

/** The room of the buttons stays when they are gone, because the line with Undo comes to stand there. */
const PRESS = 54;
const Decide = (props: PageProps<'decide'>) => <Leaf {...props} section={paperCopy[props.lang].sections.decide}><Notice {...props} /></Leaf>;
function Notice({ page, lang, acts }: PageProps<'decide'>) {
  const { tight, room } = useSheet();
  const t = paperCopy[lang];
  const { standing, steps, choices } = acts;
  const isDone = standing === 'kept' || standing === 'cancelled';
  const pad = tight ? 10 : 14;
  return (
    <View style={{ flex: 1, padding: 2, boxShadow: `inset 0 0 0 1.5px ${INK}` }}>
      <View style={{ flex: 1, padding: pad, boxShadow: `inset 0 0 0 5px ${INK}` }}>
        <Head size={21} short={17} line={0.9} center room={room - pad * 2 - 12} lines={1}>{t.letGo}</Head>
        {page.thing ? <Picture thing={page.thing} style={{ marginVertical: tight ? 4 : 8 }} /> : <Figure style={{ marginVertical: 4 }}>{figureOf(page)}</Figure>}
        <Kick size={24} center>{steps ? steps.title : t.charge(page)}</Kick>
        <Words center={!steps} style={{ marginTop: 4 }}>{steps ? steps.body : isDone ? t[standing] : standing === 'asking' ? t.asking : t.renews(page)}</Words>
        <View style={{ marginTop: 12, minHeight: PRESS }}>{isDone ? null : <Pair>{choices.map((x) => <Press key={x.label} {...x} style={{ flex: 1 }} />)}</Pair>}</View>
      </View>
    </View>
  );
}

const Ahead = (props: PageProps<'ahead'>) => <Leaf {...props} section={paperCopy[props.lang].sections.ahead}><Leads {...props} /></Leaf>;
function Leads({ page, recap, lang, now, acts }: PageProps<'ahead'>) {
  const { tight } = useSheet();
  const t = paperCopy[lang];
  const { title, lines } = told(page as AheadPage, recap, lang, now);
  const { end } = page;
  const [first, rest] = end.how === 'left' ? [undefined, lines] : [lines[0], lines.slice(1)];
  return (
    <>
      <Head size={15.4} short={13} line={0.94}>{title}</Head>
      {first ? <Deck style={{ marginTop: 8 }}>{first}</Deck> : null}
      {end.how !== 'left' && end.thing ? <Picture thing={end.thing} style={{ marginVertical: tight ? 4 : 12 }} /> : (
        <><Figure style={{ marginTop: 8 }}>{figureOf(page)}</Figure>{end.how === 'left' ? null : <Kick size={26} center style={{ marginBottom: 12 }}>{longDate(end.on, lang).replace(/^\d+ /, '')}</Kick>}</>
      )}
      {rest.length ? <Words>{rest.join(' ')}</Words> : null}
      <View style={{ marginTop: 12, gap: 8 }}>
        {acts.plan ? <Press dark {...acts.plan} /> : null}
        {acts.ways ? <Press {...acts.ways} /> : null}
      </View>
      {tight ? null : <Deck center style={{ marginTop: 8 }}>{t.end(insideOf(recap, lang))}</Deck>}
    </>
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
  pages: { cover: Cover, story: Story, habit: Habit, unbought: Unbought, decide: Decide, ahead: Ahead },
  say: { cover: saidOf, story: saidOf, habit: saidOf, unbought: saidOf, decide: saidOf, ahead: saidOf },
};
