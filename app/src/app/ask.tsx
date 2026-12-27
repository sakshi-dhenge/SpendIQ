import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BackHandler, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import Animated, { cancelAnimation, Easing, interpolate, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming, type SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { ideasFor } from '../brain/now.ts';
import { answer, paidRow, type AskAnswer, type AskRoute } from '../core/ask.ts';
import { basketQuestion } from '../core/jobs.ts';
import { noteIn, type Note } from '../core/notes.ts';
import { replyLang } from '../core/replyLang.ts';
import { Bloom } from '../features/Bloom.tsx';
import { Big, Coach, Small, type CoachView } from '../features/Coach.tsx';
import { NoteAnswer } from '../features/Note.tsx';
import { PlanAnswer } from '../features/PlanAnswer.tsx';
import { ShopAnswer } from '../features/ShopAnswer.tsx';
import { Sky } from '../features/Sky.tsx';
import { useSky } from '../features/sky.ts';
import { coachCopy } from '../i18n/coach.ts';
import { homeCopy } from '../i18n/home.ts';
import { momentCopy } from '../i18n/moment.ts';
import { planCopy } from '../i18n/plan.ts';
import { shareCopy } from '../i18n/shared.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { whereCopy } from '../i18n/where.ts';
import type { StripMode } from '../moment/strip.ts';
import type { Asked, Said } from '../services/types.ts';
import { useListen } from '../voice/useListen.ts';
import { coach } from '../services/coach.ts';
import { routesOffline, settle } from '../services/route.ts';
import { useDid } from '../state/did.ts';
import { useJobs } from '../state/jobs.ts';
import { useNotes } from '../state/notes.ts';
import { useRepeatChoices } from '../state/repeats.ts';
import { now, undoable, useNow, useStore } from '../state/store.ts';
import { Icon, type IconName } from '../ui/Icon.tsx';
import { feedback, noOutline, T, Tap, useKeyboardTop, useReducedMotion } from '../ui/kit.tsx';
import { NightButton } from '../ui/night.tsx';
import { air, c, deva, font } from '../ui/tokens.ts';
import { ToneContext, useTone } from '../ui/tone.ts';

/** The microphone here, over the one in the bar it was opened from. */
const MIC = 64;
/** From the bottom of the bar to the middle of its microphone. */
const MIDDLE = 27;

/** One answer: the amount or the sentence first, then what it means. */
function Headline({ a, small }: { a: AskAnswer; small?: boolean }) {
  const tone = useTone();
  const big = a.after ? (small ? 36 : 64) : small ? 22 : 30;
  return (
    <View style={{ gap: 2 }}>
      <T w="s" color={a.tone === 'low' ? tone.low : tone.ink} style={{ fontSize: big, lineHeight: Math.round(big * (a.after ? 1.1 : 1.22)), letterSpacing: -big * (a.after ? 0.045 : 0.032) }}>{a.headline}</T>
      {a.after ? <T w="m" color={tone.ink} style={{ fontSize: 17, lineHeight: 23 }}>{a.after}</T> : null}
    </View>
  );
}
function Details({ a }: { a: AskAnswer }) {
  const tone = useTone();
  if (!a.text && !a.lines?.length) return null;
  return (
    <View style={{ gap: 8 }}>
      {a.lines?.map((x) => <T key={x} w="m" color={tone.ink} style={{ fontSize: 17, lineHeight: 25 }}>{x}</T>)}
      {a.text ? <T color={tone.ink} style={{ fontSize: 17, lineHeight: 25 }}>{a.text}</T> : null}
    </View>
  );
}

/** What is left, or how far the goal has come, in the same ticks that carried the voice. */
const drawn = (a: AskAnswer): StripMode => (a.fraction <= 0 || a.plan ? { m: 'none' } : a.tone === 'saved' ? { m: 'goal', base: Math.min(1, a.fraction), add: 0 } : { m: 'left', left: Math.min(1, a.fraction), take: 0, slim: false });

/** A soft ring that swells with the voice. */
function Halo({ on, levels, colour }: { on: boolean; levels?: SharedValue<number[]>; colour: string }) {
  const beat = useSharedValue(0);
  useEffect(() => {
    if (!on || levels) return;
    beat.value = withRepeat(withSequence(withTiming(0.7, { duration: 420 }), withTiming(0.15, { duration: 520 })), -1);
    return () => { cancelAnimation(beat); beat.value = 0; };
  }, [on, levels, beat]);
  const ring = useAnimatedStyle(() => {
    const now = levels ? levels.value.slice(-3).reduce((n, x) => Math.max(n, x), 0) : beat.value;
    return { opacity: withTiming(on ? 1 : 0, { duration: 180 }), transform: [{ scale: withTiming(on ? 1.12 + 0.42 * now : 1, { duration: 130 }) }] };
  }, [on, levels]);
  return <Animated.View pointerEvents="none" style={[{ position: 'absolute', width: MIC, height: MIC, borderRadius: MIC / 2, backgroundColor: colour }, ring]} />;
}

/** The coach has the page to itself. The sky opens out of the microphone, and its button stays where the finger was. */
export default function Ask() {
  const ledger = useStore();
  const choices = useRepeatChoices((x) => x.choices);
  const watches = useJobs((x) => x.watches);
  const log = useDid((x) => x.log);
  const s = useMemo(() => ({ ...ledger, choices, watches, log }), [ledger, choices, watches, log]);
  const { lang, copy } = useCopy();
  const t = useNow();
  const { q, share } = useLocalSearchParams<{ q?: string; share?: string }>();
  const inset = useSafeAreaInsets();
  const [page, setPage] = useState<{ width: number; height: number }>();
  const reduced = useReducedMotion();
  const keyboard = useKeyboardTop();
  const sky = useSky();
  const notes = useNotes((x) => x.notes);
  // What nobody would guess comes first, until they have done it once.
  const ideas = useMemo(() => [
    ...(s.spends.some((x) => x.source === 'plan') ? [] : [homeCopy[lang].hintSay]),
    ...(notes.length ? [] : [homeCopy[lang].noteSay]),
    basketQuestion(useJobs.getState(), lang, t), ...ideasFor(s, t),
  ], [s, notes, t.getTime(), lang]);
  const [asked, setAsked] = useState('');
  const [a, setA] = useState<AskAnswer>();
  /** What else they asked in the same breath. */
  const [also, setAlso] = useState<AskAnswer[]>([]);
  /** The last thing asked, so that "and tomorrow?" makes sense. */
  const last = useRef<AskRoute>(undefined);
  /** What was just done because they asked outright. */
  const [done, setDone] = useState<{ undo: () => void }>();
  /** A question for the shops, numbered so that asking the same thing again starts afresh. */
  const [shop, setShop] = useState<number>();
  /** They asked for prices along with something else, so that waits for one tap. */
  const [shopsToo, setShopsToo] = useState(false);
  /** What they just asked us to tell them later. */
  const [left, setLeft] = useState<Note>();
  /** The language of the last question, which its answer keeps. */
  const [reply, setReply] = useState(lang);
  const [draft, setDraft] = useState('');
  /** The field is open instead of the microphone. */
  const [typing, setTyping] = useState(false);
  const [listening, setListening] = useState(false);
  const [thinking, setThinking] = useState(false);
  const [note, setNote] = useState('');
  const live = coach.mode === 'live';
  const turn = useRef(0);
  const ear = useListen((o) => {
    if (typeof o === 'object') return void ask({ kind: 'audio', file: o.clip });
    setListening(false);
    setNote(o === 'blocked' ? momentCopy[lang].micOff : copy.ask.missed);
  });
  const open = useSharedValue(0);

  useEffect(() => {
    if (page) open.value = withTiming(1, { duration: reduced ? 0 : 560, easing: Easing.bezier(0.3, 0, 0.1, 1) });
  }, [!page, open, reduced]);
  const leave = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const closing = useRef(false);
  const close = () => {
    if (closing.current) return;
    closing.current = true;
    turn.current++;
    coach.hush();
    if (reduced) return leave();
    open.value = withTiming(0, { duration: 340, easing: Easing.bezier(0.4, 0, 0.6, 1) }, (done) => { if (done) scheduleOnRN(leave); });
  };
  const shut = useRef(close);
  shut.current = close;
  // Only while it is on show: a page opened from an answer has its own way back.
  useFocusEffect(useCallback(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { shut.current(); return true; });
    return () => sub.remove();
  }, []));

  /** `fromShare` when another app handed us a product, which only ever goes to the shops. */
  const ask = async (said: Said, fromShare = false) => {
    if (said.kind === 'text' && !said.text.trim()) return;
    const mine = ++turn.current;
    useDid.getState().say('ask');
    ear.cancel();
    coach.hush();
    setListening(false);
    setNote('');
    setThinking(true);
    setAsked(said.kind === 'text' ? said.text : '');
    setA(undefined);
    setAlso([]);
    setLeft(undefined);
    setShopsToo(false);
    setDone(undefined);
    setShop(undefined);
    setDraft('');
    setTyping(false);
    if (fromShare) {
      setThinking(false);
      last.current = undefined;
      if (q) setShop(mine);
      return;
    }
    // Typed words can still be understood on the phone when there is no connection.
    const r = await coach.route(said, s.profile.lang, s.categories).catch((): Asked | undefined => {
      if (said.kind !== 'text') return undefined;
      const [route, ...more] = routesOffline(said.text, s.categories);
      return { heard: said.text, route, more };
    });
    if (mine !== turn.current) return;
    setThinking(false);
    if (!r) return setNote(copy.ask.missed);
    setAsked(r.heard);
    const speaks = replyLang(r.heard, lang);
    setReply(speaks);
    const found = noteIn(r.heard, now(), s.categories);
    if (found) setLeft(useNotes.getState().leave(found.note, said.kind === 'audio' ? { uri: said.file.uri, levels: ear.levels.value } : undefined));
    // What is left of the sentence is read on the phone: the server answered for all of it.
    const heard = found ? found.rest : r.heard;
    const [route, ...more] = (found ? routesOffline(heard, s.categories) : [r.route, ...(r.more ?? [])]).map((x) => settle(x, heard, found ? undefined : last.current, now(), s.categories))
      // Two parts can turn out to ask one thing: "Uber and DMart". And adding a spend already says what its budget has left.
      .filter((x, i, all) => (x.kind === 'category_left' ? !all.some((y) => y.kind === 'log' && y.categoryId === x.categoryId) : true) && (x.kind === 'log' || all.findIndex((y) => JSON.stringify(y) === JSON.stringify(x)) === i));
    if (found && route.kind === 'unknown') return;
    last.current = route;
    if (route.kind === 'shop') return setShop(mine);
    // What they paid goes in first, so that every answer already counts it.
    const undos = [route, ...more].flatMap((x, i): (() => void)[] => {
      if (x.kind !== 'log') return [];
      const row = paidRow(x, `said-${Date.now().toString(36)}-${i}`, said.kind === 'audio' ? 'voice' : 'manual', s.categories, now(), speaks);
      return [undoable(() => useStore.getState().importSpends([row]))];
    });
    const here = { ...s, spends: useStore.getState().spends };
    const say = (x: AskRoute) => (x.kind === 'shop' ? [] : [answer(x, here, now(), speaks)]);
    const [next] = say(route);
    const rest = more.flatMap(say);
    setShopsToo(more.some((x) => x.kind === 'shop'));
    setA(next);
    setAlso(rest);
    const { doIt, undo, hush } = useDid.getState();
    // Every part that says it was done has to be done, not only the first.
    for (const { does, hush: about } of [next, ...rest]) {
      if (does) { const id = doIt(does.about, does.steps); undos.push(() => undo(id)); }
      if (about) { hush(about); undos.push(() => hush(about, false)); }
    }
    if (undos.length) setDone({ undo: () => undos.reverse().forEach((u) => u()) });
    const aloud = (x: AskAnswer) => [x.after ? `${x.headline} ${x.after}.` : x.headline, x.text, ...(x.lines ?? [])].filter(Boolean).join(' ');
    void coach.speak([next, ...rest].map(aloud).join(' '), speaks);
  };
  const listen = () => {
    setNote('');
    setThinking(false);
    if (live) {
      if (listening) return ear.finish();
      turn.current++;
      coach.hush();
      setA(undefined);
      setLeft(undefined);
      setShop(undefined);
      setAsked('');
      setListening(true);
      return void ear.start();
    }
    const mine = ++turn.current;
    const idea = ideas.find((x) => x !== asked) ?? ideas[0];
    coach.hush();
    setA(undefined);
    setShop(undefined);
    setAsked(idea);
    setListening(true);
    setTimeout(() => mine === turn.current && void ask({ kind: 'text', text: idea }), 1500);
  };
  useEffect(() => {
    if (share) void ask({ kind: 'text', text: q || shareCopy[lang].ask }, true);
    else if (q) void ask({ kind: 'text', text: q });
    // The person got here by tapping a microphone, so start listening.
    else if (live) listen();
    return () => {
      turn.current++;
      coach.hush();
    };
  }, [q, share]);

  const content = useAnimatedStyle(() => ({ opacity: interpolate(open.value, [0.78, 1], [0, 1], 'clamp') }));
  const button = useAnimatedStyle(() => ({ transform: [{ scale: interpolate(open.value, [0, 1], [54 / MIC, 1]) }] }));
  // A phone can take a moment to open the microphone, and words said before that would be lost.
  const hearing = listening && (!live || ear.on);
  const { ink, sub } = air;
  const examples = (
    <View>
      {ideas.filter((x) => x !== asked).slice(0, shop ? 1 : 3).map((x, i) => (
        <Tap key={x} onPress={() => void ask({ kind: 'text', text: x })} style={{ minHeight: 54, borderTopWidth: i ? StyleSheet.hairlineWidth : 0, borderColor: c.edge, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <T w="m" color={ink} style={{ flex: 1, letterSpacing: -0.15 }}>{x}</T>
          <Icon name="next" size={16} color={c.faint} />
        </Tap>
      ))}
    </View>
  );
  const takeBack = () => {
    done?.undo();
    setDone(undefined);
    const back: AskAnswer = { headline: planCopy[reply].undone, after: '', fraction: 0, tone: 'plain', text: '' };
    // A plan is still waiting for its answer.
    if (a?.plan) return setAlso([back]);
    setA(back);
    setAlso([]);
  };
  const kept = left ? (
    <View style={{ gap: a ? 10 : 20 }}>
      <NoteAnswer key={left.id} note={left} still={reduced} small={!!a} />
      <View style={{ flexDirection: 'row' }}><NightButton label={planCopy[lang].undo} onPress={() => { useNotes.getState().remove(left.id); setLeft(undefined); if (!a) setA({ headline: planCopy[lang].undone, after: '', fraction: 0, tone: 'plain', text: '' }); }} /></View>
    </View>
  ) : null;
  const pages = [...new Set([a, ...also].flatMap((x) => x?.open ?? []))];
  const others = (
    <>
      {also.map((x, i) => <View key={i} style={{ borderTopWidth: StyleSheet.hairlineWidth, borderColor: c.edge, paddingTop: 20, gap: 12 }}><Headline a={x} small /><Details a={x} /></View>)}
      {done || pages.length || shopsToo ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, paddingTop: 4 }}>
          {done ? <NightButton label={planCopy[reply].undo} onPress={takeBack} /> : null}
          {pages.map((to) => <NightButton key={to} label={to === '/where' ? whereCopy[reply].all : coachCopy[reply].cards.debit.action} onPress={() => { coach.hush(); router.push(to); }} />)}
          {shopsToo ? <NightButton label={homeCopy[reply].thenShops} onPress={() => { setShopsToo(false); setShop(++turn.current); }} /> : null}
        </View>
      ) : null}
    </>
  );
  const words: CoachView & { at: string } = listening
    ? { at: `hear-${asked}-${hearing}`, title: <Big>{asked || (hearing ? copy.ask.listening : momentCopy[lang].thinking)}</Big>, strip: { m: 'voice' }, levels: live ? ear.levels : undefined }
    : thinking
      ? { at: 'think', title: <Big>{asked || copy.ask.checking}</Big>, strip: { m: 'think' } }
      : a && !a.plan
        ? { at: `answer-${turn.current}`, line: asked ? [asked] : undefined, title: <Headline a={a} />, strip: drawn(a), below: <>{kept}<Details a={a} />{others}</> }
        : left
          ? { at: 'kept', line: asked ? [asked] : undefined, title: kept }
          : { at: `rest-${note}`, title: <Big>{note || copy.ask.title}</Big>, below: note || live ? undefined : <Small>{copy.ask.footSample}</Small> };
  const pad = Math.max(inset.bottom, 14);
  const composer = typing ? (
    <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center', minHeight: MIC }}>
      <TextInput autoFocus value={draft} onChangeText={setDraft} onSubmitEditing={() => (draft.trim() ? void ask({ kind: 'text', text: draft }) : setTyping(false))} placeholder={copy.ask.typeLabel} placeholderTextColor={c.faint} accessibilityLabel={copy.ask.typeLabel} returnKeyType="send" style={[{ flex: 1, minWidth: 0, height: 56, borderRadius: 28, borderWidth: 1, borderColor: c.edge, backgroundColor: c.page, paddingHorizontal: 20, fontFamily: lang === 'en-IN' ? font.m : deva.m, fontSize: 16, color: ink }, noOutline]} />
      <Tap accessibilityLabel={draft.trim() ? copy.ask.typeLabel : copy.close} onPress={() => (draft.trim() ? void ask({ kind: 'text', text: draft }) : setTyping(false))} style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: draft.trim() ? ink : c.card, alignItems: 'center', justifyContent: 'center' }}><Icon name={draft.trim() ? 'send' : 'mic'} size={23} color={draft.trim() ? '#fff' : ink} /></Tap>
    </View>
  ) : (
    <View style={{ height: MIC, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      <Animated.View style={[{ flex: 1, alignItems: 'flex-start' }, content]}><Side icon="keyboard" label={copy.ask.type} onPress={() => { turn.current++; ear.cancel(); setListening(false); coach.hush(); setTyping(true); }} /></Animated.View>
      <Animated.View style={button}>
        <Halo on={hearing && !reduced} levels={live ? ear.levels : undefined} colour="rgba(20,22,28,0.12)" />
        <Tap accessibilityLabel={!live ? copy.ask.sampleLabel : listening ? copy.ask.done : copy.askByVoice} onPress={() => { feedback('tick'); listen(); }} style={{ width: MIC, height: MIC, borderRadius: MIC / 2, backgroundColor: ink, alignItems: 'center', justifyContent: 'center' }}><Icon name={live && hearing ? 'check' : 'mic'} size={26} color="#fff" /></Tap>
      </Animated.View>
      <Animated.View style={[{ flex: 1, alignItems: 'flex-end' }, content]}><Side icon="close" label={copy.close} onPress={close} /></Animated.View>
    </View>
  );
  const askedAbove = a?.plan && asked ? <T w="m" color={ink} numberOfLines={2} style={{ fontSize: 15, lineHeight: 20, paddingBottom: 12 }}>{asked}</T> : null;
  return (
    <ToneContext value={air}>
      <View style={{ flex: 1, overflow: 'hidden' }} onLayout={(e) => { const { width, height } = e.nativeEvent.layout; setPage((was) => was ?? { width, height }); }}>
        {page ? <Bloom open={open} x={page.width / 2} y={page.height - pad - MIDDLE} width={page.width} height={page.height}><Sky part={sky.part} /></Bloom> : null}
        <View style={{ flex: 1, maxHeight: keyboard.open ? keyboard.bottom : undefined, paddingTop: Math.max(inset.top, 12) + 24, paddingBottom: keyboard.open ? 10 : pad + MIDDLE - MIC / 2, paddingHorizontal: 24 }}>
          <Animated.View style={[{ flex: 1 }, content]}>
            {shop ? <ShopAnswer key={shop} shared={!!share && q === asked} heard={asked} still={reduced} onClose={close} onList={() => router.replace('/helper')}>{examples}</ShopAnswer> : a?.plan ? (
              <>
                {askedAbove}
                {kept}
                <PlanAnswer key={turn.current} lang={reply} a={a} plan={a.plan} still={reduced}>{others}</PlanAnswer>
              </>
            ) : (
              <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} style={{ marginTop: -8 }} contentContainerStyle={{ flexGrow: 1, paddingTop: 8, paddingBottom: 12 }}>
                <Coach {...words} still={reduced} />
              </ScrollView>
            )}
            {shop || a || left || listening || thinking || keyboard.open ? null : examples}
          </Animated.View>
          <View style={{ height: 14 }} />
          {composer}
        </View>
      </View>
    </ToneContext>
  );
}

const Side = ({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) => (
  <Tap accessibilityLabel={label} onPress={onPress} style={{ width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' }}><Icon name={icon} size={24} color={air.sub} /></Tap>
);
