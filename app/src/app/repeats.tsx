import { View } from 'react-native';
import { upcoming } from '../brain/now.ts';
import { oneDecimal, rupees } from '../core/format.ts';
import { hoursOfWork } from '../core/money.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { useNow, useStore } from '../state/store.ts';
import { Screen } from '../ui/Screen.tsx';
import { Amount, Badge, Card, T } from '../ui/kit.tsx';
import { c } from '../ui/tokens.ts';

export default function Repeats() {
  const { spends, profile } = useStore();
  const say = useCopy().copy.repeats;
  const list = upcoming(spends, useNow());
  const total = list.reduce((n, u) => n + u.amount, 0);
  return (
    <Screen title={say.title} back>
      <View style={{ paddingHorizontal: 6 }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}><Amount value={total} size="hero" w="s" /><T color={c.sub}>{say.aMonth}</T></View>
        <T color={c.sub}>{say.aYear(total * 12, oneDecimal(hoursOfWork(total * 12, profile) / 8))}</T>
      </View>
      <Card style={{ paddingHorizontal: 16 }}>
        {list.map((u, i) => (
          <View key={u.merchant} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, borderTopWidth: i ? 1 : 0, borderColor: c.line }}>
            <Badge icon="repeat" />
            <View style={{ flex: 1 }}><T w="m">{u.merchant}</T><T size="small" color={u.inDays <= 2 ? c.low : c.sub} w={u.inDays <= 2 ? 'm' : 'r'}>{u.inDays === 0 ? say.today : u.inDays === 1 ? say.tomorrow : say.around(u.on)}</T></View>
            <T w="s">{rupees(u.amount)}</T>
          </View>
        ))}
        {!list.length ? <T color={c.sub} style={{ paddingVertical: 18 }}>{say.none}</T> : null}
      </Card>
      <T size="small" color={c.sub} style={{ paddingHorizontal: 4 }}>{say.foot}</T>
    </Screen>
  );
}
