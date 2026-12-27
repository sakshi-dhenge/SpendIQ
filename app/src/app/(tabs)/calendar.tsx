import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { asOf, daysOf } from '../../core/days.ts';
import { monthName, rupees } from '../../core/format.ts';
import { costlyDay, usualDay } from '../../core/heat.ts';
import { countsAsSpent, goalName, missingStart } from '../../core/money.ts';
import { running } from '../../core/repeats.ts';
import { splitOf } from '../../core/where.ts';
import { MonthGrid } from '../../features/MonthGrid.tsx';
import { Glide } from '../../features/Open.tsx';
import { SkipRow, SpendRow } from '../../features/SpendRow.tsx';
import { SplitTop } from '../../features/Where.tsx';
import { placesCopy } from '../../i18n/places.ts';
import { useCopy } from '../../i18n/useCopy.ts';
import { whereCopy } from '../../i18n/where.ts';
import { useRepeatChoices } from '../../state/repeats.ts';
import { useNow, useStore } from '../../state/store.ts';
import { Icon } from '../../ui/Icon.tsx';
import { Amount, Badge, COLUMN, feedback, Panel, Row, T, Tap, useReducedMotion } from '../../ui/kit.tsx';
import { Screen } from '../../ui/Screen.tsx';
import { c } from '../../ui/tokens.ts';

const monthOf = (d: Date) => d.getFullYear() * 12 + d.getMonth();
const dot = (size: number, style: object) => <View style={[{ width: size, height: size, borderRadius: size / 2 }, style]} />;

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
    <Tap accessibilityLabel={by < 0 ? say.earlier : say.later} disabled={off} onPress={() => turn(by)} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: c.panel, opacity: off ? 0.4 : 1, alignItems: 'center', justifyContent: 'center' }}><Icon name={by < 0 ? 'back' : 'next'} size={20} /></Tap>
  );
  const marks = [
    month.spent ? [<View key="b" style={{ flexDirection: 'row', alignItems: 'center', gap: 1 }}>{dot(7, { backgroundColor: c.heat[1] })}{dot(12, { backgroundColor: c.heat[4] })}</View>, p.costlier] as const : undefined,
    month.kept ? [dot(6, { backgroundColor: c.saved }), say.legend] as const : undefined,
    month.aside ? [dot(11, { borderWidth: 1.5, borderStyle: 'dashed', borderColor: c.faint }), p.aside] as const : undefined,
    month.coming ? [dot(7, { borderWidth: 1.5, borderColor: c.ink }), p.charge] as const : undefined,
  ].filter((x) => x !== undefined);
  const empty = sel > today ? say.futureNote : sel < from ? say.unknownNote : sel === today && !back ? say.nothingYet : say.nothingNote;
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
      right={oldest < monthOf(now) ? <View style={{ flexDirection: 'row', gap: 8, marginRight: -8 }}>{arrow(-1, monthOf(at) <= oldest)}{arrow(1, !back)}</View> : null}>
      <Panel style={{ paddingHorizontal: 8, paddingTop: 14, paddingBottom: 12, marginTop: 2 }}>
        <Glide at={back} way={way}>
          <MonthGrid days={days} first={(new Date(at.getFullYear(), at.getMonth(), 1).getDay() + 6) % 7} usual={month.usual} today={today} from={from} on={sel} onPick={pick} name={name} still={still} />
        </Glide>
        {/* Only the marks this month uses are explained. */}
        {marks.length ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 14, rowGap: 2, paddingTop: 8 }}>{marks.map(([mark, words]) => <View key={words} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>{mark}<T color={c.sub} style={{ fontSize: 12.5, lineHeight: 17 }}>{words}</T></View>)}</View> : null}
      </Panel>
      <Panel style={{ overflow: 'hidden' }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 12, paddingTop: 15, paddingBottom: 4, minHeight: 50 }}>
          <T w="s" accessibilityRole="header" style={{ flexShrink: 1, fontSize: 18, lineHeight: 24, letterSpacing: -0.35 }}>{say.heading(date)}</T>
          {day.paid ? <Amount value={day.paid} w="s" style={{ fontSize: 21, lineHeight: 28, letterSpacing: -0.5 }} /> : null}
        </View>
        <Glide at={`${back}-${sel}`} way={way}>
          <View style={{ paddingBottom: 4 }}>
            {day.rows.map((s, i) => <SpendRow key={s.id} s={s} first={!i} category={categories.find((k) => k.id === s.categoryId)} />)}
            {day.kept.map((s, i) => <SkipRow key={s.id} s={s} first={!i && !day.rows.length} meta={say.savedFor(goalName(goal))} />)}
            {sel >= today || back ? day.due.map((u, i) => <Row key={u.key} first={!i && !day.rows.length && !day.kept.length} icon={<Badge icon="repeat" size={40} />} title={u.merchant} note={say.likely} right={<T w="s" style={COLUMN}>{rupees(u.amount)}</T>} onPress={() => router.push('/repeats')} />) : null}
            {nothing ? <T color={c.sub} style={{ paddingTop: 2, paddingBottom: 14, lineHeight: 23 }}>{empty}</T> : null}
          </View>
        </Glide>
      </Panel>
      {month.where.length ? (
        <Tap onPress={() => router.push({ pathname: '/where', params: back ? { back } : {} })} accessibilityLabel={`${whereCopy[lang].title}. ${whereCopy[lang].all}`}>
          <Panel style={{ paddingTop: 15, paddingBottom: 17, gap: 14 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <T w="s" style={{ fontSize: 18, lineHeight: 24, letterSpacing: -0.35 }}>{whereCopy[lang].title}</T>
              <Icon name="next" size={17} color={c.faint} />
            </View>
            <SplitTop rows={month.where} categories={categories} />
            {month.costly ? <T size="small" color={c.sub}>{p.costly(month.costly.day)}</T> : null}
          </Panel>
        </Tap>
      ) : null}
    </Screen>
  );
}
