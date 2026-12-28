import { Redirect, router } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useWindowDimensions, View } from 'react-native';
import Animated, { Easing, useAnimatedScrollHandler, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { knownOf } from '../../brain/know.ts';
import { dayPart, homeCards } from '../../brain/now.ts';
import { guessed, truerBudgets, unplanned } from '../../core/budgets.ts';
import { dayName } from '../../core/format.ts';
import { hasGoal, missingStart, monthlyPlan } from '../../core/money.ts';
import { paceOf } from '../../core/pace.ts';
import { Accounts, FreeRow } from '../../features/Accounts.tsx';
import { MailMatter, useMailMatter } from '../../features/BankEmails.tsx';
import { Budgets } from '../../features/Budgets.tsx';
import { GoodToKnow } from '../../features/GoodToKnow.tsx';
import { Matter, NowMatter } from '../../features/Matters.tsx';
import { Question, useHomeQuestion } from '../../features/Question.tsx';
import { dayPassed } from '../../features/sky.ts';
import { useRepeatFacts } from '../../features/useRepeatFacts.ts';
import { didCopy } from '../../i18n/did.ts';
import { homeCopy } from '../../i18n/home.ts';
import { useCopy } from '../../i18n/useCopy.ts';
import { useAbout } from '../../state/about.ts';
import { useDid, world } from '../../state/did.ts';
import { useJobs } from '../../state/jobs.ts';
import { andBack, justDid } from '../../state/justDid.ts';
import { useNow, useStore } from '../../state/store.ts';
import { Badge, Button, Cap, feedback, OnPage, Panel, T, useReducedMotion } from '../../ui/kit.tsx';
import { RevealContext, usePageReveal } from '../../ui/reveal.ts';
import { Row } from '../../ui/Row.tsx';
import { Clock } from '../../ui/Screen.tsx';
import { EDGE } from '../../ui/tokens.ts';
import { useWhenSeen } from '../../ui/useWhenSeen.ts';

/** The height the page was drawn for. A taller phone gets more sky, a shorter one less. */
const DRAWN = 754;

export default function Home() {
  // A spend added by voice is seen leaving the month once the page is back in view.
  const s = useWhenSeen(useStore());
  const { lang } = useCopy();
  const say = homeCopy[lang];
  const t = useNow();
  const still = useReducedMotion();
  const inset = useSafeAreaInsets();
  const window = useWindowDimensions();
  const [page, setPage] = useState({ width: Math.min(window.width, 430), height: DRAWN });
  const scroll = useSharedValue(0);
  const { ref, reveal, letGo } = usePageReveal(scroll, still);
  const onScroll = useAnimatedScrollHandler({ onScroll: (e) => { scroll.value = e.contentOffset.y; }, onBeginDrag: letGo });
  useEffect(() => { dayPassed.value = still ? 1 : withDelay(220, withTiming(1, { duration: 1500, easing: Easing.inOut(Easing.cubic) })); }, [still]);
  const repeats = useRepeatFacts(t);
  const jobs = useJobs();
  const did = useDid();
  const found = useMemo(() => homeCards({ ...world(), ...repeats }, t), [s, repeats, jobs, did, t.getTime()]);
  const known = useMemo(() => knownOf({ ...world(), ...repeats }, t), [s, repeats, did, t.getTime()]);
  const [open, setOpen] = useState<string>();
  const question = useHomeQuestion(found.lead ? [found.lead] : [], t);
  const pace = useMemo(() => paceOf(s.categories, s.spends, t), [s.categories, s.spends, t.getTime()]);
  const truer = useMemo(() => (s.demo ? undefined : truerBudgets(s.categories, s.spends, t)), [s.demo, s.categories, s.spends, t.getTime()]);
  const total = useRef(pace.left);
  useEffect(() => { if (total.current !== pace.left) feedback('tick'); total.current = pace.left; }, [pace.left]);
  const noPlan = guessed(s);
  const mailed = useMailMatter();
  const unsure = missingStart(s, t);
  const facts = useAbout((x) => x.book.facts);
  const more = unplanned(s.categories, { pay: s.profile.monthlyPay, bills: facts.reduce((n, f) => n + (f.key === 'bill' ? f.value.amount : 0), 0), goal: hasGoal(s.goal) ? monthlyPlan(s.goal) : 0 });
  if (!s.ready) return <Redirect href="/setup" />;

  const done = () => setOpen(undefined);
  const all = [...(found.lead ? [found.lead] : []), ...found.also].filter((k) => !(truer && k.kind === 'over'));
  // The question of the day takes the first place, so nothing else asks for a tap beside it.
  const room = question === 'lead' ? 1 : 2;
  // An offer waits for a quiet day. What broke doesn't.
  const mail = mailed === 'again' || all.length < room ? mailed : undefined;
  const cards = all.slice(0, mail === 'again' ? 1 : room);
  const adopt = () => justDid(didCopy[lang].budgets, andBack(useStore, () => truer!.forEach(s.saveCategory)));
  const sky = Math.max(0, Math.min(32, (page.height - DRAWN) / 3));

  return (
    <View style={{ flex: 1 }}>
      <Animated.ScrollView ref={ref} onScroll={onScroll} scrollEventThrottle={16} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} onLayout={(e) => { const { width, height } = e.nativeEvent.layout; if (width !== page.width || height !== page.height) setPage({ width, height }); }} contentContainerStyle={{ paddingTop: Math.max(inset.top, 12) + 16, paddingHorizontal: EDGE, paddingBottom: 24, gap: 12 }}>
        <OnPage style={{ paddingBottom: 4 }}>
          <T w="m">{`${dayName(t, lang)} ${say.parts[dayPart(t)]}`}</T>
          {noPlan ? (
            <View style={{ gap: 16, paddingTop: 12, paddingBottom: 12 }}>
              <View style={{ gap: 8 }}>
                <T size="title" w="s" accessibilityRole="header">{say.start.title}</T>
                <T>{say.start.text}</T>
              </View>
              <Button label={say.start.action} onPress={() => router.push('/setup?step=2')} />
            </View>
          ) : null}
        </OnPage>
        {noPlan ? null : <Accounts now={t} width={page.width} air={sky} />}
        {noPlan ? null : <Budgets top={<FreeRow now={t} />} categories={s.categories} spends={s.spends} now={t} width={page.width - EDGE * 2} unsure={unsure} left={pace.left} note={unsure ? say.starting(more) : undefined} />}
        {question ? <Question now={t} /> : null}
        {truer || cards.length || mail ? (
          <Panel>
            <Cap>{say.todo}</Cap>
            {truer ? <Matter first main icon="target" title={say.guess.title} note={say.guess.note} pills={[{ label: say.guess.action, onPress: adopt }]} /> : null}
            <RevealContext.Provider value={reveal}>{cards.map((k, i) => <NowMatter key={k.id} card={k} first={!i && !truer} main={!i && !truer && question !== 'lead'} open={open === k.id} toggle={() => setOpen(open === k.id ? undefined : k.id)} onDone={done} />)}</RevealContext.Provider>
            {mail ? <MailMatter what={mail} first={!truer && !cards.length} /> : null}
          </Panel>
        ) : question || noPlan ? null : <Panel><Row first icon={<Badge icon="check" saved />} title={<T w="s">{say.calm.title}</T>} note={say.calm.note} /></Panel>}
        <GoodToKnow known={known} now={t} />
      </Animated.ScrollView>
      <Clock scroll={scroll} />
    </View>
  );
}
