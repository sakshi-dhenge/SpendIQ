import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { monthName, rupees } from '../core/format.ts';
import { NO_BUDGET } from '../core/merchants.ts';
import { inMonth } from '../core/money.ts';
import { spentWhere, splitOf, topPlaces } from '../core/where.ts';
import { SplitBar, SplitRow, type Move } from '../features/Where.tsx';
import { planCopy } from '../i18n/plan.ts';
import { whereCopy } from '../i18n/where.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { usePlaces } from '../state/places.ts';
import { useNow, useStore } from '../state/store.ts';
import { Icon } from '../ui/Icon.tsx';
import { Screen } from '../ui/Screen.tsx';
import { Badge, Card, feedback, T, Tap } from '../ui/kit.tsx';
import { c } from '../ui/tokens.ts';

export default function WherePage() {
  const { spends, categories } = useStore();
  const { lang } = useCopy();
  const say = whereCopy[lang];
  const t = useNow();
  const rows = splitOf(spends, categories, t);
  const sum = (list: { total: number }[]) => list.reduce((n, r) => n + r.total, 0);
  const all = sum(rows);
  const budgeted = sum(rows.filter((r) => categories.some((k) => k.id === r.id)));
  const [top] = topPlaces(spentWhere(spends, t));
  const regular = spends.filter((s) => s.repeats && s.source !== 'plan' && inMonth(s.at, t)).reduce((n, s) => n + s.amount, 0);
  const [moved, setMoved] = useState<{ said: string; undo: () => void }>();
  const move: Move = (p, categoryId, name) => {
    const undos = p.from.map((merchant) => usePlaces.getState().teach(merchant, { categoryId }));
    feedback('confirm');
    setMoved({ said: say.move.done(p.name, categoryId === NO_BUDGET ? undefined : name), undo: () => undos.reverse().forEach((u) => u()) });
  };
  return (
    <Screen title={say.title} back>
      <View style={{ paddingHorizontal: 6, gap: 6, paddingBottom: 6 }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' }}><T size="hero" w="s">{rupees(all)}</T><T color={c.sub}>{say.spentIn(monthName(t, lang))}</T></View>
        {rows.length ? <View style={{ paddingVertical: 8 }}><SplitBar rows={rows} /></View> : <T color={c.sub}>{say.none}</T>}
        {top ? <T color={c.sub}>{say.most(top.name, top.total, say.times(top.kind, top.count))}</T> : null}
        {/* The Calendar's "Spent" counts only what a budget covers, so the difference is said here. */}
        {budgeted < all ? <T color={c.sub}>{say.budgets(budgeted)}</T> : null}
      </View>
      {moved ? (
        <Card style={{ paddingLeft: 16, paddingRight: 6, minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <T w="m" style={{ flex: 1, paddingVertical: 12 }} accessibilityLiveRegion="polite">{moved.said}</T>
          <Tap onPress={() => { moved.undo(); setMoved(undefined); }} style={{ minHeight: 44, paddingHorizontal: 12, justifyContent: 'center' }}><T w="s">{planCopy[lang].undo}</T></Tap>
        </Card>
      ) : null}
      {rows.length ? <Card style={{ paddingHorizontal: 16 }}>{rows.map((r, i) => <SplitRow key={r.id} row={r} all={all} categories={categories} first={!i} onMove={move} />)}</Card> : null}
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
