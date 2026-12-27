import { Redirect, router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useWindowDimensions, View } from 'react-native';
import Animated, { Easing, useAnimatedScrollHandler, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { dayPart, homeCards } from '../../brain/now.ts';
import { guessed, truerBudgets } from '../../core/budgets.ts';
import { dayName, dueDate, shortDate } from '../../core/format.ts';
import { goalState, hasGoal, missingStart } from '../../core/money.ts';
import { paceOf, toWatch, type MonthPace } from '../../core/pace.ts';
import type { Category } from '../../core/types.ts';
import { Budgets } from '../../features/Budgets.tsx';
import { Matter, NowMatter, Undone } from '../../features/Matters.tsx';
import { MonthLine } from '../../features/MonthLine.tsx';
import { Question, useHomeQuestion } from '../../features/Question.tsx';
import { SkyTalk } from '../../features/SkyTalk.tsx';
import { dayPassed } from '../../features/sky.ts';
import { useRepeatFacts } from '../../features/useRepeatFacts.ts';
import { aboutCopy } from '../../i18n/about.ts';
import { homeCopy } from '../../i18n/home.ts';
import { useCopy } from '../../i18n/useCopy.ts';
import { categoryWords } from '../../i18n/words.ts';
import { GoalPicture } from '../../moment/GoalPicture.tsx';
import { useDid, world } from '../../state/did.ts';
import { useJobs } from '../../state/jobs.ts';
import { useNow, useStore } from '../../state/store.ts';
import { goalIcon } from '../../ui/goalIcon.ts';
import { Icon } from '../../ui/Icon.tsx';
import { Badge, Button, feedback, Panel, T, Tap, useReducedMotion } from '../../ui/kit.tsx';
import { Level } from '../../ui/Level.tsx';
import { RevealContext, usePageReveal } from '../../ui/reveal.ts';
import { Rolling } from '../../ui/Rolling.tsx';
import { Clock, EDGE } from '../../ui/Screen.tsx';
import { c } from '../../ui/tokens.ts';
import { useWhenSeen } from '../../ui/useWhenSeen.ts';

const SIDE = EDGE + 8;
/** The height the page was drawn for. A taller phone gets more sky, a shorter one less. */
const DRAWN = 754;

export default function Home() {
  // A spend added by voice is seen leaving the month once the page is back in view.
  const s = useWhenSeen(useStore());
  const { lang } = useCopy();
  const say = homeCopy[lang];
  const t = useNow();
  const still = useReducedMotion();
  const inset = useSafeAreaInsets();
  const window = useWindowDimensions();
  const [page, setPage] = useState({ width: Math.min(window.width, 430), height: DRAWN });
  const scroll = useSharedValue(0);
  const { ref, reveal, letGo } = usePageReveal(scroll, still);
  const onScroll = useAnimatedScrollHandler({ onScroll: (e) => { scroll.value = e.contentOffset.y; }, onBeginDrag: letGo });
  useEffect(() => { dayPassed.value = still ? 1 : withDelay(220, withTiming(1, { duration: 1500, easing: Easing.inOut(Easing.cubic) })); }, [still]);
  const repeats = useRepeatFacts(t);
  const jobs = useJobs();
  const did = useDid();
  const found = useMemo(() => homeCards({ ...world(), ...repeats }, t), [s, repeats, jobs, did, t.getTime()]);
  const [open, setOpen] = useState<string>();
  const [back, setBack] = useState<{ undo: () => void }>();
  // The way back is offered until they go somewhere else.
  useFocusEffect(useCallback(() => () => setBack(undefined), []));
  const question = useHomeQuestion(found.lead ? [found.lead] : [], t);
  /** The budget they are holding, or all of them. */
  const [peek, setPeek] = useState<string>();
  const only = s.categories.find((k) => k.id === peek);
  const pace = useMemo(() => paceOf(only ? [only] : s.categories, s.spends, t), [only, s.categories, s.spends, t.getTime()]);
  const truer = useMemo(() => (s.demo ? undefined : truerBudgets(s.categories, s.spends, t)), [s.demo, s.categories, s.spends, t.getTime()]);
  const total = useRef(pace.left);
  useEffect(() => { if (only) return; if (total.current !== pace.left) feedback('tick'); total.current = pace.left; }, [pace.left, only]);
  const noPlan = guessed(s);
  const unsure = missingStart(s, t);
  if (!s.ready) return <Redirect href="/setup" />;

  const done = (undo?: () => void) => { setOpen(undefined); setBack(undo && { undo }); };
  const all = [...(found.lead ? [found.lead] : []), ...found.also].filter((k) => !(truer && k.kind === 'over'));
  // The question of the day takes the first place, so nothing else asks for a tap beside it.
  const cards = question === 'lead' ? all.slice(0, 1) : all.slice(0, 2);
  const adopt = () => {
    const before = s.categories;
    truer!.forEach(s.saveCategory);
    done(() => before.forEach(useStore.getState().saveCategory));
  };
  const sky = Math.max(16, Math.min(52, 26 + (page.height - DRAWN) / 2 - Math.max(0, inset.top - 44) / 2));

  return (
    <View style={{ flex: 1 }}>
      <Animated.ScrollView ref={ref} onScroll={onScroll} scrollEventThrottle={16} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} onLayout={(e) => { const { width, height } = e.nativeEvent.layout; if (width !== page.width || height !== page.height) setPage({ width, height }); }} contentContainerStyle={{ paddingTop: Math.max(inset.top, 12) + 18, paddingHorizontal: EDGE, paddingBottom: 24, gap: 12 }}>
        <View style={{ paddingHorizontal: SIDE - EDGE, paddingBottom: 6 }}>
          <T w="m" style={{ fontSize: 15.5, lineHeight: 21 }}>{`${dayName(t, lang)} ${say.parts[dayPart(t)]}`}</T>
          {noPlan ? (
            <View style={{ gap: 18, paddingTop: 14, paddingBottom: 12 }}>
              <View style={{ gap: 6 }}>
                <T w="s" accessibilityRole="header" style={{ fontSize: 34, lineHeight: 41, letterSpacing: -1.1 }}>{say.start.title}</T>
                <T style={{ fontSize: 17, lineHeight: 24 }}>{say.start.text}</T>
              </View>
              <Button label={say.start.action} onPress={() => router.push('/setup?step=2')} />
            </View>
          ) : <Month pace={pace} only={only} now={t} unsure={unsure} width={page.width - SIDE * 2} sky={sky} />}
        </View>
        {noPlan ? null : <SkyTalk />}
        {noPlan ? null : <Budgets categories={s.categories} spends={s.spends} now={t} width={page.width - EDGE * 2} unsure={unsure} held={peek} onPeek={setPeek} />}
        {question ? <Question now={t} /> : null}
        <Panel>
          {back ? <Undone first onUndo={() => { back.undo(); setBack(undefined); }} /> : null}
          {truer && !back ? <Matter first icon="target" title={say.guess.title} note={say.guess.note} pill={{ label: say.guess.action, onPress: adopt }} /> : null}
          <RevealContext.Provider value={reveal}>{cards.map((k, i) => <NowMatter key={k.id} card={k} first={!i && !back && !truer} main={!i && !back && !truer && question !== 'lead'} open={open === k.id} toggle={() => setOpen(open === k.id ? undefined : k.id)} onDone={done} />)}</RevealContext.Provider>
          <Goal now={t} width={page.width - EDGE * 2 - 32 - 53} first={!back && !truer && !cards.length} />
        </Panel>
      </Animated.ScrollView>
      <Clock scroll={scroll} />
    </View>
  );
}

/** The number, the month in one sentence, and the line under it. A finger on the line only draws these again, so it stays smooth. */
function Month({ pace, only, now, unsure, width, sky }: { pace: MonthPace; /** The one budget on show. */ only?: Category; now: Date; unsure: boolean; width: number; sky: number }) {
  const { lang } = useCopy();
  const say = homeCopy[lang];
  const { categories, spends } = useWhenSeen(useStore());
  /** An earlier day, while a finger is on the line. */
  const [read, setRead] = useState<{ day: number; spent: number }>();
  const on = (day: number) => new Date(now.getFullYear(), now.getMonth(), day);
  const left = read ? Math.round(pace.limit * (1 - read.spent)) : pace.left;
  const over = left < 0;
  const watch = useMemo(() => toWatch(categories, spends, now), [categories, spends, now.getTime()]);
  const words = (k?: Category) => k && categoryWords(lang, k);
  const [low, most] = [words(watch.low), words(watch.most)];
  const line = only || !most ? undefined : pace.state === 'on' ? say.line.on(low) : pace.state === 'fast' ? say.line.fast(most) : say.line.over(most, watch.over);
  return (
    <>
      <View style={{ marginLeft: -3, marginTop: 1 }}><Rolling value={Math.abs(left)} size={72} width={width + 6} quick={!!read} /></View>
      <T w="m" style={{ fontSize: 17, lineHeight: 23, letterSpacing: -0.1 }}>{read && read.day !== now.getDate() ? (over ? say.overOn : say.leftOn)(on(read.day)) : only ? (over ? say.overFor : say.leftFor)(categoryWords(lang, only).for) : over ? say.over : unsure ? say.plan(now) : say.left}</T>
      <View style={{ height: unsure ? 12 : sky }} />
      {unsure ? <T style={{ lineHeight: 23, paddingBottom: 6 }}>{say.starting}</T> : <MonthLine pace={pace} words={say.budgetPace} says={line} today={say.today} day={(n) => shortDate(on(n), lang)} onRead={setRead} />}
    </>
  );
}

function Goal({ now, width, first }: { now: Date; width: number; first?: boolean }) {
  const { goal, skips } = useWhenSeen(useStore());
  const { lang } = useCopy();
  const say = homeCopy[lang];
  const g = hasGoal(goal) ? goalState(goal, skips, now) : undefined;
  const when = g && (g.left > 0 ? dueDate(g.arrivesOn, now, lang) : say.goalDone);
  return (
    <Tap accessibilityLabel={g ? `${goal.name}, ${when}, ${say.goalPlan(g.saved, goal.target)}` : undefined} onPress={() => router.navigate('/goal')} style={{ flexDirection: 'row', alignItems: 'center', gap: 13 }}>
      {g && goal.picture ? <GoalPicture picture={goal.picture} size={40} /> : <Badge icon={goalIcon(goal.name)} saved={!!g} size={40} />}
      <View style={{ flex: 1, minHeight: 68, paddingVertical: 12, justifyContent: 'center', borderTopWidth: first ? 0 : 0.5, borderColor: c.edge }}>
        {g ? (
          <View style={{ gap: 9 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 }}>
              <T w="s" numberOfLines={1} style={{ flexShrink: 1, letterSpacing: -0.2 }}>{goal.name}</T>
              <T w="s" color={c.saved} style={{ letterSpacing: -0.2 }}>{when}</T>
            </View>
            <Level fraction={g.fraction} width={width} height={5} color={c.saved} delay={420} />
          </View>
        ) : (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <T w="s" style={{ flex: 1, letterSpacing: -0.2 }}>{aboutCopy[lang].ask.goal.title}</T>
            <Icon name="next" size={16} color={c.faint} />
          </View>
        )}
      </View>
    </Tap>
  );
}
