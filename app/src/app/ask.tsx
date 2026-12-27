import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, TextInput, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, FadeIn, FadeInDown, runOnJS, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ideasFor } from '../brain/now.ts';
import { answer, paidRow, type AskAnswer, type AskRoute } from '../core/ask.ts';
import { basketQuestion } from '../core/jobs.ts';
import { noteIn, type Note } from '../core/notes.ts';
import { replyLang } from '../core/replyLang.ts';
import { NoteAnswer } from '../features/Note.tsx';
import { PlanAnswer } from '../features/PlanAnswer.tsx';
import { ShopAnswer } from '../features/ShopAnswer.tsx';
import { coachCopy } from '../i18n/coach.ts';
import { homeCopy } from '../i18n/home.ts';
import { momentCopy } from '../i18n/moment.ts';
import { planCopy } from '../i18n/plan.ts';
import { shareCopy } from '../i18n/shared.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { whereCopy } from '../i18n/where.ts';
import { VoiceBars } from '../moment/VoiceBars.tsx';
import type { Asked, Said } from '../services/types.ts';
import { useListen } from '../voice/useListen.ts';
import { coach } from '../services/coach.ts';
import { routesOffline, settle } from '../services/route.ts';
import { useDid } from '../state/did.ts';
import { useJobs } from '../state/jobs.ts';
import { useNotes } from '../state/notes.ts';
import { useRepeatChoices } from '../state/repeats.ts';
import { now, undoable, useNow, useStore } from '../state/store.ts';
import { Icon } from '../ui/Icon.tsx';
import { noOutline, T, Tap, useReducedMotion } from '../ui/kit.tsx';
import { NightButton } from '../ui/night.tsx';
import { deva, font, night, radius } from '../ui/tokens.ts';

const MIC = 52;

function Fill({ fraction, color, reduced }: { fraction: number; color: string; reduced: boolean }) {
  const w = useSharedValue(reduced ? 1 : 0);
  useEffect(() => {
    if (!reduced) w.value = withDelay(140, withTiming(1, { duration: 620, easing: Easing.out(Easing.cubic) }));
  }, [reduced, w]);
  const grown = useAnimatedStyle(() => ({ width: `${fraction * 100 * w.value}%` }), [fraction]);
  return <View style={{ height: 6, borderRadius: 3, backgroundColor: night.line, overflow: 'hidden' }}><Animated.View style={[{ height: 6, borderRadius: 3, backgroundColor: color }, grown]} /></View>;
}

/** One answer: the amount or the sentence first, then what it means. */
function Answered({ a, still, small }: { a: AskAnswer; still: boolean; small?: boolean }) {
  const accent = a.tone === 'saved' ? night.saved : a.tone === 'low' ? night.low : night.ink;
  const big = a.after ? (small ? 36 : 60) : small ? 22 : 30;
  return (
    <>
      <View style={{ gap: 4 }}>
        <T w="s" color={night.ink} style={{ fontSize: big, lineHeight: Math.round(big * (a.after ? 1.12 : 1.25)), letterSpacing: -big * 0.035 }}>{a.headline}</T>
        {a.after ? <T color={night.sub} style={{ fontSize: 17, lineHeight: 24 }}>{a.after}</T> : null}
      </View>
      {a.fraction > 0 ? <Fill fraction={a.fraction} color={accent} reduced={still} /> : null}
      {a.lines?.map((x) => <T key={x} w="m" color={night.ink} style={{ fontSize: 17, lineHeight: 24 }}>{x}</T>)}
      {a.text ? <T color={night.ink} style={{ fontSize: 18, lineHeight: 27 }}>{a.text}</T> : null}
    </>
  );
}

/** The coach's own room. It grows out of the microphone and is black, as everywhere the coach speaks. */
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
  const { width, height } = useWindowDimensions();
  const reduced = useReducedMotion();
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
  const reach = (2.2 * Math.hypot(Math.min(width, 500), Math.min(height, 950))) / MIC;

  useEffect(() => {
    open.value = withTiming(1, { duration: reduced ? 0 : 420, easing: Easing.bezier(0.3, 0, 0.1, 1) });
  }, [open, reduced]);
  const leave = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const close = () => {
    turn.current++;
    coach.hush();
    if (reduced) return leave();
    open.value = withTiming(0, { duration: 260, easing: Easing.out(Easing.cubic) }, () => runOnJS(leave)());
  };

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
      // Two parts can turn out to ask one thing: "Uber and DMart".
      .filter((x, i, all) => x.kind === 'log' || all.findIndex((y) => JSON.stringify(y) === JSON.stringify(x)) === i);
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

  const ink = useAnimatedStyle(() => ({ transform: [{ scale: 1 + (reach - 1) * open.value }] }), [reach]);
  const content = useAnimatedStyle(() => ({ opacity: Math.max(0, open.value * 2.5 - 1.5) }));
  // A phone can take a moment to open the microphone, and words said before that would be lost.
  const hearing = listening && (!live || ear.on);
  const composer = (
    <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
      <TextInput value={draft} onChangeText={setDraft} onSubmitEditing={() => void ask({ kind: 'text', text: draft })} placeholder={copy.ask.type} placeholderTextColor={night.sub} accessibilityLabel={copy.ask.typeLabel} returnKeyType="send" style={[{ flex: 1, minWidth: 0, height: 56, borderRadius: radius.button + 4, borderWidth: 1, borderColor: night.line, paddingHorizontal: 18, fontFamily: lang === 'en-IN' ? font.m : deva.m, fontSize: 16, color: night.ink }, noOutline]} />
      <Tap accessibilityLabel={!live ? copy.ask.sampleLabel : listening ? copy.ask.done : copy.askByVoice} onPress={listen} style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: night.ink, alignItems: 'center', justifyContent: 'center' }}><Icon name={live && hearing ? 'check' : 'mic'} size={24} /></Tap>
    </View>
  );
  const typing = (
    <View style={{ gap: 8, paddingTop: 12 }}>
      {ideas.filter((x) => x !== asked).slice(0, a || left ? 1 : 3).map((x) => (
        <Tap key={x} onPress={() => void ask({ kind: 'text', text: x })} style={{ alignSelf: 'flex-start', minHeight: 46, borderRadius: 23, backgroundColor: night.button, paddingHorizontal: 18, paddingVertical: 10, justifyContent: 'center' }}><T w="m" color={night.ink}>{x}</T></Tap>
      ))}
      <View style={{ marginTop: 14 }}>{composer}</View>
      <T size="small" color={night.sub}>{!live ? copy.ask.footSample : copy.ask.footLive}</T>
    </View>
  );
  const kept = left ? (
    <View style={{ gap: a ? 10 : 20 }}>
      <NoteAnswer key={left.id} note={left} still={reduced} small={!!a} />
      <View style={{ flexDirection: 'row' }}><NightButton label={planCopy[lang].undo} onPress={() => { useNotes.getState().remove(left.id); setLeft(undefined); if (!a) setA({ headline: planCopy[lang].undone, after: '', fraction: 0, tone: 'plain', text: '' }); }} /></View>
    </View>
  ) : null;
  const takeBack = () => {
    done?.undo();
    setDone(undefined);
    const back: AskAnswer = { headline: planCopy[reply].undone, after: '', fraction: 0, tone: 'plain', text: '' };
    // A plan is still waiting for its answer.
    if (a?.plan) return setAlso([back]);
    setA(back);
    setAlso([]);
  };
  const others = (
    <>
      {also.map((x, i) => <View key={i} style={{ borderTopWidth: 1, borderColor: night.line, paddingTop: 20, gap: 20 }}><Answered a={x} still={reduced} small /></View>)}
      {done ? <NightButton label={planCopy[reply].undo} onPress={takeBack} /> : null}
      {[...new Set([a, ...also].flatMap((x) => x?.open ?? []))].map((page) => <NightButton key={page} label={page === '/where' ? whereCopy[reply].all : coachCopy[reply].cards.debit.action} onPress={() => { coach.hush(); router.push(page); }} />)}
      {shopsToo ? <NightButton label={homeCopy[reply].thenShops} onPress={() => { setShopsToo(false); setShop(++turn.current); }} /> : null}
    </>
  );
  const heading = (
    <Animated.View key={`q-${asked}`} entering={reduced ? undefined : FadeIn.duration(180)}>
      <T w="s" accessibilityRole="header" color={asked ? night.sub : night.ink} style={{ fontSize: asked ? 18 : 30, lineHeight: asked ? 25 : 37, letterSpacing: asked ? -0.2 : -0.9 }}>{asked || (hearing ? copy.ask.listening : listening ? momentCopy[lang].thinking : copy.ask.title)}</T>
    </Animated.View>
  );
  return (
    <View style={{ flex: 1, overflow: 'hidden' }}>
      <Animated.View style={[{ position: 'absolute', right: 16, bottom: Math.max(inset.bottom, 14), width: MIC, height: MIC, borderRadius: MIC / 2, backgroundColor: night.bg }, ink]} />
      <Animated.View style={[{ flex: 1, paddingTop: Math.max(inset.top, 12), paddingBottom: Math.max(inset.bottom, 18), paddingHorizontal: 20 }, content]}>
        <View style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end' }}>
          <Tap accessibilityLabel={copy.close} onPress={close} style={{ width: 44, height: 44, marginRight: -11, alignItems: 'center', justifyContent: 'center' }}><Icon name="close" color={night.sub} /></Tap>
        </View>
        {shop ? <ShopAnswer key={shop} shared={!!share && q === asked} heard={asked} still={reduced} onClose={close} onList={() => router.replace('/helper')}>{typing}</ShopAnswer> : a?.plan ? (
          <View style={{ flex: 1, paddingTop: 12, gap: 14 }}>
            {heading}
            {kept}
            <PlanAnswer key={turn.current} lang={reply} a={a} plan={a.plan} now={now()} still={reduced}>{others}</PlanAnswer>
            {composer}
          </View>
        ) : (
          <>
            <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ flexGrow: 1, paddingTop: 12, gap: 24, justifyContent: asked || listening || left ? 'flex-start' : 'flex-end' }}>
              {heading}
              {listening ? <VoiceBars active={hearing && !reduced} levels={live ? ear.levels : undefined} /> : null}
              {note && !listening && !a ? <T color={night.sub} accessibilityLiveRegion="polite">{note}</T> : null}
              {thinking ? <T color={night.sub}>{copy.ask.checking}</T> : null}
              {kept}
              {a ? (
                <Animated.View key={`a-${asked}`} entering={reduced ? undefined : FadeInDown.duration(260)} accessibilityLiveRegion="polite" style={{ gap: 20 }}>
                  <Answered a={a} still={reduced} />
                  {others}
                </Animated.View>
              ) : null}
            </ScrollView>
            {typing}
          </>
        )}
      </Animated.View>
    </View>
  );
}
