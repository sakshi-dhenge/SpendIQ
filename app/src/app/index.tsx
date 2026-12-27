import { Redirect, router } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { dayPart, nowCards } from '../brain/now.ts';
import { dayName, longDate, rupees } from '../core/format.ts';
import { jobCards } from '../core/jobs.ts';
import { goalState, hasGoal, missingStart, monthState } from '../core/money.ts';
import { keptForGoal, monthOf, type MonthDay } from '../core/month.ts';
import type { Spend } from '../core/types.ts';
import { AskHint } from '../features/AskHint.tsx';
import { Also, Lead } from '../features/Lead.tsx';
import { MonthDays } from '../features/MonthDays.tsx';
import { Question, useHomeQuestion } from '../features/Question.tsx';
import { useRepeatFacts } from '../features/useRepeatFacts.ts';
import { aboutCopy } from '../i18n/about.ts';
import { homeCopy } from '../i18n/home.ts';
import { planCopy } from '../i18n/plan.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { categoryWords } from '../i18n/words.ts';
import { GoalPicture } from '../moment/GoalPicture.tsx';
import { useJobs } from '../state/jobs.ts';
import { useNow, useStore } from '../state/store.ts';
import { Icon } from '../ui/Icon.tsx';
import { Screen } from '../ui/Screen.tsx';
import { Amount, Bar, Card, CategoryBadge, T, Tap } from '../ui/kit.tsx';
import { c } from '../ui/tokens.ts';

const BIG = { fontSize: 60, lineHeight: 66, letterSpacing: -2.6 } as const;
/** The page warms a little as the day goes on. Meant to be felt more than noticed. */
const AIR = { morning: '#f2f5f5', day: c.page, evening: '#f4f3f0', night: '#f0eeea' } as const;

export default function Home() {
  const s = useStore();
  const { lang, copy } = useCopy();
  const say = homeCopy[lang];
  const t = useNow();
  const repeats = useRepeatFacts(t);
  const jobs = useJobs();
  const cards = useMemo(() => [...nowCards({ ...s, ...repeats }, t), ...jobCards(jobs, s, t)].sort((a, b) => b.score - a.score), [s, repeats, jobs, t.getTime()]);
  const question = useHomeQuestion(cards, t);
  const total = monthState(s.categories, s.spends, t);
  const unsure = missingStart(s, t);
  const month = useMemo(() => monthOf({ categories: s.categories, spends: s.spends, skips: s.skips, knownFrom: unsure ? s.joinedOn : undefined }, t), [s.categories, s.spends, s.skips, s.joinedOn, unsure, t.getTime()]);
  const [read, setRead] = useState<MonthDay>();
  if (!s.ready) return <Redirect href="/setup" />;

  const on = read && new Date(t.getFullYear(), t.getMonth(), read.day);
  const over = total.left < 0;
  // The start of the month is missing, so no amount for today can be called comfortable yet.
  const [amount, after] = on && read.when !== 'today'
    ? read.when === 'past' ? [read.spent, read.unknown ? '' : say.spentOn(on)] : [read.has, say.aheadOn(on)]
    : unsure ? [total.left, say.plan(t)] : over ? [-total.left, say.over(t)] : [month.today.left, say.today];
  const under = on && read.when !== 'today'
    ? read.unknown ? say.unknownOn(on) : read.kept ? say.keptOn : read.planned.length ? say.withPlan(read.planned.map((p) => p.item || categoryWords(lang, s.categories.find((k) => k.id === p.categoryId)!).name)) : ' '
    : unsure || over ? ' ' : say.monthLeft(total.left, total.daysToGo);

  return (
    <Screen bg={AIR[dayPart(t)]} pinned={<AskHint />}>
      <View style={{ paddingHorizontal: 6, paddingTop: 10 }}>
        <T color={c.sub} style={{ fontSize: 14 }}>{`${dayName(t, lang)}, ${longDate(t, lang)}`}</T>
        <View accessibilityRole="header" style={{ flexDirection: 'row', alignItems: 'baseline', gap: 10, marginTop: 2, flexWrap: 'wrap' }}>
          {on ? <T w="s" style={BIG}>{rupees(amount)}</T> : <Amount value={amount} w="s" style={BIG} color={over ? c.low : c.ink} />}
          <T color={c.sub} style={{ fontSize: 17, lineHeight: 24 }}>{after}</T>
        </View>
        <T color={c.sub} style={{ fontSize: 14 }}>{under}</T>
        <MonthDays days={month.days} label={say.drawing(month.today.left, total.spent)} onRead={setRead} />
      </View>
      {question === 'lead' || !cards[0] ? null : <Lead card={cards[0]} />}
      {question ? <Question now={t} /> : null}
      <Card style={{ paddingHorizontal: 16, paddingVertical: 4 }}>
        <View accessibilityLabel={say.budgets}>
          {month.today.parts.map(({ id, today, monthLeft, fraction }, i) => {
            const k = s.categories.find((x) => x.id === id)!;
            const w = categoryWords(lang, k);
            const next = nextPlan(s.spends, id, t);
            const low = monthLeft < 0 || (k.limit > 0 && monthLeft / k.limit < 0.2);
            return (
              <Tap key={id} onPress={() => router.push({ pathname: '/category/[id]', params: { id } })} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, paddingVertical: 12, borderTopWidth: i ? 1 : 0, borderColor: c.line }}>
                <CategoryBadge icon={k.icon} />
                <View style={{ flex: 1, gap: 7 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
                    <T w="m" style={{ fontSize: 16 }}>{w.name}</T>
                    {unsure ? <T w="s" style={{ fontSize: 16 }}>{rupees(Math.max(0, monthLeft))}</T> : <Amount value={today.left} w="s" style={{ fontSize: 16 }} color={low && !today.left ? c.low : c.ink} />}
                  </View>
                  <Bar fraction={fraction} color={low ? c.low : c.ink} />
                  <T size="small" color={monthLeft < 0 ? c.low : c.sub}>{monthLeft < 0 ? say.budgetOver(-monthLeft) : next ? say.setAside(next.amount, planCopy[lang].forItem(next.merchant || w.inline), new Date(next.at)) : say.budgetLeft(monthLeft)}</T>
                </View>
              </Tap>
            );
          })}
        </View>
      </Card>
      <Goal now={t} />
      <Also cards={question === 'lead' ? cards.slice(0, 2) : cards.slice(1, 3)} />
    </Screen>
  );
}

/** The next thing they set money aside for in this budget, from tomorrow on. */
const nextPlan = (spends: Spend[], id: string, now: Date) =>
  spends.filter((x) => x.source === 'plan' && x.categoryId === id && new Date(x.at) > now && new Date(x.at).getDate() !== now.getDate()).sort((a, b) => a.at.localeCompare(b.at))[0];

function Goal({ now }: { now: Date }) {
  const { goal, skips } = useStore();
  const { lang } = useCopy();
  const say = homeCopy[lang];
  if (!hasGoal(goal)) {
    return (
      <Tap onPress={() => router.navigate('/goal')}>
        <Card style={{ paddingHorizontal: 16, minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <T color={c.sub} style={{ flex: 1 }}>{aboutCopy[lang].ask.goal.title}</T>
          <Icon name="next" size={18} color={c.sub} />
        </Card>
      </Tap>
    );
  }
  const g = goalState(goal, skips, now);
  const kept = keptForGoal(skips, now);
  return (
    <Tap onPress={() => router.navigate('/goal')}>
      <Card style={{ paddingHorizontal: 16, paddingVertical: 14, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <GoalPicture picture={goal.picture} size={52} />
        <View style={{ flex: 1, gap: 7 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
            <T w="m" style={{ fontSize: 16, flexShrink: 1 }}>{goal.name}</T>
            <T w="s" color={c.saved} style={{ fontSize: 16 }}>{g.left > 0 ? say.arrives(g.arrivesOn) : say.goalDone}</T>
          </View>
          <Bar fraction={g.fraction} color={c.saved} />
          <T size="small" color={c.sub}>{say.goalPlan(g.saved, goal.target)}</T>
          {kept ? <T size="small" color={c.saved}>{say.goalKept(kept)}</T> : null}
        </View>
      </Card>
    </Tap>
  );
}
