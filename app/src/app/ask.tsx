import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BackHandler, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import Animated, { cancelAnimation, Easing, interpolate, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming, type SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { ideasFor } from '../brain/now.ts';
import type { AskAnswer } from '../core/ask.ts';
import { basketQuestion } from '../core/jobs.ts';
import { Details, Headline, Others } from '../features/Answer.tsx';
import { Bloom } from '../features/Bloom.tsx';
import { Big, Coach, Small, type CoachView } from '../features/Coach.tsx';
import { NoteAnswer } from '../features/Note.tsx';
import { PlanAnswer } from '../features/PlanAnswer.tsx';
import { ShopAnswer } from '../features/ShopAnswer.tsx';
import { Sky } from '../features/Sky.tsx';
import { useSky } from '../features/sky.ts';
import { carriedFor, useLedger, useTalk } from '../features/useTalk.ts';
import { homeCopy } from '../i18n/home.ts';
import { momentCopy } from '../i18n/moment.ts';
import { planCopy } from '../i18n/plan.ts';
import { useCopy } from '../i18n/useCopy.ts';
import type { StripMode } from '../moment/strip.ts';
import { useJobs } from '../state/jobs.ts';
import { useNotes } from '../state/notes.ts';
import { useNow } from '../state/store.ts';
import { Icon, type IconName } from '../ui/Icon.tsx';
import { feedback, noOutline, T, Tap, useKeyboardTop, useReducedMotion } from '../ui/kit.tsx';
import { NightButton } from '../ui/night.tsx';
import { air, c, deva, font } from '../ui/tokens.ts';
import { ToneContext } from '../ui/tone.ts';

/** The microphone here, over the one in the bar it was opened from. */
const MIC = 64;
/** From the bottom of the bar to the middle of its microphone. */
const MIDDLE = 27;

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
  const s = useLedger();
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
  const talk = useTalk(ideas);
  const { asked, a, left, shop, note, live, listening, thinking, hearing, typing, draft } = talk;
  const open = useSharedValue(0);

  useEffect(() => {
    if (page) open.value = withTiming(1, { duration: reduced ? 0 : 560, easing: Easing.bezier(0.3, 0, 0.1, 1) });
  }, [!page, open, reduced]);
  const leave = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const closing = useRef(false);
  const close = () => {
    if (closing.current) return;
    closing.current = true;
    talk.stop();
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

  useEffect(() => {
    const heard = carriedFor(q);
    if (share) talk.compare(q);
    else if (heard) talk.carryOn(heard);
    else if (q) talk.ask(q);
    // The person got here by tapping a microphone, so start listening.
    else if (live) talk.listen();
  }, [q, share]);

  const content = useAnimatedStyle(() => ({ opacity: interpolate(open.value, [0.78, 1], [0, 1], 'clamp') }));
  const button = useAnimatedStyle(() => ({ transform: [{ scale: interpolate(open.value, [0, 1], [54 / MIC, 1]) }] }));
  const { ink } = air;
  const examples = (
    <View>
      {ideas.filter((x) => x !== asked).slice(0, shop ? 1 : 3).map((x, i) => (
        <Tap key={x} onPress={() => talk.ask(x)} style={{ minHeight: 54, borderTopWidth: i ? StyleSheet.hairlineWidth : 0, borderColor: c.edge, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <T w="m" color={ink} style={{ flex: 1, letterSpacing: -0.15 }}>{x}</T>
          <Icon name="next" size={16} color={c.faint} />
        </Tap>
      ))}
    </View>
  );
  const kept = left ? (
    <View style={{ gap: a ? 10 : 20 }}>
      <NoteAnswer key={left.id} note={left} still={reduced} small={!!a} />
      <View style={{ flexDirection: 'row' }}><NightButton label={planCopy[lang].undo} onPress={talk.forget} /></View>
    </View>
  ) : null;
  const others = <Others talk={talk} />;
  const words: CoachView & { at: string } = listening
    ? { at: `hear-${asked}-${hearing}`, title: <Big>{asked || (hearing ? copy.ask.listening : momentCopy[lang].thinking)}</Big>, strip: { m: 'voice' }, levels: talk.levels }
    : thinking
      ? { at: 'think', title: <Big>{asked || copy.ask.checking}</Big>, strip: { m: 'think' } }
      : a && !a.plan
        ? { at: `answer-${talk.turn}`, line: asked ? [asked] : undefined, title: <Headline a={a} />, strip: drawn(a), below: <>{kept}<Details a={a} />{others}</> }
        : left
          ? { at: 'kept', line: asked ? [asked] : undefined, title: kept }
          : { at: `rest-${note}`, title: <Big>{note || copy.ask.title}</Big>, below: note || live ? undefined : <Small>{copy.ask.footSample}</Small> };
  const pad = Math.max(inset.bottom, 14);
  const composer = typing ? (
    <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center', minHeight: MIC }}>
      <TextInput autoFocus value={draft} onChangeText={talk.setDraft} onSubmitEditing={() => (draft.trim() ? talk.ask(draft) : talk.stopTyping())} placeholder={copy.ask.typeLabel} placeholderTextColor={c.faint} accessibilityLabel={copy.ask.typeLabel} returnKeyType="send" style={[{ flex: 1, minWidth: 0, height: 56, borderRadius: 28, borderWidth: 1, borderColor: c.edge, backgroundColor: c.page, paddingHorizontal: 20, fontFamily: lang === 'en-IN' ? font.m : deva.m, fontSize: 16, color: ink }, noOutline]} />
      <Tap accessibilityLabel={draft.trim() ? copy.ask.typeLabel : copy.close} onPress={() => (draft.trim() ? talk.ask(draft) : talk.stopTyping())} style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: draft.trim() ? ink : c.card, alignItems: 'center', justifyContent: 'center' }}><Icon name={draft.trim() ? 'send' : 'mic'} size={23} color={draft.trim() ? '#fff' : ink} /></Tap>
    </View>
  ) : (
    <View style={{ height: MIC, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      <Animated.View style={[{ flex: 1, alignItems: 'flex-start' }, content]}><Side icon="keyboard" label={copy.ask.type} onPress={talk.type} /></Animated.View>
      <Animated.View style={button}>
        <Halo on={hearing && !reduced} levels={talk.levels} colour="rgba(20,22,28,0.12)" />
        <Tap accessibilityLabel={!live ? copy.ask.sampleLabel : listening ? copy.ask.done : copy.askByVoice} onPress={() => { feedback('tick'); talk.listen(); }} style={{ width: MIC, height: MIC, borderRadius: MIC / 2, backgroundColor: ink, alignItems: 'center', justifyContent: 'center' }}><Icon name={live && hearing ? 'check' : 'mic'} size={26} color="#fff" /></Tap>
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
                <PlanAnswer key={talk.turn} lang={talk.reply} a={a} plan={a.plan} still={reduced}>{others}</PlanAnswer>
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
