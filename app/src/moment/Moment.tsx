import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Platform, ScrollView, TextInput, View, type ScrollViewInstance } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { cardFor } from '../core/cards.ts';
import { clock, dayName, dueDate, monthName, rupees } from '../core/format.ts';
import { stepLine } from '../core/ask.ts';
import { dayKey, dayTotals, goalState, hasGoal, weigh } from '../core/money.ts';
import { comesFirst } from '../core/moneyNow.ts';
import { makeRoom, treatDay, type Step as Change } from '../core/plan.ts';
import { mostOf } from '../core/where.ts';
import { isWorthIt } from '../core/worth.ts';
import { priceOf, rangesFor, skipsIn, sumOf, type Price } from '../core/skips.ts';
import type { Kind } from '../core/merchants.ts';
import { sampleWords } from '../i18n/sample.ts';
import { stopOf } from '../core/langs.ts';
import type { Intent, SkipRange } from '../core/types.ts';
import type { Said } from '../services/types.ts';
import { usePinWidget } from '../guard/usePinWidget.ts';
import { firstWords } from '../i18n/accounts.ts';
import { cardsCopy, cardTitle } from '../i18n/cards.ts';
import { momentCopy, nameIn } from '../i18n/moment.ts';
import { planCopy } from '../i18n/plan.ts';
import { monthOfSkips, skipsCopy } from '../i18n/skips.ts';
import { storyCopy } from '../i18n/story.ts';
import { whereCopy } from '../i18n/where.ts';
import { widgetCopy } from '../i18n/widget.ts';
import { categoryWords } from '../i18n/words.ts';
import { talkCopy } from '../i18n/talk.ts';
import { waitsForYes } from '../state/ai.ts';
import { coach } from '../services/coach.ts';
import { parsePurchase, readAmount } from '../services/parse.ts';
import { useAbout } from '../state/about.ts';
import { useCards } from '../state/cards.ts';
import { useDid } from '../state/did.ts';
import { useJobs } from '../state/jobs.ts';
import { useRepeatChoices } from '../state/repeats.ts';
import { now, useNow, useStore } from '../state/store.ts';
import { Icon } from '../ui/Icon.tsx';
import { Amount, feedback, T, Tap, typed, useKeyboardTop, useReducedMotion } from '../ui/kit.tsx';
import { NightButton, Rise } from '../ui/night.tsx';
import { night, PAD, radius, tall as SIZE } from '../ui/tokens.ts';
import { useListen } from '../voice/useListen.ts';
import { GoalPicture } from './GoalPicture.tsx';
import { paidIn } from './pillData.ts';
import { Places } from './Places.tsx';
import { Strip } from './Strip.tsx';
import { stripHeight, type StripMode } from './strip.ts';

/** Where the card grows from. A real phone's own bubble is narrower than the one on the demo phone. */
const PILL = { w: Platform.OS === 'web' ? 184 : 126, h: 38 };
/** Less than this back isn't worth a line. */
const LEAST_BACK = 10;
/** Between the card's parts. */
const GAP = 16;
const SPRING = { damping: 41, stiffness: 420, mass: 1 };

type Step =
  | { s: 'open' }
  | { s: 'talk' }
  | { s: 'type'; note?: string }
  /** `words` is what they typed or said, when we already have it as text. */
  | { s: 'think'; words?: string }
  | { s: 'price'; intent: Intent }
  /** `why` is their answer to the one question. A purchase that fits comfortably is never asked. */
  | { s: 'weigh'; intent: Intent; why?: 'planned' | 'felt' }
  /** They tapped "Skip it". The skip `id` counts already, and this asks what it would have cost. */
  | { s: 'cost'; id: string; typing?: boolean }
  | { s: 'skipped'; id: string }
  | { s: 'preview'; amount: number }
  /** `id` is the skip, the wish or the payment, or for a later day what was done to make room for it. */
  | { s: 'done'; how: 'skip' | 'wait' | 'buy' | 'later'; id: string; intent: Intent; why?: 'planned' | 'felt'; steps?: Change[]; on?: Date };

const Title = ({ children }: { children: string }) => <T w="s" size="h1" color={night.ink}>{children}</T>;
const Note = ({ children }: { children: string }) => <T size="small" color={night.sub}>{children}</T>;

/** What they have already said: that they want to weigh a purchase, and how they will enter it, or that they skip it. */
export type MomentStart = 'buy' | 'type' | 'skip';
/** As many places as fit without turning the card into a list. */
const PLACES = 2;

/**
 * Opened from the alert, it shows the month and asks nothing before a tap. With `start` it goes through a purchase or a skip.
 * `onLeaveApp` takes them out of the shopping app underneath, and `shop` is that app. Without them, the card was opened from inside SpendIQ.
 */
export function Moment({ categoryId, onClose, onAsk, onLeaveApp, quiet = false, start, shop, demoTotal }: { demoTotal?: number; categoryId: string; shop?: { place?: string; kind?: Kind; /** Display name of the shop. */ name?: string }; onClose: () => void; /** To Chanakya, already listening. */ onAsk: () => void; onLeaveApp?: () => void; quiet?: boolean; start?: MomentStart }) {
  const { categories, spends, skips, goal, profile, demo, told, skip, skipShop, priceSkip, wait, buy, takeBack } = useStore();
  // The sample voice must never put a made-up purchase into someone's real ledger.
  const live = coach.mode === 'live';
  const canTalk = live ? !waitsForYes() : demo;
  const [chosen, setStep] = useState<Step>({ s: 'open' });
  const mine = 'id' in chosen && chosen.s !== 'done' ? skips.find((x) => x.id === chosen.id) : undefined;
  // A payment there can take the skip back while the card is still open.
  const step: Step = (chosen.s === 'cost' || chosen.s === 'skipped') && !mine ? { s: 'open' } : chosen;
  const pin = usePinWidget(step.s === 'done' && step.how === 'skip' && 'offer');
  const [draft, setDraft] = useState('');
  const [words, setWords] = useState(0);
  /** What was changed after the choice: money sent to the goal, or lent by another budget. */
  const [also, setAlso] = useState<string>();
  /** What came from another budget after buying, in words. */
  const [moved, setMoved] = useState<string>();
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
  const typing = step.s === 'type' || step.s === 'price' || (step.s === 'cost' && !!step.typing);
  const room = keyboard.bottom - Math.max(top, 8) - 8;
  const [measured, setMeasured] = useState(0);
  const overflow = measured > room;
  const revealActions = () => {
    if (typing && keyboard.open) scroll.current?.scrollToEnd({ animated: false });
  };
  const stripY = useSharedValue(0);
  const stripShown = useRef(false);
  const t = useNow();
  const picked = useCards((x) => x.picked);
  const book = useAbout((x) => x.book);
  /** Why they are saving, in their own words. Theirs say more here than any of ours. */
  const reason = book.facts.find((f) => f.key === 'goalWhy')?.value;
  const copy = momentCopy[profile.lang];
  const skipSay = skipsCopy[profile.lang];
  const shopName = shop?.name ?? shop?.place;
  const hints = useMemo(() => categories.map(({ id, name }) => ({ id, name })), [categories]);

  const intent = 'intent' in step ? step.intent : undefined;
  const cat = categories.find((x) => x.id === (intent?.categoryId ?? categoryId)) ?? categories[0];
  const named = categoryWords(profile.lang, cat);
  const { month: state, today } = dayTotals(cat, spends, t);
  const verdict = intent && step.s === 'weigh' ? weigh(intent.amount, cat, spends, profile, goal, skips, t, intent.item) : undefined;
  /** The budget has room and the bank doesn't. What they set money aside for was settled when they planned it. */
  const needed = (amount: number) => { const first = comesFirst(amount, { told, spends, choices: useRepeatChoices.getState().choices }, now()); return first && firstWords(first, profile.lang, now()); };
  const g = goalState(goal, skips, t);
  const went = useMemo(() => (step.s === 'open' && !today.plan ? mostOf(cat.id, spends, categories, t).slice(0, PLACES) : []), [step.s, !today.plan, cat.id, spends, categories, t]);

  const ranges = useMemo(() => rangesFor(spends, { shop: shopName, categoryId: cat.id }, t), [spends, shopName, cat.id, t.getTime()]);

  useEffect(() => {
    if (full) grow.value = reduced ? 1 : withSpring(1, SPRING);
  }, [full, grow, reduced]);

  const closed = useRef(false);
  const finish = (to: 'shop' | 'home' | 'ask') => {
    if (closed.current || !alive.current) return;
    closed.current = true;
    (to === 'ask' ? onAsk : to === 'home' && onLeaveApp ? onLeaveApp : onClose)();
  };
  const exitCard = (to: 'shop' | 'home' | 'ask') => {
    'worklet';
    if (reduced) return scheduleOnRN(finish, to);
    offset.value = withTiming(-tall.value - top - 12, { duration: 160, easing: Easing.out(Easing.cubic) }, (finished) => {
      if (finished) scheduleOnRN(finish, to);
    });
  };
  const leave = () => exitCard('shop');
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
      if (!event.canceled && (dy < -tall.value * 0.3 || event.velocityY < -900)) exitCard('shop');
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

  const sample = sampleWords[profile.lang].said.split(' ');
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
    // Its text names a balance, and what is read aloud leaves the phone. The title is enough to hear.
    const first = v.fits && needed(i.amount);
    if (first) return void coach.speak(first.title, profile.lang);
    void coach.speak(copy.spoken({ item: i.item, fits: v.fits, overBy: v.after.overBy, left: v.after.left }, categoryWords(profile.lang, c2)), profile.lang);
  };

  const say = async (said: Said) => {
    if (said.kind === 'text' && !said.text.trim()) return;
    setStep({ s: 'think', words: said.kind === 'text' ? said.text.trim() : undefined });
    const ordered = [...hints].sort((a, b) => Number(b.id === categoryId) - Number(a.id === categoryId));
    // Words can still be read on the phone when there is no connection. A recording can't.
    const words = said.kind === 'text' ? said.text : await coach.hear(said.file, profile.lang).catch((e: { code?: number }) => (e.code === 422 ? '' : undefined));
    const i = words?.trim() ? await coach.understand(words, profile.lang, ordered).catch(() => parsePurchase(words, ordered, categoryId)) : undefined;
    if (!alive.current) return;
    if (i) return understood(i);
    setDraft('');
    setStep({ s: 'type', note: words === undefined ? talkCopy[profile.lang].noLine : copy.missed });
  };
  const ear = useListen((o) => {
    if (!alive.current) return;
    if (typeof o === 'object') return void say({ kind: 'audio', file: o.clip });
    setDraft('');
    setStep({ s: 'type', note: o === 'blocked' ? copy.micOff : copy.missed });
  }, 'quiet');
  const talk = () => {
    setStep({ s: 'talk' });
    if (live) void ear.start();
  };
  const type = () => {
    ear.cancel();
    setDraft('');
    setStep({ s: 'type' });
  };

  const skipIt = () => {
    feedback('confirm');
    setDraft('');
    // A test in someone's own month must never create, overwrite or remove a real Swiggy skip.
    if (demoTotal !== undefined && !demo) return setStep({ s: 'preview', amount: demoTotal });
    const id = skipShop({ item: shopName ?? cat.name, categoryId: cat.id, shop: shopName, amount: demoTotal });
    setStep(demoTotal === undefined ? { s: 'cost', id } : { s: 'skipped', id });
  };
  const costs = (id: string, price: Price) => {
    priceSkip(id, price);
    feedback('confirm');
    setStep({ s: 'skipped', id });
  };

  useEffect(() => {
    if (start === 'skip') skipIt();
    else if (start) (start === 'buy' && canTalk ? talk : type)();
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
  /** This budget for the month: what it has, and what a purchase would take of that. */
  const bar = (left: number, take: number, slim: boolean): StripMode => (left <= 0 ? { m: 'left', left: 1, take: 1, slim } : { m: 'left', left: left / Math.max(1, state.limit), take: take / Math.max(1, state.limit), slim });
  const field = [typed(profile.lang), { minHeight: SIZE.button, borderRadius: radius.inner, backgroundColor: night.button, color: night.ink, paddingHorizontal: PAD }];
  const pair = (a: ReactNode, b: ReactNode) => <View style={{ flexDirection: 'row', gap: 8 }}>{a}{b}</View>;
  const exit = onLeaveApp ? <NightButton flex={1.4} label={copy.leaveApp} kind="light" onPress={() => exitCard('home')} /> : <NightButton flex={1.4} label={copy.done} kind="light" onPress={leave} />;

  /** A way out in words, at the end of the quiet line. */
  const aside = (label: string, onPress: () => void) => <Tap onPress={onPress} hitSlop={{ top: 8, bottom: 8, left: 12, right: 8 }} style={{ minHeight: 32, justifyContent: 'center' }}><T size="small" w="m" color={night.ink}>{label}</T></Tap>;

  // One card in four parts: a quiet line, the answer, the drawing, and what they can do about it.
  let line: [string, ReactNode?] = [''];
  let title: ReactNode;
  let strip: StripMode = { m: 'none' };
  let below: ReactNode;

  if (step.s === 'open') {
    line = [named.name, copy.daysToGo(state.daysToGo)];
    title = (
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' }}>
        {/* The same number in the same colour as the alert they tapped. */}
        <Amount value={today.plan ? today.left : paidIn(state)} size="hero" w="s" color={state.tone === 'ok' || today.plan ? night.saved : state.tone === 'over' ? night.over : night.low} />
        <T color={night.sub}>{today.plan ? copy.setAside : copy.spentMonth}</T>
      </View>
    );
    // The same rule as the alert's bar: within the budget is grey, and the colour is what is left or what is over.
    if (!today.plan) strip = { m: 'left', left: state.left < 0 ? -state.left / state.spent : state.left / Math.max(1, state.limit), take: 0, slim: true, lit: state.tone === 'ok' ? 'saved' : state.tone };
    below = (
      <>
        {today.plan || state.limit <= 0 ? null : <T size="small" color={night.sub}>{state.left < 0 ? copy.overOf(-state.left, state.limit) : copy.leftOf(state.left, state.limit)}</T>}
        {today.plan ? <Note>{copy.counted}</Note> : null}
        {went.length ? (
          <View style={{ gap: 8, paddingVertical: 8 }}>
            {went.map((p) => (
              <View key={p.name} accessible style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
                <T w="m" color={night.ink} numberOfLines={1} style={{ flexShrink: 1 }}>{p.name}</T>
                <T size="small" color={night.sub} style={{ flex: 1 }}>{whereCopy[profile.lang].times(p.kind!, p.count)}</T>
                <Amount value={p.total} w="m" color={night.ink} />
              </View>
            ))}
          </View>
        ) : null}
        {pair(
          <NightButton flex={1.2} label={storyCopy[profile.lang].ask} icon="mic" onPress={() => exitCard('ask')} />,
          demoTotal === 0 ? null : <NightButton flex={1} label={copy.skipIt} kind="light" onPress={skipIt} />,
        )}
      </>
    );
  } else if (step.s === 'cost') {
    const { id } = step;
    const ok = readAmount(draft);
    line = [skipSay.on(shopName), aside(skipSay.leaveOut, () => costs(id, { amount: 0 }))];
    title = <Title>{skipSay.ask}</Title>;
    const cost = (range: SkipRange) => <NightButton key={range.from} flex={1} label={skipSay.range(range)} onPress={() => costs(id, priceOf(range))} />;
    below = step.typing ? (
      <>
        <TextInput autoFocus value={draft} onChangeText={setDraft} keyboardType="decimal-pad" placeholder="₹" placeholderTextColor={night.sub} accessibilityLabel={skipSay.ask} style={field} onSubmitEditing={() => { if (ok > 0) costs(id, { amount: ok }); }} />
        {pair(<NightButton flex={1} label={skipSay.back} onPress={() => setStep({ s: 'cost', id })} />, <NightButton flex={1.4} label={skipSay.save} kind="light" onPress={() => { if (ok > 0) costs(id, { amount: ok }); }} />)}
      </>
    ) : (
      <View style={{ gap: 8 }}>
        {pair(cost(ranges[0]), cost(ranges[1]))}
        {pair(cost(ranges[2]), <NightButton flex={1} label={skipSay.typeIt} onPress={() => setStep({ s: 'cost', id, typing: true })} />)}
      </View>
    );
  } else if (step.s === 'preview') {
    line = [skipSay.on(shopName)];
    title = <Amount value={step.amount} size="hero" w="s" color={night.saved} />;
    below = <NightButton label={copy.done} kind="light" onPress={() => exitCard('home')} />;
  } else if (step.s === 'skipped' && mine) {
    const one = sumOf([mine]);
    const month = sumOf(skipsIn(skips, t));
    const told = monthOfSkips(profile.lang, month, monthName(t, profile.lang));
    line = [skipSay.on(mine.shop), aside(copy.undo, () => { takeBack('skip', mine.id); feedback('tick'); setStep({ s: 'open' }); })];
    title = one.amount ? (
      <View style={{ gap: 8 }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' }}>
          <Amount value={one.amount} size="hero" w="s" color={night.saved} />
          <T color={night.sub}>{skipSay.beside[one.how]}</T>
        </View>
        <Note>{told}</Note>
      </View>
    ) : <Title>{told}</Title>;
    below = onLeaveApp ? <NightButton label={shopName ? skipSay.leave(shopName) : copy.leaveApp} kind="light" onPress={() => exitCard('home')} /> : <NightButton label={copy.done} kind="light" onPress={leave} />;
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
        <TextInput autoFocus={!step.note} value={draft} onChangeText={setDraft} onSubmitEditing={() => void say({ kind: 'text', text: draft })} placeholder={copy.typeHint} placeholderTextColor={night.sub} accessibilityLabel={copy.ask} style={field} returnKeyType="done" />
        {pair(
          live && canTalk && !draft ? <NightButton flex={1} label={copy.speakAgain} icon="mic" onPress={talk} /> : <NightButton flex={1} label={copy.cancel} onPress={leave} />,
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
        <TextInput autoFocus value={draft} onChangeText={setDraft} keyboardType="decimal-pad" placeholder="₹" placeholderTextColor={night.sub} accessibilityLabel={copy.howMuch} style={field} onSubmitEditing={go} />
        {pair(<NightButton flex={1} label={copy.cancel} onPress={leave} />, <NightButton flex={1.4} label={copy.done} kind="light" onPress={go} />)}
      </>
    );
  } else if (step.s === 'weigh' && verdict) {
    const { after, fits, plan } = verdict;
    const { intent: it } = step;
    const why = plan ? 'planned' : step.why;
    const had = after.left + it.amount;
    const first = !plan && (fits || why === 'planned') ? needed(it.amount) : undefined;
    const leaves = after.overBy ? copy.overBy(after.overBy, named) : why === 'felt' ? copy.notWas(after.left, had, named) : copy.leaves(after.left, named);
    line = [
      `${it.item}, ${rupees(it.amount)}`,
      <Tap key="budget" accessibilityLabel={`${named.budget}. ${copy.whichBudget}`} onPress={() => setChoosing((x) => !x)} hitSlop={{ top: 8, bottom: 8, left: 12, right: 8 }} style={{ minHeight: 32, flexDirection: 'row', gap: 2, alignItems: 'center' }}>
        <T size="small" color={night.sub}>{named.name}</T>
        <View style={{ transform: [{ rotate: choosing ? '-90deg' : '90deg' }] }}><Icon name="next" size={14} color={night.sub} /></View>
      </Tap>,
    ];
    title = <Title>{choosing ? copy.whichBudget : plan ? (fits ? copy.itsPlanned(plan.amount) : copy.overPlan(it.amount - plan.amount)) : first ? first.title : fits ? copy.fits : leaves}</Title>;
    if (choosing) {
      below = (
        <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {categories.map((k) => {
            const on = k.id === cat.id;
            return (
              <Tap key={k.id} accessibilityRole="radio" aria-checked={on} onPress={() => { if (!on) feedback('tick'); coach.hush(); setChoosing(false); setStep({ s: 'weigh', intent: { ...it, categoryId: k.id, confident: true } }); }} style={{ minHeight: 44, paddingHorizontal: 16, borderRadius: radius.full, backgroundColor: on ? night.ink : night.button, justifyContent: 'center' }}>
                <T w="m" color={on ? night.onInk : night.ink}>{categoryWords(profile.lang, k).name}</T>
              </Tap>
            );
          })}
        </View>
      );
    } else {
      strip = bar(had, it.amount, !!why);
      const [a, b, z] = copy.closer(goal.name, { days: verdict.daysCloser, done: verdict.completesGoal, amount: it.amount });
      const answer = (x: 'planned' | 'felt') => { feedback('tick'); coach.hush(); setStep({ ...step, why: x }); };
      const worth = !fits && !why && isWorthIt(book, it.item, t);
      const treat = cat.icon === 'food' && why === 'felt' ? treatDay(cat.id, spends, t) : undefined;
      const room = treat && makeRoom({ item: it.item, amount: it.amount, categoryId: cat.id, on: treat }, { categories, spends, watches: useJobs.getState().watches, told, choices: useRepeatChoices.getState().choices }, t);
      const keep = room && (room.verdict === 'fits' || room.verdict === 'room') ? room : undefined;
      below = fits || why === 'planned' || worth ? (
        <>
          <Note>{plan ? (fits && plan.amount > it.amount ? copy.goesBack(plan.amount - it.amount, named) : after.overBy ? leaves : copy.leftAfter(after.left, named)) : first ? first.text : fits ? copy.leftAfter(after.left, named) : worth ? copy.worthIt : copy.yourCall}</Note>
          {pair(<NightButton flex={1} label={copy.skipIt} onPress={() => decide('skip')} />, <NightButton flex={1.4} label={copy.buyIt} kind="light" onPress={() => decide('buy')} />)}
        </>
      ) : why === 'felt' ? (
        <>
          {g.left > 0 ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <GoalPicture picture={goal.picture} />
              <View style={{ flex: 1 }}>
                <T color={night.ink}>{a}<T w="s" color={night.saved}>{b}</T>{z}</T>
                {reason ? <T size="small" color={night.sub} numberOfLines={1}>{`“${reason}”`}</T> : null}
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
    const has = state.left < 0 ? copy.nowOver(-state.left, named) : copy.leftNow(state.left, named);
    line = [it.item, rupees(it.amount)];
    if (how === 'skip') {
      // What the budget and the goal are without this choice, so both places can say what they would become.
      const sent = also ? (skips.find((x) => x.id === step.id)?.goal ?? 0) : 0;
      const left = state.left + sent;
      const keeps = Math.min(it.amount, Math.max(0, left));
      const before = goalState(goal, skips.filter((x) => x.id !== step.id), t);
      const sooner = goalState(goal, [...skips.filter((x) => x.id !== step.id), { id: '', at: t.toISOString(), item: '', categoryId: cat.id, amount: keeps }], t);
      if (!hasGoal(goal) || !keeps || before.left <= 0) {
        title = <Title>{copy.kept(it.amount, state.left <= 0 ? undefined : named)}</Title>;
        strip = bar(state.left, 0, true);
        below = (
          <>
            <Note>{has}</Note>
            {pair(<NightButton flex={1} label={copy.undo} onPress={undo} />, exit)}
          </>
        );
      } else {
        if (also) line = [copy.goalHolds(g.saved, goal.target)];
        title = !also ? <Title>{plans.kept.title(rupees(keeps))}</Title> : g.left <= 0 ? <Title>{copy.goalDone(goal.name)}</Title> : before.daysLeft !== g.daysLeft ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            <Title>{`${goal.name},`}</Title>
            <Title>{dueDate(g.arrivesOn, t, profile.lang)}</Title>
          </View>
        ) : <Title>{copy.nearer(keeps, goal.name)}</Title>;
        strip = also ? { m: 'goal', base: before.saved / goal.target, add: (g.saved - before.saved) / goal.target } : bar(left, 0, true);
        below = (
          <>
            <Note>{also ? copy.simulated : copy.where}</Note>
            <Places
              label={copy.where} at={also ? 'goal' : 'budget'}
              onPick={(id) => { if (id === 'goal') andAlso('goal', [{ do: 'save', skipId: step.id, from: cat.id, amount: keeps, goal: goal.name }]); else { notAlso(); feedback('tick'); } }}
              places={[
                { id: 'budget', picture: <View style={{ width: 44, height: 44, borderRadius: radius.full, backgroundColor: night.ring, alignItems: 'center', justifyContent: 'center' }}><Icon name={cat.icon} size={21} color={night.ink} /></View>, name: named.name, colour: night.ink, says: copy.stays(left, named) },
                { id: 'goal', picture: <GoalPicture picture={goal.picture} size={44} />, name: goal.name, colour: night.saved, says: `${copy.sooner(before.daysLeft - sooner.daysLeft, keeps)} ${copy.stays(left - keeps, named)}` },
              ]} />
            {pair(<NightButton flex={1} label={copy.undo} onPress={undo} />, exit)}
          </>
        );
      }
    } else if (how === 'wait') {
      title = <Title>{copy.askAt(clock(t, profile.lang))}</Title>;
      strip = bar(state.left, 0, true);
      below = <><Note>{`${copy.onList} ${has}`}</Note>{pair(<NightButton flex={1} label={onLeaveApp ? copy.stay : copy.undo} onPress={onLeaveApp ? leave : undo} />, exit)}</>;
    } else if (how === 'later') {
      const on = step.on ?? t;
      const later = on.getMonth() !== t.getMonth();
      const sentence = (x: Change) => `${stepLine(x, categories, profile.lang).title}${stopOf(profile.lang)}`;
      title = <Title>{copy.dayIs(dayName(on, profile.lang))}</Title>;
      strip = bar(state.left, 0, true);
      below = (
        <>
          <Note>{[sentence(step.steps!.at(-1)!), later ? copy.fromMonth(monthName(on, profile.lang)) : '', ...step.steps!.slice(0, -1).map(sentence), has].filter(Boolean).join(' ')}</Note>
          {pair(<NightButton flex={1} label={copy.undo} onPress={undo} />, exit)}
        </>
      );
    } else {
      // Another budget can help with something they planned, or with one that ran over. A whim that fits the month is theirs to feel.
      const room = also || !(step.why === 'planned' || state.left < 0) ? undefined
        : makeRoom({ item: it.item, amount: it.amount, categoryId: cat.id, on: t }, { categories, spends: spends.filter((x) => x.id !== step.id), watches: [] }, t);
      const moves = room?.verdict === 'room' ? room.steps.filter((x) => x.do === 'move') : [];
      const lender = moves.length === 1 ? categories.find((x) => x.id === moves[0].from) : undefined;
      // Only now, when it is decided. The bank is asked as it was before this purchase.
      const card = shop && cardFor({ told, spends: spends.filter((x) => x.id !== step.id), choices: useRepeatChoices.getState().choices, cards: picked }, t, { ...shop, amount: it.amount });
      title = <Title>{also && moved ? moved : copy.added}</Title>;
      strip = bar(state.left, 0, true);
      below = (
        <>
          <View style={{ gap: 4 }}>
            <Note>{has}</Note>
            {card && card.back! >= LEAST_BACK ? <Note>{cardsCopy[profile.lang].pay(cardTitle(card.name, card.digits), card.back!)}</Note> : null}
          </View>
          {lender ? <NightButton kind="light" label={copy.coverFrom(moves[0].amount, nameIn(profile.lang, lender))} onPress={() => { setMoved(stepLine(moves[0], categories, profile.lang).title); andAlso(cat.id, moves); }} /> : null}
          {pair(<NightButton flex={1} label={copy.undo} onPress={undo} />, <NightButton flex={1.4} label={copy.done} kind={lender ? 'dark' : 'light'} onPress={leave} />)}
        </>
      );
    }
  }
  const at = `${step.s}${'why' in step ? step.why : ''}${'typing' in step}${choosing}`;
  const inner = full - PAD * 2;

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
        <Animated.View accessibilityViewIsModal style={[{ backgroundColor: night.bg, overflow: 'hidden', borderWidth: 1, borderColor: night.rim }, shell]}>
          {full ? (
            <Animated.View
              onLayout={(e) => {
                const h = e.nativeEvent.layout.height + 4 + PAD;
                setMeasured(h);
                tall.value = reduced || typing ? h : withSpring(h, SPRING);
              }}
              style={[{ position: 'absolute', top: 4, left: PAD, width: inner }, ink]}>
              {/* The drawing floats over the room kept for it, so it slides to its next place instead of jumping there. */}
              <View
                onLayout={(e) => {
                  const y = e.nativeEvent.layout.height + GAP;
                  stripY.value = reduced || !stripShown.current ? y : withSpring(y, SPRING);
                  stripShown.current = strip.m !== 'none';
                }}>
                <Rise key={`${at}${also ?? ''}`} still={reduced || (step.s === 'done' && !also)}>
                  <View style={{ minHeight: 32, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                    <T size="small" color={night.sub} numberOfLines={1} style={{ flexShrink: 1 }}>{line[0]}</T>
                    {typeof line[1] === 'string' ? <T size="small" color={night.sub}>{line[1]}</T> : line[1]}
                  </View>
                  {title ? <View style={{ marginTop: 8 }}>{title}</View> : null}
                </Rise>
              </View>
              <View style={{ height: strip.m === 'none' ? 0 : GAP + stripHeight(strip) }} />
              <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 0, left: 0, right: 0, opacity: strip.m === 'none' ? 0 : 1 }, slide]}>
                <Strip mode={strip} width={inner} levels={live ? ear.levels : undefined} still={reduced} />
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
