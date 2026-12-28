import { Redirect, router } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useWindowDimensions, View } from 'react-native';
import Animated, { Easing, useAnimatedScrollHandler, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { dayPart, homeCards } from '../../brain/now.ts';
import { guessed, truerBudgets, unplanned } from '../../core/budgets.ts';
import { dayName, dueDate, shortDate } from '../../core/format.ts';
import { goalState, hasGoal, missingStart, monthlyPlan } from '../../core/money.ts';
import { paceOf, toWatch, type MonthPace } from '../../core/pace.ts';
import type { Category } from '../../core/types.ts';
import { Budgets } from '../../features/Budgets.tsx';
import { Matter, NowMatter } from '../../features/Matters.tsx';
import { MonthLine } from '../../features/MonthLine.tsx';
import { Question, useHomeQuestion } from '../../features/Question.tsx';
import { SkyTalk } from '../../features/SkyTalk.tsx';
import { dayPassed } from '../../features/sky.ts';
import { useRepeatFacts } from '../../features/useRepeatFacts.ts';
import { aboutCopy } from '../../i18n/about.ts';
import { didCopy } from '../../i18n/did.ts';
import { homeCopy } from '../../i18n/home.ts';
import { useCopy } from '../../i18n/useCopy.ts';
import { categoryWords } from '../../i18n/words.ts';
import { GoalPicture } from '../../moment/GoalPicture.tsx';
import { useAbout } from '../../state/about.ts';
import { useDid, world } from '../../state/did.ts';
import { useJobs } from '../../state/jobs.ts';
import { andBack, justDid } from '../../state/justDid.ts';
import { useNow, useStore } from '../../state/store.ts';
import { goalIcon } from '../../ui/goalIcon.ts';
import { Badge, Button, feedback, OnPage, Panel, T, useReducedMotion } from '../../ui/kit.tsx';
import { Level } from '../../ui/Level.tsx';
import { RevealContext, usePageReveal } from '../../ui/reveal.ts';
import { Rolling } from '../../ui/Rolling.tsx';
import { Row } from '../../ui/Row.tsx';
import { Clock } from '../../ui/Screen.tsx';
import { c, EDGE, tall, TEXT } from '../../ui/tokens.ts';
import { useWhenSeen } from '../../ui/useWhenSeen.ts';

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

  const done = () => setOpen(undefined);
  const all = [...(found.lead ? [found.lead] : []), ...found.also].filter((k) => !(truer && k.kind === 'over'));
  // The question of the day takes the first place, so nothing else asks for a tap beside it.
  const cards = question === 'lead' ? all.slice(0, 1) : all.slice(0, 2);
  const adopt = () => justDid(didCopy[lang].budgets, andBack(useStore, () => truer!.forEach(s.saveCategory)));
  const sky = Math.max(16, Math.min(52, 26 + (page.height - DRAWN) / 2 - Math.max(0, inset.top - 44) / 2));

  return (
    <View style={{ flex: 1 }}>
      <Animated.ScrollView ref={ref} onScroll={onScroll} scrollEventThrottle={16} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} onLayout={(e) => { const { width, height } = e.nativeEvent.layout; if (width !== page.width || height !== page.height) setPage({ width, height }); }} contentContainerStyle={{ paddingTop: Math.max(inset.top, 12) + 16, paddingHorizontal: EDGE, paddingBottom: 24, gap: 12 }}>
        <OnPage style={{ paddingBottom: 4 }}>
          <T w="m">{`${dayName(t, lang)} ${say.parts[dayPart(t)]}`}</T>
          {noPlan ? (
            <View style={{ gap: 16, paddingTop: 12, paddingBottom: 12 }}>
              <View style={{ gap: 8 }}>
                <T size="title" w="s" accessibilityRole="header">{say.start.title}</T>
                <T>{say.start.text}</T>
              </View>
              <Button label={say.start.action} onPress={() => router.push('/setup?step=2')} />
            </View>
          ) : <Month pace={pace} only={only} now={t} unsure={unsure} width={page.width - TEXT * 2} sky={sky} />}
        </OnPage>
        {noPlan ? null : <SkyTalk />}
        {noPlan ? null : <Budgets categories={s.categories} spends={s.spends} now={t} width={page.width - EDGE * 2} unsure={unsure} held={peek} onPeek={setPeek} />}
        {question ? <Question now={t} /> : null}
        <Panel>
          {truer ? <Matter first icon="target" title={say.guess.title} note={say.guess.note} pill={{ label: say.guess.action, onPress: adopt }} /> : null}
          <RevealContext.Provider value={reveal}>{cards.map((k, i) => <NowMatter key={k.id} card={k} first={!i && !truer} main={!i && !truer && question !== 'lead'} open={open === k.id} toggle={() => setOpen(open === k.id ? undefined : k.id)} onDone={done} />)}</RevealContext.Provider>
          <Goal now={t} first={!truer && !cards.length} />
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
  const facts = useAbout((x) => x.book.facts);
  const { profile, goal } = useStore();
  const more = unplanned(categories, { pay: profile.monthlyPay, bills: facts.reduce((n, f) => n + (f.key === 'bill' ? f.value.amount : 0), 0), goal: hasGoal(goal) ? monthlyPlan(goal) : 0 });
  const words = (k?: Category) => k && categoryWords(lang, k);
  const [low, most] = [words(watch.low), words(watch.most)];
  const line = only || !most ? undefined : pace.state === 'on' ? say.line.on(low) : pace.state === 'fast' ? say.line.fast(most) : say.line.over(most, watch.over);
  return (
    <>
      <View style={{ marginLeft: -4 }}><Rolling value={Math.abs(left)} size={72} width={width + 8} quick={!!read} /></View>
      <T w="m">{read && read.day !== now.getDate() ? (over ? say.overOn : say.leftOn)(on(read.day)) : only ? (over ? say.overFor : say.leftFor)(categoryWords(lang, only).for) : over ? say.over : unsure ? say.plan(now) : say.left}</T>
      <View style={{ height: unsure ? 12 : sky }} />
      {unsure ? <T style={{ paddingBottom: 8 }}>{say.starting(more)}</T> : <MonthLine pace={pace} words={say.budgetPace} says={line} today={say.today} day={(n) => shortDate(on(n), lang)} onRead={setRead} />}
    </>
  );
}

function Goal({ now, first }: { now: Date; first?: boolean }) {
  const { goal, skips } = useWhenSeen(useStore());
  const { lang } = useCopy();
  const say = homeCopy[lang];
  const open = () => router.navigate('/goal');
  if (!hasGoal(goal)) return <Row first={first} icon="target" title={aboutCopy[lang].ask.goal.title} onPress={open} />;
  const g = goalState(goal, skips, now);
  const when = g.left > 0 ? dueDate(g.arrivesOn, now, lang) : say.goalDone;
  return (
    <Row
      first={first} label={`${goal.name}, ${when}, ${say.goalPlan(g.saved, goal.target)}`} onPress={open}
      icon={goal.picture ? <GoalPicture picture={goal.picture} size={tall.picture} /> : <Badge icon={goalIcon(goal.name)} saved />}
      title={<T w="m" numberOfLines={1}>{goal.name}</T>} note={<View style={{ paddingTop: 8 }}><Level fraction={g.fraction} color={c.saved} delay={420} /></View>}
      right={<T w="s" color={c.saved}>{when}</T>} />
  );
}
