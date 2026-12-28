import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { asOf, daysOf } from '../../core/days.ts';
import { longDate, monthName, rupees } from '../../core/format.ts';
import { costlyDay, usualDay } from '../../core/heat.ts';
import { countsAsSpent, goalName, missingStart } from '../../core/money.ts';
import { running } from '../../core/repeats.ts';
import { splitOf } from '../../core/where.ts';
import { MonthGrid } from '../../features/MonthGrid.tsx';
import { SkipRow, SpendRow } from '../../features/SpendRow.tsx';
import { SplitTop } from '../../features/Where.tsx';
import { placesCopy } from '../../i18n/places.ts';
import { useCopy } from '../../i18n/useCopy.ts';
import { whereCopy } from '../../i18n/where.ts';
import { useRepeatChoices } from '../../state/repeats.ts';
import { useNow, useStore } from '../../state/store.ts';
import { Icon } from '../../ui/Icon.tsx';
import { Amount, Card, COLUMN, Dot, feedback, Panel, Round, T, Tap, useReducedMotion } from '../../ui/kit.tsx';
import { Row } from '../../ui/Row.tsx';
import { Screen } from '../../ui/Screen.tsx';
import { c } from '../../ui/tokens.ts';
import { Glide } from '../../ui/Unfold.tsx';

const monthOf = (d: Date) => d.getFullYear() * 12 + d.getMonth();

export default function Calendar() {
  const { spends, skips, categories, goal, joinedOn } = useStore();
  const choices = useRepeatChoices((x) => x.choices);
  const { lang, copy } = useCopy();
  const say = copy.calendar;
  const p = placesCopy[lang].calendar;
  const still = useReducedMotion();
  const now = useNow();
  /** How many months ago the one on show is. */
  const [back, setBack] = useState(0);
  const [sel, setSel] = useState(now.getDate());
  /** Whether what is on show lies later than what was. */
  const [way, setWay] = useState<1 | -1>(1);
  const at = asOf(back, now);

  const month = useMemo(() => {
    const days = daysOf({ spends, skips, due: back ? [] : running(spends, now, choices) }, at);
    return {
      days, usual: usualDay(spends, at), costly: costlyDay(spends, at), where: splitOf(spends, categories, at),
      spent: days.reduce((n, d) => n + d.paid, 0), kept: days.reduce((n, d) => n + d.kept.reduce((m, s) => m + s.amount, 0), 0),
      aside: days.some((d) => d.aside), coming: days.some((d) => d.coming),
    };
  }, [spends, skips, categories, choices, at.getTime()]);
  const oldest = useMemo(() => spends.reduce((n, s) => (countsAsSpent(s) ? Math.min(n, monthOf(new Date(s.at))) : n), monthOf(now)), [spends, monthOf(now)]);
  // Days before the person joined are unknown, which is not the same as nothing spent.
  const from = !back && missingStart({ goal, spends, joinedOn }, now) ? Number((joinedOn ?? goal.startedOn).slice(8, 10)) : 1;

  const { days } = month;
  const today = back ? days.length : now.getDate();
  const day = days[sel] ?? days[1];
  const date = new Date(at.getFullYear(), at.getMonth(), sel);
  const pick = (d: number) => { feedback('tick'); setWay(d > sel ? 1 : -1); setSel(d); };
  const turn = (by: 1 | -1) => {
    const next = back - by;
    const then = asOf(next, now);
    feedback('tick');
    setWay(by);
    setBack(next);
    // An earlier month opens on its last day with something in it.
    const last = next ? daysOf({ spends, skips, due: [] }, then).findLastIndex((d) => d.rows.length || d.kept.length) : -1;
    setSel(last > 0 ? last : then.getDate());
  };
  const name = (d: number) => {
    const x = days[d];
    const later = d > today;
    return [say.day({ date: new Date(at.getFullYear(), at.getMonth(), d), spent: later ? undefined : x.paid, unknown: d < from, skipped: x.kept.length > 0, debit: false }), x.aside ? p.asideDay(x.aside) : '', x.coming && d >= today ? p.chargeDay(x.coming) : ''].filter(Boolean).join(', ');
  };
  const arrow = (by: 1 | -1, off: boolean) => (
    <Round icon={by < 0 ? 'back' : 'next'} label={by < 0 ? say.earlier : say.later} disabled={off} onPress={() => turn(by)} fill={c.panel} />
  );
  const marks = [
    month.spent ? [<View key="b" style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}><Dot color={c.heat[1]} /><Dot size={12} color={c.heat[4]} /></View>, p.costlier] as const : undefined,
    month.kept ? [<Dot key="k" size={6} color={c.saved} />, say.legend] as const : undefined,
    month.aside ? [<Dot key="a" size={12} ring="dashed" color={c.faint} />, p.aside] as const : undefined,
    month.coming ? [<Dot key="c" ring="solid" />, p.charge] as const : undefined,
  ].filter((x) => x !== undefined);
  const empty = sel > today ? say.futureNote : sel < from ? say.unknownNote : sel === today && !back ? say.nothingYet : say.nothingNote;
  const asks = sel > today ? '/ask' as const : sel < from ? '/add' as const : undefined;
  const nothing = !day.rows.length && !day.kept.length && !day.due.length;
  return (
    <Screen
      tab title={at.getFullYear() === now.getFullYear() ? monthName(at, lang) : `${monthName(at, lang)} ${at.getFullYear()}`}
      note={(
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 12 }}>
          <T w="m" color={c.onSky} style={COLUMN}>{say.total(month.spent)}</T>
          {month.kept ? <T w="m" color={c.onSky} style={COLUMN}>{say.kept(month.kept)}</T> : null}
        </View>
      )}
      right={oldest < monthOf(now) ? <View style={{ flexDirection: 'row', gap: 8 }}>{arrow(-1, monthOf(at) <= oldest)}{arrow(1, !back)}</View> : null}>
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
            {day.kept.map((s, i) => <SkipRow key={s.id} s={s} first={!i && !day.rows.length} meta={say.savedFor(goalName(goal))} alone={!day.rows.length} />)}
            {sel >= today || back ? day.due.map((u, i) => <Row key={u.key} first={!i && !day.rows.length && !day.kept.length} icon="repeat" title={u.merchant} note={say.likely} right={<T w="s" style={COLUMN}>{rupees(u.amount)}</T>} onPress={() => router.push('/repeats')} />) : null}
            {/* What asks for something is a way there. */}
            {nothing ? asks ? <Row first title={<T color={c.sub}>{empty}</T>} onPress={() => router.push(asks)} /> : <T color={c.sub} style={{ paddingTop: 4, paddingBottom: 12 }}>{empty}</T> : null}
          </View>
        </Glide>
      </Panel>
      {month.where.length ? (
        <Tap onPress={() => router.push({ pathname: '/where', params: back ? { back } : {} })} accessibilityLabel={`${whereCopy[lang].title}. ${whereCopy[lang].all}`}>
          <Card style={{ gap: 16 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <T size="big" w="s">{whereCopy[lang].title}</T>
              <Icon name="next" size={16} color={c.faint} />
            </View>
            <SplitTop rows={month.where} categories={categories} />
            {month.costly ? <T size="small" color={c.sub}>{p.costly(month.costly.day)}</T> : null}
          </Card>
        </Tap>
      ) : null}
    </Screen>
  );
}
