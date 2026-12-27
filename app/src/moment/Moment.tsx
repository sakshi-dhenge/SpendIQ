import * as Haptics from 'expo-haptics';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { PanResponder, Platform, TextInput, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withSpring, withTiming } from 'react-native-reanimated';
import { learn } from '../brain/traits.ts';
import { clock, DAYS_SHORT, rupees, shortDate } from '../core/format.ts';
import { categoryState, coverFor, goalState, todayState, weigh, type Cover } from '../core/money.ts';
import type { Intent } from '../core/types.ts';
import type { Said } from '../services/types.ts';
import { momentCopy, nameIn } from '../i18n/moment.ts';
import { categoryWords } from '../i18n/words.ts';
import { coach, sampleSaid } from '../services/coach.ts';
import { parsePurchase, readAmount } from '../services/parse.ts';
import { now, useNow, useStore } from '../state/store.ts';
import { Icon } from '../ui/Icon.tsx';
import { Amount, noOutline, T, Tap, useReducedMotion } from '../ui/kit.tsx';
import { deva, font, night, radius } from '../ui/tokens.ts';
import { useListen } from '../voice/useListen.ts';
import { GoalPicture } from './GoalPicture.tsx';
import { Strip } from './Strip.tsx';
import { blocks, stripHeight, type StripMode } from './strip.ts';

/** Where the card grows from. A real phone's own bubble is narrower than the one on the demo phone. */
const PILL = { w: Platform.OS === 'web' ? 184 : 126, h: 38 };
/** Between the card's parts. */
const GAP = 14;
const SPRING = { damping: 24, stiffness: 260, mass: 0.9 };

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
  | { s: 'done'; how: 'skip' | 'wait' | 'buy'; intent: Intent; why?: 'planned' | 'felt'; was: number; due: Date };

const buzz = (kind: 'tap' | 'win') => {
  if (Platform.OS === 'web') return;
  if (kind === 'win') void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  else void Haptics.selectionAsync();
};

function NightButton({ label, onPress, kind = 'dark', icon, flex }: { label: string; onPress: () => void; kind?: 'dark' | 'light' | 'save'; icon?: 'mic'; flex?: number }) {
  const bg = kind === 'save' ? night.saved : kind === 'light' ? night.ink : night.button;
  const fg = kind === 'save' ? night.savedInk : kind === 'light' ? '#111413' : night.ink;
  return (
    <Tap onPress={onPress} style={{ flex, minHeight: 50, borderRadius: radius.button, backgroundColor: bg, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 }}>
      {icon ? <Icon name={icon} size={18} color={fg} /> : null}
      <T w="s" color={fg} style={{ textAlign: 'center' }}>{label}</T>
    </Tap>
  );
}

/** Each step's words come up into place. Reanimated's own `entering` takes them out of the layout on the web, and the card shrinks. */
function Rise({ children, still, gap }: { children: ReactNode; still: boolean; gap?: number }) {
  const p = useSharedValue(still ? 1 : 0);
  useEffect(() => {
    if (!still) p.value = withTiming(1, { duration: 320, easing: Easing.out(Easing.cubic) });
  }, [still, p]);
  const style = useAnimatedStyle(() => ({ opacity: p.value, transform: [{ translateY: 7 * (1 - p.value) }] }));
  return <Animated.View style={[gap ? { marginTop: gap, gap } : null, style]}>{children}</Animated.View>;
}

/** The goal's date rolls to the nearer one, so the person sees what the skip did. */
function Rolling({ from, to, still }: { from: string; to: string; still: boolean }) {
  const y = useSharedValue(still ? 1 : 0);
  useEffect(() => {
    if (!still) y.value = withDelay(760, withTiming(1, { duration: 620, easing: Easing.inOut(Easing.cubic) }));
  }, [still, y]);
  // One line of a heading, until the real height is known.
  const [h, setH] = useState(28);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: -h * y.value }] }));
  return (
    <View accessible accessibilityLabel={to} style={{ height: h, overflow: 'hidden' }}>
      <Animated.View style={style}>
        <T w="s" size="h1" color={night.sub} onLayout={(e) => setH(e.nativeEvent.layout.height)}>{from}</T>
        <T w="s" size="h1" color={night.ink}>{to}</T>
      </Animated.View>
    </View>
  );
}

const Title = ({ children }: { children: string }) => <T w="s" size="h1" color={night.ink}>{children}</T>;
const Note = ({ children }: { children: string }) => <T color={night.sub} style={{ fontSize: 14, lineHeight: 20 }}>{children}</T>;

/** `buying` skips the first question, for someone who already said so on the notification. */
/** `onLeaveApp` takes them out of the shopping app underneath. Without one, the card was opened from inside SpendIQ. */
export function Moment({ categoryId, onClose, onLeaveApp, quiet = false, buying = false }: { categoryId: string; onClose: () => void; onLeaveApp?: () => void; quiet?: boolean; buying?: boolean }) {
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
  const folded = useSharedValue(PILL.w);
  const stripY = useSharedValue(0);
  const stripShown = useRef(false);
  const t = useNow();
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

  /** Folds back into the pill before the screen underneath takes over. */
  const leaving = useRef(false);
  const leave = (then: () => void = onClose) => {
    if (leaving.current) return;
    leaving.current = true;
    if (reduced) return then();
    folded.value = PILL.h;
    grow.value = withTiming(0, { duration: 210, easing: Easing.out(Easing.cubic) });
    tall.value = withTiming(PILL.h, { duration: 210, easing: Easing.out(Easing.cubic) });
    setTimeout(then, 200);
  };
  const leaveRef = useRef(leave);
  leaveRef.current = leave;
  const swipe = useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponder: (_, m) => m.dy < -12 && Math.abs(m.dy) > Math.abs(m.dx) * 1.5,
    onPanResponderRelease: (_, m) => m.dy < -36 && leaveRef.current(),
  }), []);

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
    buzz('tap');
    setStep({ s: 'talk' });
    if (live) void ear.start();
  };
  const type = () => {
    ear.cancel();
    setDraft('');
    setStep({ s: 'type' });
  };

  useEffect(() => {
    if (buying) (canTalk ? talk : type)();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const decide = (how: 'skip' | 'wait' | 'buy') => {
    if (!intent) return;
    coach.hush();
    ({ skip, wait, buy })[how](intent);
    buzz(how === 'skip' ? 'win' : 'tap');
    setStep({ s: 'done', how, intent, why: step.s === 'weigh' ? step.why : undefined, was: g.saved, due: g.arrivesOn });
  };
  const undo = () => {
    if (step.s !== 'done') return;
    takeBack(step.how);
    buzz('tap');
    setCovered(undefined);
    setStep({ s: 'weigh', intent: step.intent, why: step.why });
  };

  const shell = useAnimatedStyle(() => ({ width: folded.value + (full - folded.value) * grow.value, height: tall.value, borderRadius: PILL.h / 2 + (radius.night - PILL.h / 2) * Math.min(1, grow.value) }), [full]);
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
  const exit = onLeaveApp ? <NightButton flex={1.4} label={copy.leaveApp} kind="light" onPress={() => leave(onLeaveApp)} /> : <NightButton flex={1.4} label={copy.done} kind="light" onPress={() => leave()} />;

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
          <NightButton flex={1} label={copy.notToday} onPress={() => leave(onLeaveApp)} />,
          <NightButton flex={1.4} label={copy.buying} kind="light" icon={canTalk ? 'mic' : undefined} onPress={canTalk ? talk : type} />,
        )}
      </>
    );
  } else if (step.s === 'talk') {
    line = [copy.listening, live ? undefined : copy.sampleVoice];
    title = <View style={{ minHeight: 56 }}><Title>{live ? copy.ask : sample.slice(0, words).join(' ')}</Title></View>;
    strip = { m: 'voice' };
    below = pair(
      <NightButton flex={1} label={copy.type} onPress={type} />,
      <NightButton flex={1.4} label={copy.done} kind="light" onPress={() => (live ? ear.finish() : void say({ kind: 'text', text: sample.join(' ') }))} />,
    );
  } else if (step.s === 'type') {
    line = [named.name];
    title = <Title>{copy.ask}</Title>;
    below = (
      <>
        {step.note ? <Note>{step.note}</Note> : null}
        <TextInput autoFocus={!step.note} value={draft} onChangeText={setDraft} onSubmitEditing={() => void say({ kind: 'text', text: draft })} placeholder={copy.typeHint} placeholderTextColor={night.sub} accessibilityLabel={copy.ask} style={[field, noOutline]} returnKeyType="done" />
        {pair(
          live && !draft ? <NightButton flex={1} label={copy.speakAgain} icon="mic" onPress={talk} /> : <NightButton flex={1} label={copy.cancel} onPress={() => leave()} />,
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
        {pair(<NightButton flex={1} label={copy.cancel} onPress={() => leave()} />, <NightButton flex={1.4} label={copy.done} kind="light" onPress={go} />)}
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
              <Tap key={k.id} accessibilityRole="radio" aria-checked={on} onPress={() => { buzz('tap'); coach.hush(); setChoosing(false); setStep({ s: 'weigh', intent: { ...it, categoryId: k.id, confident: true } }); }} style={{ minHeight: 44, paddingHorizontal: 16, borderRadius: 22, backgroundColor: on ? night.ink : night.button, justifyContent: 'center' }}>
                <T w="m" color={on ? '#111413' : night.ink}>{categoryWords(profile.lang, k).name}</T>
              </Tap>
            );
          })}
        </View>
      );
    } else {
      strip = { m: 'days', days: n, gone, low: after.tone !== 'ok', slim: !!why };
      const [a, b, z] = copy.closer(goal.name, { days: verdict.daysCloser, done: verdict.completesGoal, amount: it.amount });
      const answer = (x: 'planned' | 'felt') => { buzz('tap'); coach.hush(); setStep({ ...step, why: x }); };
      below = fits || why === 'planned' ? (
        <>
          <Note>{fits ? copy.leftToday(share.left - it.amount) : copy.yourCall}</Note>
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
    line = how === 'skip' ? [copy.goalHolds(g.saved, goal.target)] : [it.item, rupees(it.amount)];
    if (how === 'skip') {
      const moved = step.due.getTime() !== g.arrivesOn.getTime();
      title = g.left <= 0 ? <Title>{copy.goalDone(goal.name)}</Title> : moved ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7 }}>
          <Title>{`${goal.name},`}</Title>
          <Rolling from={shortDate(step.due, profile.lang)} to={shortDate(g.arrivesOn, profile.lang)} still={reduced} />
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
      below = <><Note>{copy.onList}</Note>{pair(<NightButton flex={1} label={onLeaveApp ? copy.stay : copy.undo} onPress={onLeaveApp ? () => leave() : undo} />, exit)}</>;
    } else {
      const cover = coverFor(cat.id, categories, spends, t);
      const share = todayState(cat, spends, t);
      const spare = Math.max(0, state.left);
      const after = state.daysToGo > 1 ? Math.floor(spare / (state.daysToGo - 1)) : spare;
      title = <Title>{copy.enjoy}</Title>;
      if (state.left >= 0) strip = { m: 'days', days: blocks(state.daysToGo, share.share ? share.spent / share.share : 0), gone: share.share ? share.spent / share.share : state.daysToGo, low: state.tone !== 'ok', slim: true };
      below = (
        <>
          <Note>{covered ? copy.covered(categoryWords(profile.lang, covered.from).name) : state.left < 0 ? copy.nowOver(named.name, -state.left) : share.spent <= share.share ? copy.stillToday(share.left) : state.daysToGo === 1 ? copy.leftAfter(spare) : copy.onPlan(after)}</Note>
          {cover ? <NightButton kind="light" label={copy.coverFrom(nameIn(profile.lang, cover.from))} onPress={() => { buzz('tap'); moveLimit(cover.from.id, cover.to.id, cover.amount); setCovered(cover); }} /> : null}
          {pair(covered ? null : <NightButton flex={1} label={copy.undo} onPress={undo} />, <NightButton flex={1.4} label={copy.done} kind={cover ? 'dark' : 'light'} onPress={() => leave()} />)}
        </>
      );
    }
  }
  const at = `${step.s}${'why' in step ? step.why : ''}${choosing}`;
  const inner = full - 40;

  return (
    <View onLayout={(e) => setFull(e.nativeEvent.layout.width)} style={{ alignItems: 'center' }}>
      <Animated.View {...swipe.panHandlers} accessibilityViewIsModal style={[{ backgroundColor: night.bg, overflow: 'hidden' }, shell]}>
        {full ? (
          <Animated.View
            onLayout={(e) => {
              const h = e.nativeEvent.layout.height + 26;
              if (!leaving.current) tall.value = reduced ? h : withSpring(h, SPRING);
            }}
            style={[{ position: 'absolute', top: 6, left: 20, width: full - 40 }, ink]}>
            {/* The drawing floats over the room kept for it, so it slides to its next place instead of jumping there. */}
            <View
              onLayout={(e) => {
                const y = e.nativeEvent.layout.height + GAP;
                stripY.value = reduced || !stripShown.current ? y : withSpring(y, SPRING);
                stripShown.current = strip.m !== 'none';
              }}>
              <Rise key={at} still={reduced}>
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
    </View>
  );
}
