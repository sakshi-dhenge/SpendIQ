import { Redirect, router } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedScrollHandler, useAnimatedStyle, useSharedValue, type SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { homeCards, type NowCard } from '../../brain/now.ts';
import { guessed } from '../../core/budgets.ts';
import { dayName, dueDate, longDate, shortDate } from '../../core/format.ts';
import { goalState, hasGoal, missingStart } from '../../core/money.ts';
import { paceOf, type MonthPace } from '../../core/pace.ts';
import type { Category } from '../../core/types.ts';
import { Budgets } from '../../features/Budgets.tsx';
import { AddByVoice, Also, Lead } from '../../features/Lead.tsx';
import { MonthLine } from '../../features/MonthLine.tsx';
import { Question, useHomeQuestion } from '../../features/Question.tsx';
import { Sky } from '../../features/Sky.tsx';
import { useSky } from '../../features/sky.ts';
import { useRepeatFacts } from '../../features/useRepeatFacts.ts';
import { aboutCopy } from '../../i18n/about.ts';
import { homeCopy } from '../../i18n/home.ts';
import { planCopy } from '../../i18n/plan.ts';
import { useCopy } from '../../i18n/useCopy.ts';
import { categoryWords } from '../../i18n/words.ts';
import { useDid, world } from '../../state/did.ts';
import { useJobs } from '../../state/jobs.ts';
import { useNow, useStore } from '../../state/store.ts';
import { goalIcon } from '../../ui/goalIcon.ts';
import { Disc, Icon } from '../../ui/Icon.tsx';
import { Button, feedback, T, Tap } from '../../ui/kit.tsx';
import { Level } from '../../ui/Level.tsx';
import { Rolling } from '../../ui/Rolling.tsx';
import { c } from '../../ui/tokens.ts';
import { useWhenSeen } from '../../ui/useWhenSeen.ts';

const SIDE = 24;
/** The height the page was drawn for. A taller phone gets more sky, a shorter one less. */
const DRAWN = 754;

export default function Home() {
  // A spend added by voice is seen leaving the month once the page is back in view.
  const s = useWhenSeen(useStore());
  const { lang } = useCopy();
  const say = homeCopy[lang];
  const t = useNow();
  const inset = useSafeAreaInsets();
  const window = useWindowDimensions();
  const [page, setPage] = useState({ width: Math.min(window.width, 430), height: DRAWN });
  const { part } = useSky();
  const scroll = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => { scroll.value = e.contentOffset.y; });
  // White comes in behind the clock once the page moves under it.
  /** While a finger reads an earlier day, everything that belongs to today steps back. */
  const held = useSharedValue(0);
  /** How far the opening has come through the day, for the sky. It ends at the hour it is. */
  const passed = useSharedValue(0);
  const quiet = useAnimatedStyle(() => ({ opacity: 1 - 0.72 * held.value }));
  const veil = useAnimatedStyle(() => ({ opacity: Math.max(0, Math.min(1, (scroll.value - 24) / 60)) }));
  const repeats = useRepeatFacts(t);
  const jobs = useJobs();
  const did = useDid();
  const found = useMemo(() => homeCards({ ...world(), ...repeats }, t), [s, repeats, jobs, did, t.getTime()]);
  /** A smaller card they tapped takes the lead, so its answers are there. */
  const [picked, setPicked] = useState<string>();
  const [back, setBack] = useState<{ undo: () => void }>();
  const question = useHomeQuestion(found.lead ? [found.lead] : [], t);
  const pace = useMemo(() => paceOf(s.categories, s.spends, t), [s.categories, s.spends, t.getTime()]);
  /** The budget they are holding. */
  const [peek, setPeek] = useState<string>();
  const held1 = s.categories.find((k) => k.id === peek);
  const before = useRef(pace.left);
  useEffect(() => { if (before.current !== pace.left) feedback('tick'); before.current = pace.left; }, [pace.left]);
  const noPlan = guessed(s);
  // Without the start of the month nobody knows how fast the money is going.
  const unsure = missingStart(s, t);
  // Without the line there is nothing to play, so it is now from the start.
  const plays = !noPlan && !unsure;
  useEffect(() => { if (!plays) passed.value = 1; }, [plays, passed]);
  if (!s.ready) return <Redirect href="/setup" />;

  const all = [...(found.lead ? [found.lead] : []), ...found.also];
  const lead = all.find((k) => k.id === picked) ?? found.lead;
  const asks = question === 'lead' && !picked;
  const sky = Math.max(10, Math.min(130, 48 + page.height - DRAWN - Math.max(0, inset.top - 44)));

  return (
    <View style={{ flex: 1, backgroundColor: c.page }}>
      <Animated.ScrollView onScroll={onScroll} scrollEventThrottle={1} showsVerticalScrollIndicator={false} onLayout={(e) => { const { width, height } = e.nativeEvent.layout; if (width !== page.width || height !== page.height) setPage({ width, height }); }} contentContainerStyle={{ paddingBottom: 24 }}>
        <View style={{ paddingTop: Math.max(inset.top, 12) + 24, paddingHorizontal: SIDE, paddingBottom: page.height < 600 ? 44 : 66 }}>
          <Sky part={part} scroll={scroll} day={passed} />
          <Animated.View style={quiet}><T w="m" style={{ fontSize: 15, lineHeight: 20 }}>{`${dayName(t, lang)}, ${longDate(t, lang)}`}</T></Animated.View>
          {noPlan ? (
            <View style={{ gap: 18, paddingTop: 14 }}>
              <View style={{ gap: 6 }}>
                <T w="s" accessibilityRole="header" style={{ fontSize: 34, lineHeight: 41, letterSpacing: -1.1 }}>{say.start.title}</T>
                <T style={{ fontSize: 17, lineHeight: 24 }}>{say.start.text}</T>
              </View>
              <Button label={say.start.action} onPress={() => router.push('/setup?step=2')} />
            </View>
          ) : (
            <Month held={held} passed={passed} pace={held1 ? paceOf([held1], s.spends, t) : pace} only={held1} now={t} unsure={unsure} width={page.width - SIDE * 2} sky={sky} />
          )}
        </View>
        <Animated.View style={quiet}>
        {noPlan ? null : <Budgets categories={s.categories} spends={s.spends} now={t} width={page.width} onPeek={setPeek} />}
        <View style={{ paddingHorizontal: 16, gap: 16, paddingTop: noPlan ? 0 : 26 }}>
          {asks ? null : lead ? <Lead key={lead.id} card={lead} onDone={(undo) => { setPicked(undefined); setBack(undo && { undo }); }} /> : question ? null : <AddByVoice />}
          {back ? <Tap onPress={() => { back.undo(); setBack(undefined); }} style={{ minHeight: 44, alignItems: 'center', justifyContent: 'center' }}><T w="s">{planCopy[lang].undo}</T></Tap> : null}
          {question ? <Question now={t} /> : null}
        </View>
        <View style={{ paddingHorizontal: SIDE, paddingTop: 12 }}>
          <Goal now={t} width={page.width - SIDE * 2 - 44 - 14} />
          <Also cards={asks ? all.slice(0, 2) : all.filter((k) => k !== lead)} onPick={(k: NowCard) => { setPicked(k.id); }} />
        </View>
        </Animated.View>
      </Animated.ScrollView>
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 0, left: 0, right: 0, height: inset.top + 6, backgroundColor: c.page }, veil]} />
    </View>
  );
}

/** The number and the line under it. A finger on the line only draws these two again, so it stays smooth. */
function Month({ held, passed, pace, only, now, unsure, width, sky }: { held: SharedValue<number>; passed: SharedValue<number>; pace: MonthPace; /** The one budget on show. */ only?: Category; now: Date; unsure: boolean; width: number; sky: number }) {
  const { lang } = useCopy();
  const say = homeCopy[lang];
  /** An earlier day, while a finger is on the line. */
  const [read, setRead] = useState<{ day: number; spent: number }>();
  const on = (day: number) => new Date(now.getFullYear(), now.getMonth(), day);
  const left = read ? Math.round(pace.limit * (1 - read.spent)) : pace.left;
  const over = left < 0;
  return (
    <>
      <View style={{ marginLeft: -3, marginTop: 2 }}><Rolling value={Math.abs(left)} size={76} width={width + 6} color={over ? c.low : c.ink} quick={!!read} /></View>
      <T w="m" style={{ fontSize: 17, lineHeight: 23, letterSpacing: -0.1 }}>{read && read.day !== now.getDate() ? (over ? say.overOn : say.leftOn)(on(read.day)) : only ? (over ? say.overFor : say.leftFor)(categoryWords(lang, only).for) : over ? say.over(now) : unsure ? say.plan(now) : say.left}</T>
      <View style={{ height: unsure ? 16 : sky }} />
      {unsure ? <T style={{ lineHeight: 23 }}>{say.starting}</T> : <MonthLine held={held} passed={passed} pace={pace} words={only ? say.budgetPace : say.pace} today={say.today} day={(n) => shortDate(on(n), lang)} onRead={setRead} />}
    </>
  );
}

function Goal({ now, width }: { now: Date; width: number }) {
  const { goal, skips } = useWhenSeen(useStore());
  const { lang } = useCopy();
  const say = homeCopy[lang];
  const has = hasGoal(goal);
  const g = has ? goalState(goal, skips, now) : undefined;
  return (
    <Tap accessibilityLabel={g ? `${goal.name}, ${g.left > 0 ? dueDate(g.arrivesOn, now, lang) : say.goalDone}, ${say.goalPlan(g.saved, goal.target)}` : undefined} onPress={() => router.navigate('/goal')} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 68, paddingVertical: 10 }}>
      <Disc icon={goalIcon(goal.name)} saved={has} />
      {g ? (
        <View style={{ flex: 1, gap: 9 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 }}>
            <T w="s" numberOfLines={1} style={{ flexShrink: 1, letterSpacing: -0.15 }}>{goal.name}</T>
            <T w="s" color={c.saved} style={{ letterSpacing: -0.15 }}>{g.left > 0 ? dueDate(g.arrivesOn, now, lang) : say.goalDone}</T>
          </View>
          <Level fraction={g.fraction} width={width} color={c.saved} delay={420} />
        </View>
      ) : (
        <>
          <T w="s" style={{ flex: 1, letterSpacing: -0.15 }}>{aboutCopy[lang].ask.goal.title}</T>
          <Icon name="next" size={16} color={c.sub} />
        </>
      )}
    </Tap>
  );
}
