import * as Haptics from 'expo-haptics';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { PanResponder, Platform, TextInput, View } from 'react-native';
import Animated, { Easing, FadeIn, useAnimatedStyle, useSharedValue, withDelay, withSpring, withTiming } from 'react-native-reanimated';
import { learn } from '../brain/traits.ts';
import { rupees } from '../core/format.ts';
import { categoryState, coverFor, goalState, weigh, type Cover } from '../core/money.ts';
import type { Intent } from '../core/types.ts';
import type { Said } from '../services/types.ts';
import { momentCopy, nameIn } from '../i18n/moment.ts';
import { coach, sampleSaid } from '../services/coach.ts';
import { parsePurchase, readAmount } from '../services/parse.ts';
import { now, useNow, useStore } from '../state/store.ts';
import { Icon } from '../ui/Icon.tsx';
import { Amount, Bar, noOutline, T, Tap, useReducedMotion } from '../ui/kit.tsx';
import { deva, font, night, radius } from '../ui/tokens.ts';
import { useListen } from '../voice/useListen.ts';
import { VoiceBars } from './VoiceBars.tsx';

/** Where the card grows from. Over another app that is Android's own bubble, which is narrower than the one on the demo phone. */
const PILL = { w: Platform.OS === 'android' ? 126 : 184, h: 38 };
const SPRING = { damping: 24, stiffness: 260, mass: 0.9 };

type Step =
  | { s: 'open' }
  | { s: 'talk' }
  | { s: 'type'; note?: string }
  | { s: 'think' }
  | { s: 'price'; intent: Intent }
  | { s: 'weigh'; intent: Intent }
  | { s: 'done'; how: 'skip' | 'wait' | 'buy'; intent: Intent };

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

const Row = ({ left, right, first }: { left: string; right: ReactNode; first?: boolean }) => (
  <View style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, borderTopWidth: first ? 0 : 1, borderColor: night.line }}>
    <T color={night.sub} style={{ flexShrink: 1 }}>{left}</T>
    <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>{right}</View>
  </View>
);

const Change = ({ from, to }: { from: string; to: string }) => (
  <>
    <T color={night.sub}>{from}</T>
    <T color={night.sub}>→</T>
    <T w="s" color={night.ink}>{to}</T>
  </>
);

/** `buying` skips the first question, for someone who already said so on the notification. */
export function Moment({ categoryId, onClose, quiet = false, buying = false }: { categoryId: string; onClose: () => void; quiet?: boolean; buying?: boolean }) {
  const { categories, spends, skips, goal, profile, forgotten, demo, skip, wait, buy, moveLimit } = useStore();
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
  const t = useNow();
  const copy = momentCopy[profile.lang];
  const hints = useMemo(() => categories.map(({ id, name }) => ({ id, name })), [categories]);

  const intent = 'intent' in step ? step.intent : undefined;
  const cat = categories.find((x) => x.id === (intent?.categoryId ?? categoryId)) ?? categories[0];
  const state = categoryState(cat, spends, t);
  const verdict = intent && step.s === 'weigh' ? weigh(intent.amount, cat, spends, profile, goal, t) : undefined;
  const g = goalState(goal, skips, t);

  useEffect(() => {
    if (full) grow.value = reduced ? 1 : withSpring(1, SPRING);
  }, [full, grow, reduced]);

  /** Folds back into the pill before the screen underneath takes over. */
  const leaving = useRef(false);
  const leave = () => {
    if (leaving.current) return;
    leaving.current = true;
    if (reduced) return onClose();
    folded.value = PILL.h;
    grow.value = withTiming(0, { duration: 210, easing: Easing.out(Easing.cubic) });
    tall.value = withTiming(PILL.h, { duration: 210, easing: Easing.out(Easing.cubic) });
    setTimeout(onClose, 200);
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
    const v = weigh(i.amount, c2, spends, profile, goal, now());
    void coach.speak(copy.spoken({ item: i.item, amount: i.amount, hours: v.hours, left: v.after.left, perDay: v.after.perDay, goal: goal.name, days: v.daysCloser }), profile.lang);
  };

  const say = async (said: Said) => {
    if (said.kind === 'text' && !said.text.trim()) return;
    setStep({ s: 'think' });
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
    setStep({ s: 'done', how, intent });
  };

  const shell = useAnimatedStyle(() => ({ width: folded.value + (full - folded.value) * grow.value, height: tall.value, borderRadius: PILL.h / 2 + (radius.night - PILL.h / 2) * Math.min(1, grow.value) }), [full]);
  const ink = useAnimatedStyle(() => ({ opacity: Math.max(0, grow.value * 1.6 - 0.6) }));
  const hour = t.getHours();
  const habit = useMemo(() => learn(spends, skips, categories).find((x) => x.id === 'late_orders' && !forgotten.includes(x.id)), [spends, skips, categories, forgotten]);
  const late = habit?.share && habit.categoryId === cat.id && (hour >= 18 || hour < 4) ? copy.lateHabit(Math.round(habit.share * 100)) : undefined;
  const input = { minHeight: 50, borderRadius: radius.button, backgroundColor: night.button, color: night.ink, paddingHorizontal: 16, fontSize: 17, fontFamily: profile.lang === 'en-IN' ? font.m : deva.m } as const;
  const head = (l: string, r?: string) => (
    <View style={{ minHeight: 32, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
      <T color={night.sub} style={{ fontSize: 14 }}>{l}</T>
      {r ? <T color={night.sub} style={{ fontSize: 14 }}>{r}</T> : null}
    </View>
  );

  let body: ReactNode;
  if (step.s === 'open') {
    body = (
      <>
        {head(copy.budget(nameIn(profile.lang, cat)), copy.daysToGo(state.daysToGo))}
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' }}>
          <Amount value={Math.abs(state.left)} size="hero" w="s" color={night.ink} />
          <T color={night.sub}>{state.left < 0 ? copy.over : copy.leftOf(state.limit)}</T>
        </View>
        <Bar fraction={state.fraction} height={6} track={night.line} color={state.tone === 'ok' ? night.ink : night.low} />
        {late ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: night.low }} />
            <T color={night.ink} style={{ flex: 1, fontSize: 14 }}>{late}</T>
          </View>
        ) : null}
        <Row first left={copy.safe} right={<T w="s" color={night.ink}>{copy.aDay(state.perDay)}</T>} />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <NightButton flex={1} label={copy.looking} onPress={leave} />
          <NightButton flex={1.4} label={copy.buying} kind="light" icon={canTalk ? 'mic' : undefined} onPress={canTalk ? talk : type} />
        </View>
      </>
    );
  } else if (step.s === 'talk') {
    body = (
      <>
        {head(copy.listening, live ? undefined : 'Sample voice')}
        <T w="s" color={night.ink} style={{ fontSize: 22, lineHeight: 30 }}>{copy.ask}</T>
        <VoiceBars active={!reduced} levels={live ? ear.levels : undefined} />
        {live ? null : <T color={night.ink} style={{ fontSize: 16, minHeight: 24 }}>{sample.slice(0, words).join(' ')}</T>}
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <NightButton flex={1} label={copy.type} onPress={type} />
          <NightButton flex={1.4} label={copy.done} kind="light" onPress={() => (live ? ear.finish() : void say({ kind: 'text', text: sample.join(' ') }))} />
        </View>
      </>
    );
  } else if (step.s === 'type') {
    body = (
      <>
        {head(copy.budget(nameIn(profile.lang, cat)))}
        <T w="s" color={night.ink} style={{ fontSize: 22, lineHeight: 30 }}>{copy.ask}</T>
        {step.note ? <T color={night.sub}>{step.note}</T> : null}
        <TextInput autoFocus={!step.note} value={draft} onChangeText={setDraft} onSubmitEditing={() => void say({ kind: 'text', text: draft })} placeholder={copy.typeHint} placeholderTextColor={night.sub} accessibilityLabel={copy.ask} style={[input, noOutline]} returnKeyType="done" />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {live && !draft ? <NightButton flex={1} label={copy.speakAgain} icon="mic" onPress={talk} /> : <NightButton flex={1} label={copy.cancel} onPress={leave} />}
          <NightButton flex={1.4} label={copy.done} kind="light" onPress={() => void say({ kind: 'text', text: draft })} />
        </View>
      </>
    );
  } else if (step.s === 'think') {
    body = <View style={{ minHeight: 120, justifyContent: 'center' }}><T w="s" color={night.sub} style={{ fontSize: 22, lineHeight: 30 }}>{copy.thinking}</T></View>;
  } else if (step.s === 'price') {
    const ok = readAmount(draft);
    body = (
      <>
        {head(step.intent.item)}
        <T w="s" color={night.ink} style={{ fontSize: 22, lineHeight: 30 }}>{copy.howMuch}</T>
        <TextInput autoFocus value={draft} onChangeText={setDraft} keyboardType="decimal-pad" placeholder="₹" placeholderTextColor={night.sub} accessibilityLabel={copy.howMuch} style={[input, noOutline]} onSubmitEditing={() => ok > 0 && understood({ ...step.intent, amount: ok })} />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <NightButton flex={1} label={copy.cancel} onPress={leave} />
          <NightButton flex={1.4} label={copy.done} kind="light" onPress={() => ok > 0 && understood({ ...step.intent, amount: ok })} />
        </View>
      </>
    );
  } else if (step.s === 'weigh' && verdict) {
    const [a, b, z] = copy.closer(goal.name, verdict.daysCloser);
    const over = verdict.after.overBy > 0;
    body = (
      <>
        <View style={{ minHeight: 32, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <T color={night.sub} style={{ fontSize: 14 }}>{choosing ? copy.whichBudget : copy.ifYouBuy}</T>
          {choosing ? null : (
            <Tap accessibilityLabel={`${copy.budget(nameIn(profile.lang, cat))}. ${copy.whichBudget}`} onPress={() => setChoosing(true)} style={{ minHeight: 32, paddingLeft: 16, flexDirection: 'row', gap: 2, alignItems: 'center' }}>
              <T color={night.sub} style={{ fontSize: 14 }}>{copy.budget(nameIn(profile.lang, cat))}</T>
              <View style={{ transform: [{ rotate: '90deg' }] }}><Icon name="next" size={14} color={night.sub} /></View>
            </Tap>
          )}
        </View>
        {choosing ? (
          <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {categories.map((k) => {
              const on = k.id === cat.id;
              return (
                <Tap key={k.id} accessibilityRole="radio" aria-checked={on} onPress={() => { buzz('tap'); coach.hush(); setStep({ s: 'weigh', intent: { ...step.intent, categoryId: k.id, confident: true } }); setChoosing(false); }} style={{ minHeight: 44, paddingHorizontal: 16, borderRadius: 22, backgroundColor: on ? night.ink : night.button, justifyContent: 'center' }}>
                  <T w="m" color={on ? '#111413' : night.ink}>{nameIn(profile.lang, k)}</T>
                </Tap>
              );
            })}
          </View>
        ) : null}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 }}>
          <T w="s" color={night.ink} style={{ fontSize: 24, lineHeight: 32, flexShrink: 1 }} numberOfLines={2}>{step.intent.item}</T>
          <T w="s" color={night.ink} style={{ fontSize: 24, lineHeight: 32 }}>{rupees(step.intent.amount)}</T>
        </View>
        <View style={{ borderTopWidth: 1, borderBottomWidth: 1, borderColor: night.line }}>
          <Row first left={copy.budgetLeft} right={over
            ? <><T color={night.sub}>{rupees(verdict.before.left)}</T><T color={night.sub}>→</T><T w="s" color={night.low}>{`${rupees(verdict.after.overBy)} ${copy.over}`}</T></>
            : <Change from={rupees(verdict.before.left)} to={rupees(verdict.after.left)} />} />
          <Row left={copy.perDay} right={<Change from={rupees(verdict.before.perDay)} to={rupees(verdict.after.perDay)} />} />
          <Row left={copy.work} right={<T w="s" color={night.ink}>{copy.hours(verdict.hours)}</T>} />
        </View>
        <T color={night.ink}>{a}<T w="s" color={night.saved}>{b}</T>{z}</T>
        <View style={{ gap: 8 }}>
          <NightButton label={copy.skip(step.intent.amount)} kind="save" onPress={() => decide('skip')} />
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <NightButton flex={1} label={copy.wait} onPress={() => decide('wait')} />
            <NightButton flex={1} label={copy.buy} onPress={() => decide('buy')} />
          </View>
        </View>
      </>
    );
  } else if (step.s === 'done') {
    const skipped = step.how === 'skip';
    const share = step.intent.amount / goal.target;
    const cover = step.how === 'buy' ? coverFor(cat.id, categories, spends, t) : undefined;
    const after = covered ? copy.covered(nameIn(profile.lang, covered.from)) : state.left < 0 ? copy.nowOver(nameIn(profile.lang, cat), -state.left) : copy.boughtWhy(state.perDay);
    body = (
      <>
        {head(skipped ? copy.skipped : step.intent.item, skipped ? goal.name : rupees(step.intent.amount))}
        <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
          <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: skipped ? night.saved : night.button, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name={step.how === 'wait' ? 'clock' : 'check'} size={22} weight={2.4} color={skipped ? night.savedInk : night.ink} />
          </View>
          <View style={{ flex: 1 }}>
            <T w="s" size="big" color={night.ink}>{skipped ? copy.added(step.intent.amount, goal.name) : step.how === 'wait' ? copy.waiting : copy.bought}</T>
            <T size="small" color={night.sub}>{skipped ? copy.simulated : step.how === 'wait' ? copy.waitingWhy : after}</T>
          </View>
        </View>
        {skipped ? (
          <>
            <Arrive base={g.fraction - share} add={share} reduced={reduced} />
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <View style={{ flexDirection: 'row', gap: 4 }}><Amount value={g.saved} w="s" color={night.ink} /><T color={night.sub}>/ {rupees(goal.target)}</T></View>
              <T color={night.sub}>{copy.goalLeft(g.daysLeft)}</T>
            </View>
          </>
        ) : null}
        {cover ? <NightButton kind="light" label={copy.coverFrom(nameIn(profile.lang, cover.from))} onPress={() => { buzz('tap'); moveLimit(cover.from.id, cover.to.id, cover.amount); setCovered(cover); }} /> : null}
        <NightButton label={copy.done} onPress={leave} />
      </>
    );
  }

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
            <Animated.View key={step.s} entering={reduced ? undefined : FadeIn.duration(180)} style={{ gap: 14 }}>
              {body}
            </Animated.View>
          </Animated.View>
        ) : null}
      </Animated.View>
    </View>
  );
}

/** The skipped rupees slide into the goal, bright at first against what was already saved. */
function Arrive({ base, add, reduced }: { base: number; add: number; reduced: boolean }) {
  const w = useSharedValue(reduced ? 1 : 0);
  useEffect(() => {
    if (!reduced) w.value = withDelay(180, withTiming(1, { duration: 700, easing: Easing.out(Easing.cubic) }));
  }, [reduced, w]);
  const grown = useAnimatedStyle(() => ({ width: `${add * 100 * w.value}%` }));
  return (
    <View style={{ height: 6, borderRadius: 3, backgroundColor: night.line, flexDirection: 'row', overflow: 'hidden' }}>
      <View style={{ width: `${Math.max(0, base) * 100}%`, backgroundColor: '#2f7d58' }} />
      <Animated.View style={[{ backgroundColor: night.saved }, grown]} />
    </View>
  );
}
