import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { noteFor, swapIn, type Swap } from '../brain/tips.ts';
import { waysOf } from '../brain/ways.ts';
import { clock, rupees, shortDate } from '../core/format.ts';
import { useCanAsk } from '../features/useTips.ts';
import { tipsCopy } from '../i18n/tips.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { world } from '../state/did.ts';
import { useNow, useStore } from '../state/store.ts';
import { useTipStore } from '../state/tips.ts';
import { Icon } from '../ui/Icon.tsx';
import { Card, feedback, Hair, OnPage, Panel, T } from '../ui/kit.tsx';
import { Row } from '../ui/Row.tsx';
import { Screen } from '../ui/Screen.tsx';
import { c, PAD, radius } from '../ui/tokens.ts';

/** Shown while they have no payments of their own to show it with. */
const EXAMPLE: Swap = { name: 'Swiggy', tag: 'food_app_1', amount: 1840, share: 15, last: new Date(2026, 11, 19, 20, 40), paid: 'often', days: 'any_day', hours: 'evening' };

/** What a tip costs in privacy, shown with their own payments: three swaps, what is never there, and the note itself. */
export default function Sees() {
  const s = useStore();
  const { lang } = useCopy();
  const say = tipsCopy[lang];
  const now = useNow();
  const { on, last, turn } = useTipStore();
  const can = useCanAsk();
  const [open, setOpen] = useState(false);
  const made = useMemo(() => { const l = world(); return noteFor(l, waysOf(l, now), now); }, [s, now.getTime()]);
  const own = useMemo(() => (made ? swapIn(s, made, now) : undefined), [s, made]);
  const x = own ?? EXAMPLE;
  const when = (d: Date) => `${shortDate(d, lang)}, ${clock(d, lang)}`;
  const went = last && !last.answer.sample ? last : undefined;
  const note = went?.note ?? (made ? JSON.stringify(made.sheet) : undefined);
  return (
    <Screen title={say.title} back>
      <OnPage style={{ gap: 4, paddingBottom: 8 }}>
        <T size="title" w="s" accessibilityRole="header">{say.head}</T>
        <T color={c.onSky}>{say.sub}</T>
      </OnPage>
      <Panel>
        <Swapped first here={say[own ? 'here' : 'example']} there={say.there} />
        <Swapped here={x.name} there={x.tag} />
        <Swapped here={rupees(x.amount)} there={say.share(x.share)} />
        <Swapped here={when(x.last)} there={`${say.paid[x.paid]}, ${x.hours === 'any_time' ? say.days[x.days] : say.hours[x.hours]}`} />
      </Panel>
      <Card style={{ gap: 16 }}>
        {[say.never, say.whole].map((p) => <View key={p.title}><T w="m">{p.title}</T><T size="small" color={c.sub}>{p.note}</T></View>)}
      </Card>
      <Panel>
        <Row first icon="shield" title={say.use.title} note={can ? say.use.note : say.none} label={say.use.title} on={on && can} onPress={can ? () => { feedback('tick'); turn(!on); } : undefined} />
        {note ? (
          <Row icon="file" title={say.read} note={went ? say.sent(when(new Date(went.at))) : say.every} open={open} onPress={() => setOpen(!open)}>
            <View style={{ backgroundColor: c.soft, borderRadius: radius.inner, padding: 12 }}><T size="small" selectable>{inLines(note)}</T></View>
            <T size="small" color={c.sub}>{say.size(note.length)}</T>
          </Row>
        ) : null}
      </Panel>
    </Screen>
  );
}

/** The same characters, with each entry on a line of its own. */
const inLines = (note: string) => note.replace(/\},\{|,(?="(?:month|budgets|places|habits|ways)")/g, (x) => (x === ',' ? ',\n' : '},\n{'));

/** One thing as it is on the phone, and what stands in its place. The first is the heading of both. */
function Swapped({ here, there, first }: { here: string; there: string; first?: boolean }) {
  const words = first ? ({ size: 'small', color: c.sub } as const) : ({ w: 'm' } as const);
  return (
    <View accessible style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingTop: first ? PAD : 12, paddingBottom: first ? 4 : 12 }}>
      {first ? null : <Hair />}
      <T {...words} style={{ flex: 1 }}>{here}</T>
      <View style={{ width: 16 }}>{first ? null : <Icon name="next" size={16} color={c.faint} />}</View>
      <T {...words} style={{ flex: 1 }}>{there}</T>
    </View>
  );
}
