import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { DAYS_SHORT, monthName, rupees } from '../../core/format.ts';
import { costlyDay, heatOf, usualDay } from '../../core/heat.ts';
import { countable, goalName, missingStart, monthState } from '../../core/money.ts';
import { running } from '../../core/repeats.ts';
import { chosen, spentWhere } from '../../core/where.ts';
import { useRepeatChoices } from '../../state/repeats.ts';
import { SkipRow, SpendRow } from '../../features/SpendRow.tsx';
import { WhereTop } from '../../features/Where.tsx';
import { placesCopy } from '../../i18n/places.ts';
import { useCopy } from '../../i18n/useCopy.ts';
import { whereCopy } from '../../i18n/where.ts';
import { useNow, useStore } from '../../state/store.ts';
import { Icon } from '../../ui/Icon.tsx';
import { Screen } from '../../ui/Screen.tsx';
import { Badge, Card, T, Tap } from '../../ui/kit.tsx';
import { c } from '../../ui/tokens.ts';

/** Shades above this one carry white words. */
const DARK = 3;
/** The week starts on Monday here. */
const WEEK = [1, 2, 3, 4, 5, 6, 0];
const mark = { flexDirection: 'row', alignItems: 'center', gap: 6 } as const;
const short = (n: number) => (n >= 10000 ? `${Math.round(n / 1000)}k` : n.toLocaleString('en-IN'));

export default function Calendar() {
  const { spends, skips, categories, goal, joinedOn } = useStore();
  const { lang, copy } = useCopy();
  const say = copy.calendar;
  const p = placesCopy[lang].calendar;
  const t = useNow();
  const [sel, setSel] = useState(t.getDate());
  const total = new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate();
  const lead = (new Date(t.getFullYear(), t.getMonth(), 1).getDay() + 6) % 7;
  const m = monthState(categories, spends, t);
  const inThis = countable(spends, t);
  const mine = skips.filter((s) => s.amount > 0 && new Date(s.at).getMonth() === t.getMonth() && new Date(s.at).getFullYear() === t.getFullYear());
  const choices = useRepeatChoices((x) => x.choices);
  const usual = usualDay(spends, t);
  const costly = costlyDay(spends, t);
  const where = chosen(spentWhere(spends, t));
  const debits = running(spends, t, choices).filter((u) => u.on.getMonth() === t.getMonth());
  const on = (d: number) => inThis.filter((s) => new Date(s.at).getDate() === d);
  const sumOf = (list: { amount: number }[]) => list.reduce((n, s) => n + s.amount, 0);
  // Money set aside for a day hasn't been spent, so it is never part of what the day cost.
  const paid = (d: number) => sumOf(on(d).filter((s) => s.source !== 'plan'));
  const aside = (d: number) => sumOf(on(d).filter((s) => s.source === 'plan'));
  // The month's total counts money set aside as gone. Under the word "Spent" it would be a claim that isn't true yet.
  const plans = sumOf(inThis.filter((s) => s.source === 'plan'));
  const charge = (d: number) => sumOf(debits.filter((u) => u.on.getDate() === d));
  const rows = on(sel).sort((a, b) => b.at.localeCompare(a.at));
  const kept = mine.filter((s) => new Date(s.at).getDate() === sel);
  const due = debits.filter((u) => u.on.getDate() === sel);
  const date = new Date(t.getFullYear(), t.getMonth(), sel);
  const future = sel > t.getDate();
  // Days before the person joined are unknown, which is not the same as nothing spent.
  const from = missingStart({ goal, spends, joinedOn }, t) ? Number((joinedOn ?? goal.startedOn).slice(8, 10)) : 1;
  const blank = sel < from;
  return (
    <Screen tab title={monthName(t, lang)}>
      <View style={{ flexDirection: 'row', gap: 32, paddingHorizontal: 4 }}>
        <View><T size="small" color={c.sub}>{say.spent}</T><T w="s" style={{ fontSize: 20, lineHeight: 26 }}>{rupees(m.spent - plans)}</T></View>
        <View><T size="small" color={c.sub}>{say.skipped}</T><T w="s" color={c.saved} style={{ fontSize: 20, lineHeight: 26 }}>{rupees(mine.reduce((n, s) => n + s.amount, 0))}</T></View>
      </View>
      <Card style={{ padding: 10 }}>
        <View style={{ flexDirection: 'row' }}>{WEEK.map((d) => <T key={d} size="tiny" color={c.sub} style={{ flex: 1, textAlign: 'center' }}>{DAYS_SHORT[lang][d]}</T>)}</View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 4 }}>
          {Array.from({ length: lead }, (_, i) => <View key={`b${i}`} style={{ width: `${100 / 7}%` }} />)}
          {Array.from({ length: total }, (_, i) => {
            const d = i + 1;
            const n = paid(d);
            const later = d > t.getDate();
            const unknown = d < from;
            const picked = d === sel;
            const level = later || unknown ? 0 : heatOf(n, usual);
            const ink = level > DARK ? '#fff' : later || unknown ? c.sub : c.ink;
            const skipped = mine.some((s) => new Date(s.at).getDate() === d);
            const held = aside(d);
            const coming = d >= t.getDate() ? charge(d) : 0;
            // A day still to come shows what is already spoken for. A day that has been shows what it cost.
            const says = unknown ? ' ' : later ? (held + coming ? short(held + coming) : ' ') : short(n);
            return (
              <View key={d} style={{ width: `${100 / 7}%`, padding: 1 }}>
                <Tap onPress={() => setSel(d)} accessibilityState={{ selected: picked }} accessibilityLabel={[say.day({ date: new Date(t.getFullYear(), t.getMonth(), d), spent: later ? undefined : n, unknown, skipped, debit: false }), held ? p.asideDay(held) : '', coming ? p.chargeDay(coming) : ''].filter(Boolean).join(', ')} style={{ padding: 1.5, borderRadius: 13, borderWidth: 2, borderColor: picked ? c.ink : 'transparent' }}>
                  <View style={{ height: 46, borderRadius: 9, alignItems: 'center', justifyContent: 'center', backgroundColor: later || unknown ? 'transparent' : c.heat[level], borderWidth: held ? 1.5 : 0, borderStyle: 'dashed', borderColor: ink }}>
                    <T w="s" color={ink} style={{ fontSize: 14, lineHeight: 17 }}>{d}</T>
                    <T w={later ? 'm' : 'r'} color={later ? c.ink : ink} style={{ fontSize: 11, lineHeight: 14 }}>{says}</T>
                  </View>
                  {coming ? <View style={{ position: 'absolute', top: 2, left: 2, width: 9, height: 9, borderRadius: 5, borderWidth: 2, borderColor: c.ink, backgroundColor: c.card }} /> : null}
                  {skipped ? <View style={{ position: 'absolute', top: 2, right: 2, width: 10, height: 10, borderRadius: 5, borderWidth: 2, borderColor: c.card, backgroundColor: c.saved }} /> : null}
                </Tap>
              </View>
            );
          })}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3, paddingTop: 12, paddingHorizontal: 6, paddingBottom: 4 }}>
          <View style={{ flex: 1, paddingRight: 8 }}>{costly ? <T size="small">{p.costly(costly.day, costly.each)}</T> : null}</View>
          <T size="tiny" color={c.sub} style={{ marginRight: 2 }}>{p.less}</T>
          {c.heat.map((shade) => <View key={shade} style={{ width: 12, height: 12, borderRadius: 3.5, backgroundColor: shade }} />)}
          <T size="tiny" color={c.sub} style={{ marginLeft: 2 }}>{p.more}</T>
        </View>
      </Card>
      {/* Only the marks this month uses are explained. */}
      {mine.length || plans || debits.length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 16, rowGap: 4, paddingHorizontal: 4 }}>
          {mine.length ? <View style={mark}><View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: c.saved }} /><T size="small" color={c.sub}>{say.legend}</T></View> : null}
          {plans ? <View style={mark}><View style={{ width: 11, height: 11, borderRadius: 3, borderWidth: 1.5, borderStyle: 'dashed', borderColor: c.ink }} /><T size="small" color={c.sub}>{p.aside}</T></View> : null}
          {debits.length ? <View style={mark}><View style={{ width: 7, height: 7, borderRadius: 4, borderWidth: 1.5, borderColor: c.ink }} /><T size="small" color={c.sub}>{p.charge}</T></View> : null}
        </View>
      ) : null}
      <Card style={{ paddingHorizontal: 16, paddingTop: 14, paddingBottom: 4 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingBottom: 8 }}>
          <T w="s">{say.heading(date)}</T>
          <T w="s">{future || blank ? '' : rupees(paid(sel))}</T>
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
      {where.length ? (
        <Tap onPress={() => router.push('/where')} accessibilityLabel={`${whereCopy[lang].title}. ${whereCopy[lang].all}`}>
          <Card style={{ padding: 16, gap: 14 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}><T w="s" style={{ flex: 1 }}>{whereCopy[lang].title}</T><Icon name="next" size={18} color={c.sub} /></View>
            <WhereTop rows={where} />
          </Card>
        </Tap>
      ) : null}
    </Screen>
  );
}
