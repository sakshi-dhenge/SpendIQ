import { router } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { BackHandler, ScrollView, TextInput, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { emptyBook, idOf, notice, type Fact, type Tell } from '../../core/about.ts';
import { firstTrueThing, noticedFrom, paymentsBehind } from '../../core/aboutNotice.ts';
import { sampleLook, sampleSaving } from '../../core/aboutSample.ts';
import { goalEachMonth } from '../../core/budgets.ts';
import { clock, rupees, shortDate } from '../../core/format.ts';
import { countsAsSpent, categoryState, todayState } from '../../core/money.ts';
import { firstLook, type FirstLook } from '../../core/messageImport.ts';
import type { Lang, Spend } from '../../core/types.ts';
import { guard } from '../../guard';
import { factLine, sourceLine } from '../../i18n/about.ts';
import { screenCopy } from '../../i18n/screens.ts';
import { startCopy } from '../../i18n/start.ts';
import { pillFor } from '../../moment/pillData.ts';
import { now as storeNow, useStore } from '../../state/store.ts';
import { Button, T, Tap, useKeyboardTop, useReducedMotion } from '../../ui/kit.tsx';
import { NightButton, Rise } from '../../ui/night.tsx';
import { air, c } from '../../ui/tokens.ts';
import { Big, Coach, Small } from '../Coach.tsx';
import { MENU } from '../Khaana.tsx';
import { OnSky } from '../OnSky.tsx';
import { Peek } from './Peek.tsx';
import { SampleMessage } from './SampleMessage.tsx';
import { saveFirstRun, type FirstRunAnswers } from './save.ts';
import { Pair } from './useAnswer.tsx';
import { useFoundStep } from './useFoundStep.tsx';
import { useGoalStep } from './useGoalStep.tsx';
import { useMoneyStep } from './useMoneyStep.tsx';
import { useNeedsStep } from './useNeedsStep.tsx';
import type { StepView, Told } from './view.ts';

type Scene = 'hello' | 'goal' | 'ask' | 'read' | 'truth' | 'found' | 'money' | 'needs';
const LANGS: [Lang, string, string][] = [['hi-IN', 'हिन्दी', 'नमस्ते।'], ['en-IN', 'English', 'Hello.'], ['mr-IN', 'मराठी', 'नमस्कार.']];
const DAY = 86_400_000;
const pause = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** The greeting goes once through the three languages, one rising after another, and comes to rest in theirs. */
function Hello({ lang, still }: { lang: Lang; still: boolean }) {
  const [i, setI] = useState(LANGS.findIndex(([id]) => id === lang));
  useEffect(() => {
    setI(LANGS.findIndex(([id]) => id === lang));
    if (still) return;
    let left = LANGS.length;
    const id = setInterval(() => { setI((n) => (n + 1) % LANGS.length); if (!--left) clearInterval(id); }, 1500);
    return () => clearInterval(id);
  }, [still, lang]);
  return <View style={{ minHeight: 74, overflow: 'hidden' }}><Up key={i} still={still}><T w="s" style={{ fontSize: 52, lineHeight: 70, letterSpacing: -1.9 }}>{LANGS[i][2]}</T></Up></View>;
}
function Up({ still, children }: { still: boolean; children: ReactNode }) {
  const y = useSharedValue(still ? 0 : 74);
  useEffect(() => { if (!still) y.value = withTiming(0, { duration: 520 }); }, [still, y]);
  return <Animated.View style={useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }))}>{children}</Animated.View>;
}

/** Rupees in each half hour from 6 am to midnight. */
function hoursOf(spends: Spend[]) {
  const h = new Array<number>(36).fill(0);
  for (const s of spends) {
    const d = new Date(s.at);
    if (d.getHours() >= 6) h[(d.getHours() - 6) * 2 + (d.getMinutes() >= 30 ? 1 : 0)] += s.amount;
  }
  return h;
}

type Said = { text: string; undo: () => void; n: number };
function Toast({ said, undo, onGone, bottom, still }: { said: Said; undo: string; onGone: () => void; bottom: number; still: boolean }) {
  const y = useSharedValue(still ? 0 : 140);
  useEffect(() => {
    if (!still) y.value = withSpring(0, { damping: 22, stiffness: 220 });
    const id = setTimeout(onGone, 5000);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <Animated.View accessibilityLiveRegion="polite" style={[{ position: 'absolute', left: 12, right: 12, bottom, backgroundColor: c.ink, borderRadius: 22, paddingVertical: 8, paddingLeft: 20, paddingRight: 10, flexDirection: 'row', alignItems: 'center', gap: 12 }, useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }))]}>
      <T w="m" color="#fff" style={{ flex: 1 }}>{said.text}</T>
      <Tap onPress={() => { said.undo(); onGone(); }} style={{ minHeight: 44, paddingHorizontal: 12, justifyContent: 'center' }}><T w="s" color="#fff">{undo}</T></Tap>
    </Animated.View>
  );
}

/** What they see the first time: one question, one permission, one confirmation. Without messages, a second short question. */
export function FirstRun() {
  const { profile, categories, spends, setProfile, finishSetup } = useStore();
  const lang = profile.lang;
  const t = startCopy[lang];
  const still = useReducedMotion();
  const inset = useSafeAreaInsets();
  const [scene, setScene] = useState<Scene>('hello');
  const [goal, setGoal] = useState<Tell[]>([]);
  const [look, setLook] = useState<FirstLook>();
  const [counted, setCounted] = useState(0);
  const [wrong, setWrong] = useState<string>();
  const [canRead, setCanRead] = useState(false);
  /** Looking around with the sample person, so nothing here is kept. */
  const [tour, setTour] = useState(false);
  const [said, setSaid] = useState<Said>();
  /** They picked a language, so the greeting stays in it. */
  const [chose, setChose] = useState(false);
  const trail = useRef<Scene[]>([]);
  const alive = useRef(true);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const scrolled = useRef(0);
  const keyboard = useKeyboardTop();
  const revealField = () => {
    if (!keyboard.open) return;
    TextInput.State.currentlyFocusedInput()?.measureInWindow((_x, y, _w, h) => {
      // Reserve the action row below the field, even when the question wraps.
      const under = y + h + 80 - keyboard.bottom;
      if (under > 0) scroll.current?.scrollTo({ y: scrolled.current + under, animated: !still });
    });
  };

  useEffect(() => {
    alive.current = true;
    void guard.permissions().then((p) => { if (alive.current) setCanRead(p.messages !== 'unavailable'); });
    return () => { alive.current = false; };
  }, []);
  const go = (to: Scene) => {
    // Reading is not a place to come back to, and nothing after saving can be undone here.
    if (scene !== 'read') trail.current.push(scene);
    if (to === 'needs') trail.current = [];
    setSaid(undefined);
    setScene(to);
    scroll.current?.scrollTo({ y: 0, animated: false });
  };
  const home = () => router.replace('/');
  const endTour = () => { finishSetup(true); home(); };
  /** The sample month has its own clock. */
  const today = () => (tour ? storeNow() : new Date());

  const answers = (told: Told): FirstRunAnswers => ({ chose: told.chose, said: [...goal, ...told.said], spends: look?.spends ?? [], wrong: wrong ? [wrong] : [], readMessages: !!look });
  /** Saved before the permissions, which open the phone's own settings: Android may close the app behind them. */
  const finish = (told: Told) => {
    if (tour) return endTour();
    saveFirstRun(answers(told));
    if (guard.platform === 'web') home();
    else go('needs');
  };

  const readMessages = async () => {
    if ((await guard.request('messages')) !== 'granted') { setLook(undefined); return go('money'); }
    await show(firstLook(guard.messagesSince).catch(() => undefined));
  };
  const show = async (looking: Promise<FirstLook | undefined>, at = new Date()) => {
    go('read');
    const [found] = await Promise.all([looking, pause(still ? 0 : 700)]);
    if (!alive.current) return;
    // Yes was still yes: the normal import tries again by itself.
    const seen = found ?? { noticed: [], isThisRent: [], spends: [] };
    setLook(seen);
    if (seen.spends.length) {
      for (let i = 1; i <= 14 && !still; i++) {
        setCounted(Math.round((seen.spends.length * i) / 14));
        await pause(80);
      }
      setCounted(seen.spends.length);
      await pause(350);
    }
    if (!alive.current) return;
    setScene(trueThing(seen, at) ? 'truth' : seen.noticed.length || seen.isThisRent.length ? 'found' : 'money');
  };
  const trueThing = (seen: FirstLook, now = today()): Fact | undefined => {
    const payday = seen.noticed.find((n) => n.key === 'payday');
    return firstTrueThing(notice(emptyBook, noticedFrom({ spends: seen.spends, skips: [], categories, verdicts: [], payday: payday?.key === 'payday' ? payday.value : undefined }, now), now), now);
  };

  const wanted = goal.find((g) => g.key === 'goal');
  const saving = tour ? sampleSaving : wanted?.key === 'goal' ? { name: wanted.value.name, amount: goalEachMonth(wanted.value, new Date()) } : undefined;
  const goalStep = useGoalStep({ lang, still, next: (told) => { setGoal(told); go(canRead ? 'ask' : 'money'); } });
  const moneyStep = useMoneyStep({ lang, still, goal: saving, next: (told) => finish({ chose: [], said: told }) });
  const foundStep = useFoundStep({ look, lang, still, goal: saving, from: tour ? t.tour.note : t.foundNote, skip: tour ? t.tour.skip : t.skip, next: finish, say: (text, undo) => setSaid((s) => ({ text, undo, n: (s?.n ?? 0) + 1 })) });
  const needsStep = useNeedsStep({ done: home });
  const afterTruth = () => (look && (look.noticed.length || look.isThisRent.length) ? go('found') : go('money'));

  const hello = (): StepView => {
    // Before anything is set up the store holds the sample month, so this is the sample person's amount.
    const food = categories.find((k) => k.id === 'food') ?? categories[0];
    const at = storeNow();
    const shop = screenCopy[lang].shop;
    return {
      card: { at: 'hello', title: <Hello lang={lang} still={still || chose} />, below: <Small>{t.about}</Small> },
      page: (
        <View style={{ gap: 12 }}>
          <Peek data={pillFor(food, categoryState(food, spends, at), todayState(food, spends, at), lang)} line={shop.hungry(MENU[0].mins)} order={shop.order} says={t.peek} />
          <T color={air.sub} style={{ fontSize: 14, lineHeight: 20, paddingHorizontal: 2 }}>{t.peek}</T>
          <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', gap: 6, paddingTop: 4 }}>
            {LANGS.map(([id, name]) => {
              const on = id === lang;
              return (
                <Tap key={id} accessibilityRole="radio" accessibilityState={{ selected: on }} onPress={() => { setChose(true); setProfile({ lang: id }); }} style={{ flex: 1, minHeight: 48, borderRadius: 24, backgroundColor: on ? c.ink : 'rgba(255,255,255,0.72)', alignItems: 'center', justifyContent: 'center' }}>
                  <T w={on ? 's' : 'm'} color={on ? '#fff' : c.ink} style={{ fontSize: 16 }}>{name}</T>
                </Tap>
              );
            })}
          </View>
          <T color={air.sub} style={{ fontSize: 13, lineHeight: 18, paddingHorizontal: 2, marginTop: -4 }}>{t.mix}</T>
        </View>
      ),
      actions: (
        <View style={{ gap: 8 }}>
          <Button label={t.sample} onPress={() => { setTour(true); void show(Promise.resolve(sampleLook()), storeNow()); }} />
          <Button kind="soft" label={t.own} onPress={() => { setTour(false); setLook(undefined); go('goal'); }} />
        </View>
      ),
    };
  };
  const ask = (): StepView => ({
    card: { at: 'ask', title: <Big>{t.ask}</Big>, below: <Small>{t.askNote}</Small> },
    actions: <Pair><NightButton flex={1} label={t.notNow} onPress={() => { setLook(undefined); go('money'); }} /><NightButton flex={1} kind="light" label={t.yes} onPress={() => void readMessages()} /></Pair>,
    page: (
      <View style={{ gap: 16 }}>
        <SampleMessage t={t} still={still} />
        <View style={{ paddingHorizontal: 2 }}><T w="s" style={{ lineHeight: 22 }}>{t.keep}</T><T color={air.sub} style={{ lineHeight: 22 }}>{t.ignore}</T></View>
      </View>
    ),
  });
  const truth = (): StepView => {
    const fact = look && trueThing(look);
    if (!look || !fact) return { card: { at: 'read', strip: { m: 'think' } } };
    if (wrong) return { card: { at: 'gone', title: <Big>{t.gone}</Big>, below: <Small>{t.goneNote}</Small> }, actions: <NightButton kind="light" label={t.ok} onPress={afterTruth} />, back: () => setWrong(undefined) };
    const now = today();
    const behind = paymentsBehind(fact, look.spends, now);
    const recent = look.spends.filter((s) => countsAsSpent(s) && now.getTime() - new Date(s.at).getTime() <= 60 * DAY);
    const late = fact.key === 'habit' && fact.subject === 'late_orders' ? fact.value : undefined;
    const h = hoursOf(late ? recent.filter((s) => s.categoryId === late.categoryId) : []);
    const lit = ((late?.hour ?? 20) - 6) * 2;
    return {
      card: {
        at: 'truth', line: [t.from(recent.length), tour ? t.tour.month : t.span], title: <Big>{`${factLine(fact, lang, categories)}${lang === 'hi-IN' ? '।' : '.'}`}</Big>,
        ...(late && { strip: { m: 'hours', h, lit } as const, marks: [0, 12, lit].map((bar, i) => ({ bar, text: t.hours[i] })) }),
        below: <Small>{sourceLine(fact, lang)}</Small>,
      },
      actions: <NightButton kind="light" label={t.ok} onPress={afterTruth} />,
      page: behind.length ? (
        <View style={{ gap: 10 }}>
          <T color={air.sub} style={{ fontSize: 14, paddingHorizontal: 2 }}>{t.those(behind.length)}</T>
          <View style={{ borderRadius: 22, overflow: 'hidden', backgroundColor: 'rgba(255,255,255,0.78)' }}>
            {behind.map((s, i) => (
              <View key={s.id} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingHorizontal: 18, paddingVertical: 11, borderTopWidth: i ? 1 : 0, borderColor: c.line }}>
                <View style={{ flexShrink: 1 }}><T w="s">{s.merchant}</T><T color={air.sub} style={{ fontSize: 14 }}>{`${shortDate(new Date(s.at), lang)}, ${clock(new Date(s.at), lang)}`}</T></View>
                <T w="s">{rupees(s.amount)}</T>
              </View>
            ))}
          </View>
        </View>
      ) : null,
      foot: tour ? { label: t.tour.skip, onPress: endTour } : { label: t.notMe, onPress: () => setWrong(idOf(fact)) },
    };
  };
  const steps: Record<Scene, () => StepView> = {
    hello, goal: () => goalStep, ask, truth, found: () => foundStep, money: () => moneyStep, needs: () => needsStep,
    read: () => ({ card: { at: 'read', line: [tour ? t.tour.reading : t.reading], title: counted ? <Big>{t.found(counted)}</Big> : undefined, strip: counted && look ? { m: 'hours', h: hoursOf(look.spends.slice(0, counted)), lit: 36 } : { m: 'think' } } }),
  };
  const view = steps[scene]();

  const back = useRef<() => boolean>(() => false);
  back.current = () => {
    if (scene === 'read') return true;
    if (view.back) { view.back(); return true; }
    const to = trail.current.pop();
    if (to) { setSaid(undefined); setScene(to); return true; }
    if (scene === 'needs') { home(); return true; }
    return false;
  };
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => back.current());
    return () => sub.remove();
  }, []);

  const { at, ...card } = view.card;
  return (
    <OnSky>
    <View style={{ height: keyboard.bottom, flexShrink: 1, paddingTop: Math.max(inset.top, 12) }}>
      <ScrollView
        ref={scroll}
        onLayout={revealField}
        onContentSizeChange={revealField}
        onScroll={(e) => { scrolled.current = e.nativeEvent.contentOffset.y; }}
        scrollEventThrottle={32}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 24, paddingBottom: keyboard.open ? 80 : 16 }}>
        <Coach {...card} at={`${scene}-${at}`} still={still} />
        {view.page ? <Rise key={scene} still={still}><View style={{ paddingTop: 28 }}>{view.page}</View></Rise> : null}
      </ScrollView>
      {keyboard.open ? null : (
        <View style={{ minHeight: view.foot ? 52 : 0, paddingHorizontal: 24, paddingTop: view.actions ? 10 : 0, paddingBottom: Math.max(inset.bottom, 14) }}>
          {view.actions}
          {view.foot ? <Tap onPress={view.foot.onPress} style={{ minHeight: 48, alignItems: 'center', justifyContent: 'center' }}><T w="s" color={air.sub} style={{ textAlign: 'center' }}>{view.foot.label}</T></Tap> : null}
        </View>
      )}
      {said ? <Toast key={said.n} said={said} undo={t.undo} onGone={() => setSaid(undefined)} bottom={Math.max(inset.bottom, 14) + 4} still={still} /> : null}
    </View>
    </OnSky>
  );
}
