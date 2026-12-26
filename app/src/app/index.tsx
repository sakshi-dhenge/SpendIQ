import { Redirect, router } from 'expo-router';
import { useMemo } from 'react';
import { View } from 'react-native';
import { greeting, nowCards } from '../brain/now.ts';
import { monthName, rupees } from '../core/format.ts';
import { categoryState, cumulative, goalState, monthState } from '../core/money.ts';
import { Also, Lead } from '../features/Lead.tsx';
import { Pace } from '../features/Pace.tsx';
import { useNow, useStore } from '../state/store.ts';
import { Screen } from '../ui/Screen.tsx';
import { Amount, Badge, Bar, Card, CategoryBadge, T, Tap } from '../ui/kit.tsx';
import { c } from '../ui/tokens.ts';

export default function Home() {
  const s = useStore();
  const t = useNow();
  const month = monthState(s.categories, s.spends, t);
  const goal = goalState(s.goal, s.skips, t);
  const cards = useMemo(() => nowCards(s, t), [s, t.getTime()]);
  const skipped = s.skips.filter((x) => new Date(x.at).getMonth() === t.getMonth()).reduce((n, x) => n + x.amount, 0);
  const days = new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate();
  if (!s.ready) return <Redirect href="/setup" />;
  return (
    <Screen title={greeting(t, month.tone)}>
      <Lead card={cards[0]} />
      <Card style={{ paddingHorizontal: 20, paddingTop: 18 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <T color={c.sub} style={{ fontSize: 14 }}>{month.left < 0 ? `${monthName(t)}, over by` : `Left for ${monthName(t)}`}</T>
          <T size="small" w="m" color={c.sub}>{month.daysToGo === 1 ? 'Last day' : `${month.daysToGo} days to go`}</T>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8, marginTop: 6, marginBottom: 10, flexWrap: 'wrap' }}>
          <Amount value={Math.abs(month.left)} size="hero" w="s" />
          <T color={c.sub}>of {rupees(month.limit)}</T>
        </View>
        <Pace daily={cumulative(s.spends, t)} limit={month.limit} days={days} today={t.getDate()} month={monthName(t)} />
        <View style={{ flexDirection: 'row', borderTopWidth: 1, borderColor: c.line, marginTop: 14 }}>
          <View style={{ flex: 1, paddingTop: 12, paddingBottom: 14 }}>
            <T size="small" color={c.sub}>Safe to spend today</T>
            <Amount value={month.perDay} size="big" w="s" />
          </View>
          <View style={{ flex: 1, paddingTop: 12, paddingBottom: 14, paddingLeft: 16, borderLeftWidth: 1, borderColor: c.line }}>
            <T size="small" color={c.sub}>Saved by skipping</T>
            <Amount value={skipped} size="big" w="s" color={c.saved} />
          </View>
        </View>
      </Card>
      <Card style={{ paddingHorizontal: 16, paddingVertical: 4 }}>
        {s.categories.map((k, i) => {
          const b = categoryState(k, s.spends, t);
          return (
            <Tap key={k.id} onPress={() => router.push({ pathname: '/category/[id]', params: { id: k.id } })} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 58, borderTopWidth: i ? 1 : 0, borderColor: c.line }}>
              <CategoryBadge icon={k.icon} />
              <View style={{ flex: 1, gap: 7 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
                  <T w="m">{k.name}{k.goal.kind === 'save' ? <T size="small" color={c.saved}>{`  Save ${rupees(k.goal.amount)}`}</T> : null}</T>
                  <T size="small" color={c.sub}><T w="s" color={b.tone === 'over' ? c.low : c.ink}>{rupees(Math.abs(b.left))}</T>{b.left < 0 ? ' over' : ` of ${rupees(k.limit)}`}</T>
                </View>
                <Bar fraction={b.fraction} color={b.tone === 'ok' ? c.ink : c.low} />
              </View>
            </Tap>
          );
        })}
      </Card>
      <Tap onPress={() => router.navigate('/goal')}>
        <Card style={{ paddingHorizontal: 16, minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Badge icon="plane" bg={c.savedSoft} fg={c.saved} />
          <View style={{ flex: 1 }}>
            <T w="m">{s.goal.name}</T>
            <T size="small" color={c.sub}>{goal.daysLeft} days to go, simulated</T>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Amount value={goal.saved} w="s" />
            <T size="small" color={c.sub}>of {rupees(s.goal.target)}</T>
          </View>
        </Card>
      </Tap>
      <Also cards={cards.slice(1, 4)} />
    </Screen>
  );
}
