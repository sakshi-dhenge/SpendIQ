import { useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { newNames } from '../ai/names.ts';
import { catalogOf } from '../ai/agent/catalog.ts';
import { newTalk, type ToolCtx } from '../ai/agent/context.ts';
import { moneyOut, sheetOf } from '../ai/agent/sheet.ts';
import { tightest } from '../ai/agent/run.ts';
import { askFormOut, briefFor, mask, requestFor } from '../ai/outbound.ts';
import { MOST } from '../ai/wire.ts';
import { current } from '../core/about.ts';
import { monthName } from '../core/format.ts';
import { dayKey } from '../core/money.ts';
import { seesCopy } from '../i18n/sees.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { categoryWords } from '../i18n/words.ts';
import { coach } from '../services/coach.ts';
import { useAbout } from '../state/about.ts';
import { useAI } from '../state/ai.ts';
import { world } from '../state/did.ts';
import { todaysOffer } from '../state/found.ts';
import { useNow, useStore } from '../state/store.ts';
import { Icon } from '../ui/Icon.tsx';
import { Card, feedback, Hair, OnPage, Panel, Section, T } from '../ui/kit.tsx';
import { Row } from '../ui/Row.tsx';
import { Screen } from '../ui/Screen.tsx';
import { c, PAD, radius } from '../ui/tokens.ts';

/** What a question would send now, made by the same code that sends it. What is looked up for it is known only once it is asked. */
export default function Sees() {
  const s = useStore();
  const book = useAbout((x) => x.book);
  const { lang } = useCopy();
  const say = seesCopy[lang];
  const now = useNow();
  const { on, turnOn, notNow } = useAI();
  // Without a server there is nothing to turn on, in the sample month too.
  const can = coach.mode === 'live';
  const { show } = useLocalSearchParams<{ show?: string }>();
  const [open, setOpen] = useState<string | undefined>(show === 'budgets' ? show : undefined);
  const [all, setAll] = useState(show === 'budgets');
  const sent = useMemo(() => {
    const names = newNames();
    // When something in it can't be sent, the question isn't sent either.
    try {
      const ctx = { l: s, now, talk: { ...newTalk(), names }, heard: '', lang: 'en-IN' } as unknown as ToolCtx;
      const money = moneyOut(sheetOf(ctx).lines, s.spends, names);
      const [heard, map, brief] = [mask(say.question, s.spends, names), moneyOut(catalogOf(ctx), s.spends, names), briefFor(s, current(book, now), now, names)];
      const tight = tightest({ l: s, at: now, lang, heard: '' });
      const first = requestFor({ heard, lang, brief: { ...brief, budgets: brief.budgets.map((b) => ({ ...b, name: categoryWords(lang, b).name })), knows: [...brief.knows.slice(0, MOST.knows - 1), ...(tight ? [tight] : [])], map }, steps: [] });
      return { understood: askFormOut({ heard, today: dayKey(now), list: map }), first, money, hidden: [...names.real] };
    } catch { return undefined; }
  }, [s, book, now.getTime(), lang]);
  const daily = useMemo(() => { const d = todaysOffer(world(), now); return d ? [...d.facts, ...d.hello, ...d.asks, ...d.banners.flat(), ...(d.goal ?? [])].map((x) => x.line) : []; }, [s, now.getTime(), lang]);
  const ai = coach.standIn?.() ? say.test : say.sarvam;
  const { budgets = [], places = [], months = [], goal, knows = [], map = [] } = sent?.first.brief ?? {};
  // Every other place goes by its name alone, so that a question about it is understood.
  const others = map.filter((x) => x.startsWith('paid to: ')).flatMap((x) => x.slice(9).split(', ')).filter((x) => !places.some((p) => p.who === x));
  const list = (id: string, title: string, note: string, lines: string[], first?: boolean) => (lines.length ? (
    <Row first={first} title={title} note={note} open={open === id} onPress={() => setOpen(open === id ? undefined : id)}>
      <View style={{ gap: 8 }}>{lines.map((x, i) => <T key={i} size="small">{x}</T>)}</View>
    </Row>
  ) : null);
  const names = budgets.map((b) => categoryWords(lang, s.categories.find((x) => x.id === b.id)!).name);
  const goes = sent ? (
    <>
      {list('budgets', say.budgets, names.join(', '), budgets.map((b, i) => say.budget(names[i], b.spent, b.limit)), can && on)}
      {list('places', say.places, say.placesNote(places.length), [...places.map((p) => say.place(p.who, p.now, p.times, p.last, p.lastTimes)), ...(others.length ? [others.join(', ')] : [])])}
      {list('months', say.months, say.monthsNote(months.length), months.map((m) => say.month(monthName(new Date(`${m.month}-01T00:00:00`), lang), m.spent)))}
      {goal ? <Row title={say.goal} note={say.goalNote(goal.name ?? '', goal.saved, goal.target)} /> : null}
      {list('knows', say.knows, say.knowsNote(knows.length), knows)}
      {list('day', say.day.title, say.day.note(daily.length), daily)}
      <Row title={say.found.title} note={say.found.note} />
      {list('bank', say.bank.title, say.bank.note, sent.money)}
      <Row title={say.read.title} note={say.read.note} open={open === 'all'} onPress={() => setOpen(open === 'all' ? undefined : 'all')}>
        <View style={{ gap: 8 }}><Raw json={sent.understood} /><Raw json={JSON.stringify(sent.first)} /></View>
      </Row>
    </>
  ) : null;
  return (
    <Screen title={say.title} back>
      <Panel>
        <Row first icon="shield" title={say.use(ai).title} note={!can ? say.none : on ? say.use(ai).note : say.off} label={say.use(ai).title} on={can ? on : undefined} onPress={can ? () => { feedback('tick'); (on ? notNow : turnOn)(); } : undefined} />
      </Panel>
      {can && on ? <OnPage><T color={c.onSky}>{say.one}</T></OnPage> : null}
      {sent ? (
        can && on ? <Section label={say.goes}>{goes}</Section> : (
          // Nothing goes while it is off, so the list waits until they want to read it.
          <Panel><Row first title={say.goes} note={say.one} open={all} onPress={() => setAll(!all)}><View style={{ marginBottom: -12 }}>{goes}</View></Row></Panel>
        )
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
const inLines = (json: string) => json.replace(/\},\{|,(?="(?:brief|steps|budgets|places|months|goal|knows|map|list)")/g, (x) => (x === ',' ? ',\n' : '},\n{'));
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
