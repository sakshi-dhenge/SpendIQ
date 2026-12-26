import { View } from 'react-native';
import { clock, rupees } from '../core/format.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { useNow, useStore } from '../state/store.ts';
import { Screen } from '../ui/Screen.tsx';
import { Card, CategoryBadge, T, Tap } from '../ui/kit.tsx';
import { c, radius } from '../ui/tokens.ts';

export default function Wishlist() {
  const s = useStore();
  const { lang, copy } = useCopy();
  const say = copy.wishlist;
  const t = useNow();
  const list = [...s.wishes].sort((a, b) => a.readyAt.localeCompare(b.readyAt));
  const settle = (id: string, how: 'skip' | 'buy') => {
    const w = s.wishes.find((x) => x.id === id);
    if (!w) return;
    s[how]({ item: w.item, amount: w.amount, categoryId: w.categoryId, heard: '' });
    s.dropWish(id);
  };
  return (
    <Screen title={say.title} back>
      {list.map((w) => {
        const ready = new Date(w.readyAt) <= t;
        const at = new Date(w.readyAt);
        const hours = Math.max(1, Math.ceil((at.getTime() - t.getTime()) / 3_600_000));
        return (
          <Card key={w.id} style={{ padding: 16, gap: 14 }}>
            <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
              <CategoryBadge icon={s.categories.find((k) => k.id === w.categoryId)?.icon ?? 'other'} />
              <View style={{ flex: 1 }}><T w="m">{w.item}</T><T size="small" color={c.sub}>{ready ? say.ready : say.waiting(hours, at, clock(at, lang))}</T></View>
              <T w="s">{rupees(w.amount)}</T>
            </View>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Tap onPress={() => settle(w.id, 'skip')} style={{ flex: 1.3, minHeight: 46, borderRadius: radius.button - 2, backgroundColor: c.saved, alignItems: 'center', justifyContent: 'center' }}><T w="s" color="#fff">{say.skip}</T></Tap>
              <Tap onPress={() => settle(w.id, 'buy')} style={{ flex: 1, minHeight: 46, borderRadius: radius.button - 2, backgroundColor: c.page, alignItems: 'center', justifyContent: 'center' }}><T w="s">{say.buy}</T></Tap>
            </View>
          </Card>
        );
      })}
      {!list.length ? <Card style={{ padding: 20, gap: 4 }}><T w="s" size="big">{say.none}</T><T color={c.sub}>{say.noneNote}</T></Card> : null}
    </Screen>
  );
}
