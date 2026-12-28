import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { newNames } from '../ai/names.ts';
import { briefFor, mask, questionFor } from '../ai/outbound.ts';
import { current } from '../core/about.ts';
import { noteFor } from '../brain/tips.ts';
import { waysOf } from '../brain/ways.ts';
import { clock, monthName, shortDate } from '../core/format.ts';
import { useCanAsk } from '../features/useTips.ts';
import { seesCopy } from '../i18n/sees.ts';
import { tipsCopy } from '../i18n/tips.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { categoryWords } from '../i18n/words.ts';
import { coach } from '../services/coach.ts';
import { useAbout } from '../state/about.ts';
import { useAI } from '../state/ai.ts';
import { world } from '../state/did.ts';
import { useNow, useStore } from '../state/store.ts';
import { useTipStore } from '../state/tips.ts';
import { Icon } from '../ui/Icon.tsx';
import { Card, feedback, Hair, OnPage, Panel, Section, T } from '../ui/kit.tsx';
import { Row } from '../ui/Row.tsx';
import { Screen } from '../ui/Screen.tsx';
import { c, PAD, radius } from '../ui/tokens.ts';

/** Exactly what a question would send now, made by the same code that sends it. */
export default function Sees() {
  const s = useStore();
  const book = useAbout((x) => x.book);
  const { lang } = useCopy();
  const say = seesCopy[lang];
  const now = useNow();
  const { on, turnOn, notNow } = useAI();
  const can = useCanAsk();
  const [open, setOpen] = useState<string>();
  const sent = useMemo(() => {
    const names = newNames();
    // When something in it can't be sent, the question isn't sent either.
    try { return { ...questionFor(mask(say.question, s.spends, names), lang, briefFor(s, current(book, now), now, names)), hidden: [...names.real] }; } catch { return undefined; }
  }, [s, book, now.getTime(), lang]);
  const { last } = useTipStore();
  const tip = tipsCopy[lang];
  const went = last && !last.answer.sample ? last : undefined;
  const made = useMemo(() => { const l = world(); return noteFor(l, waysOf(l, now), now); }, [s, now.getTime()]);
  const note = went?.note ?? (made && JSON.stringify(made.sheet));
  const ai = coach.standIn?.() ? say.test : say.sarvam;
  const { budgets = [], places = [], months = [], goal, knows = [] } = sent?.brief ?? {};
  const list = (id: string, title: string, note: string, lines: string[], first?: boolean) => (lines.length ? (
    <Row first={first} title={title} note={note} open={open === id} onPress={() => setOpen(open === id ? undefined : id)}>
      <View style={{ gap: 8 }}>{lines.map((x, i) => <T key={i} size="small">{x}</T>)}</View>
    </Row>
  ) : null);
  const names = budgets.map((b) => categoryWords(lang, s.categories.find((x) => x.id === b.id)!).name);
  return (
    <Screen title={tip.title} back>
      <OnPage style={{ gap: 4, paddingBottom: 8 }}>
        <T size="title" w="s" accessibilityRole="header">{say.head}</T>
        <T color={c.onSky}>{say.sub(ai)}</T>
      </OnPage>
      <Panel>
        <Row first icon="shield" title={say.use(ai).title} note={!can ? say.none : on ? say.use(ai).note : say.off} label={say.use(ai).title} on={on && can} onPress={can ? () => { feedback('tick'); (on ? notNow : turnOn)(); } : undefined} />
      </Panel>
      {sent ? (
        <Section label={say.goes}>
          {list('budgets', say.budgets, names.join(', '), budgets.map((b, i) => say.budget(names[i], b.spent, b.limit)), true)}
          {list('places', say.places, say.placesNote(places.length), places.map((p) => say.place(p.who, p.now, p.times, p.last, p.lastTimes)))}
          {list('months', say.months, say.monthsNote(months.length), months.map((m) => say.month(monthName(new Date(`${m.month}-01T00:00:00`), lang), m.spent)))}
          {goal ? <Row title={say.goal} note={say.goalNote(goal.name ?? '', goal.saved, goal.target)} /> : null}
          {list('knows', say.knows, say.knowsNote(knows.length), knows)}
          <Row title={say.found.title} note={say.found.note} />
          <Row title={say.read.title} note={say.read.note} open={open === 'all'} onPress={() => setOpen(open === 'all' ? undefined : 'all')}>
            <Raw json={JSON.stringify({ heard: sent.heard, lang: sent.lang, brief: sent.brief })} />
          </Row>
        </Section>
      ) : null}
      {note ? (
        <Section label={tip.goes}>
          <Row first title={tip.less.title} note={tip.less.note} />
          <Row title={tip.read} note={went ? tip.sent(`${shortDate(new Date(went.at), lang)}, ${clock(new Date(went.at), lang)}`) : tip.every} open={open === 'tip'} onPress={() => setOpen(open === 'tip' ? undefined : 'tip')}>
            <Raw json={note} />
          </Row>
        </Section>
      ) : null}
      {sent?.hidden.length ? (
        <Section label={say.hidden}>
          <Swapped first here={say.here} there={say.there} />
          {sent.hidden.slice(0, 5).map(([tag, real]) => <Swapped key={tag} here={real} there={tag} />)}
        </Section>
      ) : null}
      <Card style={{ gap: 16 }}>
        {[say.never, say.web, say.voice(ai)].map((p) => <View key={p.title}><T w="m">{p.title}</T><T size="small" color={c.sub}>{p.note}</T></View>)}
      </Card>
    </Screen>
  );
}

/** The same characters, with each entry on a line of its own. */
const inLines = (json: string) => json.replace(/\},\{|,(?="(?:brief|budgets|places|months|goal|knows|month|habits|ways)")/g, (x) => (x === ',' ? ',\n' : '},\n{'));
const Raw = ({ json }: { json: string }) => <View style={{ backgroundColor: c.soft, borderRadius: radius.inner, padding: 12 }}><T size="small" selectable>{inLines(json)}</T></View>;

/** One name as it is on the phone, and what stands in its place. The first is the heading of both. */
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
