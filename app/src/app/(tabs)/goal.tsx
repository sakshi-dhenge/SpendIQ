import { GestureDetector } from 'react-native-gesture-handler';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Line, Path } from 'react-native-svg';
import { longDate, rupees, shortDate } from '../../core/format.ts';
import { read } from '../../core/about.ts';
import { countsAsSpent, dailyPlan, dayKey, goalState, hasGoal, type GoalState, toGoal } from '../../core/money.ts';
import type { Goal, Skip, Spend } from '../../core/types.ts';
import { SkipRow } from '../../features/SpendRow.tsx';
import { StartCard } from '../../features/start/StartCard.tsx';
import { useGoalStep } from '../../features/start/useGoalStep.tsx';
import type { ScreenCopy } from '../../i18n/screens.ts';
import { useCopy } from '../../i18n/useCopy.ts';
import { useAbout } from '../../state/about.ts';
import { useNow, useStore } from '../../state/store.ts';
import { Screen } from '../../ui/Screen.tsx';
import { Amount, Button, Card, feedback, T, Tap, useDayDrag, useReducedMotion } from '../../ui/kit.tsx';
import { c } from '../../ui/tokens.ts';

const H = 148;
const TOP = 34;

/** Says an extra daily amount in something the person actually does: their own usual late order. */
function usualOrder(spends: Spend[]) {
  const late = spends.filter((s) => s.categoryId === 'food' && countsAsSpent(s) && new Date(s.at).getHours() >= 20);
  return late.length < 4 ? 0 : late.reduce((n, s) => n + s.amount, 0) / late.length;
}

function inOrders(extra: number, usual: number, say: ScreenCopy['goal']): string | undefined {
  if (!usual || extra <= 0) return undefined;
  const perWeek = (extra * 7) / usual;
  return perWeek >= 0.75
    ? say.fewerAWeek(Math.round(perWeek))
    : say.fewerEvery(Math.max(2, Math.round(1 / perWeek)));
}

export default function GoalScreen() {
  return hasGoal(useStore((s) => s.goal)) ? <Progress /> : <Choose />;
}

/** No goal yet, so the page asks for one, the way the first run does. */
function Choose() {
  const { lang, copy } = useCopy();
  const still = useReducedMotion();
  const book = useAbout((s) => s.book);
  // They may have named it somewhere else without an amount or a date. Then only the missing part is asked.
  const [known] = useState(() => read(book, ['goal', 'goalWhy'], new Date()).have);
  const { card: { at, ...card }, page } = useGoalStep({ lang, still, known: { ...known.goal, why: known.goalWhy }, next: (told) => useAbout.getState().tell(told, 'said') });
  return (
    <Screen tab title={copy.tabs.goals}>
      <StartCard {...card} at={at} still={still} />
      {page}
    </Screen>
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
  const share = (n: number) => `${Math.min(100, (n / goal.target) * 100)}%` as const;

  return (
    <Screen tab title={goal.name}>
      <Projection goal={goal} g={g} t={t} start={start} gone={gone} mine={mine} />
      <Card style={{ padding: 18, gap: 14 }}>
        <T w="s">{say.from}</T>
        <View style={{ height: 10, borderRadius: 5, backgroundColor: c.track, flexDirection: 'row', overflow: 'hidden' }}>
          <View style={{ width: share(g.fromPlan), backgroundColor: '#8cc4aa' }} />
          <View style={{ width: share(Math.min(g.fromSkips, goal.target - g.fromPlan)), backgroundColor: c.saved }} />
        </View>
        <View style={{ flexDirection: 'row', gap: 28 }}>
          <View><T size="small" color={c.sub}>{say.plan}</T><Amount value={Math.round(g.fromPlan)} size="big" w="s" /><T size="small" color={c.sub}>{say.days(gone)}</T></View>
          <View><T size="small" color={c.saved} w="m">{say.skips}</T><Amount value={g.fromSkips} size="big" w="s" color={c.saved} /><T size="small" color={c.sub}>{say.purchases(mine.length)}</T></View>
        </View>
      </Card>
      <Card style={{ paddingHorizontal: 18, paddingTop: 16, paddingBottom: 4 }}>
        <T w="s" style={{ paddingBottom: 8 }}>{say.list}</T>
        {mine.length ? [...mine].reverse().map((s) => <SkipRow key={s.id} s={s} plain meta={dayKey(new Date(s.at)) === dayKey(t) ? copy.today : longDate(new Date(s.at), lang)} />) : <T color={c.sub} style={{ paddingBottom: 14 }}>{say.listEmpty}</T>}
      </Card>
    </Screen>
  );
}

function Projection({ goal, g, t, start, gone, mine }: { goal: Goal; g: GoalState; t: Date; start: Date; gone: number; mine: Skip[] }) {
  const { lang, copy } = useCopy();
  const say = copy.goal;
  const spends = useStore((s) => s.spends);
  const usual = useMemo(() => usualOrder(spends), [spends]);
  const [w, setW] = useState(326);
  const [aim, setAim] = useState<number>();
  const plan = dailyPlan(goal);
  const soonest = Math.max(1, Math.ceil(g.left / (plan * 4)));
  const days = aim === undefined ? g.daysLeft : Math.min(g.daysLeft, Math.max(soonest, aim));
  const extra = days < g.daysLeft ? Math.ceil(g.left / days - plan) : 0;
  const span = Math.max(1, gone + g.daysLeft);
  const x = (d: number) => (d / span) * (w - 12);
  const y = (n: number) => H - 2 - (Math.min(n, goal.target) / goal.target) * (H - 2 - TOP);
  const history = useMemo(() => {
    const steps = [`M0 ${y(0)}`];
    for (let d = 1; d <= gone; d++) {
      const cut = dayKey(new Date(start.getFullYear(), start.getMonth(), start.getDate() + d));
      const saved = d * plan + mine.filter((s) => dayKey(new Date(s.at)) <= cut).reduce((n, s) => n + s.amount, 0);
      steps.push(`H${x(d).toFixed(1)}`, `V${y(saved).toFixed(1)}`);
    }
    return steps.join(' ');
  }, [gone, start, plan, mine, w, span, goal.target]);
  const eta = new Date(t.getFullYear(), t.getMonth(), t.getDate() + days);
  const done = g.left === 0;
  const pan = useDayDrag(w - 12, span, gone + soonest, (day, previous) => {
    const d = day - gone;
    const before = previous < 0 ? days : previous - gone;
    if ((before === g.daysLeft) !== (d === g.daysLeft)) feedback('tick');
    setAim(d === g.daysLeft ? undefined : d);
  });
  const step = (by: number) => setAim(Math.min(g.daysLeft, Math.max(soonest, days + by)));
  const label = Math.min(w - 74, Math.max(0, x(gone + days) - 37));
  return (
    <>
      <View style={{ paddingHorizontal: 6 }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' }}>
          <Amount value={g.saved} w="s" style={{ fontSize: 56, lineHeight: 62, letterSpacing: -2.2 }} />
          <T color={c.sub}>{copy.of(goal.target)}</T>
        </View>
        <T size="small" color={c.sub} style={{ marginBottom: 14 }}>{say.simulated}</T>
        <GestureDetector gesture={pan} touchAction="pan-y">
          <View
            accessible
            accessibilityRole={done ? 'image' : 'adjustable'}
            accessibilityLabel={say.chart(g.saved, done ? undefined : eta, extra)}
            accessibilityActions={done ? undefined : [{ name: 'increment' }, { name: 'decrement' }]}
            onAccessibilityAction={(e) => step(e.nativeEvent.actionName === 'increment' ? 5 : -5)}
            onLayout={(e) => setW(e.nativeEvent.layout.width)}
            style={{ height: H }}>
            <View pointerEvents="none">
              <Svg width={w} height={H} style={{ overflow: 'visible' }}>
                <Path d={`M0 ${y(goal.target)}H${w}`} stroke={c.step} strokeWidth={1.5} />
                <Path d={`M0 ${H - 2}H${w}`} stroke={c.line} strokeWidth={1.5} />
                {extra ? <Path d={`M${x(gone)} ${y(g.saved)}L${x(gone + g.daysLeft)} ${y(goal.target)}`} stroke={c.step} strokeWidth={1.5} strokeDasharray="2 5" strokeLinecap="round" /> : null}
                {done ? null : <Path d={`M${x(gone)} ${y(g.saved)}L${x(gone + days)} ${y(goal.target)}`} stroke={extra ? c.saved : c.sub} strokeWidth={extra ? 2.25 : 1.5} strokeDasharray="2 5" strokeLinecap="round" />}
                {gone ? <Path d={`${history} V${H - 2} H0 Z`} fill={c.saved} opacity={0.12} /> : null}
                {gone ? <Path d={history} fill="none" stroke={c.saved} strokeWidth={2.25} strokeLinejoin="round" /> : null}
                <Circle cx={x(gone)} cy={y(g.saved)} r={5} fill={c.saved} stroke={c.page} strokeWidth={2.5} />
                {done ? null : (
                  <>
                    <Line x1={x(gone + days)} x2={x(gone + days)} y1={y(goal.target)} y2={H - 2} stroke={extra ? c.saved : c.step} strokeWidth={1.5} />
                    <Circle cx={x(gone + days)} cy={y(goal.target)} r={10} fill={c.card} stroke={extra ? c.saved : c.ink} strokeWidth={2.5} />
                    <Path d={`M${x(gone + days) - 2} ${y(goal.target) - 3}v6m4 -6v6`} stroke={extra ? c.saved : c.ink} strokeWidth={1.5} strokeLinecap="round" />
                  </>
                )}
              </Svg>
              {done ? null : <T size="small" w="s" color={extra ? c.saved : c.ink} style={{ position: 'absolute', top: 0, left: label, width: 74, textAlign: 'center' }}>{shortDate(eta, lang)}</T>}
            </View>
          </View>
        </GestureDetector>
        <T size="tiny" color={c.sub} style={{ marginTop: 6 }}>{say.started(start)}</T>
      </View>
      {done ? (
        <Card style={{ padding: 18, gap: 14 }}>
          <View><T w="s" size="big">{say.done}</T><T color={c.sub}>{say.doneNote}</T></View>
          <Button label={say.next} onPress={() => router.push('/setup?step=4')} />
        </Card>
      ) : (
        <View accessibilityLiveRegion="polite" style={{ paddingHorizontal: 6, paddingTop: 6, paddingBottom: 10, minHeight: 92 }}>
          <T w="s" style={{ fontSize: 22, lineHeight: 29, letterSpacing: -0.45 }}>
            {extra ? say.sooner(extra, g.daysLeft - days) : say.pace(g.daysLeft, plan)}
          </T>
          <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 36 }}>
            <T color={c.sub} style={{ flex: 1 }}>{extra ? inOrders(extra, usual, say) ?? say.tryAnother : say.drag}</T>
            {extra ? <Tap onPress={() => setAim(undefined)} style={{ minHeight: 44, paddingLeft: 12, justifyContent: 'center' }}><T w="s">{say.reset}</T></Tap> : null}
          </View>
        </View>
      )}
    </>
  );
}
