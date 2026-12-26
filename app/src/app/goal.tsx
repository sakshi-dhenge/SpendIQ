import { useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { longDate, rupees, shortDate } from '../core/format.ts';
import { dailyPlan, dayKey, goalState } from '../core/money.ts';
import { SkipRow } from '../features/SpendRow.tsx';
import { router } from 'expo-router';
import { useNow, useStore } from '../state/store.ts';
import { Screen } from '../ui/Screen.tsx';
import { Amount, Button, Card, T, Tap } from '../ui/kit.tsx';
import { c, radius } from '../ui/tokens.ts';

const H = 112;
const EXTRA = [0, 50, 100, 200];

export default function GoalScreen() {
  const { goal, skips } = useStore();
  const t = useNow();
  const [w, setW] = useState(326);
  const [extra, setExtra] = useState(0);
  const g = goalState(goal, skips, t);
  const plan = dailyPlan(goal);
  const start = new Date(`${goal.startedOn}T00:00:00`);
  const gone = Math.max(1, Math.round((new Date(t.getFullYear(), t.getMonth(), t.getDate()).getTime() - start.getTime()) / 86_400_000));
  const daysNow = Math.ceil(g.left / (plan + extra));
  const span = gone + g.daysLeft;
  const x = (d: number) => (d / span) * w;
  const y = (n: number) => H - 2 - (n / goal.target) * (H - 12);
  const steps: string[] = [`M0 ${y(0)}`];
  for (let d = 1; d <= gone; d++) {
    const day = new Date(start);
    day.setDate(start.getDate() + d);
    const cut = dayKey(day);
    const saved = Math.min(goal.target, d * plan + skips.filter((s) => dayKey(new Date(s.at)) <= cut).reduce((n, s) => n + s.amount, 0));
    steps.push(`H${x(d).toFixed(1)}`, `V${y(saved).toFixed(1)}`);
  }
  const eta = new Date(t);
  eta.setDate(eta.getDate() + daysNow);
  const mine = skips.filter((s) => new Date(s.at) >= start);
  const Cell = ({ label, value, note, right, top }: { label: string; value: string; note: string; right?: boolean; top?: boolean }) => (
    <View style={{ width: '50%', paddingVertical: 13, paddingHorizontal: 16, borderLeftWidth: right ? 1 : 0, borderTopWidth: top ? 1 : 0, borderColor: c.line }}>
      <T size="small" color={c.sub}>{label}</T><T size="big" w="s">{value}</T><T size="small" color={c.sub}>{note}</T>
    </View>
  );
  return (
    <Screen title={goal.name}>
      <View style={{ paddingHorizontal: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' }}><Amount value={g.saved} size="hero" w="s" /><T color={c.sub}>of {rupees(goal.target)}</T></View>
        <T size="small" color={c.sub} style={{ marginBottom: 18 }}>Simulated savings. No real money moves.</T>
        <View onLayout={(e) => setW(e.nativeEvent.layout.width)} accessible accessibilityLabel={`${rupees(g.saved)} saved, on track for ${longDate(eta)}`}>
          <Svg width={w} height={H} style={{ overflow: 'visible' }}>
            <Path d={`M0 ${y(goal.target)}H${w}`} stroke={c.line} strokeWidth={1.5} />
            <Path d={`M0 ${H - 2}H${w}`} stroke={c.line} strokeWidth={1.5} />
            <Path d={`M${x(gone)} ${y(g.saved)}L${x(gone + daysNow)} ${y(goal.target)}`} stroke={extra ? c.saved : c.sub} strokeWidth={extra ? 2.25 : 1.5} strokeDasharray="2 5" strokeLinecap="round" />
            <Path d={`${steps.join(' ')} V${H - 2} H0 Z`} fill={c.saved} opacity={0.12} />
            <Path d={steps.join(' ')} fill="none" stroke={c.saved} strokeWidth={2.25} strokeLinejoin="round" />
            <Circle cx={x(gone)} cy={y(g.saved)} r={5} fill={c.saved} stroke={c.page} strokeWidth={2.5} />
            <Circle cx={x(gone + daysNow)} cy={y(goal.target)} r={4.5} fill={extra ? c.saved : c.page} stroke={extra ? c.saved : c.sub} strokeWidth={1.5} />
          </Svg>
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 }}><T size="tiny" color={c.sub}>{shortDate(start)}</T><T size="tiny" color={extra ? c.saved : c.sub} w={extra ? 's' : 'r'}>{shortDate(eta)}</T></View>
      </View>
      {g.left === 0 ? (
        <Card style={{ padding: 16, gap: 12 }}>
          <View><T w="s" size="big">You saved all of it</T><T color={c.sub}>Pick what comes next while the habit is warm.</T></View>
          <Button label="Set the next goal" onPress={() => router.push('/setup?step=4')} />
        </Card>
      ) : <Card style={{ padding: 16, gap: 12 }}>
        <View><T w="s">What if you kept a little more?</T><T size="small" color={c.sub}>{extra ? `${rupees(extra)} more a day gets you there ${g.daysLeft - daysNow} days sooner.` : 'Try an amount. Nothing changes until you decide.'}</T></View>
        <View style={{ flexDirection: 'row', gap: 6 }}>
          {EXTRA.map((n) => (
            <Tap key={n} accessibilityState={{ selected: extra === n }} onPress={() => setExtra(n)} style={{ flex: 1, minHeight: 44, borderRadius: radius.button - 2, alignItems: 'center', justifyContent: 'center', backgroundColor: extra === n ? c.ink : c.page }}>
              <T size="small" w="s" color={extra === n ? '#fff' : c.ink}>{n ? `+${rupees(n)}` : 'Now'}</T>
            </Tap>
          ))}
        </View>
      </Card>}
      <Card style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        <Cell label="Left to save" value={rupees(g.left)} note={`${g.daysLeft} days at ${rupees(plan)}`} />
        <Cell right label={g.left ? 'On track for' : 'Finished by'} value={longDate(g.arrivesOn)} note={String(g.arrivesOn.getFullYear())} />
        <Cell top label="Daily plan" value={rupees(g.fromPlan)} note={`${gone} days at ${rupees(plan)}`} />
        <Cell top right label="From skipping" value={rupees(g.fromSkips)} note={`${mine.length} purchases`} />
      </Card>
      <Card style={{ paddingHorizontal: 16, paddingTop: 14, paddingBottom: 4 }}>
        <T w="s" style={{ paddingBottom: 8 }}>Purchases you skipped</T>
        {mine.length ? [...mine].reverse().map((s) => <SkipRow key={s.id} s={s} meta={dayKey(new Date(s.at)) === dayKey(t) ? 'Today' : longDate(new Date(s.at))} />) : <T color={c.sub} style={{ paddingBottom: 14 }}>Your first skip will show up here.</T>}
      </Card>
    </Screen>
  );
}
