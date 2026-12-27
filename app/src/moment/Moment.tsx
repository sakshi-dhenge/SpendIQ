import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Platform, ScrollView, TextInput, View, type ScrollViewInstance } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { learn } from '../brain/traits.ts';
import { clock, dayName, DAYS_SHORT, monthName, rupees, shortDate } from '../core/format.ts';
import { stepLine } from '../core/ask.ts';
import { dayKey, dayTotals, goalState, hasGoal, weigh } from '../core/money.ts';
import { makeRoom, treatDay, type Step as Change } from '../core/plan.ts';
import { isWorthIt } from '../core/worth.ts';
import type { Intent } from '../core/types.ts';
import type { Said } from '../services/types.ts';
import { NoteLines, useNoteHere } from '../features/Note.tsx';
import { usePinWidget } from '../guard/usePinWidget.ts';
import { momentCopy, nameIn } from '../i18n/moment.ts';
import { planCopy } from '../i18n/plan.ts';
import { widgetCopy } from '../i18n/widget.ts';
import { categoryWords } from '../i18n/words.ts';
import { coach, sampleSaid } from '../services/coach.ts';
import { parsePurchase, readAmount } from '../services/parse.ts';
import { useAbout } from '../state/about.ts';
import { useDid } from '../state/did.ts';
import { useJobs } from '../state/jobs.ts';
import { now, useNow, useStore } from '../state/store.ts';
import { Icon } from '../ui/Icon.tsx';
import { Amount, CategoryBadge, feedback, noOutline, T, Tap, useKeyboardTop, useReducedMotion } from '../ui/kit.tsx';
import { NightButton, Rise } from '../ui/night.tsx';
import { deva, font, night, radius } from '../ui/tokens.ts';
import { useListen } from '../voice/useListen.ts';
import { GoalPicture } from './GoalPicture.tsx';
import { Places } from './Places.tsx';
import { Strip } from './Strip.tsx';
import { blocks, stripHeight, type StripMode } from './strip.ts';

/** Where the card grows from. A real phone's own bubble is narrower than the one on the demo phone. */
const PILL = { w: Platform.OS === 'web' ? 184 : 126, h: 38 };
/** A habit is worth hearing now and then. Said every evening, it is only noise. */
const HABIT_REST = 4 * 86_400_000;
/** Between the card's parts. */
const GAP = 14;
const SPRING = { damping: 41, stiffness: 420, mass: 1 };

type Step =
  | { s: 'open' }
  /** They closed the shop without buying. It says what that is worth and goes away by itself. */
  | { s: 'left' }
  | { s: 'talk' }
  | { s: 'type'; note?: string }
  /** `words` is what they typed or said, when we already have it as text. */
  | { s: 'think'; words?: string }
  | { s: 'price'; intent: Intent }
  /** `why` is their answer to the one question. A purchase that fits today is never asked. */
  | { s: 'weigh'; intent: Intent; why?: 'planned' | 'felt' }
  /** `id` is the skip, the wish or the payment, or for a later day what was done to make room for it. */
  | { s: 'done'; how: 'skip' | 'wait' | 'buy' | 'later'; id: string; intent: Intent; why?: 'planned' | 'felt'; steps?: Change[]; on?: Date };

const Title = ({ children }: { children: string }) => <T w="s" size="h1" color={night.ink}>{children}</T>;
const Note = ({ children }: { children: string }) => <T color={night.sub} style={{ fontSize: 14, lineHeight: 20 }}>{children}</T>;

/** Skips the first question when they have already chosen how to enter a purchase. */
export type MomentStart = 'buy' | 'type';

/** `onLeaveApp` takes them out of the shopping app underneath. Without one, the card was opened from inside SpendIQ. */
export function Moment({ categoryId, onClose, onLeaveApp, quiet = false, start }: { categoryId: string; onClose: () => void; onLeaveApp?: () => void; quiet?: boolean; start?: MomentStart }) {
  const { categories, spends, skips, goal, profile, forgotten, demo, skip, wait, buy, takeBack } = useStore();
  // The sample voice must never put a made-up purchase into someone's real ledger.
  const live = coach.mode === 'live';
  const canTalk = live || demo;
  const [step, setStep] = useState<Step>({ s: 'open' });
  const pin = usePinWidget(step.s === 'done' && step.how === 'skip' && 'offer');
  const [draft, setDraft] = useState('');
  const [words, setWords] = useState(0);
  /** What was changed after the choice: money sent to the goal, or lent by another budget. */
  const [also, setAlso] = useState<string>();
  const [choosing, setChoosing] = useState(false);
  const alive = useRef(true);
  const own = useNoteHere(start ? undefined : categoryId);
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
  /** Why they are saving, in their own words. Theirs say more here than any of ours. */
  const reason = book.facts.find((f) => f.key === 'goalWhy')?.value;
  const copy = momentCopy[profile.lang];
  const hints = useMemo(() => categories.map(({ id, name }) => ({ id, name })), [categories]);

  const intent = 'intent' in step ? step.intent : undefined;
  const cat = categories.find((x) => x.id === (intent?.categoryId ?? categoryId)) ?? categories[0];
  const named = categoryWords(profile.lang, cat);
  const { month: state, today, shares } = dayTotals(cat, spends, t);
  const next = dayTotals(cat, spends, new Date(t.getFullYear(), t.getMonth(), t.getDate() + 1)).today;
  /** What tomorrow has if nothing is bought today. Nothing to say on the last day, or beside a plan. */
  const tomorrow = state.daysToGo > 1 && state.left > 0 && !today.plan && !next.plan ? next.left : 0;
  const verdict = intent && step.s === 'weigh' ? weigh(intent.amount, cat, spends, profile, goal, skips, t, intent.item) : undefined;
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
  useEffect(() => {
    if (step.s !== 'left') return;
    const id = setTimeout(() => exitCard(true), 2000);
    return () => clearTimeout(id);
  }, [step.s]);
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
    const v = weigh(i.amount, c2, spends, profile, goal, skips, now(), i.item);
    if (v.plan) return void coach.speak(v.fits ? copy.itsPlanned(v.plan.amount) : copy.overPlan(i.amount - v.plan.amount), profile.lang);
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
    setStep({ s: 'done', how, id, intent, why: step.s === 'weigh' ? step.why : undefined });
  };
  const saveFor = (on: Date, steps: Change[]) => {
    if (!intent) return;
    coach.hush();
    const id = useDid.getState().doIt(cat.id, steps);
    feedback('confirm');
    setStep({ s: 'done', how: 'later', id, intent, why: step.s === 'weigh' ? step.why : undefined, steps, on });
  };
  /** A second change on the same card, taken back together with the first. */
  const andAlso = (about: string, steps: Change[]) => {
    setAlso(useDid.getState().doIt(about, steps));
    feedback('confirm');
  };
  const notAlso = () => {
    if (also) useDid.getState().undo(also);
    setAlso(undefined);
  };
  const undo = () => {
    if (step.s !== 'done') return;
    notAlso();
    if (step.how === 'later') useDid.getState().undo(step.id);
    else takeBack(step.how, step.id);
    feedback('tick');
    setStep({ s: 'weigh', intent: step.intent, why: step.why });
  };

  const shell = useAnimatedStyle(() => ({ width: PILL.w + (full - PILL.w) * grow.value, height: tall.value, transform: [{ translateY: offset.value }], borderRadius: PILL.h / 2 + (radius.night - PILL.h / 2) * Math.min(1, grow.value) }), [full]);
  const slide = useAnimatedStyle(() => ({ transform: [{ translateY: stripY.value }] }));
  const ink = useAnimatedStyle(() => ({ opacity: Math.max(0, grow.value * 1.6 - 0.6) }));
  const hour = t.getHours();
  const habit = useMemo(() => learn(spends, skips, categories).find((x) => x.id === 'late_orders' && !forgotten.includes(x.id)), [spends, skips, categories, forgotten]);
  const [rested] = useState(() => {
    const last = useDid.getState().said.late;
    return !last || last === dayKey(t) || t.getTime() - Date.parse(last) > HABIT_REST;
  });
  const late = rested && habit?.share && habit.categoryId === cat.id && (hour >= 18 || hour < 4) ? copy.lateHabit : undefined;
  const saidLate = !!late && !own.note && !today.plan && !start;
  useEffect(() => { if (saidLate) useDid.getState().say('late'); }, [saidLate]);
  const labels = (days: number, skip = 0) =>
    days > 7
      ? [skip ? DAYS_SHORT[profile.lang][(t.getDay() + skip) % 7] : copy.todayLabel, shortDate(new Date(t.getFullYear(), t.getMonth(), t.getDate() + days - 1 + skip), profile.lang)]
      : Array.from({ length: days }, (_, i) => (i + skip ? DAYS_SHORT[profile.lang][(t.getDay() + i + skip) % 7] : copy.todayLabel));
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
        <Amount value={today.plan ? today.left : state.left < 0 ? -state.left : today.left} size="hero" w="s" color={state.tone === 'ok' || today.plan ? night.ink : night.low} />
        <T color={night.sub}>{today.plan ? copy.setAside : state.left < 0 ? copy.over : copy.today}</T>
      </View>
    );
    below = (
      <>
        {own.note ? <NoteLines note={own.note} /> : today.plan ? <Note>{copy.enjoyPlan}</Note> : late ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: night.low }} />
            <T color={night.ink} style={{ flex: 1, fontSize: 14 }}>{late}</T>
          </View>
        ) : null}
        {pair(
          <NightButton flex={1} label={copy.notToday} onPress={() => { own.answered(); if (tomorrow > today.left) { feedback('confirm'); setStep({ s: 'left' }); } else exitCard(true); }} />,
          <NightButton flex={1.4} label={copy.buying} kind="light" icon={canTalk ? 'mic' : undefined} onPress={() => { own.answered(); (canTalk ? talk : type)(); }} />,
        )}
      </>
    );
  } else if (step.s === 'left') {
    line = [named.name];
    title = <Title>{copy.tomorrow(tomorrow)}</Title>;
    strip = { m: 'days', days: blocks(state.daysToGo - 1, 0), gone: 0, low: false, slim: true };
    below = <Note>{copy.upFrom(today.left)}</Note>;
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
    const { before, after, fits, gone, today: share, plan } = verdict;
    const { intent: it } = step;
    const why = plan ? 'planned' : step.why;
    const n = blocks(before.daysToGo, gone);
    const later = after.overBy ? copy.overBy(after.overBy, named) : before.daysToGo === 1 ? copy.leftAfter(after.left) : copy.perDayTill(after.perDay, lastDay, why === 'felt' && before.perDay !== after.perDay ? before.perDay : undefined);
    line = [
      `${it.item}, ${rupees(it.amount)}`,
      <Tap key="budget" accessibilityLabel={`${named.budget}. ${copy.whichBudget}`} onPress={() => setChoosing((x) => !x)} hitSlop={{ top: 8, bottom: 8, left: 12, right: 8 }} style={{ minHeight: 32, flexDirection: 'row', gap: 2, alignItems: 'center' }}>
        <T color={night.sub} style={{ fontSize: 14 }}>{named.name}</T>
        <View style={{ transform: [{ rotate: choosing ? '-90deg' : '90deg' }] }}><Icon name="next" size={14} color={night.sub} /></View>
      </Tap>,
    ];
    title = <Title>{choosing ? copy.whichBudget : plan ? (fits ? copy.itsPlanned(plan.amount) : copy.overPlan(it.amount - plan.amount)) : fits ? copy.fits : why ? later : after.overBy ? copy.overBy(after.overBy, named) : verdict.days > 1 ? copy.daysOf(verdict.days, named) : copy.moreThanToday(share.share)}</Title>;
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
      const treat = cat.icon === 'food' && why === 'felt' ? treatDay(cat.id, spends, t) : undefined;
      const room = treat && makeRoom({ item: it.item, amount: it.amount, categoryId: cat.id, on: treat }, { categories, spends, watches: useJobs.getState().watches }, t);
      const keep = room && (room.verdict === 'fits' || room.verdict === 'room') ? room : undefined;
      below = fits || why === 'planned' || worth ? (
        <>
          <Note>{plan ? (fits && plan.amount > it.amount ? copy.goesBack(plan.amount - it.amount, named) : later) : fits ? copy.leftToday(share.left - it.amount) : worth ? copy.worthIt : copy.yourCall}</Note>
          {pair(<NightButton flex={1} label={copy.skipIt} onPress={() => decide('skip')} />, <NightButton flex={1.4} label={copy.buyIt} kind="light" onPress={() => decide('buy')} />)}
        </>
      ) : why === 'felt' ? (
        <>
          {g.left > 0 ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <GoalPicture picture={goal.picture} />
              <View style={{ flex: 1 }}>
                <T color={night.ink}>{a}<T w="s" color={night.saved}>{b}</T>{z}</T>
                {reason ? <T color={night.sub} numberOfLines={1} style={{ fontSize: 14 }}>{`“${reason}”`}</T> : null}
              </View>
            </View>
          ) : null}
          <View style={{ gap: 8 }}>
            <NightButton label={copy.skip(it.amount)} kind="save" onPress={() => decide('skip')} />
            {pair(
              treat && keep ? <NightButton flex={1.4} label={copy.saveFor(dayName(treat, profile.lang))} onPress={() => saveFor(treat, keep.steps)} /> : <NightButton flex={1.4} label={copy.wait} onPress={() => decide('wait')} />,
              <NightButton flex={1} label={copy.buyIt} onPress={() => decide('buy')} />,
            )}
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
    const plans = planCopy[profile.lang];
    const daysNow = (left: number): StripMode => {
      if (left < 0) return { m: 'none' };
      const used = today.share && !today.plan ? today.spent / today.share : 0;
      return { m: 'days', days: blocks(state.daysToGo, used), gone: used, low: state.tone !== 'ok', slim: true };
    };
    line = [it.item, rupees(it.amount)];
    if (how === 'skip') {
      // What the budget and the goal are without this choice, so both places can say what they would become.
      const sent = also ? (skips.find((x) => x.id === step.id)?.goal ?? 0) : 0;
      const left = state.left + sent;
      const keeps = Math.min(it.amount, Math.max(0, left));
      const before = goalState(goal, skips.filter((x) => x.id !== step.id), t);
      const sooner = goalState(goal, [...skips.filter((x) => x.id !== step.id), { id: '', at: t.toISOString(), item: '', categoryId: cat.id, amount: keeps }], t);
      if (!hasGoal(goal) || !keeps || before.left <= 0) {
        title = <Title>{copy.kept(it.amount, state.left < 0 ? undefined : named)}</Title>;
        strip = daysNow(state.left);
        below = (
          <>
            <Note>{state.left < 0 ? copy.nowOver(named.name, -state.left) : copy.stillToday(today.left)}</Note>
            {pair(<NightButton flex={1} label={copy.undo} onPress={undo} />, exit)}
          </>
        );
      } else {
        if (also) line = [copy.goalHolds(g.saved, goal.target)];
        title = !also ? <Title>{plans.kept.title(keeps)}</Title> : g.left <= 0 ? <Title>{copy.goalDone(goal.name)}</Title> : before.daysLeft !== g.daysLeft ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7 }}>
            <Title>{`${goal.name},`}</Title>
            <Title>{shortDate(g.arrivesOn, profile.lang)}</Title>
          </View>
        ) : <Title>{copy.nearer(keeps, goal.name)}</Title>;
        strip = also ? { m: 'goal', base: before.saved / goal.target, add: (g.saved - before.saved) / goal.target } : daysNow(left);
        below = (
          <>
            <Note>{also ? copy.simulated : copy.where}</Note>
            <Places
              label={copy.where} at={also ? 'goal' : 'budget'}
              onPick={(id) => { if (id === 'goal') andAlso('goal', [{ do: 'save', skipId: step.id, from: cat.id, amount: keeps, goal: goal.name }]); else { notAlso(); feedback('tick'); } }}
              places={[
                { id: 'budget', picture: <CategoryBadge icon={cat.icon} />, name: named.name, colour: night.ink, says: copy.stays(left, named) },
                { id: 'goal', picture: <GoalPicture picture={goal.picture} size={40} />, name: goal.name, colour: night.saved, says: `${copy.sooner(before.daysLeft - sooner.daysLeft, keeps)} ${copy.stays(left - keeps, named)}` },
              ]} />
            {pair(<NightButton flex={1} label={copy.undo} onPress={undo} />, exit)}
          </>
        );
      }
    } else if (how === 'wait') {
      title = <Title>{copy.askAt(clock(t, profile.lang))}</Title>;
      below = <><Note>{copy.onList}</Note>{pair(<NightButton flex={1} label={onLeaveApp ? copy.stay : copy.undo} onPress={onLeaveApp ? leave : undo} />, exit)}</>;
    } else if (how === 'later') {
      const on = step.on ?? t;
      const later = on.getMonth() !== t.getMonth();
      const sentence = (x: Change) => `${stepLine(x, categories, profile.lang).title}${profile.lang === 'hi-IN' ? '।' : '.'}`;
      title = <Title>{copy.dayIs(dayName(on, profile.lang))}</Title>;
      strip = daysNow(state.left);
      below = (
        <>
          <Note>{[sentence(step.steps!.at(-1)!), later ? copy.fromMonth(monthName(on, profile.lang)) : '', ...step.steps!.slice(0, -1).map(sentence)].filter(Boolean).join(' ')}</Note>
          {pair(<NightButton flex={1} label={copy.undo} onPress={undo} />, exit)}
        </>
      );
    } else {
      // Another budget can help with something they planned, or with one that ran over. A whim that fits the month is theirs to feel.
      const room = also || !(step.why === 'planned' || state.left < 0) ? undefined
        : makeRoom({ item: it.item, amount: it.amount, categoryId: cat.id, on: t }, { categories, spends: spends.filter((x) => x.id !== step.id), watches: [] }, t);
      const moves = room?.verdict === 'room' ? room.steps.filter((x) => x.do === 'move') : [];
      const lender = moves.length === 1 ? categories.find((x) => x.id === moves[0].from) : undefined;
      const spare = Math.max(0, state.left);
      const after = state.daysToGo > 1 ? Math.floor(spare / Math.max(1, shares - 1)) : spare;
      title = <Title>{copy.enjoy}</Title>;
      strip = daysNow(state.left);
      below = (
        <>
          <Note>{also ? plans.keeps(after, named) : state.left < 0 ? copy.nowOver(named.name, -state.left) : today.spent <= today.share ? copy.stillToday(today.left) : state.daysToGo === 1 ? copy.leftAfter(spare) : copy.onPlan(after)}</Note>
          {lender ? <NightButton kind="light" label={copy.coverFrom(nameIn(profile.lang, lender))} onPress={() => andAlso(cat.id, moves)} /> : null}
          {pair(<NightButton flex={1} label={copy.undo} onPress={undo} />, <NightButton flex={1.4} label={copy.done} kind={lender ? 'dark' : 'light'} onPress={leave} />)}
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
                <Rise key={`${at}${also ?? ''}`} still={reduced || (step.s === 'done' && !also)}>
                  <View style={{ minHeight: 32, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                    <T color={night.sub} numberOfLines={1} style={{ fontSize: 14, flexShrink: 1 }}>{line[0]}</T>
                    {typeof line[1] === 'string' ? <T color={night.sub} style={{ fontSize: 14 }}>{line[1]}</T> : line[1]}
                  </View>
                  {title ? <View style={{ marginTop: 8 }}>{title}</View> : null}
                </Rise>
              </View>
              <View style={{ height: strip.m === 'none' ? 0 : GAP + stripHeight(strip) }} />
              <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 0, left: 0, right: 0, opacity: strip.m === 'none' ? 0 : 1 }, slide]}>
                <Strip mode={strip} width={inner} levels={live ? ear.levels : undefined} labels={strip.m === 'days' ? labels(strip.days, Number(step.s === 'left')) : undefined} still={reduced} />
              </Animated.View>
              {below ? <Rise key={`${at}-below`} still={reduced} gap={GAP}>{below}</Rise> : null}
              {pin ? <Tap onPress={pin} style={{ minHeight: 44, justifyContent: 'center', alignItems: 'center' }}>
                <T size="small" color={night.sub}>{widgetCopy[profile.lang].pin.title}</T>
              </Tap> : null}
            </Animated.View>
          ) : null}
        </Animated.View>
      </GestureDetector>
    </ScrollView>
  );
}
