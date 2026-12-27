import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, TextInput, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, FadeIn, FadeInDown, runOnJS, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ideasFor } from '../brain/now.ts';
import { answer, type AskAnswer } from '../core/ask.ts';
import { basketQuestion } from '../core/jobs.ts';
import { ShopAnswer } from '../features/ShopAnswer.tsx';
import { momentCopy } from '../i18n/moment.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { VoiceBars } from '../moment/VoiceBars.tsx';
import type { Said } from '../services/types.ts';
import { useListen } from '../voice/useListen.ts';
import { coach } from '../services/coach.ts';
import { routeOffline } from '../services/route.ts';
import { useJobs } from '../state/jobs.ts';
import { useRepeatChoices } from '../state/repeats.ts';
import { now, useNow, useStore } from '../state/store.ts';
import { Icon } from '../ui/Icon.tsx';
import { noOutline, T, Tap, useReducedMotion } from '../ui/kit.tsx';
import { font, night, radius } from '../ui/tokens.ts';

const MIC = 52;

function Fill({ fraction, color, reduced }: { fraction: number; color: string; reduced: boolean }) {
  const w = useSharedValue(reduced ? 1 : 0);
  useEffect(() => {
    if (!reduced) w.value = withDelay(140, withTiming(1, { duration: 620, easing: Easing.out(Easing.cubic) }));
  }, [reduced, w]);
  const grown = useAnimatedStyle(() => ({ width: `${fraction * 100 * w.value}%` }), [fraction]);
  return <View style={{ height: 6, borderRadius: 3, backgroundColor: night.line, overflow: 'hidden' }}><Animated.View style={[{ height: 6, borderRadius: 3, backgroundColor: color }, grown]} /></View>;
}

/** The coach's own room. It grows out of the microphone and is black, as everywhere the coach speaks. */
export default function Ask() {
  const ledger = useStore();
  const choices = useRepeatChoices((x) => x.choices);
  const s = useMemo(() => ({ ...ledger, choices }), [ledger, choices]);
  const { lang, copy } = useCopy();
  const t = useNow();
  const { q } = useLocalSearchParams<{ q?: string }>();
  const inset = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const reduced = useReducedMotion();
  const ideas = useMemo(() => [basketQuestion(useJobs.getState(), lang, t), ...ideasFor(s, t)].slice(0, 3), [s, t.getTime(), lang]);
  const [asked, setAsked] = useState('');
  const [a, setA] = useState<AskAnswer>();
  /** A question for the shops, numbered so that asking the same thing again starts afresh. */
  const [shop, setShop] = useState<number>();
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

  const ask = async (said: Said) => {
    if (said.kind === 'text' && !said.text.trim()) return;
    const mine = ++turn.current;
    ear.cancel();
    coach.hush();
    setListening(false);
    setNote('');
    setThinking(true);
    setAsked(said.kind === 'text' ? said.text : '');
    setA(undefined);
    setShop(undefined);
    setDraft('');
    // Typed words can still be understood on the phone when there is no connection.
    const r = await coach.route(said, s.profile.lang, s.categories).catch(() => (said.kind === 'text' ? { heard: said.text, route: routeOffline(said.text, s.categories) } : undefined));
    if (mine !== turn.current) return;
    setThinking(false);
    if (!r) return setNote(copy.ask.missed);
    setAsked(r.heard);
    if (r.route.kind === 'shop') return setShop(mine);
    const next = answer(r.route, s, now(), lang, r.heard);
    setA(next);
    void coach.speak(`${next.headline} ${next.after}. ${next.text}`, lang);
  };
  const listen = () => {
    setNote('');
    setThinking(false);
    if (live) {
      if (listening) return ear.finish();
      turn.current++;
      coach.hush();
      setA(undefined);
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
    if (q) void ask({ kind: 'text', text: q });
    // The person got here by tapping a microphone, so start listening.
    else if (live) listen();
    return () => {
      turn.current++;
      coach.hush();
    };
  }, [q]);

  const ink = useAnimatedStyle(() => ({ transform: [{ scale: 1 + (reach - 1) * open.value }] }), [reach]);
  const content = useAnimatedStyle(() => ({ opacity: Math.max(0, open.value * 2.5 - 1.5) }));
  const accent = a?.tone === 'saved' ? night.saved : a?.tone === 'low' ? night.low : night.ink;
  const typing = (
    <View style={{ gap: 8, paddingTop: 12 }}>
      {ideas.filter((x) => x !== asked).map((x) => (
        <Tap key={x} onPress={() => void ask({ kind: 'text', text: x })} style={{ alignSelf: 'flex-start', minHeight: 46, borderRadius: 23, backgroundColor: night.button, paddingHorizontal: 18, paddingVertical: 10, justifyContent: 'center' }}><T w="m" color={night.ink}>{x}</T></Tap>
      ))}
      <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center', marginTop: 14 }}>
        <TextInput value={draft} onChangeText={setDraft} onSubmitEditing={() => void ask({ kind: 'text', text: draft })} placeholder={copy.ask.type} placeholderTextColor={night.sub} accessibilityLabel={copy.ask.typeLabel} returnKeyType="send" style={[{ flex: 1, minWidth: 0, height: 56, borderRadius: radius.button + 4, borderWidth: 1, borderColor: night.line, paddingHorizontal: 18, fontFamily: font.m, fontSize: 16, color: night.ink }, noOutline]} />
        <Tap accessibilityLabel={!live ? copy.ask.sampleLabel : listening ? copy.ask.done : copy.askByVoice} onPress={listen} style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: night.ink, alignItems: 'center', justifyContent: 'center' }}><Icon name={live && listening ? 'check' : 'mic'} size={26} /></Tap>
      </View>
      <T size="small" color={night.sub}>{!live ? copy.ask.footSample : copy.ask.footLive}</T>
    </View>
  );
  return (
    <View style={{ flex: 1, overflow: 'hidden' }}>
      <Animated.View style={[{ position: 'absolute', right: 16, bottom: Math.max(inset.bottom, 14), width: MIC, height: MIC, borderRadius: MIC / 2, backgroundColor: night.bg }, ink]} />
      <Animated.View style={[{ flex: 1, paddingTop: Math.max(inset.top, 12), paddingBottom: Math.max(inset.bottom, 18), paddingHorizontal: 20 }, content]}>
        <View style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end' }}>
          <Tap accessibilityLabel={copy.close} onPress={close} style={{ width: 44, height: 44, marginRight: -11, alignItems: 'center', justifyContent: 'center' }}><Icon name="close" color={night.sub} /></Tap>
        </View>
        {shop ? <ShopAnswer key={shop} heard={asked} still={reduced} onClose={close} onList={() => router.replace('/helper')}>{typing}</ShopAnswer> : (
          <>
            <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ flexGrow: 1, paddingTop: 12, gap: 24 }}>
              <Animated.View key={`q-${asked}`} entering={reduced ? undefined : FadeIn.duration(220)}>
                <T w="s" accessibilityRole="header" color={asked ? night.sub : night.ink} style={{ fontSize: asked ? 20 : 30, lineHeight: asked ? 27 : 37, letterSpacing: asked ? -0.3 : -0.9 }}>{asked || (listening ? copy.ask.listening : copy.ask.title)}</T>
              </Animated.View>
              {listening ? <VoiceBars active={!reduced} levels={live ? ear.levels : undefined} /> : null}
              {note && !listening && !a ? <T color={night.sub} accessibilityLiveRegion="polite">{note}</T> : null}
              {thinking ? <T color={night.sub}>{copy.ask.checking}</T> : null}
              {a ? (
                <Animated.View key={`a-${asked}`} entering={reduced ? undefined : FadeInDown.duration(300)} accessibilityLiveRegion="polite" style={{ gap: 20 }}>
                  <View style={{ gap: 4 }}>
                    <T w="s" color={night.ink} style={{ fontSize: a.after ? 60 : 30, lineHeight: a.after ? 66 : 37, letterSpacing: a.after ? -2.4 : -0.9 }}>{a.headline}</T>
                    {a.after ? <T color={night.sub} style={{ fontSize: 17, lineHeight: 24 }}>{a.after}</T> : null}
                  </View>
                  {a.fraction > 0 ? <Fill key={asked} fraction={a.fraction} color={accent} reduced={reduced} /> : null}
                  <T color={night.ink} style={{ fontSize: 18, lineHeight: 27 }}>{a.text}</T>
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
