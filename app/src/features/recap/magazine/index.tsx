import { useFonts } from 'expo-font';
import type { ReactNode } from 'react';
import { View } from 'react-native';
import type { Page, PageKind, Recap } from '../../../brain/recap/index.ts';
import type { Lang } from '../../../core/types.ts';
import { magazineCopy } from '../../../i18n/recap/magazine.ts';
import type { Look, PageProps } from '../look.ts';
import { drawingOf } from './drawings.ts';
import { Act, Bar, Credit, Poster, Said } from './Poster.tsx';
import { ground, HEAD, SMALL } from './style.ts';
import { aloud, tell } from './tell.ts';

type Any = Omit<PageProps, 'acts'>;
/** `first` stands between the drawing and the sentences, and `children` under them. */
function Printed({ x, first, children }: { x: Any; first?: ReactNode; children?: ReactNode }) {
  const { ink } = ground[x.page.is];
  const told = tell(x.page, x.recap, x.lang);
  const at = x.recap.pages.findIndex((p) => p.is === x.page.is);
  return (
    <Poster {...x} at={at} ground={ground[x.page.is]} name={told.name} drawing={drawingOf(told)}>
      {first}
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

const say = (page: Page, recap: Recap, lang: Lang) => aloud(tell(page, recap, lang), lang);

/** Every page is a magazine's cover: one thing, or one line of type, as large as the page. */
export const magazine: Look = {
  id: 'magazine',
  drawn: true,
  bleed: true,
  colours: ground.headline,
  coloursOf: (page) => ground[page.is],
  font: SMALL.s,
  useReady() { const [loaded, error] = useFonts({ [HEAD]: require('../../../../assets/recap/magazine/RozhaOne.ttf') }); return loaded || !!error; },
  pages: { headline: Tells, danger: Tells, loyal: Tells, leak: Tells, veto: Tells, goal: Goal, badge: Badge },
  say: { headline: say, danger: say, loyal: say, leak: say, veto: say, goal: say, badge: say },
};
