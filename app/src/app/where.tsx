import { router } from 'expo-router';
import { View } from 'react-native';
import { monthName, rupees } from '../core/format.ts';
import { inMonth } from '../core/money.ts';
import { apart, chosen, spentWhere, topPlaces } from '../core/where.ts';
import { KindRow } from '../features/Where.tsx';
import { whereCopy } from '../i18n/where.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { useNow, useStore } from '../state/store.ts';
import { Icon } from '../ui/Icon.tsx';
import { Screen } from '../ui/Screen.tsx';
import { Badge, Card, T, Tap } from '../ui/kit.tsx';
import { c } from '../ui/tokens.ts';

export default function WherePage() {
  const { spends, categories } = useStore();
  const { lang } = useCopy();
  const say = whereCopy[lang];
  const t = useNow();
  const rows = spentWhere(spends, t);
  const [top] = topPlaces(rows);
  const outside = spends.filter((s) => !s.repeats && s.source !== 'plan' && inMonth(s.at, t) && !categories.some((k) => k.id === s.categoryId)).reduce((n, s) => n + s.amount, 0);
  const regular = spends.filter((s) => s.repeats && s.source !== 'plan' && inMonth(s.at, t)).reduce((n, s) => n + s.amount, 0);
  return (
    <Screen title={say.title} back>
      <View style={{ paddingHorizontal: 6, gap: 6, paddingBottom: 4 }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' }}>
          <T size="hero" w="s">{rupees(rows.reduce((n, r) => n + r.total, 0))}</T>
          <T color={c.sub}>{say.spentIn(monthName(t, lang))}</T>
        </View>
        {top ? <T color={c.sub}>{say.most(top.name, top.total, say.times(top.kind, top.count))}</T> : rows.length ? null : <T color={c.sub}>{say.none}</T>}
        {outside ? <T color={c.sub}>{say.outside(outside)}</T> : null}
      </View>
      {[chosen(rows), apart(rows)].map((group, g) => group.length ? (
        <View key={g} style={{ gap: 8 }}>
          {g ? <T size="small" w="m" color={c.sub} style={{ paddingHorizontal: 6, paddingTop: 6 }}>{say.apart}</T> : null}
          <Card style={{ paddingHorizontal: 16 }}>
            {group.map((r, i) => <KindRow key={r.kind} row={r} most={group[0].total} first={!i} opened={!g && !i} />)}
          </Card>
        </View>
      ) : null)}
      {regular ? (
        <Tap onPress={() => router.push('/repeats')}>
          <Card style={{ paddingHorizontal: 16, minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Badge icon="repeat" />
            <View style={{ flex: 1 }}><T w="m">{say.regular}</T><T size="small" color={c.sub}>{say.regularNote}</T></View>
            <T w="m">{rupees(regular)}</T>
            <Icon name="next" size={18} color={c.sub} />
          </Card>
        </Tap>
      ) : null}
    </Screen>
  );
}
