import { useFonts } from 'expo-font';
import type { ReactNode } from 'react';
import { View } from 'react-native';
import type { Page, PageKind, Recap } from '../../../brain/recap/index.ts';
import type { Lang } from '../../../core/types.ts';
import { display, spokenRows } from '../../../i18n/recap/features.ts';
import { Evidence } from '../Evidence.tsx';
import { magazineCopy } from '../../../i18n/recap/magazine.ts';
import type { Look, PageProps } from '../look.ts';
import { drawingOf } from './drawings.ts';
import { Act, Bar, Credit, Poster, Said } from './Poster.tsx';
import { ground, HEAD, SMALL } from './style.ts';
import { aloud, tell } from './tell.ts';

function background(page: Page, recap: Recap): Look['colours'] {
  if (page.is !== 'feature') return ground[page.is];
  const i = recap.pages.indexOf(page);
  const colours = [ground.danger, ground.loyal, ground.leak, ground.veto, ground.goal];
  const previous = recap.pages[i - 1], next = recap.pages[i + 1];
  const before = previous && background(previous, recap);
  const after = next && next.is !== 'feature' && ground[next.is];
  return [colours[i % colours.length], ...colours].find(c => c !== before && c !== after)!;
}

type Any = Omit<PageProps, 'acts'>;
/** `first` stands between the drawing and the sentences, and `children` under them. */
function Printed({ x, first, children }: { x: Any; first?: ReactNode; children?: ReactNode }) {
  const colour = background(x.page, x.recap);
  const { ink } = colour;
  const data = x.page.is === 'feature' ? display(x.page, x.recap.at, x.lang) : undefined;
  const told = tell(x.page, x.recap, x.lang);
  const at = x.recap.pages.indexOf(x.page);
  return (
    <Poster {...x} at={at} ground={colour} name={told.name} drawing={drawingOf(told)}>
      {first}
      {data ? <Evidence data={data} ink={ink} height={96} label={(s, amount) => <Said strong={amount} color={ink}>{s}</Said>} /> : null}
      {told.lines.map((s, i) => <Said key={s} strong={!i} color={ink}>{s}</Said>)}
      {told.ofTheirs ? <Credit color={ink}>{magazineCopy[x.lang].credit}</Credit> : null}
      {children}
    </Poster>
  );
}

const Tells = <K extends PageKind>({ acts: _, ...x }: PageProps<K>) => <Printed x={x} />;
const Goal = ({ acts: _, ...x }: PageProps<'goal'>) => <Printed x={x} first={<Bar was={x.page.was} now={x.page.now} ground={ground.goal} here={x.here} still={x.still} />} />;

function Badge({ acts: { plan, ways }, ...x }: PageProps<'badge'>) {
  return (
    <Printed x={x}>
      {plan || ways ? <View style={{ flexDirection: 'row', gap: 8, paddingTop: 12 }}>{plan ? <Act {...plan} ground={ground.badge} /> : null}{ways ? <Act {...ways} ground={ground.badge} quiet /> : null}</View> : null}
    </Printed>
  );
}

const say = (page: Page, recap: Recap, lang: Lang) => {
  const t = tell(page, recap, lang);
  return aloud(page.is === 'feature' ? { ...t, lines: [...spokenRows(display(page, recap.at, lang)), ...t.lines] } : t, lang);
};

/** Every page is a magazine's cover: one thing, or one line of type, as large as the page. */
export const magazine: Look = {
  id: 'magazine',
  drawn: true,
  bleed: true,
  colours: ground.headline,
  coloursOf: background,
  font: SMALL.s,
  useReady() { const [loaded, error] = useFonts({ [HEAD]: require('../../../../assets/recap/magazine/RozhaOne.ttf') }); return loaded || !!error; },
  pages: { feature: Tells, headline: Tells, danger: Tells, loyal: Tells, leak: Tells, veto: Tells, goal: Goal, badge: Badge },
  say: { feature: say, headline: say, danger: say, loyal: say, leak: say, veto: say, goal: say, badge: say },
};
