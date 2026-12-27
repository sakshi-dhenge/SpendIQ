import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { basketQuestion } from '../../core/jobs.ts';
import { DAYS_SHORT, dayName, longDate, shortDate } from '../../core/format.ts';
import { categoryState, countable, dayKey } from '../../core/money.ts';
import { paceOf } from '../../core/pace.ts';
import type { Category, Spend } from '../../core/types.ts';
import { MonthLine } from '../../features/MonthLine.tsx';
import { Total } from '../../features/Open.tsx';
import { SpendRow } from '../../features/SpendRow.tsx';
import { homeCopy } from '../../i18n/home.ts';
import { useCopy } from '../../i18n/useCopy.ts';
import { categoryWords } from '../../i18n/words.ts';
import { useJobs } from '../../state/jobs.ts';
import { useNow, useStore } from '../../state/store.ts';
import { Screen } from '../../ui/Screen.tsx';
import { Amount, COLUMN, Row, Section, T } from '../../ui/kit.tsx';
import { Stepper } from '../../ui/Stepper.tsx';
import { c } from '../../ui/tokens.ts';

/** What is left and the month's line. Apart from the page, so a finger on the line doesn't draw every payment again for each day it crosses. */
function Pace({ k, spends, now }: { k: Category; spends: Spend[]; now: Date }) {
  const { lang, copy } = useCopy();
  const say = copy.category;
  const home = homeCopy[lang];
  /** An earlier day, while a finger is on the line. */
  const [read, setRead] = useState<{ day: number; spent: number }>();
  const pace = useMemo(() => paceOf([k], spends, now), [k, spends, now.getTime()]);
  const b = categoryState(k, spends, now);
  const on = (day: number) => new Date(now.getFullYear(), now.getMonth(), day);
  const left = read ? Math.round(pace.limit * (1 - read.spent)) : b.left;
  return (
    <View style={{ paddingHorizontal: 8 }}>
      <Total
        value={Math.abs(left)} quick={!!read}
        label={read && read.day !== now.getDate() ? (left < 0 ? home.overOn : home.leftOn)(on(read.day)) : left < 0 ? say.overOf(k.limit) : say.leftOf(k.limit)} />
      <View style={{ paddingTop: 22, paddingBottom: 8 }}>
        <MonthLine pace={pace} says={pace.state === 'on' && b.tone === 'low' ? home.line.on(categoryWords(lang, k)) : undefined} words={home.budgetPace} today={home.today} day={(n) => shortDate(on(n), lang)} onRead={setRead} />
      </View>
    </View>
  );
}

export default function CategoryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { categories, spends, saveCategory } = useStore();
  const { lang, copy } = useCopy();
  const say = copy.category;
  const t = useNow();
  const k = categories.find((x) => x.id === id);
  if (!k) return <Screen title={say.title} back><T color={c.sub}>{say.gone}</T></Screen>;

  const rows = countable(spends, t).filter((s) => s.categoryId === k.id).sort((a, z) => z.at.localeCompare(a.at));
  const nudge = (by: number) => {
    const limit = Math.max(500, k.limit + by);
    saveCategory({ ...k, limit, goal: k.goal.kind === 'save' ? { ...k.goal, amount: Math.max(0, k.goal.usual - limit) } : k.goal });
  };
  return (
    <Screen title={categoryWords(lang, k).name} back>
      <Pace k={k} spends={spends} now={t} />
      <Section>
        <Row
          first title={say.limit} note={k.goal.kind === 'save' && k.goal.amount > 0 ? say.save(k.goal.amount) : undefined}
          right={(
            <Stepper less={{ label: say.lower, off: k.limit <= 500, onPress: () => nudge(-500) }} more={{ label: say.raise, onPress: () => nudge(500) }}>
              <Amount value={k.limit} w="s" style={[COLUMN, { fontSize: 17, lineHeight: 22, letterSpacing: -0.2 }]} />
            </Stepper>
          )} />
        {k.id === 'groceries' ? <Row icon={undefined} title={say.compare} note={say.compareNote} onPress={() => router.push({ pathname: '/ask', params: { q: basketQuestion(useJobs.getState(), lang, t) } })} /> : null}
      </Section>
      {/* The day stands beside the first payment of that day, so twenty payments stay one list. */}
      {rows.length ? <Section label={say.spends(rows.length)}>
        {rows.map((s, i) => {
          const d = new Date(s.at);
          const head = !i || dayKey(new Date(rows[i - 1].at)) !== dayKey(d);
          return (
            <SpendRow
              key={s.id} s={s} plain first={!i}
              lead={head ? (
                <View accessible accessibilityRole="header" accessibilityLabel={`${dayName(d, lang)}, ${longDate(d, lang)}`} style={{ width: 40, alignSelf: 'flex-start' }}>
                  <T w="m" style={{ letterSpacing: -0.15 }}>{d.getDate()}</T>
                  <T size="tiny" color={c.faint}>{dayKey(d) === dayKey(t) ? copy.today : DAYS_SHORT[lang][d.getDay()]}</T>
                </View>
              ) : <View style={{ width: 40 }} />} />
          );
        })}
      </Section> : <T color={c.onSky} style={{ paddingHorizontal: 8, paddingTop: 8 }}>{say.none}</T>}
    </Screen>
  );
}
