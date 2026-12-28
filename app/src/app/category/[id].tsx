import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { asOf } from '../../core/days.ts';
import { basketQuestion } from '../../core/jobs.ts';
import { DAYS_SHORT, dayName, longDate, monthName, shortDate } from '../../core/format.ts';
import { categoryState, countable, dayKey } from '../../core/money.ts';
import { paceOf } from '../../core/pace.ts';
import type { Category, Spend } from '../../core/types.ts';
import { MonthLine } from '../../features/MonthLine.tsx';
import { useMonths } from '../../features/month.ts';
import { MonthArrows, MonthBars, monthNote } from '../../features/Months.tsx';
import { SpendRow } from '../../features/SpendRow.tsx';
import { homeCopy } from '../../i18n/home.ts';
import { monthsCopy } from '../../i18n/months.ts';
import { useCopy } from '../../i18n/useCopy.ts';
import { whereCopy } from '../../i18n/where.ts';
import { categoryWords } from '../../i18n/words.ts';
import { useJobs } from '../../state/jobs.ts';
import { useNow, useStore } from '../../state/store.ts';
import { Screen } from '../../ui/Screen.tsx';
import { Amount, Cap, Card, COLUMN, OnPage, Section, T } from '../../ui/kit.tsx';
import { Row } from '../../ui/Row.tsx';
import { Stepper } from '../../ui/Stepper.tsx';
import { c, tall } from '../../ui/tokens.ts';
import { Total } from '../../ui/Total.tsx';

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
    <OnPage>
      <Total
        value={Math.abs(left)} quick={!!read}
        label={read && read.day !== now.getDate() ? (left < 0 ? home.overOn : home.leftOn)(on(read.day)) : left < 0 ? say.overOf(k.limit) : say.leftOf(k.limit)} />
      <View style={{ paddingTop: 24, paddingBottom: 8 }}>
        <MonthLine pace={pace} says={pace.state === 'on' && b.tone === 'low' ? home.goEasy(categoryWords(lang, k)) : undefined} words={home.budgetPace} today={home.today} day={(n) => shortDate(on(n), lang)} onRead={setRead} />
      </View>
    </OnPage>
  );
}

export default function CategoryScreen() {
  const { id, back: ago } = useLocalSearchParams<{ id: string; back?: string }>();
  const { categories, spends, saveCategory } = useStore();
  const { lang, copy } = useCopy();
  const say = copy.category;
  const now = useNow();
  const months = useMonths();
  const mine = useMonths(id);
  const [back, setBack] = useState(Math.min(Number(ago ?? 0), months.length - 1));
  const t = asOf(back, now);
  const k = categories.find((x) => x.id === id);
  if (!k) return <Screen title={say.title} back><T color={c.sub}>{say.gone}</T></Screen>;

  const rows = countable(spends, t).filter((s) => s.categoryId === k.id).sort((a, z) => z.at.localeCompare(a.at));
  const aside = rows.filter((s) => s.source === 'plan').length;
  const nudge = (by: number) => {
    const limit = Math.max(500, k.limit + by);
    saveCategory({ ...k, limit, goal: k.goal.kind === 'save' ? { ...k.goal, amount: Math.max(0, k.goal.usual - limit) } : k.goal });
  };
  return (
    <Screen title={categoryWords(lang, k).name} back right={<MonthArrows back={back} months={months} onTurn={setBack} />}>
      {back ? <OnPage style={{ paddingBottom: 8 }}><Total value={mine[back].spent} label={whereCopy[lang].spentIn(monthName(t, lang))} note={monthNote(mine, back, lang)} /></OnPage> : <Pace k={k} spends={spends} now={t} />}
      {/* The limit is this month's. What it was in an earlier one isn't kept, so nothing is said about it. */}
      {back ? null : <Section>
        <Row
          first title={say.limit} note={k.goal.kind === 'save' && k.goal.amount > 0 ? say.save(k.goal.amount) : undefined}
          right={(
            <Stepper less={{ label: say.lower, off: k.limit <= 500, onPress: () => nudge(-500) }} more={{ label: say.raise, onPress: () => nudge(500) }}>
              <Amount value={k.limit} w="s" style={COLUMN} />
            </Stepper>
          )} />
        {k.id === 'groceries' ? <Row title={say.compare} note={say.compareNote} onPress={() => router.push({ pathname: '/ask', params: { q: basketQuestion(useJobs.getState(), lang, t) } })} /> : null}
      </Section>}
      {months.length > 1 ? <Card><Cap>{monthsCopy[lang].each}</Cap><MonthBars months={mine} back={back} tone={categoryState(k, spends, now).tone} onPick={setBack} /></Card> : null}
      {/* The day stands beside the first payment of that day, so twenty payments stay one list. */}
      {rows.length ? <Section label={say.payments(rows.length - aside, aside)}>
        {rows.map((s, i) => {
          const d = new Date(s.at);
          const head = !i || dayKey(new Date(rows[i - 1].at)) !== dayKey(d);
          return (
            <SpendRow
              key={s.id} s={s} plain first={!i}
              lead={head ? (
                <View accessible accessibilityRole="header" accessibilityLabel={`${dayName(d, lang)}, ${longDate(d, lang)}`} style={{ width: tall.picture }}>
                  <T w="m">{d.getDate()}</T>
                  <T size="small" color={c.sub} numberOfLines={1}>{dayKey(d) === dayKey(now) ? copy.today : DAYS_SHORT[lang][d.getDay()]}</T>
                </View>
              ) : <View style={{ width: tall.picture }} />} />
          );
        })}
      </Section> : <OnPage><T color={c.onSky}>{back ? monthsCopy[lang].none(monthName(t, lang)) : say.none}</T></OnPage>}
    </Screen>
  );
}
