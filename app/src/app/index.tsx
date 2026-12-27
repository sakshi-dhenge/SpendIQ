import { Redirect, router } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { dayPart, greeting, nowCards } from '../brain/now.ts';
import { learn } from '../brain/traits.ts';
import { rupees } from '../core/format.ts';
import { jobCards } from '../core/jobs.ts';
import { categoryState, cumulative, goalState, hasGoal, missingStart, monthState } from '../core/money.ts';
import { Also, Lead } from '../features/Lead.tsx';
import { Pace } from '../features/Pace.tsx';
import { Question, useHomeQuestion } from '../features/Question.tsx';
import { useRepeatFacts } from '../features/useRepeatFacts.ts';
import { aboutCopy } from '../i18n/about.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { categoryWords } from '../i18n/words.ts';
import { useJobs } from '../state/jobs.ts';
import { useNow, useStore } from '../state/store.ts';
import { Icon } from '../ui/Icon.tsx';
import { Screen } from '../ui/Screen.tsx';
import { Amount, Badge, Bar, Card, CategoryBadge, T, Tap } from '../ui/kit.tsx';
import { c } from '../ui/tokens.ts';

const BIG = { fontSize: 56, lineHeight: 62, letterSpacing: -2.2 } as const;
/** The page warms a little as the day goes on. Meant to be felt more than noticed. */
const AIR = { morning: '#f2f5f5', day: c.page, evening: '#f4f3f0', night: '#f0eeea' } as const;

export default function Home() {
  const s = useStore();
  const { lang, copy } = useCopy();
  const say = copy.home;
  const t = useNow();
  const month = monthState(s.categories, s.spends, t);
  const goal = goalState(s.goal, s.skips, t);
  const repeats = useRepeatFacts(t);
  const jobs = useJobs();
  const cards = useMemo(() => [...nowCards({ ...s, ...repeats }, t), ...jobCards(jobs, s, t)].sort((a, b) => b.score - a.score), [s, repeats, jobs, t.getTime()]);
  const question = useHomeQuestion(cards, t);
  const [at, setAt] = useState<{ day: number; left: number; ahead: boolean }>();
  // The budget that needs attention first comes first.
  const watch = s.categories.map((k) => ({ k, b: categoryState(k, s.spends, t) })).sort((x, y) => x.b.left / x.b.limit - y.b.left / y.b.limit);
  const part = dayPart(t);
  const late = part === 'evening' || part === 'night' ? learn(s.spends, s.skips, s.categories).find((x) => x.id === 'late_orders' && !s.forgotten.includes(x.id)) : undefined;
  const skipped = s.skips.filter((x) => new Date(x.at).getMonth() === t.getMonth()).reduce((n, x) => n + x.amount, 0);
  const days = new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate();
  const unsure = missingStart(s, t);
  if (!s.ready) return <Redirect href="/setup" />;
  return (
    <Screen title={greeting(t, month.tone, lang)} bg={AIR[part]} right={<T size="small" color={c.sub}>{say.date(t)}</T>}>
      {question === 'lead' ? null : <Lead card={cards[0]} />}
      {question ? <Question now={t} /> : null}
      <View style={{ paddingHorizontal: 6, paddingTop: 14 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <T color={c.sub} style={{ fontSize: 14 }}>{at ? (at.ahead ? say.planOn : say.leftOn)(new Date(t.getFullYear(), t.getMonth(), at.day)) : month.left < 0 ? say.overBy(t) : s.spends.length ? say.leftFor(t) : say.planFor(t)}</T>
          <T size="small" w="m" color={c.sub}>{say.daysToGo(month.daysToGo)}</T>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8, marginTop: 4, marginBottom: 12, flexWrap: 'wrap' }}>
          {at ? <T w="s" style={BIG}>{rupees(Math.abs(at.left))}</T> : <Amount value={Math.abs(month.left)} w="s" style={BIG} />}
          {s.spends.length ? <T color={c.sub}>{at && at.left < 0 ? copy.over : copy.of(month.limit)}</T> : null}
        </View>
        {s.spends.length ? <Pace daily={cumulative(s.categories, s.spends, t)} limit={month.limit} days={days} now={t} onRead={setAt} /> : null}
        <View style={{ flexDirection: 'row', gap: 28, marginTop: 18, marginBottom: 12 }}>
          {unsure ? null : <View><T size="small" color={c.sub}>{say.safe}</T><Amount value={month.perDay} size="h1" w="s" /></View>}
          {unsure && !skipped ? null : <View><T size="small" color={c.sub}>{say.skipped}</T><Amount value={skipped} size="h1" w="s" color={c.saved} /></View>}
        </View>
      </View>
      <Card style={{ paddingHorizontal: 16, paddingVertical: 4 }}>
        {watch.map(({ k, b }, i) => {
          const [pre, post] = b.left < 0 ? ['', say.overTag] : say.leftOf(k.limit);
          return (
            <Tap key={k.id} onPress={() => router.push({ pathname: '/category/[id]', params: { id: k.id } })} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 58, paddingVertical: 11, borderTopWidth: i ? 1 : 0, borderColor: c.line }}>
              <CategoryBadge icon={k.icon} />
              <View style={{ flex: 1, gap: 7 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
                  <T w="m">{categoryWords(lang, k).name}{k.goal.kind === 'save' ? <T size="small" color={c.saved}>{`  ${say.saveTag(k.goal.amount)}`}</T> : null}</T>
                  <T size="small" color={c.sub}>{pre}<T w="s" color={b.tone === 'over' ? c.low : c.ink}>{rupees(Math.abs(b.left))}</T>{post}</T>
                </View>
                <Bar fraction={b.fraction} color={b.tone === 'ok' ? c.ink : c.low} />
                {late?.categoryId === k.id ? <T size="small" color={c.sub}>{say.lateShare(Math.round((late.share ?? 0) * 100))}</T> : null}
              </View>
            </Tap>
          );
        })}
      </Card>
      <Tap onPress={() => router.navigate('/goal')}>
        {hasGoal(s.goal) ? <Card style={{ paddingHorizontal: 16, minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Badge icon="plane" bg={c.savedSoft} fg={c.saved} />
          <View style={{ flex: 1 }}>
            <T w="m">{s.goal.name}</T>
            <T size="small" color={c.sub}>{say.goalDays(goal.daysLeft)}</T>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Amount value={goal.saved} w="s" />
            <T size="small" color={c.sub}>{copy.of(s.goal.target)}</T>
          </View>
        </Card> : (
          <Card style={{ paddingHorizontal: 16, minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <T color={c.sub} style={{ flex: 1 }}>{aboutCopy[lang].ask.goal.title}</T>
            <Icon name="next" size={18} color={c.sub} />
          </Card>
        )}
      </Tap>
      <Also cards={question === 'lead' ? cards.slice(0, 3) : cards.slice(1, 4)} />
    </Screen>
  );
}
