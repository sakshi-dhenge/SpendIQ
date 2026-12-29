import { useFonts } from 'expo-font';
import type { ReactNode } from 'react';
import { View } from 'react-native';
import type { Page, PageKind, Recap } from '../../../brain/recap/index.ts';
import { monthName } from '../../../core/format.ts';
import type { Lang } from '../../../core/types.ts';
import { magazineCopy } from '../../../i18n/recap/magazine.ts';
import type { Look, PageProps } from '../look.ts';
import { coverDrawing, drawingOf } from './drawings.ts';
import { Act, Credit, Point, Poster, Said, Sum, type Drawing } from './Poster.tsx';
import { ground, HEAD, SMALL } from './style.ts';
import { aloud, decideOf, tell, type Told } from './tell.ts';

type Any = Omit<PageProps, 'acts'>;
type Drawn = { x: Any; told: Told; drawing?: Drawing; over?: (k: number) => ReactNode; children?: ReactNode };

function Printed({ x, told, drawing = drawingOf(told), over, children }: Drawn) {
  const { ink } = ground[x.page.is];
  const at = x.recap.pages.findIndex((p) => p.is === x.page.is);
  return (
    <Poster {...x} at={at} ground={ground[x.page.is]} drawing={drawing} over={over}>
      {told.all && !over ? <Said strong color={ink}>{told.all.join(' ')}</Said> : null}
      {told.lines.map((s) => <Said key={s} color={ink}>{s}</Said>)}
      {told.picture ? <Credit color={ink}>{magazineCopy[x.lang].credit}</Credit> : null}
      {children}
    </Poster>
  );
}

const Plain = <K extends PageKind>({ acts: _, ...x }: PageProps<K>) => <Printed x={x} told={tell(x.page, x.recap, x.lang)} />;

/** A cover smaller than this has room for one more line in the band. */
const ROOMY = 0.95;
/** Inside the band of the headphones, or in a row under the type. */
function Cover({ acts: _, ...x }: PageProps<'cover'>) {
  const told = tell(x.page, x.recap, x.lang);
  const { ink } = ground.cover;
  const points = told.points ?? [];
  const inBand = told.picture === 'headphones';
  return (
    <Printed
      x={x} told={told} drawing={coverDrawing(told, monthName(x.recap.at, x.lang))}
      over={inBand ? (k) => <View style={{ position: 'absolute', left: 106 * k, top: 214 * k, width: 180 * k, gap: 8 }}><Sum color={ink} k={k}>{told.all!}</Sum>{points.slice(0, k < ROOMY ? 1 : 2).map((s) => <Point key={s} color={ink}>{s}</Point>)}</View> : undefined}
    />
  );
}

function Decide({ acts, ...x }: PageProps<'decide'>) {
  const { standing, steps, choices } = acts;
  const done = standing === 'kept' || standing === 'cancelled';
  const told = decideOf(x.page, x.lang, done ? standing : 'open');
  const colours = ground.decide;
  return (
    <Printed x={x} told={steps && !done ? { ...told, lines: [steps.title, steps.body] } : told}>
      {done ? null : <View style={{ flexDirection: 'row', gap: 8, paddingTop: 12 }}>{choices.map((c) => <Act key={c.label} {...c} ground={colours} quiet grow />)}</View>}
    </Printed>
  );
}

function Ahead({ acts, ...x }: PageProps<'ahead'>) {
  const { plan, ways } = acts;
  return (
    <Printed x={x} told={tell(x.page, x.recap, x.lang)}>
      {plan || ways ? <View style={{ flexDirection: 'row', gap: 8, paddingTop: 12 }}>{plan ? <Act {...plan} ground={ground.ahead} grow /> : null}{ways ? <Act {...ways} ground={ground.ahead} quiet grow /> : null}</View> : null}
    </Printed>
  );
}

const useReady = () => { const [loaded, error] = useFonts({ [HEAD]: require('../../../../assets/recap/magazine/RozhaOne.ttf') }); return loaded || !!error; };
const say = (page: Page, recap: Recap, lang: Lang) => aloud(tell(page, recap, lang), lang);

/** Every page is a magazine's cover: one thing, or one line of type, as large as the page. */
export const magazine: Look = {
  id: 'magazine',
  drawn: true,
  bleed: true,
  colours: ground.cover,
  coloursOf: (page) => ground[page.is],
  font: SMALL.s,
  useReady,
  // The cover already says it when it leads with it.
  tells: (page, recap) => page.is !== 'story' || (recap.pages[0].is === 'cover' && recap.pages[0].lead.is !== 'story'),
  pages: { cover: Cover, story: Plain, habit: Plain, unbought: Plain, decide: Decide, ahead: Ahead },
  say: { cover: say, story: say, habit: say, unbought: say, decide: say, ahead: say },
};
