import { useLocalSearchParams } from 'expo-router';
import { asOf } from '../core/days.ts';
import { monthName, rupees } from '../core/format.ts';
import { apartOf, splitOf } from '../core/where.ts';
import { Total } from '../features/Open.tsx';
import { SplitBar, SplitRow } from '../features/Where.tsx';
import { whereCopy } from '../i18n/where.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { useNow, useStore } from '../state/store.ts';
import { Screen } from '../ui/Screen.tsx';
import { COLUMN, Section, T } from '../ui/kit.tsx';
import { View } from 'react-native';
import { c } from '../ui/tokens.ts';

const sum = (list: { total: number }[]) => list.reduce((n, r) => n + r.total, 0);

export default function WherePage() {
  const { back: ago } = useLocalSearchParams<{ back?: string }>();
  const { spends, categories } = useStore();
  const { lang } = useCopy();
  const say = whereCopy[lang];
  const back = Number(ago ?? 0);
  const at = asOf(back, useNow());
  const rows = splitOf(spends, categories, at);
  const all = sum(rows);
  const budgeted = sum(rows.filter((r) => categories.some((k) => k.id === r.id)));
  const apart = apartOf(spends, at);
  return (
    <Screen title={say.title} back>
      <View style={{ paddingHorizontal: 8, gap: 14, paddingBottom: 6 }}>
        <Total value={all} label={rows.length ? say.spentIn(monthName(at, lang)) : say.none} />
        {rows.length ? <SplitBar rows={rows} categories={categories} /> : null}
        {budgeted < all ? <T size="small" color={c.onSky}>{say.outside(all - budgeted)}</T> : null}
      </View>
      {rows.length ? <Section>{rows.map((r, i) => <SplitRow key={r.id} row={r} all={all} categories={categories} first={!i} back={back} />)}</Section> : null}
      {apart.length ? (
        <Section label={say.apartTitle} right={<T size="small" w="m" color={c.onSky} style={COLUMN}>{rupees(sum(apart))}</T>}>
          {apart.map((r, i) => <SplitRow key={r.id} row={r} categories={categories} first={!i} back={back} />)}
        </Section>
      ) : null}
    </Screen>
  );
}
