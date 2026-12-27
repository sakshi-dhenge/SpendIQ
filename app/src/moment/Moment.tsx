import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Platform, ScrollView, TextInput, View, type ScrollViewInstance } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { learn } from '../brain/traits.ts';
import { clock, DAYS_SHORT, rupees, shortDate } from '../core/format.ts';
import { categoryState, coverFor, goalState, hasGoal, todayState, weigh, type Cover } from '../core/money.ts';
import { isWorthIt } from '../core/worth.ts';
import type { Intent } from '../core/types.ts';
import type { Said } from '../services/types.ts';
import { momentCopy, nameIn } from '../i18n/moment.ts';
import { categoryWords } from '../i18n/words.ts';
import { coach, sampleSaid } from '../services/coach.ts';
import { parsePurchase, readAmount } from '../services/parse.ts';
import { useAbout } from '../state/about.ts';
import { now, useNow, useStore } from '../state/store.ts';
import { Icon } from '../ui/Icon.tsx';
import { Amount, feedback, noOutline, T, Tap, useKeyboardTop, useReducedMotion } from '../ui/kit.tsx';
import { NightButton, Rise } from '../ui/night.tsx';
import { deva, font, night, radius } from '../ui/tokens.ts';
import { useListen } from '../voice/useListen.ts';
import { GoalPicture } from './GoalPicture.tsx';
import { Strip } from './Strip.tsx';
import { blocks, stripHeight, type StripMode } from './strip.ts';

/** Where the card grows from. A real phone's own bubble is narrower than the one on the demo phone. */
const PILL = { w: Platform.OS === 'web' ? 184 : 126, h: 38 };
/** Between the card's parts. */
const GAP = 14;
const SPRING = { damping: 41, stiffness: 420, mass: 1 };

type Step =
  | { s: 'open' }
  | { s: 'talk' }
  | { s: 'type'; note?: string }
  /** `words` is what they typed or said, when we already have it as text. */
  | { s: 'think'; words?: string }
  | { s: 'price'; intent: Intent }
  /** `why` is their answer to the one question. A purchase that fits today is never asked. */
  | { s: 'weigh'; intent: Intent; why?: 'planned' | 'felt' }
  /** `was` and `due` are what the goal held, and when it would have been reached, before a skip. */
  | { s: 'done'; how: 'skip' | 'wait' | 'buy'; id: string; intent: Intent; why?: 'planned' | 'felt'; was: number; due: Date };

const Title = ({ children }: { children: string }) => <T w="s" size="h1" color={night.ink}>{children}</T>;
const Note = ({ children }: { children: string }) => <T color={night.sub} style={{ fontSize: 14, lineHeight: 20 }}>{children}</T>;

/** Skips the first question, for someone who already said on the notification that they are buying, or that they'd rather type. */
export type MomentStart = 'buy' | 'type';

/** `onLeaveApp` takes them out of the shopping app underneath. Without one, the card was opened from inside SpendIQ. */
export function Moment({ categoryId, onClose, onLeaveApp, quiet = false, start }: { categoryId: string; onClose: () => void; onLeaveApp?: () => void; quiet?: boolean; start?: MomentStart }) {
  const { categories, spends, skips, goal, profile, forgotten, demo, skip, wait, buy, takeBack, moveLimit } = useStore();
  // The sample voice must never put a made-up purchase into someone's real ledger.
  const live = coach.mode === 'live';
  const canTalk = live || demo;
  const [step, setStep] = useState<Step>({ s: 'open' });
  const [draft, setDraft] = useState('');
  const [words, setWords] = useState(0);
  const [covered, setCovered] = useState<Cover>();
  const [choosing, setChoosing] = useState(false);
  const alive = useRef(true);
  const reduced = useReducedMotion();
  const [full, setFull] = useState(0);
  const grow = useSharedValue(0);
  const tall = useSharedValue(PILL.h);
  const offset = useSharedValue(0);
  const origin = useSharedValue(0);
  const top = useSafeAreaInsets().top;
  const keyboard = useKeyboardTop();
  const scroll = useRef<ScrollViewInstance>(null);
  const typing = step.s === 'type' || step.s === 'price';
  const room = keyboard.bottom - Math.max(top, 8) - 8;
  const [measured, setMeasured] = useState(0);
  const overflow = measured > room;
  const revealActions = () => {
    if (typing && keyboard.open) scroll.current?.scrollToEnd({ animated: false });
  };
  const stripY = useSharedValue(0);
  const stripShown = useRef(false);
  const t = useNow();
  const book = useAbout((x) => x.book);
  const copy = momentCopy[profile.lang];
  const hints = useMemo(() => categories.map(({ id, name }) => ({ id, name })), [categories]);

  const intent = 'intent' in step ? step.intent : undefined;
  const cat = categories.find((x) => x.id === (intent?.categoryId ?? categoryId)) ?? categories[0];
  const named = categoryWords(profile.lang, cat);
  const state = categoryState(cat, spends, t);
  const today = todayState(cat, spends, t);
  const verdict = intent && step.s === 'weigh' ? weigh(intent.amount, cat, spends, profile, goal, skips, t) : undefined;
  const g = goalState(goal, skips, t);

  useEffect(() => {
    if (full) grow.value = reduced ? 1 : withSpring(1, SPRING);
  }, [full, grow, reduced]);

  const closed = useRef(false);
  const finish = (leaveApp: boolean) => {
    if (closed.current || !alive.current) return;
    closed.current = true;
    (leaveApp && onLeaveApp ? onLeaveApp : onClose)();
  };
  const exitCard = (leaveApp: boolean) => {
    'worklet';
    if (reduced) return scheduleOnRN(finish, leaveApp);
    offset.value = withTiming(-tall.value - top - 12, { duration: 160, easing: Easing.out(Easing.cubic) }, (finished) => {
      if (finished) scheduleOnRN(finish, leaveApp);
    });
  };
  const leave = () => exitCard(false);
  const swipe = usePanGesture({
    enabled: !overflow && !(typing && keyboard.open),
    activeOffsetY: [-8, 8],
    failOffsetX: [-12, 12],
    onBegin: () => {
      'worklet';
      cancelAnimation(offset);
      origin.value = offset.value;
    },
    onUpdate: (event) => {
      'worklet';
      if (!reduced) offset.value = Math.min(0, origin.value + event.translationY);
    },
    onDeactivate: (event) => {
      'worklet';
      const dy = origin.value + event.translationY;
      origin.value = 0;
      if (!event.canceled && (dy < -tall.value * 0.3 || event.velocityY < -900)) exitCard(false);
      else offset.value = reduced ? 0 : withSpring(0, { ...SPRING, velocity: event.canceled ? 0 : event.velocityY, overshootClamping: true });
    },
    onFinalize: () => {
      'worklet';
      if (origin.value < 0) offset.value = reduced ? 0 : withSpring(0, SPRING);
    },
  });

  // Kept apart from the animation: that effect reruns when reduced motion loads, and must not mark the card closed.
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      coach.hush();
    };
  }, []);

  const sample = sampleSaid(profile.lang).split(' ');
  useEffect(() => {
    if (step.s !== 'talk' || live) return;
    setWords(0);
    const id = setInterval(() => setWords((n) => Math.min(n + 1, sample.length)), 380);
    return () => clearInterval(id);
  }, [step.s, sample.length, live]);

  const understood = (i: Intent) => {
    if (i.amount <= 0) {
      setDraft('');
      return setStep({ s: 'price', intent: i });
    }
    setChoosing(i.confident === false);
    setStep({ s: 'weigh', intent: i });
    if (quiet) return;
    const c2 = categories.find((x) => x.id === i.categoryId) ?? cat;
    const v = weigh(i.amount, c2, spends, profile, goal, skips, now());
    void coach.speak(copy.spoken({ item: i.item, fits: v.fits, days: v.days, overBy: v.after.overBy, leftToday: v.today.left - i.amount }), profile.lang);
  };

  const say = async (said: Said) => {
    if (said.kind === 'text' && !said.text.trim()) return;
    setStep({ s: 'think', words: said.kind === 'text' ? said.text.trim() : undefined });
    const ordered = [...hints].sort((a, b) => Number(b.id === categoryId) - Number(a.id === categoryId));
    // Typed words can still be read on the phone when there is no connection. A recording can't.
    const i = await coach.understand(said, profile.lang, ordered).catch(() => (said.kind === 'text' ? parsePurchase(said.text, ordered, categoryId) : undefined));
    if (!alive.current) return;
    if (i) return understood(i);
    setDraft('');
    setStep({ s: 'type', note: copy.missed });
  };
  const ear = useListen((o) => {
    if (!alive.current) return;
    if (typeof o === 'object') return void say({ kind: 'audio', file: o.clip });
    setDraft('');
    setStep({ s: 'type', note: o === 'blocked' ? copy.micOff : copy.missed });
  });
  const talk = () => {
    setStep({ s: 'talk' });
    if (live) void ear.start();
  };
  const type = () => {
    ear.cancel();
    setDraft('');
    setStep({ s: 'type' });
  };

  useEffect(() => {
    if (start) (start === 'buy' && canTalk ? talk : type)();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const decide = (how: 'skip' | 'wait' | 'buy') => {
    if (!intent) return;
    coach.hush();
    const planned = step.s === 'weigh' && step.why === 'planned';
    const id = { skip, wait, buy }[how](how === 'buy' && planned ? { ...intent, planned } : intent);
    feedback('confirm');
    setStep({ s: 'done', how, id, intent, why: step.s === 'weigh' ? step.why : undefined, was: g.saved, due: g.arrivesOn });
  };
  const undo = () => {
    if (step.s !== 'done') return;
    takeBack(step.how, step.id);
    feedback('tick');
    setCovered(undefined);
    setStep({ s: 'weigh', intent: step.intent, why: step.why });
  };

  const shell = useAnimatedStyle(() => ({ width: PILL.w + (full - PILL.w) * grow.value, height: tall.value, transform: [{ translateY: offset.value }], borderRadius: PILL.h / 2 + (radius.night - PILL.h / 2) * Math.min(1, grow.value) }), [full]);
  const slide = useAnimatedStyle(() => ({ transform: [{ translateY: stripY.value }] }));
  const ink = useAnimatedStyle(() => ({ opacity: Math.max(0, grow.value * 1.6 - 0.6) }));
  const hour = t.getHours();
  const habit = useMemo(() => learn(spends, skips, categories).find((x) => x.id === 'late_orders' && !forgotten.includes(x.id)), [spends, skips, categories, forgotten]);
  const late = habit?.share && habit.categoryId === cat.id && (hour >= 18 || hour < 4) ? copy.lateHabit : undefined;
  const labels = (days: number) =>
    days > 7
      ? [copy.todayLabel, shortDate(new Date(t.getFullYear(), t.getMonth(), t.getDate() + days - 1), profile.lang)]
      : Array.from({ length: days }, (_, i) => (i ? DAYS_SHORT[profile.lang][(t.getDay() + i) % 7] : copy.todayLabel));
  const lastDay = t.getDate() + state.daysToGo - 1;
  const field = { minHeight: 50, borderRadius: radius.button, backgroundColor: night.button, color: night.ink, paddingHorizontal: 16, fontSize: 17, fontFamily: profile.lang === 'en-IN' ? font.m : deva.m } as const;
  const pair = (a: ReactNode, b: ReactNode) => <View style={{ flexDirection: 'row', gap: 8 }}>{a}{b}</View>;
  const exit = onLeaveApp ? <NightButton flex={1.4} label={copy.leaveApp} kind="light" onPress={() => exitCard(true)} /> : <NightButton flex={1.4} label={copy.done} kind="light" onPress={leave} />;

  // One card in four parts: a quiet line, the answer, the drawing, and what they can do about it.
  let line: [string, ReactNode?] = [''];
  let title: ReactNode;
  let strip: StripMode = { m: 'none' };
  let below: ReactNode;

  if (step.s === 'open') {
    line = [named.name, state.left < 0 ? copy.daysToGo(state.daysToGo) : copy.forDays(state.left, state.daysToGo)];
    title = (
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' }}>
        <Amount value={state.left < 0 ? -state.left : today.left} size="hero" w="s" color={state.tone === 'ok' ? night.ink : night.low} />
        <T color={night.sub}>{state.left < 0 ? copy.over : copy.today}</T>
      </View>
    );
    below = (
      <>
        {late ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: night.low }} />
            <T color={night.ink} style={{ flex: 1, fontSize: 14 }}>{late}</T>
          </View>
        ) : null}
        {pair(
          <NightButton flex={1} label={copy.notToday} onPress={() => exitCard(true)} />,
          <NightButton flex={1.4} label={copy.buying} kind="light" icon={canTalk ? 'mic' : undefined} onPress={canTalk ? talk : type} />,
        )}
      </>
    );
  } else if (step.s === 'talk') {
    const listening = !live || ear.on;
    line = [!live ? copy.sampleVoice : ear.on ? copy.listening : copy.thinking];
    title = <View style={{ minHeight: 56 }}><Title>{live ? copy.ask : sample.slice(0, words).join(' ')}</Title></View>;
    strip = { m: listening ? 'voice' : 'think' };
    below = pair(
      <NightButton flex={1} label={copy.type} onPress={type} />,
      listening ? <NightButton flex={1.4} label={copy.done} kind="light" onPress={() => (live ? ear.finish() : void say({ kind: 'text', text: sample.join(' ') }))} /> : null,
    );
  } else if (step.s === 'type') {
    line = [named.name];
    title = <Title>{copy.ask}</Title>;
    below = (
      <>
        {step.note ? <Note>{step.note}</Note> : null}
        <TextInput autoFocus={!step.note} value={draft} onChangeText={setDraft} onSubmitEditing={() => void say({ kind: 'text', text: draft })} placeholder={copy.typeHint} placeholderTextColor={night.sub} accessibilityLabel={copy.ask} style={[field, noOutline]} returnKeyType="done" />
        {pair(
          live && !draft ? <NightButton flex={1} label={copy.speakAgain} icon="mic" onPress={talk} /> : <NightButton flex={1} label={copy.cancel} onPress={leave} />,
          <NightButton flex={1.4} label={copy.done} kind="light" onPress={() => void say({ kind: 'text', text: draft })} />,
        )}
      </>
    );
  } else if (step.s === 'think') {
    line = [copy.thinking];
    title = step.words ? <View style={{ minHeight: 56 }}><Title>{step.words}</Title></View> : null;
    strip = { m: 'think' };
  } else if (step.s === 'price') {
    const ok = readAmount(draft);
    const go = () => { if (ok > 0) understood({ ...step.intent, amount: ok }); };
    line = [step.intent.item];
    title = <Title>{copy.howMuch}</Title>;
    below = (
      <>
        <TextInput autoFocus value={draft} onChangeText={setDraft} keyboardType="decimal-pad" placeholder="₹" placeholderTextColor={night.sub} accessibilityLabel={copy.howMuch} style={[field, noOutline]} onSubmitEditing={go} />
        {pair(<NightButton flex={1} label={copy.cancel} onPress={leave} />, <NightButton flex={1.4} label={copy.done} kind="light" onPress={go} />)}
      </>
    );
  } else if (step.s === 'weigh' && verdict) {
    const { before, after, fits, gone, today: share } = verdict;
    const { intent: it, why } = step;
    const n = blocks(before.daysToGo, gone);
    const later = after.overBy ? copy.overBy(after.overBy, named) : before.daysToGo === 1 ? copy.leftAfter(after.left) : copy.perDayTill(after.perDay, lastDay, why === 'felt' && before.perDay !== after.perDay ? before.perDay : undefined);
    line = [
      `${it.item}, ${rupees(it.amount)}`,
      <Tap key="budget" accessibilityLabel={`${named.budget}. ${copy.whichBudget}`} onPress={() => setChoosing((x) => !x)} hitSlop={{ top: 8, bottom: 8, left: 12, right: 8 }} style={{ minHeight: 32, flexDirection: 'row', gap: 2, alignItems: 'center' }}>
        <T color={night.sub} style={{ fontSize: 14 }}>{named.name}</T>
        <View style={{ transform: [{ rotate: choosing ? '-90deg' : '90deg' }] }}><Icon name="next" size={14} color={night.sub} /></View>
      </Tap>,
    ];
    title = <Title>{choosing ? copy.whichBudget : fits ? copy.fits : why ? later : after.overBy ? copy.overBy(after.overBy, named) : verdict.days > 1 ? copy.daysOf(verdict.days, named) : copy.moreThanToday(share.share)}</Title>;
    if (choosing) {
      below = (
        <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {categories.map((k) => {
            const on = k.id === cat.id;
            return (
              <Tap key={k.id} accessibilityRole="radio" aria-checked={on} onPress={() => { if (!on) feedback('tick'); coach.hush(); setChoosing(false); setStep({ s: 'weigh', intent: { ...it, categoryId: k.id, confident: true } }); }} style={{ minHeight: 44, paddingHorizontal: 16, borderRadius: 22, backgroundColor: on ? night.ink : night.button, justifyContent: 'center' }}>
                <T w="m" color={on ? '#111413' : night.ink}>{categoryWords(profile.lang, k).name}</T>
              </Tap>
            );
          })}
        </View>
      );
    } else {
      strip = { m: 'days', days: n, gone, low: after.tone !== 'ok', slim: !!why };
      const [a, b, z] = copy.closer(goal.name, { days: verdict.daysCloser, done: verdict.completesGoal, amount: it.amount });
      const answer = (x: 'planned' | 'felt') => { feedback('tick'); coach.hush(); setStep({ ...step, why: x }); };
      const worth = !fits && !why && isWorthIt(book, it.item, t);
      below = fits || why === 'planned' || worth ? (
        <>
          <Note>{fits ? copy.leftToday(share.left - it.amount) : worth ? copy.worthIt : copy.yourCall}</Note>
          {pair(<NightButton flex={1} label={copy.skipIt} onPress={() => decide('skip')} />, <NightButton flex={1.4} label={copy.buyIt} kind="light" onPress={() => decide('buy')} />)}
        </>
      ) : why === 'felt' ? (
        <>
          {g.left > 0 ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <GoalPicture picture={goal.picture} />
              <T color={night.ink} style={{ flex: 1 }}>{a}<T w="s" color={night.saved}>{b}</T>{z}</T>
            </View>
          ) : null}
          <View style={{ gap: 8 }}>
            <NightButton label={copy.skip(it.amount)} kind="save" onPress={() => decide('skip')} />
            {pair(<NightButton flex={1} label={copy.wait} onPress={() => decide('wait')} />, <NightButton flex={1} label={copy.buyIt} onPress={() => decide('buy')} />)}
          </View>
        </>
      ) : (
        <>
          <T w="s" size="big" color={night.ink}>{copy.question}</T>
          {pair(<NightButton flex={1} label={copy.planned} onPress={() => answer('planned')} />, <NightButton flex={1} label={copy.felt} onPress={() => answer('felt')} />)}
        </>
      );
    }
  } else if (step.s === 'done') {
    const { intent: it, how } = step;
    // With no goal to move, a skip shows the budget it stays in.
    const saving = hasGoal(goal);
    const share = todayState(cat, spends, t);
    const daysNow: StripMode = state.left < 0 ? { m: 'none' } : { m: 'days', days: blocks(state.daysToGo, share.share ? share.spent / share.share : 0), gone: share.share ? share.spent / share.share : state.daysToGo, low: state.tone !== 'ok', slim: true };
    line = how === 'skip' && saving ? [copy.goalHolds(g.saved, goal.target)] : [it.item, rupees(it.amount)];
    if (how === 'skip' && !saving) {
      title = <Title>{copy.kept(it.amount, state.left < 0 ? undefined : named)}</Title>;
      strip = daysNow;
      below = (
        <>
          <Note>{state.left < 0 ? copy.nowOver(named.name, -state.left) : copy.stillToday(share.left)}</Note>
          {pair(<NightButton flex={1} label={copy.undo} onPress={undo} />, exit)}
        </>
      );
    } else if (how === 'skip') {
      const moved = step.due.getTime() !== g.arrivesOn.getTime();
      title = g.left <= 0 ? <Title>{copy.goalDone(goal.name)}</Title> : moved ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7 }}>
          <Title>{`${goal.name},`}</Title>
          <Title>{shortDate(g.arrivesOn, profile.lang)}</Title>
        </View>
      ) : <Title>{copy.nearer(it.amount, goal.name)}</Title>;
      strip = { m: 'goal', base: step.was / goal.target, add: (g.saved - step.was) / goal.target };
      below = (
        <>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><GoalPicture picture={goal.picture} /><View style={{ flex: 1 }}><Note>{copy.simulated}</Note></View></View>
          {pair(<NightButton flex={1} label={copy.undo} onPress={undo} />, exit)}
        </>
      );
    } else if (how === 'wait') {
      title = <Title>{copy.askAt(clock(t, profile.lang))}</Title>;
      below = <><Note>{copy.onList}</Note>{pair(<NightButton flex={1} label={onLeaveApp ? copy.stay : copy.undo} onPress={onLeaveApp ? leave : undo} />, exit)}</>;
    } else {
      const cover = coverFor(cat.id, categories, spends, t);
      const spare = Math.max(0, state.left);
      const after = state.daysToGo > 1 ? Math.floor(spare / (state.daysToGo - 1)) : spare;
      title = <Title>{copy.enjoy}</Title>;
      strip = daysNow;
      below = (
        <>
          <Note>{covered ? copy.covered(categoryWords(profile.lang, covered.from).name) : state.left < 0 ? copy.nowOver(named.name, -state.left) : share.spent <= share.share ? copy.stillToday(share.left) : state.daysToGo === 1 ? copy.leftAfter(spare) : copy.onPlan(after)}</Note>
          {cover ? <NightButton kind="light" label={copy.coverFrom(nameIn(profile.lang, cover.from))} onPress={() => { moveLimit(cover.from.id, cover.to.id, cover.amount); feedback('confirm'); setCovered(cover); }} /> : null}
          {pair(covered ? null : <NightButton flex={1} label={copy.undo} onPress={undo} />, <NightButton flex={1.4} label={copy.done} kind={cover ? 'dark' : 'light'} onPress={leave} />)}
        </>
      );
    }
  }
  const at = `${step.s}${'why' in step ? step.why : ''}${choosing}`;
  const inner = full - 40;

  return (
    <ScrollView
      ref={scroll}
      onLayout={(e) => { setFull(e.nativeEvent.layout.width); revealActions(); }}
      onContentSizeChange={revealActions}
      scrollEnabled={overflow || (typing && keyboard.open)}
      keyboardShouldPersistTaps="handled"
      bounces={false}
      style={{ flexGrow: 0, maxHeight: room }}
      contentContainerStyle={{ alignItems: 'center' }}>
      <GestureDetector gesture={swipe}>
        <Animated.View accessibilityViewIsModal style={[{ backgroundColor: night.bg, overflow: 'hidden' }, shell]}>
          {full ? (
            <Animated.View
              onLayout={(e) => {
                const h = e.nativeEvent.layout.height + 26;
                setMeasured(h);
                tall.value = reduced || typing ? h : withSpring(h, SPRING);
              }}
              style={[{ position: 'absolute', top: 6, left: 20, width: full - 40 }, ink]}>
              {/* The drawing floats over the room kept for it, so it slides to its next place instead of jumping there. */}
              <View
                onLayout={(e) => {
                  const y = e.nativeEvent.layout.height + GAP;
                  stripY.value = reduced || !stripShown.current ? y : withSpring(y, SPRING);
                  stripShown.current = strip.m !== 'none';
                }}>
                <Rise key={at} still={reduced || step.s === 'done'}>
                  <View style={{ minHeight: 32, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                    <T color={night.sub} numberOfLines={1} style={{ fontSize: 14, flexShrink: 1 }}>{line[0]}</T>
                    {typeof line[1] === 'string' ? <T color={night.sub} style={{ fontSize: 14 }}>{line[1]}</T> : line[1]}
                  </View>
                  {title ? <View style={{ marginTop: 8 }}>{title}</View> : null}
                </Rise>
              </View>
              <View style={{ height: strip.m === 'none' ? 0 : GAP + stripHeight(strip) }} />
              <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 0, left: 0, right: 0, opacity: strip.m === 'none' ? 0 : 1 }, slide]}>
                <Strip mode={strip} width={inner} levels={live ? ear.levels : undefined} labels={strip.m === 'days' ? labels(strip.days) : undefined} still={reduced} />
              </Animated.View>
              {below ? <Rise key={`${at}-below`} still={reduced} gap={GAP}>{below}</Rise> : null}
            </Animated.View>
          ) : null}
        </Animated.View>
      </GestureDetector>
    </ScrollView>
  );
}
