import { GestureDetector } from 'react-native-gesture-handler';
import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';
import { dueDate, longDate, rupees } from '../../core/format.ts';
import { read } from '../../core/about.ts';
import { countsAsSpent, dailyPlan, dayKey, goalState, hasGoal, monthlyPlan, type GoalState, toGoal } from '../../core/money.ts';
import type { Goal, Skip, Spend } from '../../core/types.ts';
import { Coach } from '../../features/Coach.tsx';
import { OnSky } from '../../features/OnSky.tsx';
import { useGoalStep } from '../../features/start/useGoalStep.tsx';
import { itemWords } from '../../i18n/items.ts';
import type { ScreenCopy } from '../../i18n/screens.ts';
import { useCopy } from '../../i18n/useCopy.ts';
import { GoalPicture } from '../../moment/GoalPicture.tsx';
import { useAbout } from '../../state/about.ts';
import { useNow, useStore } from '../../state/store.ts';
import { Screen } from '../../ui/Screen.tsx';
import { goalIcon } from '../../ui/goalIcon.ts';
import { Amount, Badge, Button, feedback, OnPage, Row, Section, T, Tap, useDayDrag, useReducedMotion } from '../../ui/kit.tsx';
import { Reveal } from '../../ui/Reveal.tsx';
import { c } from '../../ui/tokens.ts';

const H = 176;
/** Room above the line for the date and half its handle. */
const TOP = 44;
const KNOB = 32;
/** The handle stays inside the page's margin, even at the last day. */
const INSET = KNOB / 2;
/** The plan's own part of the savings, a quieter green than what they skipped. */
const PLAN = '#9bcfb6';

/** The extra saving moves in steps of round money, about a twentieth of what the plan already takes. */
const STEPS = [50, 100, 250, 500, 1000, 2500, 5000, 10_000];

/** Says the extra amount in something the person actually does: their own usual late order. */
function usualOrder(spends: Spend[]) {
  const late = spends.filter((s) => s.categoryId === 'food' && countsAsSpent(s) && new Date(s.at).getHours() >= 20);
  return late.length < 4 ? 0 : late.reduce((n, s) => n + s.amount, 0) / late.length;
}

function inOrders(extra: number, usual: number, say: ScreenCopy['goal']): string | undefined {
  if (!usual || extra <= 0) return undefined;
  const perWeek = (extra * 7) / 30 / usual;
  return perWeek >= 0.75
    ? say.fewerAWeek(Math.round(perWeek))
    : say.fewerEvery(Math.max(2, Math.round(1 / perWeek)));
}

export default function GoalScreen() {
  return hasGoal(useStore((s) => s.goal)) ? <Progress /> : <Choose />;
}

/** No goal yet, so the page asks for one, the way the first run does. */
function Choose() {
  const { lang } = useCopy();
  const still = useReducedMotion();
  const book = useAbout((s) => s.book);
  // They may have named it somewhere else without an amount or a date. Then only the missing part is asked.
  const [known] = useState(() => read(book, ['goal', 'goalWhy'], new Date()).have);
  const { card: { at, ...card }, page, actions } = useGoalStep({ lang, still, known: { ...known.goal, why: known.goalWhy }, next: (told) => useAbout.getState().tell(told, 'said') });
  const inset = useSafeAreaInsets();
  return (
    <OnSky tab>
      <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: Math.max(inset.top, 12) + 24, paddingHorizontal: 24, paddingBottom: 28 }}>
        <Coach {...card} at={at} still={still} />
        {page ? <View style={{ paddingTop: 28 }}>{page}</View> : null}
      </ScrollView>
      {actions ? <View style={{ paddingHorizontal: 24, paddingTop: 8, paddingBottom: 30 }}>{actions}</View> : null}
    </OnSky>
  );
}

function Progress() {
  const goal = useStore((s) => s.goal);
  const skips = useStore((s) => s.skips);
  const { lang, copy } = useCopy();
  const say = copy.goal;
  const t = useNow();
  const g = goalState(goal, skips, t);
  const start = useMemo(() => new Date(`${goal.startedOn}T00:00:00`), [goal.startedOn]);
  const gone = Math.max(0, Math.round((new Date(t.getFullYear(), t.getMonth(), t.getDate()).getTime() - start.getTime()) / 86_400_000));
  // Only what really went to the goal. The rest of a skip stayed in its budget.
  const mine = useMemo(() => skips.filter((s) => new Date(s.at) >= start && toGoal(s) > 0).map((s) => ({ ...s, amount: toGoal(s) })), [skips, start]);
  /** While they hold "Things you skipped", the page shows the goal as it would be without them. */
  const [without, setWithout] = useState(false);
  const share = (n: number) => `${Math.min(100, (n / goal.target) * 100)}%` as const;

  const source = (colour: string, name: string, note: string, n: number) => (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44 }}>
      <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colour }} />
      <T w="m" style={{ flexShrink: 1 }}>{name}</T>
      <T size="small" color={c.sub} style={{ flex: 1 }}>{note}</T>
      <Amount value={n} w="s" />
    </View>
  );
  return (
    <Screen tab title={goal.name} right={goal.picture ? <GoalPicture picture={goal.picture} size={44} /> : <Badge icon={goalIcon(goal.name)} saved size={44} />}>
      <OnPage><Projection goal={goal} g={g} t={t} start={start} gone={gone} mine={mine} without={without} /></OnPage>
      <Section label={say.from}>
        <View style={{ height: 8, borderRadius: 4, backgroundColor: c.track, flexDirection: 'row', gap: 2, overflow: 'hidden', marginTop: 12, marginBottom: 6 }}>
          <View style={{ width: share(g.fromPlan), backgroundColor: PLAN }} />
          <View style={{ width: share(Math.min(g.fromSkips, goal.target - g.fromPlan)), backgroundColor: c.saved, opacity: without ? 0 : 1 }} />
        </View>
        {source(PLAN, say.plan, say.days(gone), Math.round(g.fromPlan))}
        <Tap disabled={!mine.length} accessibilityLabel={`${say.skips}, ${rupees(g.fromSkips)}`} onPressIn={() => { feedback('tick'); setWithout(true); }} onPressOut={() => setWithout(false)}>{source(c.saved, say.skips, '', g.fromSkips)}</Tap>
      </Section>
      <Section label={say.list}>
        {mine.length ? [...mine].reverse().map((s, i) => <Row key={s.id} first={!i} title={itemWords(lang, s.item)} note={dayKey(new Date(s.at)) === dayKey(t) ? copy.today : longDate(new Date(s.at), lang)} right={<T w="s" color={c.saved}>{rupees(s.amount)}</T>} />) : <T color={c.sub} style={{ paddingVertical: 12 }}>{say.listEmpty}</T>}
      </Section>
      <OnPage><T size="small" color={c.onSky}>{say.simulated}</T></OnPage>
    </Screen>
  );
}

function Projection({ goal, g: real, t, start, gone, mine, without }: { goal: Goal; g: GoalState; t: Date; start: Date; gone: number; mine: Skip[]; without: boolean }) {
  const { lang, copy } = useCopy();
  const say = copy.goal;
  const spends = useStore((s) => s.spends);
  const usual = useMemo(() => usualOrder(spends), [spends]);
  const [w, setW] = useState(326);
  /** How many steps more than planned they are trying out. */
  const [more, setMore] = useState(0);
  const plain = goalState(goal, [], t);
  const g = without ? plain : real;
  const plan = dailyPlan(goal);
  const aMonth = monthlyPlan(goal);
  const by = STEPS.find((n) => n >= aMonth / 20) ?? STEPS.at(-1)!;
  const daysAt = (k: number) => Math.min(real.daysLeft, Math.max(1, Math.ceil(real.left / (plan + (k * by) / 30))));
  /** Up to four times the plan. */
  const most = Math.ceil((plan * 90) / by);
  const soonest = daysAt(most);
  const days = without ? plain.daysLeft : daysAt(more);
  const extra = days < g.daysLeft ? more * by : 0;
  // Room for the later date as well, so both forecasts share one line of time.
  const span = Math.max(1, gone + plain.daysLeft);
  const x = (d: number) => (d / span) * (w - INSET);
  const y = (n: number) => H - 2 - (Math.min(n, goal.target) / goal.target) * (H - 2 - TOP);
  const [history, planned] = useMemo(() => [mine, []].map((mine: Skip[]) => {
    const steps = [`M0 ${y(0)}`];
    for (let d = 1; d <= gone; d++) {
      const cut = dayKey(new Date(start.getFullYear(), start.getMonth(), start.getDate() + d));
      const saved = d * plan + mine.filter((s) => dayKey(new Date(s.at)) <= cut).reduce((n, s) => n + s.amount, 0);
      steps.push(`L${x(d).toFixed(1)} ${y(saved).toFixed(1)}`);
    }
    return steps.join(' ');
  }), [gone, start, plan, mine, w, span, goal.target]);
  const eta = new Date(t.getFullYear(), t.getMonth(), t.getDate() + days);
  const done = g.left === 0;
  const pan = useDayDrag(w - INSET, span, gone + soonest, (day, previous) => {
    const steps = (d: number) => (d >= real.daysLeft ? 0 : Math.min(most, Math.max(0, Math.round(((real.left / d - plan) * 30) / by))));
    const k = steps(day - gone);
    if (!(previous < 0 ? more : steps(previous - gone)) !== !k) feedback('tick');
    setMore(k);
  });
  const step = (n: number) => setMore(Math.min(most, Math.max(0, more + n)));
  const still = useReducedMotion();
  const drawnTo = useSharedValue(still ? 1 : 0);
  const ahead = useSharedValue(still ? 1 : 0);
  useEffect(() => {
    if (still) return;
    drawnTo.value = withDelay(80, withTiming(1, { duration: 620, easing: Easing.out(Easing.cubic) }));
    ahead.value = withDelay(260, withSpring(1, { damping: 15, stiffness: 180, mass: 0.7 }));
  }, [still, drawnTo, ahead]);
  const future = useAnimatedStyle(() => ({ opacity: Math.min(1, ahead.value) }));
  const [ex, ey] = [x(gone + days), y(goal.target)];
  // The date glides to where it would be. While the page is being measured it only takes its place.
  const at = useSharedValue(ex);
  const seen = useRef(w);
  useEffect(() => { at.value = still || seen.current !== w ? ex : withSpring(ex, { damping: 30, stiffness: 520, mass: 0.7 }); seen.current = w; }, [ex, w, still, at]);
  const knob = useAnimatedStyle(() => ({ opacity: Math.min(1, ahead.value * 1.5), transform: [{ translateX: at.value }, { scale: 0.5 + 0.5 * ahead.value }] }));
  const flag = useAnimatedStyle(() => ({ transform: [{ translateX: Math.min(w - 90 + 22, Math.max(0, at.value - 45)) }] }), [w]);
  const post = useAnimatedStyle(() => ({ transform: [{ translateX: at.value }] }));
  const other = useSharedValue(0);
  useEffect(() => { other.value = withTiming(without ? 1 : 0, { duration: still ? 0 : 240, easing: Easing.out(Easing.cubic) }); }, [without, still, other]);
  const mineShown = useAnimatedStyle(() => ({ opacity: 1 - other.value }));
  const planShown = useAnimatedStyle(() => ({ opacity: other.value }));
  const tint = extra ? c.saved : c.ink;
  const drawn = (path: string, saved: number, colour: string) => (
    <Svg width={w} height={H}>
      {gone ? <Path d={path} fill="none" stroke={colour} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" /> : null}
      <Circle cx={x(gone)} cy={y(saved)} r={6} fill={colour} stroke={c.page} strokeWidth={3} />
    </Svg>
  );
  return (
    <>
      <View>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 10, flexWrap: 'wrap', marginLeft: -2 }}>
          <Amount value={g.saved} w="s" style={{ fontSize: 60, lineHeight: 68, letterSpacing: -2.8 }} />
          <T w="m" color={c.onSky}>{copy.of(goal.target)}</T>
        </View>
        <GestureDetector gesture={pan} touchAction="pan-y">
          <View
            accessible
            accessibilityRole={done ? 'image' : 'adjustable'}
            accessibilityLabel={say.chart(g.saved, done ? undefined : eta, extra)}
            accessibilityActions={done ? undefined : [{ name: 'increment' }, { name: 'decrement' }]}
            onAccessibilityAction={(e) => step(e.nativeEvent.actionName === 'increment' ? -1 : 1)}
            onLayout={(e) => setW(e.nativeEvent.layout.width)}
            style={{ height: H, marginTop: 4 }}>
            <View pointerEvents="none">
              <Svg width={w} height={H} style={{ position: 'absolute' }}><Path d={`M0 ${H - 2}H${w}`} stroke={c.line} strokeWidth={1.5} /></Svg>
              {done ? null : (
                <Animated.View style={[{ position: 'absolute' }, future]}>
                  <Animated.View style={[{ position: 'absolute' }, planShown]}>
                    <Svg width={w} height={H}><Path d={`M${x(gone)} ${y(plain.saved)}L${x(gone + plain.daysLeft)} ${ey}`} stroke={c.faint} strokeWidth={2} strokeDasharray="0.1 6" strokeLinecap="round" /></Svg>
                  </Animated.View>
                  <Animated.View style={mineShown}>
                    <Svg width={w} height={H}>
                      {extra ? <Path d={`M${x(gone)} ${y(real.saved)}L${x(gone + real.daysLeft)} ${ey}`} stroke={c.step} strokeWidth={2} strokeDasharray="0.1 6" strokeLinecap="round" /> : null}
                      <Path d={`M${x(gone)} ${y(real.saved)}L${x(gone + daysAt(more))} ${ey}`} stroke={extra ? c.saved : c.faint} strokeWidth={2} strokeDasharray="0.1 6" strokeLinecap="round" />
                    </Svg>
                  </Animated.View>
                  <Animated.View style={[{ position: 'absolute', left: -0.75, top: ey, width: 1.5, height: H - 2 - ey, backgroundColor: extra ? c.saved : c.edge }, post]} />
                </Animated.View>
              )}
              <Reveal at={drawnTo} width={w} height={H}>
                <Animated.View style={[{ position: 'absolute' }, planShown]}>{drawn(planned, plain.saved, c.faint)}</Animated.View>
                <Animated.View style={mineShown}>{drawn(history, real.saved, c.saved)}</Animated.View>
              </Reveal>
              {done ? null : (
                <>
                  <Animated.View style={[{ position: 'absolute', left: -KNOB / 2, top: ey - KNOB / 2, width: KNOB, height: KNOB, borderRadius: KNOB / 2, backgroundColor: c.page, borderWidth: 1.5, borderColor: tint, alignItems: 'center', justifyContent: 'center' }, knob]}>
                    <Svg width={18} height={12}><Path d="M6 2 2 6l4 4M12 2l4 4-4 4" stroke={tint} strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" fill="none" /></Svg>
                  </Animated.View>
                  <Animated.View style={[{ position: 'absolute', top: 0, left: 0, width: 90, alignItems: 'center' }, flag]}><T w="s" color={tint}>{dueDate(eta, t, lang)}</T></Animated.View>
                </>
              )}
            </View>
          </View>
        </GestureDetector>
        <T size="small" color={c.onSky} style={{ marginTop: 6 }}>{say.started(start)}</T>
      </View>
      {done ? (
        <View style={{ gap: 16, paddingTop: 8 }}>
          <View style={{ gap: 2 }}><T w="s" size="h1">{say.done}</T><T color={c.onSky}>{say.doneNote}</T></View>
          <Button label={say.next} onPress={() => router.push('/setup?step=4')} />
        </View>
      ) : (
        <View accessibilityLiveRegion="polite" style={{ paddingTop: 10, minHeight: 104 }}>
          <T w="s" style={{ fontSize: 22, lineHeight: 29, letterSpacing: -0.5 }}>
            {extra ? say.sooner(extra, g.daysLeft - days) : say.pace(aMonth, eta)}
          </T>
          <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 40 }}>
            <T color={c.onSky} style={{ flex: 1 }}>{extra ? inOrders(extra, usual, say) ?? say.tryAnother : say.drag}</T>
            {extra ? <Tap onPress={() => setMore(0)} style={{ minHeight: 44, paddingLeft: 12, justifyContent: 'center' }}><T w="s">{say.reset}</T></Tap> : null}
          </View>
        </View>
      )}
    </>
  );
}
