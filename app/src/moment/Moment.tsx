import * as Haptics from 'expo-haptics';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Platform, TextInput, View } from 'react-native';
import Animated, { Easing, FadeIn, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { rupees } from '../core/format.ts';
import { categoryState, coverFor, goalState, weigh, type Cover } from '../core/money.ts';
import type { Intent } from '../core/types.ts';
import { momentCopy, nameIn } from '../i18n/moment.ts';
import { coach, sampleSaid } from '../services/coach.ts';
import { now, useNow, useStore } from '../state/store.ts';
import { Icon } from '../ui/Icon.tsx';
import { Amount, Bar, T, Tap, useReducedMotion } from '../ui/kit.tsx';
import { deva, font, night, radius } from '../ui/tokens.ts';

type Step =
  | { s: 'open' }
  | { s: 'talk' }
  | { s: 'type' }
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

function Voice({ i, active }: { i: number; active: boolean }) {
  const h = useSharedValue(0.15);
  useEffect(() => {
    if (!active) return;
    const peak = 0.35 + 0.65 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.6));
    h.value = withDelay((i % 7) * 60, withRepeat(withSequence(withTiming(peak, { duration: 260 + (i % 5) * 50 }), withTiming(0.18, { duration: 300 })), -1, true));
  }, [active, h, i]);
  const style = useAnimatedStyle(() => ({ transform: [{ scaleY: h.value }] }));
  return <Animated.View style={[{ width: 3, height: 40, borderRadius: 2, backgroundColor: night.ink }, style]} />;
}

export function Moment({ categoryId, onClose, quiet = false }: { categoryId: string; onClose: () => void; quiet?: boolean }) {
  const { categories, spends, skips, goal, profile, skip, wait, buy, moveLimit } = useStore();
  const [step, setStep] = useState<Step>({ s: 'open' });
  const [draft, setDraft] = useState('');
  const [words, setWords] = useState(0);
  const [covered, setCovered] = useState<Cover>();
  const alive = useRef(true);
  const reduced = useReducedMotion();
  const grow = useSharedValue(0);
  const t = useNow();
  const copy = momentCopy[profile.lang];
  const hints = useMemo(() => categories.map(({ id, name }) => ({ id, name })), [categories]);

  const intent = 'intent' in step ? step.intent : undefined;
  const cat = categories.find((x) => x.id === (intent?.categoryId ?? categoryId)) ?? categories[0];
  const state = categoryState(cat, spends, t);
  const verdict = intent && step.s === 'weigh' ? weigh(intent.amount, cat, spends, profile, goal, t) : undefined;
  const g = goalState(goal, skips, t);

  useEffect(() => {
    grow.value = withTiming(1, { duration: reduced ? 0 : 320, easing: Easing.bezier(0.2, 0.9, 0.25, 1) });
    return () => {
      alive.current = false;
      coach.hush();
    };
  }, [grow, reduced]);

  const sample = sampleSaid(profile.lang).split(' ');
  useEffect(() => {
    if (step.s !== 'talk') return;
    setWords(0);
    const id = setInterval(() => setWords((n) => Math.min(n + 1, sample.length)), 380);
    return () => clearInterval(id);
  }, [step.s, sample.length]);

  const understood = (i: Intent) => {
    if (i.amount <= 0) {
      setDraft('');
      return setStep({ s: 'price', intent: i });
    }
    setStep({ s: 'weigh', intent: i });
    if (quiet) return;
    const c2 = categories.find((x) => x.id === i.categoryId) ?? cat;
    const v = weigh(i.amount, c2, spends, profile, goal, now());
    void coach.speak(copy.spoken({ item: i.item, amount: i.amount, hours: v.hours, left: v.after.left, perDay: v.after.perDay, goal: goal.name, days: v.daysCloser }), profile.lang);
  };

  const say = async (text: string) => {
    if (!text.trim()) return;
    setStep({ s: 'think' });
    const ordered = [...hints].sort((a, b) => Number(b.id === categoryId) - Number(a.id === categoryId));
    const i = await coach.understand({ kind: 'text', text }, profile.lang, ordered);
    if (alive.current) understood(i);
  };

  const decide = (how: 'skip' | 'wait' | 'buy') => {
    if (!intent) return;
    coach.hush();
    ({ skip, wait, buy })[how](intent);
    buzz(how === 'skip' ? 'win' : 'tap');
    setStep({ s: 'done', how, intent });
  };

  const shell = useAnimatedStyle(() => ({ opacity: 0.4 + 0.6 * grow.value, transform: [{ scaleX: 0.5 + 0.5 * grow.value }, { scaleY: 0.14 + 0.86 * grow.value }] }));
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
        <Row first left={copy.safe} right={<T w="s" color={night.ink}>{copy.aDay(state.perDay)}</T>} />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <NightButton flex={1} label={copy.looking} onPress={onClose} />
          <NightButton flex={1.4} label={copy.buying} kind="light" icon="mic" onPress={() => { buzz('tap'); setStep({ s: 'talk' }); }} />
        </View>
      </>
    );
  } else if (step.s === 'talk') {
    body = (
      <>
        {head(copy.listening, coach.mode === 'mock' ? 'Sample voice' : undefined)}
        <T w="s" color={night.ink} style={{ fontSize: 22, lineHeight: 30 }}>{copy.ask}</T>
        <View accessible={false} style={{ height: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          {Array.from({ length: 36 }, (_, i) => <Voice key={i} i={i} active={!reduced} />)}
        </View>
        <T color={night.ink} style={{ fontSize: 16, minHeight: 24 }}>{sample.slice(0, words).join(' ')}</T>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <NightButton flex={1} label={copy.type} onPress={() => { setDraft(''); setStep({ s: 'type' }); }} />
          <NightButton flex={1.4} label={copy.done} kind="light" onPress={() => void say(sample.join(' '))} />
        </View>
      </>
    );
  } else if (step.s === 'type') {
    body = (
      <>
        {head(copy.budget(nameIn(profile.lang, cat)))}
        <T w="s" color={night.ink} style={{ fontSize: 22, lineHeight: 30 }}>{copy.ask}</T>
        <TextInput autoFocus value={draft} onChangeText={setDraft} onSubmitEditing={() => void say(draft)} placeholder={copy.typeHint} placeholderTextColor={night.sub} accessibilityLabel={copy.ask} style={input} returnKeyType="done" />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <NightButton flex={1} label={copy.cancel} onPress={onClose} />
          <NightButton flex={1.4} label={copy.done} kind="light" onPress={() => void say(draft)} />
        </View>
      </>
    );
  } else if (step.s === 'think') {
    body = <View style={{ minHeight: 120, justifyContent: 'center' }}><T w="s" color={night.sub} style={{ fontSize: 22, lineHeight: 30 }}>{copy.thinking}</T></View>;
  } else if (step.s === 'price') {
    const ok = Number(draft.replace(/\D/g, ''));
    body = (
      <>
        {head(step.intent.item)}
        <T w="s" color={night.ink} style={{ fontSize: 22, lineHeight: 30 }}>{copy.howMuch}</T>
        <TextInput autoFocus value={draft} onChangeText={setDraft} keyboardType="number-pad" placeholder="₹" placeholderTextColor={night.sub} accessibilityLabel={copy.howMuch} style={input} onSubmitEditing={() => ok > 0 && understood({ ...step.intent, amount: ok })} />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <NightButton flex={1} label={copy.cancel} onPress={onClose} />
          <NightButton flex={1.4} label={copy.done} kind="light" onPress={() => ok > 0 && understood({ ...step.intent, amount: ok })} />
        </View>
      </>
    );
  } else if (step.s === 'weigh' && verdict) {
    const [a, b, z] = copy.closer(goal.name, verdict.daysCloser);
    const over = verdict.after.overBy > 0;
    body = (
      <>
        {head(copy.ifYouBuy, copy.budget(nameIn(profile.lang, cat)))}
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
        <NightButton label={copy.done} onPress={onClose} />
      </>
    );
  }

  return (
    <Animated.View accessibilityViewIsModal style={[{ backgroundColor: night.bg, borderRadius: radius.night, paddingHorizontal: 20, paddingTop: 6, paddingBottom: 20, transformOrigin: '50% 22px' }, shell]}>
      <Animated.View key={step.s} entering={reduced ? undefined : FadeIn.duration(180)} style={{ gap: 14 }}>
        {body}
      </Animated.View>
    </Animated.View>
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
