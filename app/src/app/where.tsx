import { useState } from 'react';
import { View } from 'react-native';
import { monthName, rupees } from '../core/format.ts';
import { NO_BUDGET } from '../core/merchants.ts';
import { apartOf, splitOf } from '../core/where.ts';
import { SplitBar, SplitRow, type Move } from '../features/Where.tsx';
import { planCopy } from '../i18n/plan.ts';
import { whereCopy } from '../i18n/where.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { usePlaces } from '../state/places.ts';
import { useNow, useStore } from '../state/store.ts';
import { Screen } from '../ui/Screen.tsx';
import { Card, feedback, T, Tap } from '../ui/kit.tsx';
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
  const apart = apartOf(spends, t);
  const sorted = rows.filter((r) => r.id !== 'unsorted');
  const last = rows.find((r) => r.id === 'unsorted');
  const [moved, setMoved] = useState<{ said: string; undo: () => void }>();
  const move: Move = (p, categoryId, name, kind) => {
    const undos = p.from.map((merchant) => usePlaces.getState().teach(merchant, { categoryId, kind }));
    feedback('confirm');
    setMoved({ said: say.move.done(p.name, categoryId === NO_BUDGET && !kind ? undefined : name), undo: () => undos.reverse().forEach((u) => u()) });
  };
  return (
    <Screen title={say.title} back>
      <View style={{ paddingHorizontal: 6, gap: 4, paddingBottom: 4 }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' }}><T size="hero" w="s">{rupees(all)}</T><T color={c.sub}>{say.spentIn(monthName(t, lang))}</T></View>
        {rows.length ? <View style={{ paddingVertical: 8 }}><SplitBar rows={rows} /></View> : <T color={c.sub}>{say.none}</T>}
        {budgeted < all ? <T color={c.sub}>{say.budgets(budgeted)}</T> : null}
      </View>
      {moved ? (
        <Card style={{ paddingLeft: 16, paddingRight: 6, minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <T w="m" style={{ flex: 1, paddingVertical: 12 }} accessibilityLiveRegion="polite">{moved.said}</T>
          <Tap onPress={() => { moved.undo(); setMoved(undefined); }} style={{ minHeight: 44, paddingHorizontal: 12, justifyContent: 'center' }}><T w="s">{planCopy[lang].undo}</T></Tap>
        </Card>
      ) : null}
      {sorted.length ? <Card style={{ paddingHorizontal: 16 }}>{sorted.map((r, i) => <SplitRow key={r.id} row={r} all={all} categories={categories} first={!i} onMove={move} />)}</Card> : null}
      {apart.length ? (
        <View style={{ gap: 8, paddingTop: 6 }}>
          <View style={{ paddingHorizontal: 6, flexDirection: 'row', alignItems: 'baseline', gap: 12 }}>
            <T accessibilityRole="header" size="big" w="s" style={{ flex: 1 }}>{say.apartTitle}</T>
            <T w="m" color={c.sub}>{rupees(sum(apart))}</T>
          </View>
          <Card style={{ paddingHorizontal: 16 }}>
            {apart.map((r, i) => <SplitRow key={r.id} row={r} categories={categories} first={!i} onMove={move} />)}
          </Card>
        </View>
      ) : null}
      {last ? <Card style={{ paddingHorizontal: 16 }}><SplitRow row={last} all={all} categories={categories} first onMove={move} /></Card> : null}
    </Screen>
  );
}
