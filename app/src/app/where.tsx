import { useState } from 'react';
import { View } from 'react-native';
import { monthName, rupees } from '../core/format.ts';
import { NO_BUDGET } from '../core/merchants.ts';
import { apartOf, splitOf } from '../core/where.ts';
import { Quiet, Total, Unfold } from '../features/Open.tsx';
import { SplitBar, SplitRow, type Move } from '../features/Where.tsx';
import { planCopy } from '../i18n/plan.ts';
import { whereCopy } from '../i18n/where.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { usePlaces } from '../state/places.ts';
import { useNow, useStore } from '../state/store.ts';
import { Screen } from '../ui/Screen.tsx';
import { COLUMN, feedback, Section, T } from '../ui/kit.tsx';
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
  const [moved, setMoved] = useState<{ said: string; undo: () => void }>();
  const [shown, setShown] = useState(false);
  const move: Move = (p, categoryId, name, kind) => {
    const undos = p.from.map((merchant) => usePlaces.getState().teach(merchant, { categoryId, kind }));
    feedback('confirm');
    setMoved({ said: say.move.done(p.name, categoryId === NO_BUDGET && !kind ? undefined : name), undo: () => undos.reverse().forEach((u) => u()) });
    setShown(true);
  };
  return (
    <Screen title={say.title} back>
      <Total value={all} label={say.spentIn(monthName(t, lang))} />
      {rows.length ? (
        <View style={{ gap: 12, paddingTop: 16 }}>
          <SplitBar rows={rows} categories={categories} />
          {budgeted < all ? <T size="small" color={c.sub}>{say.outside(all - budgeted)}</T> : null}
        </View>
      ) : <T color={c.sub}>{say.none}</T>}
      {/* What was just moved, and the way back. It closes its own gap once it is undone. */}
      <Unfold open={shown} onShut={() => setMoved(undefined)}>
        {moved ? (
          <View style={{ marginTop: 8, borderRadius: 19, backgroundColor: c.card, paddingLeft: 18, paddingRight: 18, minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <T style={{ flex: 1, paddingVertical: 12 }} accessibilityLiveRegion="polite">{moved.said}</T>
            <Quiet label={planCopy[lang].undo} onPress={() => { moved.undo(); setShown(false); }} />
          </View>
        ) : null}
      </Unfold>
      {rows.length ? <Section>{rows.map((r, i) => <SplitRow key={r.id} row={r} all={all} categories={categories} first={!i} onMove={move} />)}</Section> : null}
      {apart.length ? (
        <Section label={say.apartTitle} right={<T size="small" w="m" color={c.sub} style={COLUMN}>{rupees(sum(apart))}</T>}>
          {apart.map((r, i) => <SplitRow key={r.id} row={r} categories={categories} first={!i} onMove={move} />)}
        </Section>
      ) : null}
    </Screen>
  );
}
