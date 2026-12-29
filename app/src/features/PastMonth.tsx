import { router } from 'expo-router';
import { useMemo } from 'react';
import { View } from 'react-native';
import { asOf } from '../core/days.ts';
import { longDate, monthName, rupees } from '../core/format.ts';
import { budgetOfKind } from '../core/merchants.ts';
import { monthsOf, stoodOut, type MonthSum, type StoodOut } from '../core/months.ts';
import type { CategoryIcon } from '../core/types.ts';
import { titleOf } from '../i18n/details.ts';
import { monthsCopy } from '../i18n/months.ts';
import { skipAmount, skipsCopy } from '../i18n/skips.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { whereCopy } from '../i18n/where.ts';
import { categoryWords } from '../i18n/words.ts';
import { useNow, useStore } from '../state/store.ts';
import { Amount, Badge, Cap, Card, CategoryBadge, COLUMN, Hair, OnPage, Panel, T } from '../ui/kit.tsx';
import { Row } from '../ui/Row.tsx';
import { c, PAD } from '../ui/tokens.ts';
import { Total } from '../ui/Total.tsx';
import { BudgetTiles } from './Budgets.tsx';
import { MonthBars, monthNote } from './Months.tsx';
import { PastRecap } from './recap/Row.tsx';

/** Home for a month that is over. Nothing in it can still be changed, so it asks for nothing: what went, how it compares, and what stood out. */
export function PastMonth({ back, months, width, onPick }: { back: number; months: MonthSum[]; width: number; onPick: (back: number) => void }) {
  const { spends, skips, categories } = useStore();
  const { lang } = useCopy();
  const say = monthsCopy[lang];
  const where = whereCopy[lang];
  const now = useNow();
  const at = asOf(back, now);
  const month = months[back];
  const name = monthName(at, lang);
  const spent = useMemo(() => new Map(categories.map((k) => [k.id, monthsOf(spends, now, (s) => s.categoryId === k.id)[back]?.spent ?? 0])), [spends, categories, at.getTime()]);
  const stood = useMemo(() => stoodOut({ spends, skips, categories }, now, back), [spends, skips, categories, back, at.getTime()]);
  const budgeted = [...spent.values()].reduce((n, x) => n + x, 0);

  const line = (x: StoodOut, i: number) => {
    const row = { first: !i };
    if (x.kind === 'budget') {
      const k = categories.find((y) => y.id === x.id)!;
      return <Row key={x.kind} {...row} icon={<CategoryBadge icon={k.icon} />} title={say.budget(categoryWords(lang, k), x.by)} note={say.budgetNote(x.spent, x.spent - x.by, monthName(months[back + 1].at, lang))} onPress={() => router.push({ pathname: '/category/[id]', params: { id: k.id, back } })} />;
    }
    if (x.kind === 'place') return <Row key={x.kind} {...row} icon={<CategoryBadge icon={budgetOfKind(x.place.kind) as CategoryIcon} />} title={x.place.name} note={where.times(x.place.kind, x.place.count)} right={<Amount value={x.place.total} w="s" />} arrow="room" />;
    if (x.kind === 'largest') return <Row key={x.kind} {...row} icon="bills" title={titleOf(x.spend, lang)} note={say.largest(longDate(new Date(x.spend.at), lang))} right={<Amount value={x.spend.amount} w="s" />} onPress={() => router.push({ pathname: '/payment', params: { id: x.spend.id } })} />;
    if (x.kind === 'skipped') return <Row key={x.kind} {...row} icon={<Badge icon="check" saved />} title={skipsCopy[lang].inMonth(x.count, name)} right={x.amount ? <T w="s" style={COLUMN}>{skipAmount(lang, x)}</T> : null} onPress={() => router.push({ pathname: '/skips', params: { back } })} />;
    return <Row key={x.kind} {...row} icon={<Badge icon="invest" saved />} title={where.apart.invest} note={where.apartNote} right={<Amount value={x.amount} w="s" />} arrow="room" />;
  };

  return (
    <View style={{ gap: 12 }}>
      <OnPage style={{ paddingBottom: 4 }}>
        <Total value={month.spent} label={month.from ? where.spentIn(name) : say.none(name)} note={monthNote(months, back, lang)} />
      </OnPage>
      <PastRecap back={back} />
      <Card><MonthBars months={months} back={back} onPick={onPick} /></Card>
      {month.from ? (
        <Panel style={{ paddingHorizontal: 0, paddingVertical: 0, overflow: 'hidden' }}>
          <View style={{ paddingHorizontal: PAD, paddingTop: PAD }}>
            <T w="m">{say.budgets}</T>
            {budgeted < month.spent ? <T size="small" color={c.sub}>{where.outside(month.spent - budgeted)}</T> : null}
          </View>
          <BudgetTiles categories={categories} width={width} amounts={categories.map((k) => spent.get(k.id) ?? 0)} says={(i) => rupees(spent.get(categories[i].id) ?? 0)} onPick={(k) => router.push({ pathname: '/category/[id]', params: { id: k.id, back } })} />
          <View style={{ paddingHorizontal: PAD }}><Hair /><Row first title={where.all} onPress={() => router.push({ pathname: '/where', params: { back } })} /></View>
        </Panel>
      ) : null}
      {stood.length ? <Panel><Cap>{say.stood}</Cap>{stood.map(line)}</Panel> : null}
    </View>
  );
}
