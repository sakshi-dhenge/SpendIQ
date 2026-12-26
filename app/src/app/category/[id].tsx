import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { rupees } from '../../core/format.ts';
import { categoryState, countable } from '../../core/money.ts';
import { SpendRow } from '../../features/SpendRow.tsx';
import { useNow, useStore } from '../../state/store.ts';
import { Screen } from '../../ui/Screen.tsx';
import { Icon } from '../../ui/Icon.tsx';
import { Amount, Badge, Bar, Card, T, Tap } from '../../ui/kit.tsx';
import { c, radius } from '../../ui/tokens.ts';

export default function CategoryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { categories, spends, saveCategory } = useStore();
  const t = useNow();
  const k = categories.find((x) => x.id === id);
  if (!k) return <Screen title="Category" back><T color={c.sub}>This category no longer exists.</T></Screen>;
  const b = categoryState(k, spends, t);
  const rows = countable(spends, t).filter((s) => s.categoryId === k.id).sort((a, z) => z.at.localeCompare(a.at));
  const nudge = (by: number) => {
    const limit = Math.max(500, k.limit + by);
    saveCategory({ ...k, limit, goal: k.goal.kind === 'save' ? { ...k.goal, amount: Math.max(0, k.goal.usual - limit) } : k.goal });
  };
  return (
    <Screen title={k.name} back>
      <View style={{ paddingHorizontal: 6, gap: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}><Amount value={Math.abs(b.left)} size="hero" w="s" color={b.tone === 'ok' ? c.ink : c.low} /><T color={c.sub}>{b.left < 0 ? 'over' : 'left'}</T></View>
        <Bar fraction={b.fraction} height={6} color={b.tone === 'ok' ? c.ink : c.low} />
        <T color={c.sub}>{b.left < 0 ? `${rupees(b.spent)} spent of ${rupees(k.limit)}` : `${rupees(b.perDay)} a day for ${b.daysToGo} days`}</T>
      </View>
      <Card style={{ padding: 16, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <View style={{ flex: 1 }}><T w="m">{k.goal.kind === 'save' ? `Save ${rupees(k.goal.amount)} a month` : 'Monthly limit'}</T><T size="small" color={c.sub}>Spend up to {rupees(k.limit)}</T></View>
        {([-500, 500] as const).map((n) => <Tap key={n} accessibilityLabel={`${n > 0 ? 'Raise' : 'Lower'} the limit by 500 rupees`} onPress={() => nudge(n)} style={{ width: 52, height: 44, borderRadius: radius.button - 2, backgroundColor: c.page, alignItems: 'center', justifyContent: 'center' }}><T size="big" w="s">{n > 0 ? '+' : '−'}</T></Tap>)}
      </Card>
      {k.id === 'groceries' ? (
        <Tap onPress={() => router.push('/groceries')}>
          <Card style={{ paddingHorizontal: 16, minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Badge icon="groceries" />
            <View style={{ flex: 1 }}><T w="m">Compare before you order</T><T size="small" color={c.sub}>Delivery fees counted, at sample prices</T></View>
            <Icon name="next" size={18} color={c.sub} />
          </Card>
        </Tap>
      ) : null}
      <Card style={{ paddingHorizontal: 16, paddingTop: 14, paddingBottom: 4 }}>
        <T w="s" style={{ paddingBottom: 8 }}>{rows.length ? `${rows.length} spends this month` : 'Nothing spent yet'}</T>
        {rows.map((s) => <SpendRow key={s.id} s={s} category={k} withDate />)}
      </Card>
    </Screen>
  );
}
