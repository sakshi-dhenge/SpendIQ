import { useState } from 'react';
import { View } from 'react-native';
import { DAYS_SHORT, monthName, rupees } from '../core/format.ts';
import { countable, goalName, missingStart, monthState } from '../core/money.ts';
import { running } from '../core/repeats.ts';
import { useRepeatChoices } from '../state/repeats.ts';
import { SkipRow, SpendRow } from '../features/SpendRow.tsx';
import { useCopy } from '../i18n/useCopy.ts';
import { useNow, useStore } from '../state/store.ts';
import { Screen } from '../ui/Screen.tsx';
import { Badge, Card, T, Tap } from '../ui/kit.tsx';
import { c } from '../ui/tokens.ts';

/** The week starts on Monday here. */
const WEEK = [1, 2, 3, 4, 5, 6, 0];
const short = (n: number) => (n >= 10000 ? `${Math.round(n / 1000)}k` : n.toLocaleString('en-IN'));

export default function Calendar() {
  const { spends, skips, categories, goal, joinedOn } = useStore();
  const { lang, copy } = useCopy();
  const say = copy.calendar;
  const t = useNow();
  const [sel, setSel] = useState(t.getDate());
  const total = new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate();
  const lead = (new Date(t.getFullYear(), t.getMonth(), 1).getDay() + 6) % 7;
  const m = monthState(categories, spends, t);
  const inThis = countable(spends, t);
  const mine = skips.filter((s) => new Date(s.at).getMonth() === t.getMonth() && new Date(s.at).getFullYear() === t.getFullYear());
  const choices = useRepeatChoices((x) => x.choices);
  const debits = running(spends, t, choices).filter((u) => u.on.getMonth() === t.getMonth());
  const on = (d: number) => inThis.filter((s) => new Date(s.at).getDate() === d);
  const sum = (d: number) => on(d).reduce((n, s) => n + s.amount, 0);
  const rows = on(sel).sort((a, b) => b.at.localeCompare(a.at));
  const kept = mine.filter((s) => new Date(s.at).getDate() === sel);
  const due = debits.filter((u) => u.on.getDate() === sel);
  const date = new Date(t.getFullYear(), t.getMonth(), sel);
  const future = sel > t.getDate();
  // Days before the person joined are unknown, which is not the same as nothing spent.
  const from = missingStart({ goal, spends, joinedOn }, t) ? Number((joinedOn ?? goal.startedOn).slice(8, 10)) : 1;
  const blank = sel < from;
  return (
    <Screen title={monthName(t, lang)}>
      <View style={{ flexDirection: 'row', gap: 32, paddingHorizontal: 4 }}>
        <View><T size="small" color={c.sub}>{say.spent}</T><T w="s" style={{ fontSize: 20, lineHeight: 26 }}>{rupees(m.spent)}</T></View>
        <View><T size="small" color={c.sub}>{say.skipped}</T><T w="s" color={c.saved} style={{ fontSize: 20, lineHeight: 26 }}>{rupees(mine.reduce((n, s) => n + s.amount, 0))}</T></View>
      </View>
      <Card style={{ padding: 10 }}>
        <View style={{ flexDirection: 'row' }}>{WEEK.map((d) => <T key={d} size="tiny" color={c.sub} style={{ flex: 1, textAlign: 'center' }}>{DAYS_SHORT[lang][d]}</T>)}</View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 4 }}>
          {Array.from({ length: lead }, (_, i) => <View key={`b${i}`} style={{ width: `${100 / 7}%` }} />)}
          {Array.from({ length: total }, (_, i) => {
            const d = i + 1;
            const n = sum(d);
            const later = d > t.getDate();
            const unknown = d < from;
            const picked = d === sel;
            const level = n === 0 ? 0 : n < 400 ? 1 : n < 800 ? 2 : 3;
            const skipped = mine.some((s) => new Date(s.at).getDate() === d);
            const debit = debits.some((u) => u.on.getDate() === d);
            return (
              <View key={d} style={{ width: `${100 / 7}%`, padding: 2 }}>
                <Tap onPress={() => setSel(d)} accessibilityState={{ selected: picked }} accessibilityLabel={say.day({ date: new Date(t.getFullYear(), t.getMonth(), d), spent: later ? undefined : n, unknown, skipped, debit })} style={{ height: 50, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: picked ? c.ink : later || unknown ? 'transparent' : c.heat[level] }}>
                  <T w="s" color={picked ? '#fff' : later || unknown ? c.sub : c.ink} style={{ fontSize: 14, lineHeight: 17 }}>{d}</T>
                  <T color={picked ? '#fff' : c.sub} style={{ fontSize: 11, lineHeight: 14 }}>{later ? (debit ? say.due : ' ') : unknown ? ' ' : short(n)}</T>
                  {skipped ? <View style={{ position: 'absolute', top: 5, right: 5, width: 6, height: 6, borderRadius: 3, backgroundColor: picked ? '#fff' : c.saved }} /> : null}
                </Tap>
              </View>
            );
          })}
        </View>
      </Card>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 4 }}>
        <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: c.saved }} />
        <T size="small" color={c.sub}>{say.legend}</T>
      </View>
      <Card style={{ paddingHorizontal: 16, paddingTop: 14, paddingBottom: 4 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingBottom: 8 }}>
          <T w="s">{say.heading(date)}</T>
          <T w="s">{future || blank ? '' : rupees(sum(sel))}</T>
        </View>
        {rows.map((s) => <SpendRow key={s.id} s={s} category={categories.find((k) => k.id === s.categoryId)} />)}
        {kept.map((s) => <SkipRow key={s.id} s={s} meta={say.savedFor(goalName(goal))} />)}
        {due.map((u) => (
          <View key={u.merchant} style={{ flexDirection: 'row', gap: 12, alignItems: 'center', minHeight: 56, borderTopWidth: 1, borderColor: c.line }}>
            <Badge icon="repeat" />
            <View style={{ flex: 1 }}><T w="m">{u.merchant}</T><T size="small" color={c.sub}>{say.likely}</T></View>
            <T w="m">{rupees(u.amount)}</T>
          </View>
        ))}
        {!rows.length && !kept.length && !due.length ? (
          <View style={{ minHeight: 56, justifyContent: 'center', borderTopWidth: 1, borderColor: c.line }}>
            <T w="m">{future ? say.future : blank ? say.unknown : say.nothing}</T>
            <T size="small" color={c.sub}>{blank ? say.unknownNote : !future ? say.nothingNote : from > 1 ? say.futureNote : say.safe(m.perDay)}</T>
          </View>
        ) : null}
      </Card>
    </Screen>
  );
}
