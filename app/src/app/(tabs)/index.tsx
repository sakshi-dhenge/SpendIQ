import { Redirect, router } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useWindowDimensions, View } from 'react-native';
import Animated, { Easing, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { homeCards, type NowCard } from '../../brain/now.ts';
import { guessed } from '../../core/budgets.ts';
import { dayName, longDate } from '../../core/format.ts';
import { countable, goalState, hasGoal, missingStart, monthState } from '../../core/money.ts';
import { Budgets } from '../../features/Budgets.tsx';
import { Also, Lead } from '../../features/Lead.tsx';
import { Question, useHomeQuestion } from '../../features/Question.tsx';
import { Sky } from '../../features/Sky.tsx';
import { SkyTalk } from '../../features/SkyTalk.tsx';
import { useSky } from '../../features/sky.ts';
import { useRepeatFacts } from '../../features/useRepeatFacts.ts';
import { aboutCopy } from '../../i18n/about.ts';
import { homeCopy } from '../../i18n/home.ts';
import { planCopy } from '../../i18n/plan.ts';
import { useCopy } from '../../i18n/useCopy.ts';
import { categoryWords } from '../../i18n/words.ts';
import { GoalBanner } from '../../moment/GoalPicture.tsx';
import { useDid, world } from '../../state/did.ts';
import { useJobs } from '../../state/jobs.ts';
import { useNow, useStore } from '../../state/store.ts';
import { goalIcon } from '../../ui/goalIcon.ts';
import { Icon } from '../../ui/Icon.tsx';
import { Badge, Button, Card, feedback, T, Tap } from '../../ui/kit.tsx';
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
  /** How far the opening has come through the day, for the sky. It ends at the hour it is. */
  const passed = useSharedValue(0);
  useEffect(() => { passed.value = withDelay(220, withTiming(1, { duration: 1500, easing: Easing.inOut(Easing.cubic) })); }, [passed]);
  // White comes in behind the clock once the page moves under it.
  const veil = useAnimatedStyle(() => ({ opacity: Math.max(0, Math.min(1, (scroll.value - 24) / 60)) }));
  const repeats = useRepeatFacts(t);
  const jobs = useJobs();
  const did = useDid();
  const found = useMemo(() => homeCards({ ...world(), ...repeats }, t), [s, repeats, jobs, did, t.getTime()]);
  /** A smaller card they tapped takes the lead, so its answers are there. */
  const [picked, setPicked] = useState<string>();
  const [back, setBack] = useState<{ undo: () => void }>();
  const question = useHomeQuestion(found.lead ? [found.lead] : [], t);
  /** The budget they are holding, or all of them. */
  const [peek, setPeek] = useState<string>();
  const only = s.categories.find((k) => k.id === peek);
  const shown = only ? [only] : s.categories;
  const month = monthState(shown, s.spends, t);
  const total = monthState(s.categories, s.spends, t).left;
  const before = useRef(total);
  useEffect(() => { if (before.current !== total) feedback('tick'); before.current = total; }, [total]);
  const noPlan = guessed(s);
  const unsure = missingStart(s, t);
  if (!s.ready) return <Redirect href="/setup" />;

  const all = [...(found.lead ? [found.lead] : []), ...found.also];
  const lead = all.find((k) => k.id === picked) ?? found.lead;
  const asks = question === 'lead' && !picked;
  const over = month.left < 0;
  // Money set aside for a plan has left the budgets, but nobody has spent it yet.
  const aside = countable(s.spends, t).filter((x) => x.source === 'plan' && shown.some((k) => k.id === x.categoryId)).reduce((n, x) => n + x.amount, 0);
  const sky = Math.max(14, Math.min(100, 30 + page.height - DRAWN - Math.max(0, inset.top - 44)));

  return (
    <View style={{ flex: 1, backgroundColor: c.page }}>
      <Animated.ScrollView onScroll={onScroll} scrollEventThrottle={1} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} onLayout={(e) => { const { width, height } = e.nativeEvent.layout; if (width !== page.width || height !== page.height) setPage({ width, height }); }} contentContainerStyle={{ paddingBottom: 24 }}>
        <View style={{ paddingTop: Math.max(inset.top, 12) + 24, paddingHorizontal: SIDE, paddingBottom: 60 }}>
          <Sky part={part} scroll={scroll} day={passed} />
          <T w="m" style={{ fontSize: 15, lineHeight: 20 }}>{`${dayName(t, lang)}, ${longDate(t, lang)}`}</T>
          {noPlan ? (
            <View style={{ gap: 18, paddingTop: 14 }}>
              <View style={{ gap: 6 }}>
                <T w="s" accessibilityRole="header" style={{ fontSize: 34, lineHeight: 41, letterSpacing: -1.1 }}>{say.start.title}</T>
                <T style={{ fontSize: 17, lineHeight: 24 }}>{say.start.text}</T>
              </View>
              <Button label={say.start.action} onPress={() => router.push('/setup?step=2')} />
            </View>
          ) : (
            <>
              <View style={{ marginLeft: -3, marginTop: 2 }}><Rolling value={Math.abs(month.left)} size={76} width={page.width - SIDE * 2 + 6} /></View>
              <T w={over ? 's' : 'm'} style={{ fontSize: 17, lineHeight: 23, letterSpacing: -0.1 }}>{only ? (over ? say.overFor : say.leftFor)(categoryWords(lang, only).for) : over ? say.over(t) : unsure ? say.plan(t) : say.left}</T>
              <T style={{ fontSize: 15, lineHeight: 21, marginTop: 3 }}>{unsure && !over ? say.starting : say.spentOf(month.spent - aside, aside, month.limit, month.daysToGo)}</T>
              <View style={{ height: sky }} />
              <View style={{ marginHorizontal: -8 }}><SkyTalk /></View>
            </>
          )}
        </View>
        {noPlan ? null : <Budgets categories={s.categories} spends={s.spends} now={t} width={page.width} unsure={unsure} onPeek={setPeek} />}
        <View style={{ paddingHorizontal: 16, gap: 16, paddingTop: noPlan ? 0 : 26 }}>
          {asks ? null : lead ? <Lead key={lead.id} card={lead} onDone={(undo) => { setPicked(undefined); setBack(undo && { undo }); }} /> : null}
          {back ? <Tap onPress={() => { back.undo(); setBack(undefined); }} style={{ minHeight: 44, alignItems: 'center', justifyContent: 'center' }}><T w="s">{planCopy[lang].undo}</T></Tap> : null}
          {question ? <Question now={t} /> : null}
          <Goal now={t} />
          <Also cards={asks ? all.slice(0, 2) : all.filter((k) => k !== lead)} onPick={(k: NowCard) => { setPicked(k.id); }} />
        </View>
      </Animated.ScrollView>
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 0, left: 0, right: 0, height: inset.top + 6, backgroundColor: c.page }, veil]} />
    </View>
  );
}

function Goal({ now }: { now: Date }) {
  const { goal, skips } = useWhenSeen(useStore());
  const { lang } = useCopy();
  const say = homeCopy[lang];
  const g = hasGoal(goal) ? goalState(goal, skips, now) : undefined;
  return (
    <Tap onPress={() => router.navigate('/goal')}>
      <Card plain>
        {g ? <GoalBanner picture={goal.picture} /> : null}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 68, paddingHorizontal: 18, paddingVertical: 14 }}>
          {g && goal.picture ? null : <Badge icon={goalIcon(goal.name)} saved={!!g} />}
          {g ? (
            <View style={{ flex: 1, gap: 2 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 }}>
                <T w="s" style={{ flexShrink: 1, letterSpacing: -0.15 }}>{goal.name}</T>
                <T w="s" color={c.saved} style={{ letterSpacing: -0.15 }}>{g.left > 0 ? say.goalSaved(Math.floor(g.fraction * 100)) : say.goalDone}</T>
              </View>
              <T size="small" color={c.sub}>{say.goalPlan(g.saved, goal.target)}</T>
            </View>
          ) : (
            <>
              <T w="s" style={{ flex: 1, letterSpacing: -0.15 }}>{aboutCopy[lang].ask.goal.title}</T>
              <Icon name="next" size={16} color={c.sub} />
            </>
          )}
        </View>
      </Card>
    </Tap>
  );
}
