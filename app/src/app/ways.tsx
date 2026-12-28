import { router, type Href } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { insightsOf } from '../brain/insights/index.ts';
import { waysOf, waysTotal, wayKey, type Way } from '../brain/ways.ts';
import { rupees } from '../core/format.ts';
import { categoryState, daysCloser, hasGoal } from '../core/money.ts';
import { INSIGHT_ICON } from '../features/insightIcon.ts';
import { ChoicePair, useRenewal, type Choice } from '../features/Renewal.tsx';
import { Suggestion } from '../features/Suggestion.tsx';
import { useRepeatFacts } from '../features/useRepeatFacts.ts';
import { useCanAsk, useTips } from '../features/useTips.ts';
import { insightWords } from '../i18n/insights.ts';
import { tipsCopy } from '../i18n/tips.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { waysCopy, wayWords } from '../i18n/ways.ts';
import { categoryWords } from '../i18n/words.ts';
import { useDid, world } from '../state/did.ts';
import { andBack, justDid } from '../state/justDid.ts';
import { useNow, useStore } from '../state/store.ts';
import { Chip, COLUMN, OnPage, Panel, Section, T } from '../ui/kit.tsx';
import { Row } from '../ui/Row.tsx';
import { Screen } from '../ui/Screen.tsx';
import { Total } from '../ui/Total.tsx';
import { c } from '../ui/tokens.ts';
import { Listed, Unfold } from '../ui/Unfold.tsx';

const ICON = { orders: 'food', cabs: 'travel', twice: 'repeat', plan: 'repeat' } as const;
/** Money to put right or put away once. It isn't in the monthly sum above it. */
const ONCE = ['double', 'part_paid', 'fees', 'price_up', 'baskets', 'free'];

/** What they could keep each month and how: one to start with, and the rest a tap away. */
export default function Ways() {
  const s = useStore();
  const did = useDid();
  const { lang } = useCopy();
  const say = waysCopy[lang];
  const now = useNow();
  const repeats = useRepeatFacts(now);
  const ledger = useMemo(() => ({ ...world(), ...repeats }), [s, did, repeats]);
  const found = useMemo(() => waysOf(ledger, now), [ledger, now.getTime()]);
  const { on, sample, ways, tips } = useTips(ledger, found, now);
  const can = useCanAsk();
  const once = useMemo(() => insightsOf(ledger, now).filter((x) => ONCE.includes(x.kind)), [ledger, now.getTime()]);
  const [open, setOpen] = useState<string>();
  const [first, ...rest] = ways;
  const total = waysTotal(ways);
  const days = hasGoal(s.goal) ? Math.floor(daysCloser(total, s.goal)) : 0;
  return (
    <Screen title={say.title} back>
      {first ? <OnPage><Total value={total} label={say.keep} color={c.saved} note={days ? say.sooner(s.goal.name, days) : undefined} /></OnPage> : <Panel><Row first icon="tab_goal" title={say.none.title} note={say.none.note} /></Panel>}
      {first ? <First key={first.id} w={first} now={now} tip={tips[first.id]} /> : null}
      {rest.length ? <Section label={say.then}><Listed items={rest.map((w, i) => ({ key: w.id, node: <Then w={w} now={now} tip={tips[w.id]} first={!i} open={open === w.id} onOpen={() => setOpen(open === w.id ? undefined : w.id)} /> }))} /></Section> : null}
      {once.length ? <Section label={say.also}>{once.map((x, i) => { const { title, note } = insightWords(x, lang); return <Row key={x.id} first={!i} icon={INSIGHT_ICON[x.kind]} title={title} note={note} onPress={() => router.push(x.go as Href)} />; })}</Section> : null}
      {can && first ? <Panel><Row first icon="shield" {...tipsCopy[lang].row[!on ? 'off' : sample ? 'sample' : 'on']} onPress={() => router.push('/sees')} /></Panel> : null}
    </Screen>
  );
}

/** The two answers to a way, the likely one last. Lowering a budget is offered only while the budget still has that much. */
function useAnswers(w: Way, now: Date): Choice[] {
  const s = useStore();
  const { lang } = useCopy();
  const say = waysCopy[lang];
  const k = s.categories.find((x) => x.id === w.budget);
  const put = (words: string, undo?: () => void) => {
    const key = wayKey(w.id, now);
    useDid.getState().say(key);
    justDid(words, () => { undo?.(); useDid.setState((x) => { const { [key]: _, ...said } = x.said; return { said }; }); });
  };
  const later = { label: say.later, onPress: () => put(say.laterSaid) };
  if (k && categoryState(k, s.spends, now).left >= w.saves) {
    const words = categoryWords(lang, k);
    return [later, { label: say.lower(words, w.saves), onPress: () => put(say.lowered(words, k.limit - w.saves), andBack(useStore, () => s.resize(k.id, -w.saves))) }];
  }
  return [later, { label: w.kind === 'twice' ? say.plans : say.see, onPress: () => router.push(w.go as Href) }];
}

/** One small step from AI. It opens its own room, because it can arrive after the page. */
const Tip = ({ say }: { say?: string }) => <Unfold open={!!say}><T color={c.sub}>{say}</T></Unfold>;

type One = { w: Way; now: Date; tip?: string };
function First({ w, now, tip }: One) {
  return w.charge ? <FirstPlan w={w} tip={tip} /> : <FirstHabit w={w} now={now} tip={tip} />;
}
function FirstHabit({ w, now, tip }: One) {
  const { lang } = useCopy();
  const { title, why } = wayWords(w, lang);
  return <Suggestion why={why} title={title} amount={w.saves} body={<Tip say={tip} />}><ChoicePair lead choices={useAnswers(w, now)} /></Suggestion>;
}
/** A plan has the same two answers here as on Home and among the repeat charges. */
function FirstPlan({ w, tip }: Omit<One, 'now'>) {
  const { lang } = useCopy();
  const { title, why } = wayWords(w, lang);
  const { steps, choices } = useRenewal(w.charge!, false);
  return <Suggestion why={why} title={steps?.title ?? title} amount={steps ? undefined : w.saves} body={steps?.body ?? <Tip say={tip} />}><ChoicePair lead={!steps} choices={choices} /></Suggestion>;
}

function Then({ w, now, tip, first, open, onOpen }: One & { first: boolean; open: boolean; onOpen: () => void }) {
  const { lang } = useCopy();
  const { title, why } = wayWords(w, lang);
  return (
    <Row first={first} icon={ICON[w.kind]} title={title} note={why} open={open} onPress={onOpen} right={<T w="s" style={COLUMN}>{rupees(w.saves)}</T>}>
      {tip ? <T color={c.sub}>{tip}</T> : null}
      {w.charge ? <PlanAnswers w={w} /> : <HabitAnswers w={w} now={now} />}
    </Row>
  );
}
/** Small ones under a row, the likely answer first. */
const Chips = ({ choices }: { choices: Choice[] }) => <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{[...choices].reverse().map((x) => <Chip key={x.label} {...x} />)}</View>;
const HabitAnswers = ({ w, now }: { w: Way; now: Date }) => <Chips choices={useAnswers(w, now)} />;
function PlanAnswers({ w }: { w: Way }) {
  const { steps, choices } = useRenewal(w.charge!, false);
  return <>{steps ? <T color={c.sub}>{steps.body}</T> : null}<Chips choices={choices} /></>;
}
