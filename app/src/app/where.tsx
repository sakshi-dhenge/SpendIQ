import { useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { asOf } from '../core/days.ts';
import { monthName, rupees } from '../core/format.ts';
import { apartOf, splitOf } from '../core/where.ts';
import { useMonths } from '../features/month.ts';
import { MonthArrows, monthNote } from '../features/Months.tsx';
import { SplitBar, SplitRow } from '../features/Where.tsx';
import { monthsCopy } from '../i18n/months.ts';
import { whereCopy } from '../i18n/where.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { useNow, useStore } from '../state/store.ts';
import { Row } from '../ui/Row.tsx';
import { Screen } from '../ui/Screen.tsx';
import { COLUMN, OnPage, Panel, Section, T } from '../ui/kit.tsx';
import { c } from '../ui/tokens.ts';
import { Total } from '../ui/Total.tsx';

const sum = (list: { total: number }[]) => list.reduce((n, r) => n + r.total, 0);

export default function WherePage() {
  const { back: ago } = useLocalSearchParams<{ back?: string }>();
  const { spends, categories } = useStore();
  const { lang } = useCopy();
  const say = whereCopy[lang];
  const months = useMonths();
  const [back, setBack] = useState(Math.min(Number(ago ?? 0), months.length - 1));
  const at = asOf(back, useNow());
  const rows = useMemo(() => splitOf(spends, categories, at), [spends, categories, at.getTime()]);
  const all = sum(rows);
  const [open, setOpen] = useState(false);
  const budgeted = sum(rows.filter((r) => categories.some((k) => k.id === r.id)));
  const apart = useMemo(() => apartOf(spends, at), [spends, at.getTime()]);
  return (
    <Screen title={say.title} back right={<MonthArrows back={back} months={months} onTurn={setBack} />}>
      <OnPage style={{ gap: 16, paddingBottom: 8 }}>
        <Total value={all} label={rows.length ? say.spentIn(monthName(at, lang)) : back ? monthsCopy[lang].none(monthName(at, lang)) : say.none} note={monthNote(months, back, lang)} />
        {rows.length ? <SplitBar rows={rows} categories={categories} /> : null}
        {budgeted < all ? <T size="small" color={c.onSky}>{say.outside(all - budgeted)}</T> : null}
      </OnPage>
      {rows.length ? <Section>{rows.map((r, i) => <SplitRow key={`${back}-${r.id}`} row={r} all={all} categories={categories} first={!i} back={back} />)}</Section> : null}
      {apart.length ? (
        <Panel>
          <Row first title={say.apartTitle} note={say.apartNote} right={<T w="s" style={COLUMN}>{rupees(sum(apart))}</T>} open={open} onPress={() => setOpen(!open)}>
            <View style={{ marginBottom: -12 }}>{apart.map((r) => <SplitRow key={`${back}-${r.id}`} row={r} categories={categories} back={back} />)}</View>
          </Row>
        </Panel>
      ) : null}
    </Screen>
  );
}
