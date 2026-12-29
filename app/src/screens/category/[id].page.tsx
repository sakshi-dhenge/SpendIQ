import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { chosenIn } from '../../brain/habits.ts';
import { asOf } from '../../core/days.ts';
import { daysShort, dayName, longDate, monthName, shortDate } from '../../core/format.ts';
import type { Kind } from '../../core/merchants.ts';
import { byGoal, categoryState, countable, dayKey } from '../../core/money.ts';
import type { Category, Spend } from '../../core/types.ts';
import { useMonths } from '../../features/month.ts';
import { MonthArrows, MonthBars, monthNote } from '../../features/Months.tsx';
import { SpendRow } from '../../features/SpendRow.tsx';
import { accountCopy } from '../../i18n/accounts.ts';
import { detailsCopy } from '../../i18n/details.ts';
import { goalCopy } from '../../i18n/goal.ts';
import { momentCopy } from '../../i18n/moment.ts';
import { monthsCopy } from '../../i18n/months.ts';
import { planCopy } from '../../i18n/plan.ts';
import { useCopy } from '../../i18n/useCopy.ts';
import { whereCopy } from '../../i18n/where.ts';
import { categoryWords } from '../../i18n/words.ts';
import { useDid } from '../../state/did.ts';
import { useNow, useStore } from '../../state/store.ts';
import { Screen } from '../../ui/Screen.tsx';
import { Amount, COLUMN, OnPage, Section, T, useReducedMotion } from '../../ui/kit.tsx';
import { Grow, Parts } from '../../ui/Parts.tsx';
import { Row } from '../../ui/Row.tsx';
import { Stepper } from '../../ui/Stepper.tsx';
import { c, tall } from '../../ui/tokens.ts';
import { Total } from '../../ui/Total.tsx';

/** What is left, and the budget as one bar: what is spent, then in colour what is left when that is little, or what is over. */
function Now({ k, spends, now }: { k: Category; spends: Spend[]; now: Date }) {
  const { lang, copy } = useCopy();
  const still = useReducedMotion();
  const b = categoryState(k, spends, now);
  const parts = b.left < 0
    ? [{ size: b.limit, colour: c.ink }, { size: -b.left, colour: c.over }]
    : [{ size: b.spent, colour: c.ink }, { size: b.left, colour: b.tone === 'low' ? c.fast : c.panel }];
  return (
    <OnPage>
      <Total value={Math.abs(b.left)} color={b.left < 0 ? c.over : b.tone === 'low' ? c.low : undefined} label={b.left < 0 ? copy.category.overOf(k.limit) : accountCopy[lang].spend} />
      <View style={{ paddingTop: 24, paddingBottom: 24, gap: 8 }}>
        <Grow i={0} still={still}><Parts parts={parts} /></Grow>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
          <T size="small" color={c.onSky}>{planCopy[lang].bar.spent(b.spent)}</T>
          <T size="small" color={c.onSky}>{momentCopy[lang].daysToGo(b.daysToGo)}</T>
        </View>
      </View>
    </OnPage>
  );
}

export default function CategoryScreen() {
  const { id, back: ago, kind } = useLocalSearchParams<{ id: string; back?: string; /** Only these payments, for a suggestion that is about them. */ kind?: Kind }>();
  const { categories, spends, goal, otherGoals, pastGoals, saveCategory } = useStore();
  const log = useDid((x) => x.log);
  const { lang, copy } = useCopy();
  const say = copy.category;
  const now = useNow();
  const months = useMonths();
  const mine = useMonths(id);
  const [open, setOpen] = useState(true);
  const [back, setBack] = useState(Math.min(Number(ago ?? 0), months.length - 1));
  const t = asOf(back, now);
  const k = categories.find((x) => x.id === id);
  if (!k) return <Screen title={say.title} back><T color={c.sub}>{say.gone}</T></Screen>;

  const rows = (kind ? chosenIn({ spends }, t, kind).map((e) => e.s) : countable(spends, t).filter((s) => s.categoryId === k.id)).sort((a, z) => z.at.localeCompare(a.at));
  const aside = rows.filter((s) => s.source === 'plan').length;
  // What went to the goal's wallet made this month's limit smaller, so the page says where it is.
  const sent = log.flatMap((d) => (d.undone || d.settled ? [] : d.steps)).flatMap((x) => (x.do === 'save' && x.from === k.id ? [x] : []));
  const nudge = (by: number) => {
    const limit = Math.max(500, k.limit + by);
    saveCategory({ ...k, limit, goal: k.goal.kind === 'save' ? { ...k.goal, amount: Math.max(0, k.goal.usual - limit) } : k.goal });
  };
  return (
    <Screen title={(kind && detailsCopy[lang].kind[kind]) ?? categoryWords(lang, k).name} back right={kind ? undefined : <MonthArrows back={back} months={months} onTurn={setBack} />}>
      {kind ? <OnPage style={{ paddingBottom: 8 }}><Total value={rows.reduce((n, s) => n + s.amount, 0)} label={whereCopy[lang].spentIn(monthName(t, lang))} /></OnPage>
        : back ? <OnPage style={{ paddingBottom: 8 }}><Total value={mine[back].spent} label={whereCopy[lang].spentIn(monthName(t, lang))} note={monthNote(mine, back, lang)} /></OnPage> : <Now k={k} spends={spends} now={t} />}
      {/* The limit is this month's. What it was in an earlier one isn't kept, so nothing is said about it. */}
      {kind ? null : <Section>
        {back ? null : <Row
          first title={say.limit} note={byGoal({ goal, otherGoals, pastGoals }, sent).map((x) => goalCopy[lang].did.add(x.amount, x.name)).join('\n') || undefined}
          right={(
            <Stepper less={{ label: say.lower, off: k.limit <= 500, onPress: () => nudge(-500) }} more={{ label: say.raise, onPress: () => nudge(500) }}>
              <Amount value={k.limit} w="s" style={COLUMN} />
            </Stepper>
          )} />}
        {k.id === 'groceries' && !back ? <Row title={say.compare} note={say.compareNote} onPress={() => router.push({ pathname: '/ask', params: { type: '1' } })} /> : null}
        {months.length > 1 ? <Row first={!!back} title={monthsCopy[lang].each} open={open} onPress={() => setOpen(!open)}><MonthBars months={mine} back={back} tone={categoryState(k, spends, now).tone} onPick={setBack} /></Row> : null}
      </Section>}
      {/* The day stands beside the first payment of that day, so twenty payments stay one list. */}
      {rows.length ? <Section label={kind ? whereCopy[lang].times(kind, rows.length) : say.payments(rows.length - aside, aside)}>
        {rows.map((s, i) => {
          const d = new Date(s.at);
          const head = !i || dayKey(new Date(rows[i - 1].at)) !== dayKey(d);
          return (
            <SpendRow
              key={s.id} s={s} plain first={!i}
              lead={head ? (
                <View accessible accessibilityRole="header" accessibilityLabel={`${dayName(d, lang)}, ${longDate(d, lang)}`} style={{ width: tall.picture }}>
                  <T w="m">{d.getDate()}</T>
                  <T size="small" color={c.sub} numberOfLines={1}>{dayKey(d) === dayKey(now) ? copy.today : daysShort(lang)[d.getDay()]}</T>
                </View>
              ) : <View style={{ width: tall.picture }} />} />
          );
        })}
      </Section> : <OnPage><T color={c.onSky}>{back ? monthsCopy[lang].none(monthName(t, lang)) : say.none}</T></OnPage>}
    </Screen>
  );
}
