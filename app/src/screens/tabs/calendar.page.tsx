import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { asOf, daysOf } from '../../core/days.ts';
import { longDate, rupees } from '../../core/format.ts';
import { costlyDay, usualDay } from '../../core/heat.ts';
import { goalsOfSkip, missingStart, toGoal } from '../../core/money.ts';
import { running } from '../../core/repeats.ts';
import { skipsIn, sumOf } from '../../core/skips.ts';
import type { Skip } from '../../core/types.ts';
import { splitOf } from '../../core/where.ts';
import { showMonth, useMonths, useMonthShown } from '../../features/month.ts';
import { MonthGrid } from '../../features/MonthGrid.tsx';
import { MonthArrows, titleOf } from '../../features/Months.tsx';
import { SkipRow, SpendRow } from '../../features/SpendRow.tsx';
import { SplitTop } from '../../features/Where.tsx';
import { placesCopy } from '../../i18n/places.ts';
import { skipAmount } from '../../i18n/skips.ts';
import { useCopy } from '../../i18n/useCopy.ts';
import { whereCopy } from '../../i18n/where.ts';
import { payeeName } from '../../i18n/payee.ts';
import { useRepeatChoices } from '../../state/repeats.ts';
import { useNow, useStore } from '../../state/store.ts';
import { Icon } from '../../ui/Icon.tsx';
import { Amount, Card, COLUMN, Dot, feedback, Panel, T, Tap, useReducedMotion } from '../../ui/kit.tsx';
import { Row } from '../../ui/Row.tsx';
import { Screen } from '../../ui/Screen.tsx';
import { c } from '../../ui/tokens.ts';
import { Glide } from '../../ui/Unfold.tsx';

export default function Calendar() {
  const { spends, skips, categories, goal, otherGoals, pastGoals, joinedOn } = useStore();
  const choices = useRepeatChoices((x) => x.choices);
  const { lang, copy } = useCopy();
  const say = copy.calendar;
  const p = placesCopy[lang].calendar;
  const still = useReducedMotion();
  const now = useNow();
  const months = useMonths();
  /** How many months ago the one on show is. Home can turn it too. */
  const back = Math.min(useMonthShown(), months.length - 1);
  const at = asOf(back, now);
  // An earlier month opens on its last day with something in it.
  const opensOn = () => { const last = back ? daysOf({ spends, skips, due: [] }, at).findLastIndex((d) => d.rows.length || d.kept.length) : -1; return last > 0 ? last : at.getDate(); };
  const [sel, setSel] = useState(opensOn);
  /** Whether what is on show lies later than what was. */
  const [way, setWay] = useState<1 | -1>(1);
  const [turned, setTurned] = useState(back);
  if (turned !== back) { setTurned(back); setWay(back < turned ? 1 : -1); setSel(opensOn()); }

  const month = useMemo(() => {
    const days = daysOf({ spends, skips, due: back ? [] : running(spends, now, choices) }, at);
    return {
      days, usual: usualDay(spends, at), costly: costlyDay(spends, at), where: splitOf(spends, categories, at),
      spent: days.reduce((n, d) => n + d.paid, 0), kept: sumOf(skipsIn(skips, at)),
      aside: days.some((d) => d.aside), coming: days.some((d) => d.coming),
    };
  }, [spends, skips, categories, choices, at.getTime()]);
  // Days before the person joined are unknown, which is not the same as nothing spent.
  const from = !back && missingStart({ goal, spends, joinedOn }, now) ? Number((joinedOn ?? goal.startedOn).slice(8, 10)) : 1;

  const { days } = month;
  const today = back ? days.length : now.getDate();
  const day = days[sel] ?? days[1];
  const date = new Date(at.getFullYear(), at.getMonth(), sel);
  const pick = (d: number) => { feedback('tick'); setWay(d > sel ? 1 : -1); setSel(d); };
  const name = (d: number) => {
    const x = days[d];
    const later = d > today;
    return [say.day({ date: new Date(at.getFullYear(), at.getMonth(), d), spent: later ? undefined : x.paid, unknown: d < from, skipped: x.kept.length > 0, debit: false }), x.aside ? p.asideDay(x.aside) : '', x.coming && d >= today ? p.chargeDay(x.coming) : ''].filter(Boolean).join(', ');
  };
  const marks = [
    month.kept.count ? [<Dot key="k" size={6} color={c.saved} />, say.legend] as const : undefined,
    month.aside ? [<Dot key="a" size={12} ring="dashed" color={c.faint} />, p.aside] as const : undefined,
    month.coming ? [<Dot key="c" ring="solid" />, p.charge] as const : undefined,
  ].filter((x) => x !== undefined);
  const empty = sel > today ? say.futureNote : sel < from ? say.unknownNote : sel === today && !back ? say.nothingYet : say.nothingNote;
  const asks = sel > today ? '/ask' as const : sel < from ? '/add' as const : undefined;
  const wentTo = (s: Skip) => {
    const names = toGoal(s) ? goalsOfSkip({ goal, otherGoals, pastGoals }, s.id).map((g) => g.name).join(', ') : '';
    return [say.savedFor(names || undefined), names && toGoal(s) < s.amount ? rupees(toGoal(s)) : ''].filter(Boolean).join(' · ');
  };
  const nothing = !day.rows.length && !day.kept.length && !day.due.length;
  return (
    <Screen
      tab title={titleOf(months[back], lang)}
      note={(
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <T size="small" w="m" color={c.onSky} style={COLUMN}>{say.total(month.spent)}</T>
          {month.kept.amount ? <T size="small" w="m" color={c.onSky} style={COLUMN}>{say.kept(skipAmount(lang, month.kept))}</T> : null}
        </View>
      )}
      right={<MonthArrows back={back} months={months} onTurn={showMonth} />}>
      <Card style={{ paddingHorizontal: 8, gap: 8 }}>
        <Glide at={back} way={way}>
          <MonthGrid days={days} first={(new Date(at.getFullYear(), at.getMonth(), 1).getDay() + 6) % 7} usual={month.usual} today={today} from={from} on={sel} onPick={pick} name={name} still={still} />
        </Glide>
        {/* Only the marks this month uses are explained. */}
        {marks.length ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 16, rowGap: 4 }}>{marks.map(([mark, words]) => <View key={words} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>{mark}<T size="tiny" color={c.sub}>{words}</T></View>)}</View> : null}
      </Card>
      <Panel style={{ overflow: 'hidden' }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 12, paddingTop: 12 }}>
          <T size="big" w="s" accessibilityRole="header" style={{ flexShrink: 1 }}>{sel === today && !back ? `${copy.today}, ${longDate(date, lang)}` : say.heading(date)}</T>
          {day.paid ? <Amount value={day.paid} size="big" w="s" /> : null}
        </View>
        <Glide at={`${back}-${sel}`} way={way}>
          <View>
            {day.rows.map((s, i) => <SpendRow key={s.id} s={s} first={!i} category={categories.find((k) => k.id === s.categoryId)} />)}
            {day.kept.map((s, i) => <SkipRow key={s.id} s={s} first={!i && !day.rows.length} meta={wentTo(s)} />)}
            {sel >= today || back ? day.due.map((u, i) => <Row key={u.key} first={!i && !day.rows.length && !day.kept.length} icon="repeat" title={payeeName(u.merchant, lang)} note={say.likely} right={<T w="s" style={COLUMN}>{rupees(u.amount)}</T>} onPress={() => router.push('/repeats')} />) : null}
            {/* What asks for something is a way there. */}
            {nothing ? asks ? <Row first title={<T color={c.sub}>{empty}</T>} onPress={() => router.push(asks)} /> : <T color={c.sub} style={{ paddingTop: 4, paddingBottom: 12 }}>{empty}</T> : null}
          </View>
        </Glide>
      </Panel>
      {month.where.length ? (
        <Card style={{ gap: 12 }}>
          <Tap onPress={() => router.push({ pathname: '/where', params: back ? { back } : {} })} accessibilityLabel={`${whereCopy[lang].title}. ${whereCopy[lang].all}`} style={{ gap: 16 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <T size="big" w="s">{whereCopy[lang].title}</T>
              <Icon name="next" size={16} color={c.faint} />
            </View>
            <SplitTop rows={month.where} categories={categories} />
          </Tap>
          {month.costly ? (
            <Tap onPress={() => router.push({ pathname: '/ask', params: { q: p.whyCostly(month.costly!.day) } })} accessibilityHint={p.whyCostly(month.costly.day)} hitSlop={8} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingTop: 4 }}>
              <T size="small" color={c.sub}>{p.costly(month.costly.day)}</T><Icon name="next" size={16} color={c.faint} />
            </Tap>
          ) : null}
        </Card>
      ) : null}
    </Screen>
  );
}
