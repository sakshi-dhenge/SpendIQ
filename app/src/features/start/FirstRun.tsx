import { router } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { BackHandler, Platform, ScrollView, TextInput, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { emptyBook, idOf, notice, type Fact, type Tell } from '../../core/about.ts';
import { firstTrueThing, noticedFrom, paymentsBehind } from '../../core/aboutNotice.ts';
import { sampleLook, sampleSaving } from '../../core/aboutSample.ts';
import { goalEachMonth } from '../../core/budgets.ts';
import { clock, rupees, shortDate } from '../../core/format.ts';
import { countsAsSpent, categoryState, todayState } from '../../core/money.ts';
import { firstLook, type FirstLook } from '../../core/messageImport.ts';
import { LANGUAGES, stopOf } from '../../core/langs.ts';
import type { Lang, Spend } from '../../core/types.ts';
import { guard } from '../../guard';
import { factLine, sourceLine } from '../../i18n/about.ts';
import { languageCopy } from '../../i18n/language.ts';
import { payeeName } from '../../i18n/payee.ts';
import { screenCopy } from '../../i18n/screens.ts';
import { startCopy } from '../../i18n/start.ts';
import { pillFor } from '../../moment/pillData.ts';
import { forgetDid, justDid } from '../../state/justDid.ts';
import { chooseLanguage, phoneLanguage, useChoosing } from '../../state/language.ts';
import { now as storeNow, useStore } from '../../state/store.ts';
import { Button, OnPage, Pair, Panel, T, Tap, useKeyboardTop, useReducedMotion, Whisper, Wide } from '../../ui/kit.tsx';
import { NightButton, Rise } from '../../ui/night.tsx';
import { Icon } from '../../ui/Icon.tsx';
import { Row } from '../../ui/Row.tsx';
import { Segments } from '../../ui/Segments.tsx';
import { Fade } from '../../ui/Fade.tsx';
import { air, c, EDGE, TEXT } from '../../ui/tokens.ts';
import { Big, Coach, Small } from '../Coach.tsx';
import { minutes } from '../Swiggy.tsx';
import { OnSky } from '../OnSky.tsx';
import { Peek } from './Peek.tsx';
import { SampleMessage } from './SampleMessage.tsx';
import { beginWith, lookAround } from '../person';
import { youCopy } from '../../i18n/you.ts';
import { yourMonth } from '../../core/yours.ts';
import { saveFirstRun, type FirstRunAnswers } from './save.ts';
import { useFoundStep } from './useFoundStep.tsx';
import { useGoalStep } from './useGoalStep.tsx';
import { useMoneyStep } from './useMoneyStep.tsx';
import { useNeedsStep } from './useNeedsStep.tsx';
import type { StepView, Told } from './view.ts';

type Scene = 'hello' | 'goal' | 'ask' | 'read' | 'truth' | 'found' | 'money' | 'needs';
/** Three to choose from: their phone's own language when it is one of ours, English and Hindi. One picked from the list of all takes the first place. */
const few = (own: Lang): Lang[] => [own, ...(['en-IN', 'hi-IN', 'mr-IN'] as const).filter((x) => x !== own)].slice(0, 3);
const DAY = 86_400_000;
/** Room for the row of buttons under a field. */
const UNDER_FIELD = 80;
const pause = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** The greeting goes once through the languages on offer, one rising after another, and comes to rest in theirs. */
function Hello({ lang, offer, still }: { lang: Lang; offer: Lang[]; still: boolean }) {
  const [i, setI] = useState(0);
  const moved = useRef(false);
  // Theirs first, so that the last step is back to it.
  const round = [lang, ...offer.filter((x) => x !== lang)];
  useEffect(() => {
    setI(0);
    if (still) return;
    let left = round.length;
    const id = setInterval(() => { moved.current = true; setI((n) => (n + 1) % round.length); if (!--left) clearInterval(id); }, 1500);
    return () => clearInterval(id);
  }, [still, round.join()]);
  // On web, the HTML first frame already shows the initial greeting at rest; only animate once it cycles so handoff never jumps.
  return <View style={{ minHeight: 72, overflow: 'hidden' }}><Up key={i} still={still || (Platform.OS === 'web' && !moved.current)}><T size="hero" w="s">{LANGUAGES[round[i] ?? lang].hello}</T></Up></View>;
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

/** What they see the first time: one question, one permission, one confirmation. Without messages, a second short question. */
export function FirstRun({ demo, initialScene = 'hello' }: { /** The live demo: the same questions, and then an invented month that fits the answers. */ demo?: boolean; initialScene?: 'hello' | 'goal' }) {
  const { profile, categories, spends, finishSetup } = useStore();
  const lang = profile.lang;
  const t = startCopy[lang];
  const still = useReducedMotion();
  const inset = useSafeAreaInsets();
  const [scene, setScene] = useState<Scene>(initialScene);
  const [goal, setGoal] = useState<Tell[]>([]);
  const [look, setLook] = useState<FirstLook>();
  const [counted, setCounted] = useState(0);
  /** The live demo: all they answered. */
  const [mine, setMine] = useState<Tell[]>([]);
  const [wrong, setWrong] = useState<string>();
  const [canRead, setCanRead] = useState(false);
  /** Looking around with the sample person, so nothing here is kept. */
  const [tour, setTour] = useState(false);
  /** They picked a language, so the greeting stays in it. */
  const [chose, setChose] = useState(false);
  const [own, setOwn] = useState<Lang>(() => phoneLanguage() ?? 'en-IN');
  const { to, failed } = useChoosing();
  const trail = useRef<Scene[]>(initialScene === 'goal' ? ['hello'] : []);
  const alive = useRef(true);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const scrolled = useRef(0);
  /** How tall the buttons at the bottom are, which the undo line stays clear of. */
  const foot = useRef(120);
  const keyboard = useKeyboardTop();
  const revealField = () => {
    if (!keyboard.open) return;
    TextInput.State.currentlyFocusedInput()?.measureInWindow((_x, y, _w, h) => {
      // Reserve the action row below the field, even when the question wraps.
      const under = y + h + UNDER_FIELD - keyboard.bottom;
      if (under > 0) scroll.current?.scrollTo({ y: scrolled.current + under, animated: !still });
    });
  };

  useEffect(() => {
    alive.current = true;
    void guard.permissions().then((p) => { if (alive.current) setCanRead(p.messages !== 'unavailable'); });
    return () => { alive.current = false; };
  }, []);
  // Carry out any tap made on the HTML first frame before React mounted, then hand over without a jump.
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const w = window as unknown as { __spendiqBoot?: { lang?: Lang; action?: string }; __spendiqReady?: () => void };
    const queued = w.__spendiqBoot;
    if (queued) {
      delete w.__spendiqBoot;
      if (queued.lang && queued.lang in LANGUAGES) { setChose(true); void chooseLanguage(queued.lang); }
      if (queued.action === 'begin') go('goal');
      else if (queued.action === 'look') void lookAround();
      else if (queued.action === 'allLangs') { setChose(true); router.push('/language'); }
    }
    const id = requestAnimationFrame(() => w.__spendiqReady?.());
    return () => cancelAnimationFrame(id);
  }, []);
  const go = (to: Scene) => {
    // Reading is not a place to come back to, and nothing after saving can be undone here.
    if (scene !== 'read') trail.current.push(scene);
    if (to === 'needs') trail.current = [];
    forgetDid();
    setScene(to);
    scroll.current?.scrollTo({ y: 0, animated: false });
  };
  const home = () => router.replace('/');
  const endTour = () => { finishSetup(true); home(); };
  /** The sample month has its own clock. */
  const today = () => (tour || demo ? storeNow() : new Date());

  const answers = (told: Told): FirstRunAnswers => ({ chose: told.chose, said: [...goal, ...told.said], spends: look?.spends ?? [], wrong: wrong ? [wrong] : [], readMessages: !!look });
  /** Saved before the permissions, which open the phone's own settings: Android may close the app behind them. */
  const finish = (told: Told) => {
    if (tour) return endTour();
    if (demo) { const all = [...goal, ...told.said]; setMine(all); return all.length ? go('ask') : void lookAround(); }
    saveFirstRun(answers(told));
    if (guard.platform === 'web') home();
    else go('needs');
  };

  /** Their month, made while the payments are counted. */
  const make = async (read: boolean) => {
    if (read) {
      const { spends: rows } = yourMonth(mine);
      setLook({ spends: rows, noticed: [], isThisRent: [] });
      go('read');
      await count(rows.length);
    }
    if (alive.current && !(await beginWith(mine))) { setScene('ask'); justDid(youCopy[lang].failed); }
  };
  const count = async (all: number) => {
    await pause(still ? 0 : 700);
    for (let i = 1; i <= 14 && !still; i++) { setCounted(Math.round((all * i) / 14)); await pause(80); }
    setCounted(all);
    await pause(500);
  };
  const readMessages = async () => {
    if (demo) return make(true);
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
  const saving = tour ? sampleSaving : wanted?.key === 'goal' ? { name: wanted.value.name, amount: goalEachMonth(wanted.value, today()) } : undefined;
  const goalStep = useGoalStep({ lang, still, today, next: (told) => { setGoal(told); go(canRead ? 'ask' : 'money'); } });
  const moneyStep = useMoneyStep({ lang, still, goal: saving, next: (told) => finish({ chose: [], said: told }) });
  const foundStep = useFoundStep({ look, lang, still, goal: saving, from: tour ? t.tour.note : t.foundNote, skip: tour ? t.tour.skip : t.skip, next: finish, say: (text, undo) => justDid(text, undo, foot.current - Math.max(inset.bottom, 12) + 8) });
  const needsStep = useNeedsStep({ done: home });
  const afterTruth = () => (look && (look.noticed.length || look.isThisRent.length) ? go('found') : go('money'));

  // One that isn't among the three came from the list of all, and stays in view from then on.
  useEffect(() => { if (!few(own).includes(lang)) setOwn(lang); }, [lang, own]);
  const offer = few(few(own).includes(lang) ? own : lang);
  const hello = (): StepView => {
    // Before anything is set up the store holds the sample month, so this is the sample person's amount.
    const food = categories.find((k) => k.id === 'food') ?? categories[0];
    const at = storeNow();
    const shop = screenCopy[lang].shop;
    return {
      card: { at: 'hello', title: <Hello lang={lang} offer={offer} still={still || chose} />, below: <Small>{demo ? youCopy[lang].first : t.about}</Small> },
      page: (
        <View style={{ gap: 12 }}>
          {demo ? null : <Peek data={pillFor(food, categoryState(food, spends, at), todayState(food, spends, at))} line={shop.arrives(minutes)} order={shop.order} says={t.peek} onPress={() => router.push('/shop')} />}
          {demo ? null : <Whisper>{t.peek}</Whisper>}
          <Segments options={offer.map((id): [Lang, string] => [id, LANGUAGES[id].name])} value={to ?? lang} onPick={(id) => { setChose(true); void chooseLanguage(id); }} />
          {failed ? <Whisper>{languageCopy[lang].failed(LANGUAGES[failed].name)}</Whisper> : null}
          <Tap onPress={() => { setChose(true); router.push('/language'); }} style={{ minHeight: 44, alignItems: 'center', justifyContent: 'center' }}><T size="small" w="m" color={c.onSky}>{languageCopy[lang].all}</T></Tap>
          <Whisper>{t.mix}</Whisper>
        </View>
      ),
      actions: demo ? (
        <View style={{ gap: 8 }}>
          <Button label={youCopy[lang].begin} onPress={() => go('goal')} />
          <Button kind="soft" label={youCopy[lang].look} onPress={() => void lookAround()} />
        </View>
      ) : (
        <View style={{ gap: 8 }}>
          <Button label={t.own} onPress={() => { setTour(false); setLook(undefined); go('goal'); }} />
          <Button kind="soft" label={t.sample} onPress={() => { setTour(true); void show(Promise.resolve(sampleLook()), storeNow()); }} />
        </View>
      ),
    };
  };
  const ask = (): StepView => ({
    card: { at: 'ask', title: <Big>{t.ask}</Big>, below: <Small>{demo ? youCopy[lang].invented : t.askNote}</Small> },
    actions: <Pair><NightButton label={t.notNow} onPress={() => { if (demo) return void make(false); setLook(undefined); go('money'); }} /><NightButton kind="light" label={t.yes} onPress={() => void readMessages()} /></Pair>,
    page: (
      <View style={{ gap: 16 }}>
        <SampleMessage t={t} still={still} />
        <OnPage><T w="s">{t.keep}</T><T color={air.sub}>{t.ignore}</T></OnPage>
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
        at: 'truth', line: [t.from(recent.length), tour ? t.tour.month : t.span], title: <Big>{`${factLine(fact, lang, categories)}${stopOf(lang)}`}</Big>,
        ...(late && { strip: { m: 'hours', h, lit } as const, marks: [0, 12, lit].map((bar, i) => ({ bar, text: t.hours[i] })) }),
        below: <Small>{sourceLine(fact, lang)}</Small>,
      },
      actions: <NightButton kind="light" label={t.ok} onPress={afterTruth} />,
      page: behind.length ? (
        <View style={{ gap: 8 }}>
          <Whisper>{t.those(behind.length)}</Whisper>
          <Panel>
            {behind.map((s, i) => <Row key={s.id} first={!i} title={payeeName(s.merchant, lang)} note={`${shortDate(new Date(s.at), lang)}, ${clock(new Date(s.at), lang)}`} right={<T w="s">{rupees(s.amount)}</T>} />)}
          </Panel>
        </View>
      ) : null,
      foot: tour ? { label: t.tour.skip, onPress: endTour } : { label: t.notMe, onPress: () => setWrong(idOf(fact)) },
    };
  };
  const steps: Record<Scene, () => StepView> = {
    hello, goal: () => goalStep, ask, truth, found: () => foundStep, money: () => moneyStep, needs: () => needsStep,
    read: () => ({ card: { at: 'read', line: [demo ? youCopy[lang].reading : tour ? t.tour.reading : t.reading], title: counted ? <Big>{t.found(counted)}</Big> : undefined, strip: counted && look ? { m: 'hours', h: hoursOf(look.spends.slice(0, counted)), lit: 36 } : { m: 'think' } } }),
  };
  const view = steps[scene]();

  const back = useRef<() => boolean>(() => false);
  back.current = () => {
    if (scene === 'read') return true;
    if (view.back) { view.back(); return true; }
    const to = trail.current.pop();
    if (to) { forgetDid(); setScene(to); return true; }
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
      {demo && scene !== 'hello' && scene !== 'read' ? <Tap accessibilityLabel={t.back} onPress={() => back.current()} style={{ width: 44, height: 44, marginLeft: EDGE - 4, alignItems: 'center', justifyContent: 'center' }}><Icon name="back" size={24} /></Tap> : null}
      <ScrollView
        ref={scroll}
        onLayout={revealField}
        onContentSizeChange={revealField}
        onScroll={(e) => { scrolled.current = e.nativeEvent.contentOffset.y; }}
        scrollEventThrottle={32}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: TEXT, paddingTop: 24, paddingBottom: keyboard.open ? UNDER_FIELD : 16 }}>
        <Coach {...card} at={`${scene}-${at}`} still={still} />
        {view.page ? <Rise key={scene} still={still}><Wide style={{ paddingTop: 24 }}>{view.page}</Wide></Rise> : null}
      </ScrollView>
      {keyboard.open ? null : (
        <View onLayout={(e) => { foot.current = e.nativeEvent.layout.height; }} style={{ minHeight: view.foot ? 52 : 0, paddingHorizontal: EDGE, paddingTop: view.actions ? 12 : 0, paddingBottom: Math.max(inset.bottom, 12), backgroundColor: view.page ? c.page : undefined }}>
          {view.page ? <Fade /> : null}
          {view.actions}
          {view.foot ? <Tap onPress={view.foot.onPress} style={{ minHeight: 48, alignItems: 'center', justifyContent: 'center' }}><T w="s" color={air.sub} style={{ textAlign: 'center' }}>{view.foot.label}</T></Tap> : null}
        </View>
      )}
    </View>
    </OnSky>
  );
}
