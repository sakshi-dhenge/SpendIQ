import { router, type Href } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { insightsOf } from '../brain/insights/index.ts';
import { waysOf, waysTotal, wayKey, type Way } from '../brain/ways.ts';
import { rupees } from '../core/format.ts';
import { categoryState } from '../core/money.ts';
import { INSIGHT_ICON } from '../features/insightIcon.ts';
import { ChoicePair, useRenewal, type Choice } from '../features/Renewal.tsx';
import { useRepeatFacts } from '../features/useRepeatFacts.ts';
import { insightWords } from '../i18n/insights.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { waysCopy, wayWords } from '../i18n/ways.ts';
import { categoryWords } from '../i18n/words.ts';
import { useDid, world } from '../state/did.ts';
import { andBack, justDid } from '../state/justDid.ts';
import { useNow, useStore } from '../state/store.ts';
import { Chip, COLUMN, OnPage, Panel, Section, T, useReducedMotion } from '../ui/kit.tsx';
import type { IconName } from '../ui/Icon.tsx';
import { Row } from '../ui/Row.tsx';
import { Screen } from '../ui/Screen.tsx';
import { Total } from '../ui/Total.tsx';
import { c } from '../ui/tokens.ts';
import { Beside, Listed, Unfold } from '../ui/Unfold.tsx';

const ICON = { habit: 'food', cabs: 'travel', twice: 'repeat', plan: 'repeat', card: 'cash' } as const;
const HABIT_ICON: Partial<Record<string, IconName>> = { cab: 'travel', online: 'shopping', store: 'shopping', fun: 'ticket' };
const iconOf = (w: Way) => (w.kind === 'habit' && HABIT_ICON[String(w.facts.of)]) || ICON[w.kind];
/** Money to put right or put away once. It isn't in the monthly sum above it. */
const ONCE = ['double', 'part_paid', 'fees', 'price_up', 'baskets'];

/** What they could keep each month and how: one to start with, and the rest a tap away. */
export default function Ways() {
  const s = useStore();
  const did = useDid();
  const { lang } = useCopy();
  const say = waysCopy[lang];
  const now = useNow();
  const repeats = useRepeatFacts(now);
  const ledger = useMemo(() => ({ ...world(), ...repeats }), [s, did, repeats]);
  const ways = useMemo(() => waysOf(ledger, now), [ledger, now.getTime()]);
  const once = useMemo(() => insightsOf(ledger, now).filter((x) => ONCE.includes(x.kind)), [ledger, now.getTime()]);
  const [open, setOpen] = useState<string>();
  const [first, ...rest] = ways;
  const total = waysTotal(ways);
  const turn = (id: string) => () => setOpen(open === id ? undefined : id);
  return (
    <Screen title={say.title} back>
      {first ? <OnPage><Total value={total} label={say.keep} /></OnPage> : <Panel><Row first icon="tab_goal" title={say.none.title} note={say.none.note} /></Panel>}
      {first ? <First key={first.id} w={first} now={now} /> : null}
      {rest.length ? <Panel><Listed items={rest.map((w, i) => ({ key: w.id, node: <Then w={w} now={now} first={!i} open={open === w.id} onOpen={turn(w.id)} /> }))} /></Panel> : null}
      {once.length ? (
        <Section label={say.also}>
          {once.map((x, i) => {
            const { title, note, action } = insightWords(x, lang);
            return <Row key={x.id} first={!i} icon={INSIGHT_ICON[x.kind]} title={title} label={`${title}. ${note}`} open={open === x.id} onPress={turn(x.id)}><Why>{note}</Why><ChoicePair choices={[{ label: action ?? say.see, onPress: () => router.push(x.go as Href) }]} /></Row>;
          })}
        </Section>
      ) : null}
      {first ? <Panel><Row first title={say.start.note} label={`${say.start.note}. ${say.start.title}`} onPress={() => router.push({ pathname: '/ask', params: { q: say.start.title } })} /></Panel> : null}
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
  return [later, { label: w.kind === 'twice' ? say.plans : w.kind === 'card' ? say.theCard : say.see, onPress: () => router.push(w.go as Href) }];
}

type One = { w: Way; now: Date };
type Steps = ReturnType<typeof useRenewal>['steps'];
const Why = ({ children }: { children: string }) => <T size="small" color={c.sub}>{children}</T>;
const said = (title: string, w: Way, why: string) => `${title}, ${rupees(w.saves)}. ${why}`;

const First = ({ w, now }: One) => (w.charge ? <FirstPlan w={w} /> : <FirstHabit w={w} now={now} />);
const FirstHabit = ({ w, now }: One) => <Lead w={w} choices={useAnswers(w, now)} />;
/** A plan has the same two answers here as on Home and among the repeat charges. */
function FirstPlan({ w }: Omit<One, 'now'>) {
  const { steps, choices } = useRenewal(w.charge!, false);
  return <Lead w={w} steps={steps} choices={choices} />;
}
/** The one to start with shows its button at once. Why, and the other answer, come when it is opened. */
function Lead({ w, steps, choices: [other, main] }: { w: Way; steps?: Steps; choices: Choice[] }) {
  const { lang } = useCopy();
  const still = useReducedMotion();
  const [asked, setAsked] = useState(false);
  const { title, why } = wayWords(w, lang);
  const open = asked || !!steps;
  // With the steps on show, the other answer is the way back from them.
  const turn = () => { setAsked(!open); if (steps) other.onPress(); };
  return (
    <Panel>
      <Row
        first title={title} label={said(title, w, why)} right={<T w="s" style={COLUMN}>{rupees(w.saves)}</T>} open={open} onPress={turn}
        below={(
          <>
            <Unfold open={open}><View style={{ paddingBottom: 12 }}><Why>{steps?.body ?? why}</Why></View></Unfold>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              <Chip {...main} on={!steps} />
              {open ? <Beside from={still ? 0 : -8}><Chip {...other} /></Beside> : null}
            </View>
          </>
        )} />
    </Panel>
  );
}

function Then({ w, now, first, open, onOpen }: One & { first: boolean; open: boolean; onOpen: () => void }) {
  const { lang } = useCopy();
  const { title, why } = wayWords(w, lang);
  return (
    <Row first={first} icon={iconOf(w)} title={title} label={said(title, w, why)} open={open} onPress={onOpen} right={<T w="s" style={COLUMN}>{rupees(w.saves)}</T>}>
      {w.charge ? <PlanAnswers w={w} why={why} /> : <HabitAnswers w={w} now={now} why={why} />}
    </Row>
  );
}
const HabitAnswers = ({ w, now, why }: One & { why: string }) => <><Why>{why}</Why><ChoicePair choices={useAnswers(w, now)} /></>;
function PlanAnswers({ w, why }: { w: Way; why: string }) {
  const { steps, choices } = useRenewal(w.charge!, false);
  return <><Why>{steps?.body ?? why}</Why><ChoicePair choices={choices} /></>;
}
