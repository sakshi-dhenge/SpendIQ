import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Platform, View, type GestureResponderEvent } from 'react-native';
import Svg, { Circle, Line, Path } from 'react-native-svg';
import { count, longDate, rupees, shortDate } from '../core/format.ts';
import { dailyPlan, dayKey, goalState } from '../core/money.ts';
import type { Spend } from '../core/types.ts';
import { SkipRow } from '../features/SpendRow.tsx';
import { useNow, useStore } from '../state/store.ts';
import { Screen } from '../ui/Screen.tsx';
import { Amount, Button, Card, T, Tap } from '../ui/kit.tsx';
import { c } from '../ui/tokens.ts';

const H = 148;
const TOP = 34;

/** Says an extra daily amount in something the person actually does: their own usual late order. */
function inOrders(extra: number, spends: Spend[]): string | undefined {
  const late = spends.filter((s) => s.categoryId === 'food' && !s.repeats && new Date(s.at).getHours() >= 20);
  if (late.length < 4 || extra <= 0) return undefined;
  const usual = late.reduce((n, s) => n + s.amount, 0) / late.length;
  const perWeek = (extra * 7) / usual;
  return perWeek >= 0.75
    ? `That’s about ${count(Math.round(perWeek), 'fewer dinner order', 'fewer dinner orders')} a week.`
    : `That’s one fewer dinner order every ${count(Math.max(2, Math.round(1 / perWeek)), 'week')}.`;
}

export default function GoalScreen() {
  const { goal, skips, spends } = useStore();
  const t = useNow();
  const [w, setW] = useState(326);
  const [aim, setAim] = useState<number>();
  const g = goalState(goal, skips, t);
  const plan = dailyPlan(goal);
  const start = new Date(`${goal.startedOn}T00:00:00`);
  const gone = Math.max(0, Math.round((new Date(t.getFullYear(), t.getMonth(), t.getDate()).getTime() - start.getTime()) / 86_400_000));
  const soonest = Math.max(1, Math.ceil(g.left / (plan * 4)));
  const days = aim === undefined ? g.daysLeft : Math.min(g.daysLeft, Math.max(soonest, aim));
  const extra = days < g.daysLeft ? Math.ceil(g.left / days - plan) : 0;
  const span = Math.max(1, gone + g.daysLeft);
  const x = (d: number) => (d / span) * (w - 12);
  const y = (n: number) => H - 2 - (Math.min(n, goal.target) / goal.target) * (H - 2 - TOP);
  const mine = useMemo(() => skips.filter((s) => new Date(s.at) >= new Date(`${goal.startedOn}T00:00:00`)), [skips, goal.startedOn]);
  const steps = [`M0 ${y(0)}`];
  for (let d = 1; d <= gone; d++) {
    const cut = dayKey(new Date(start.getFullYear(), start.getMonth(), start.getDate() + d));
    const saved = d * plan + mine.filter((s) => dayKey(new Date(s.at)) <= cut).reduce((n, s) => n + s.amount, 0);
    steps.push(`H${x(d).toFixed(1)}`, `V${y(saved).toFixed(1)}`);
  }
  const eta = new Date(t.getFullYear(), t.getMonth(), t.getDate() + days);
  const done = g.left === 0;
  const pull = (e: GestureResponderEvent) => {
    const d = Math.min(g.daysLeft, Math.max(soonest, Math.round((e.nativeEvent.locationX / (w - 12)) * span) - gone));
    if (d === days) return;
    if (Platform.OS !== 'web') void Haptics.selectionAsync();
    setAim(d === g.daysLeft ? undefined : d);
  };
  const step = (by: number) => setAim(Math.min(g.daysLeft, Math.max(soonest, days + by)));
  const label = Math.min(w - 74, Math.max(0, x(gone + days) - 37));
  const share = (n: number) => `${Math.min(100, (n / goal.target) * 100)}%` as const;

  return (
    <Screen title={goal.name}>
      <View style={{ paddingHorizontal: 6 }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' }}>
          <Amount value={g.saved} w="s" style={{ fontSize: 56, lineHeight: 62, letterSpacing: -2.2 }} />
          <T color={c.sub}>of {rupees(goal.target)}</T>
        </View>
        <T size="small" color={c.sub} style={{ marginBottom: 14 }}>Simulated savings. No real money moves.</T>
        <View
          accessible
          accessibilityRole={done ? 'image' : 'adjustable'}
          accessibilityLabel={`${rupees(g.saved)} saved. ${done ? 'Goal reached' : `Arriving ${longDate(eta)}${extra ? `, with ${rupees(extra)} more a day` : ''}`}`}
          accessibilityActions={done ? undefined : [{ name: 'increment' }, { name: 'decrement' }]}
          onAccessibilityAction={(e) => step(e.nativeEvent.actionName === 'increment' ? 5 : -5)}
          onLayout={(e) => setW(e.nativeEvent.layout.width)}
          onStartShouldSetResponder={() => !done}
          onMoveShouldSetResponder={() => !done}
          onResponderTerminationRequest={() => false}
          onResponderGrant={pull}
          onResponderMove={pull}
          style={{ height: H }}>
          <View pointerEvents="none">
            <Svg width={w} height={H} style={{ overflow: 'visible' }}>
              <Path d={`M0 ${y(goal.target)}H${w}`} stroke={c.step} strokeWidth={1.5} />
              <Path d={`M0 ${H - 2}H${w}`} stroke={c.line} strokeWidth={1.5} />
              {extra ? <Path d={`M${x(gone)} ${y(g.saved)}L${x(gone + g.daysLeft)} ${y(goal.target)}`} stroke={c.step} strokeWidth={1.5} strokeDasharray="2 5" strokeLinecap="round" /> : null}
              {done ? null : <Path d={`M${x(gone)} ${y(g.saved)}L${x(gone + days)} ${y(goal.target)}`} stroke={extra ? c.saved : c.sub} strokeWidth={extra ? 2.25 : 1.5} strokeDasharray="2 5" strokeLinecap="round" />}
              {gone ? <Path d={`${steps.join(' ')} V${H - 2} H0 Z`} fill={c.saved} opacity={0.12} /> : null}
              {gone ? <Path d={steps.join(' ')} fill="none" stroke={c.saved} strokeWidth={2.25} strokeLinejoin="round" /> : null}
              <Circle cx={x(gone)} cy={y(g.saved)} r={5} fill={c.saved} stroke={c.page} strokeWidth={2.5} />
              {done ? null : (
                <>
                  <Line x1={x(gone + days)} x2={x(gone + days)} y1={y(goal.target)} y2={H - 2} stroke={extra ? c.saved : c.step} strokeWidth={1.5} />
                  <Circle cx={x(gone + days)} cy={y(goal.target)} r={10} fill={c.card} stroke={extra ? c.saved : c.ink} strokeWidth={2.5} />
                  <Path d={`M${x(gone + days) - 2} ${y(goal.target) - 3}v6m4 -6v6`} stroke={extra ? c.saved : c.ink} strokeWidth={1.5} strokeLinecap="round" />
                </>
              )}
            </Svg>
            {done ? null : <T size="small" w="s" color={extra ? c.saved : c.ink} style={{ position: 'absolute', top: 0, left: label, width: 74, textAlign: 'center' }}>{shortDate(eta)}</T>}
          </View>
        </View>
        <T size="tiny" color={c.sub} style={{ marginTop: 6 }}>{`Started ${shortDate(start)}`}</T>
      </View>
      {done ? (
        <Card style={{ padding: 18, gap: 14 }}>
          <View><T w="s" size="big">You saved all of it</T><T color={c.sub}>Pick what comes next while the habit is warm.</T></View>
          <Button label="Set the next goal" onPress={() => router.push('/setup?step=4')} />
        </Card>
      ) : (
        <View accessibilityLiveRegion="polite" style={{ paddingHorizontal: 6, paddingTop: 6, paddingBottom: 10, minHeight: 92 }}>
          <T w="s" style={{ fontSize: 22, lineHeight: 29, letterSpacing: -0.45 }}>
            {extra ? `${rupees(extra)} more a day gets you there ${count(g.daysLeft - days, 'day')} sooner.` : `${count(g.daysLeft, 'day')} to go at ${rupees(plan)} a day.`}
          </T>
          <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 36 }}>
            <T color={c.sub} style={{ flex: 1 }}>{extra ? inOrders(extra, spends) ?? 'Try another date.' : 'Want it sooner? Drag the date to see what it takes.'}</T>
            {extra ? <Tap onPress={() => setAim(undefined)} style={{ minHeight: 44, paddingLeft: 12, justifyContent: 'center' }}><T w="s">Reset</T></Tap> : null}
          </View>
        </View>
      )}
      <Card style={{ padding: 18, gap: 14 }}>
        <T w="s">Where it came from</T>
        <View style={{ height: 10, borderRadius: 5, backgroundColor: c.track, flexDirection: 'row', overflow: 'hidden' }}>
          <View style={{ width: share(g.fromPlan), backgroundColor: '#8cc4aa' }} />
          <View style={{ width: share(Math.min(g.fromSkips, goal.target - g.fromPlan)), backgroundColor: c.saved }} />
        </View>
        <View style={{ flexDirection: 'row', gap: 28 }}>
          <View><T size="small" color={c.sub}>Your daily plan</T><Amount value={Math.round(g.fromPlan)} size="big" w="s" /><T size="small" color={c.sub}>{count(gone, 'day')}</T></View>
          <View><T size="small" color={c.saved} w="m">Things you skipped</T><Amount value={g.fromSkips} size="big" w="s" color={c.saved} /><T size="small" color={c.sub}>{count(mine.length, 'purchase')}</T></View>
        </View>
      </Card>
      <Card style={{ paddingHorizontal: 18, paddingTop: 16, paddingBottom: 4 }}>
        <T w="s" style={{ paddingBottom: 8 }}>Purchases you skipped</T>
        {mine.length ? [...mine].reverse().map((s) => <SkipRow key={s.id} s={s} meta={dayKey(new Date(s.at)) === dayKey(t) ? 'Today' : longDate(new Date(s.at))} />) : <T color={c.sub} style={{ paddingBottom: 14 }}>Your first skip will show up here.</T>}
      </Card>
    </Screen>
  );
}
