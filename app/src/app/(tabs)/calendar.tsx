import { Icon } from '../../ui/Icon.tsx';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, ZoomIn } from 'react-native-reanimated';
import { DAYS_SHORT, monthName, rupees } from '../../core/format.ts';
import { bubbleOf, costlyDay, heatOf, usualDay } from '../../core/heat.ts';
import { countable, goalName, missingStart } from '../../core/money.ts';
import { running } from '../../core/repeats.ts';
import { splitOf } from '../../core/where.ts';
import { useRepeatChoices } from '../../state/repeats.ts';
import { SkipRow, SpendRow } from '../../features/SpendRow.tsx';
import { SplitTop } from '../../features/Where.tsx';
import { placesCopy } from '../../i18n/places.ts';
import { useCopy } from '../../i18n/useCopy.ts';
import { whereCopy } from '../../i18n/where.ts';
import { useNow, useStore } from '../../state/store.ts';
import { Screen } from '../../ui/Screen.tsx';
import { Badge, feedback, Row, Section, T, Tap, useReducedMotion } from '../../ui/kit.tsx';
import { Rise } from '../../ui/night.tsx';
import { c } from '../../ui/tokens.ts';

/** The week starts on Monday here. */
const WEEK = [1, 2, 3, 4, 5, 6, 0];
const mark = { flexDirection: 'row', alignItems: 'center', gap: 6 } as const;
/** The widest a day's bubble gets, the ring around the open day, and the height of a week. */
const BUBBLE = 40;
const RING = 48;
const TALL = 54;
const centred = { position: 'absolute', alignItems: 'center', justifyContent: 'center' } as const;

export default function Calendar() {
  const { spends, skips, categories, goal, joinedOn } = useStore();
  const { lang, copy } = useCopy();
  const say = copy.calendar;
  const p = placesCopy[lang].calendar;
  const t = useNow();
  const [sel, setSel] = useState(t.getDate());
  const still = useReducedMotion();
  const total = new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate();
  const lead = (new Date(t.getFullYear(), t.getMonth(), 1).getDay() + 6) % 7;
  const inThis = countable(spends, t);
  const mine = skips.filter((s) => s.amount > 0 && new Date(s.at).getMonth() === t.getMonth() && new Date(s.at).getFullYear() === t.getFullYear());
  const choices = useRepeatChoices((x) => x.choices);
  const usual = usualDay(spends, t);
  const costly = costlyDay(spends, t);
  const where = splitOf(spends, categories, t);
  const debits = running(spends, t, choices).filter((u) => u.on.getMonth() === t.getMonth());
  const on = (d: number) => inThis.filter((s) => new Date(s.at).getDate() === d);
  const sumOf = (list: { amount: number }[]) => list.reduce((n, s) => n + s.amount, 0);
  // Money set aside for a day hasn't been spent, so it is never part of what the day cost.
  const paid = (d: number) => sumOf(on(d).filter((s) => s.source !== 'plan'));
  const aside = (d: number) => sumOf(on(d).filter((s) => s.source === 'plan'));
  const spent = sumOf(inThis.filter((s) => s.source !== 'plan'));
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
  const [wide, setWide] = useState(0);
  const cell = wide / 7;
  const place = (d: number) => ({ x: ((lead + d - 1) % 7) * cell + (cell - RING) / 2, y: Math.floor((lead + d - 1) / 7) * TALL + (TALL - RING) / 2 });
  const figure = (label: string, n: number, colour: string = c.ink) => <View><T w="s" color={colour} style={{ fontSize: 24, lineHeight: 30, letterSpacing: -0.7 }}>{rupees(n)}</T><T size="small" color={c.sub}>{label}</T></View>;
  return (
    <Screen tab title={copy.tabs.calendar}>
      <View style={{ flexDirection: 'row', gap: 36, paddingBottom: 6 }}>
        {figure(say.spentIn(monthName(t, lang)), spent)}
        {figure(say.skipped, sumOf(mine), c.saved)}
      </View>
      {/* The days reach a little past the words, so the first bubble lines up with them. */}
      <View style={{ marginHorizontal: -6 }}>
        <View style={{ flexDirection: 'row' }}>{WEEK.map((d) => <T key={d} size="tiny" w="m" color={c.sub} style={{ flex: 1, textAlign: 'center' }}>{DAYS_SHORT[lang][d]}</T>)}</View>
        <View onLayout={(e) => setWide(e.nativeEvent.layout.width)} style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 6 }}>
          {wide ? <Ring {...place(sel)} still={still} /> : null}
          {Array.from({ length: lead }, (_, i) => <View key={`b${i}`} style={{ width: `${100 / 7}%` }} />)}
          {Array.from({ length: total }, (_, i) => {
            const d = i + 1;
            const n = paid(d);
            const later = d > t.getDate();
            const unknown = d < from;
            const size = later || unknown ? 0 : Math.round(BUBBLE * bubbleOf(n, usual));
            const skipped = mine.some((s) => new Date(s.at).getDate() === d);
            const held = aside(d);
            const coming = d >= t.getDate() ? charge(d) : 0;
            return (
              <View key={d} style={{ width: `${100 / 7}%` }}>
                <Tap onPress={() => { if (d !== sel) feedback('tick'); setSel(d); }} accessibilityState={{ selected: d === sel }} accessibilityLabel={[say.day({ date: new Date(t.getFullYear(), t.getMonth(), d), spent: later ? undefined : n, unknown, skipped, debit: false }), held ? p.asideDay(held) : '', coming ? p.chargeDay(coming) : ''].filter(Boolean).join(', ')} style={{ height: TALL, alignItems: 'center', justifyContent: 'center' }}>
                  {d === t.getDate() ? <View style={[centred, { width: BUBBLE - 2, height: BUBBLE - 2, borderRadius: BUBBLE, borderWidth: 1, borderColor: d === sel ? 'transparent' : c.faint }]} /> : null}
                  {held ? <View style={[centred, { width: BUBBLE - 2, height: BUBBLE - 2, borderRadius: BUBBLE, borderWidth: 1.5, borderStyle: 'dashed', borderColor: c.faint }]} /> : null}
                  {size ? <Animated.View entering={still ? undefined : ZoomIn.duration(320).delay(60 + d * 9)} style={[centred, { width: size, height: size, borderRadius: size, backgroundColor: c.heat[heatOf(n, usual) - 1] }]} /> : null}
                  <T w={later || unknown ? 'm' : 's'} color={later || unknown ? c.sub : c.ink} style={{ fontSize: 15, lineHeight: 19 }}>{d}</T>
                  {(skipped || coming) && d !== sel ? (
                    <View style={{ position: 'absolute', top: TALL / 2 + Math.max(size, 24) / 2 + 1, flexDirection: 'row', gap: 3 }}>
                      {skipped ? <View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: c.saved }} /> : null}
                      {coming ? <View style={{ width: 6, height: 6, borderRadius: 3, borderWidth: 1.5, borderColor: c.ink }} /> : null}
                    </View>
                  ) : null}
                </Tap>
              </View>
            );
          })}
        </View>
      </View>
      {/* Only the marks this month uses are explained. */}
      {spent || mine.length || plans || debits.length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 16, rowGap: 4 }}>
          {spent ? <View style={mark}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 1 }}><View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: c.heat[1] }} /><View style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: c.heat[4] }} /></View><T size="small" color={c.sub}>{p.costlier}</T></View> : null}
          {mine.length ? <View style={mark}><View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: c.saved }} /><T size="small" color={c.sub}>{say.legend}</T></View> : null}
          {plans ? <View style={mark}><View style={{ width: 11, height: 11, borderRadius: 6, borderWidth: 1.5, borderStyle: 'dashed', borderColor: c.faint }} /><T size="small" color={c.sub}>{p.aside}</T></View> : null}
          {debits.length ? <View style={mark}><View style={{ width: 7, height: 7, borderRadius: 4, borderWidth: 1.5, borderColor: c.ink }} /><T size="small" color={c.sub}>{p.charge}</T></View> : null}
        </View>
      ) : null}
      <Rise key={sel} still={still}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 12, marginTop: 14, paddingBottom: 6 }}>
          <T w="s" size="big" accessibilityRole="header" style={{ flexShrink: 1 }}>{say.heading(date)}</T>
          <T w="s" size="big">{future || blank || !paid(sel) ? '' : rupees(paid(sel))}</T>
        </View>
        {rows.map((s) => <SpendRow key={s.id} s={s} category={categories.find((k) => k.id === s.categoryId)} />)}
        {kept.map((s) => <SkipRow key={s.id} s={s} meta={say.savedFor(goalName(goal))} />)}
        {due.map((u) => <Row key={u.merchant} icon={<Badge icon="repeat" />} title={u.merchant} note={say.likely} right={<T w="m">{rupees(u.amount)}</T>} />)}
        {!rows.length && !kept.length && !due.length ? <T color={c.sub} style={{ paddingVertical: 8, lineHeight: 23 }}>{future ? say.futureNote : blank ? say.unknownNote : sel === t.getDate() ? say.nothingYet : say.nothingNote}</T> : null}
      </Rise>
      {where.length ? (
        <Section label={whereCopy[lang].title} right={<View style={{ alignSelf: 'center' }}><Icon name="next" size={16} color={c.faint} /></View>}>
          <Tap onPress={() => router.push('/where')} accessibilityLabel={`${whereCopy[lang].title}. ${whereCopy[lang].all}`} style={{ paddingTop: 12 }}>
            <SplitTop rows={where} categories={categories} />
          </Tap>
          {costly ? <T color={c.sub} style={{ paddingTop: 14 }}>{p.costly(costly.day)}</T> : null}
        </Section>
      ) : null}
    </Screen>
  );
}

/** Goes to the day they tap, so it is always clear which one is open. */
function Ring({ x, y, still }: { x: number; y: number; still: boolean }) {
  const at = useSharedValue({ x, y });
  useEffect(() => { at.value = still ? { x, y } : withSpring({ x, y }, { damping: 24, stiffness: 300, mass: 0.7 }); }, [x, y, still, at]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: at.value.x }, { translateY: at.value.y }] }));
  return <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, top: 0, width: RING, height: RING, borderRadius: RING / 2, borderWidth: 1.5, borderColor: c.ink }, style]} />;
}
