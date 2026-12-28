import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { BackHandler, TextInput, View, type ScrollViewInstance } from 'react-native';
import Animated, { cancelAnimation, Easing, interpolate, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming, type SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { ideasFor } from '../../brain/now.ts';
import { basketQuestion } from '../../core/jobs.ts';
import { Bloom } from '../Bloom.tsx';
import { Big, Small } from '../Coach.tsx';
import { ShopAnswer } from '../ShopAnswer.tsx';
import { Sky } from '../Sky.tsx';
import { useSky } from '../sky.ts';
import { AskFirst } from './AskFirst.tsx';
import { Next } from './Cards.tsx';
import { Live, saidLarge } from './Live.tsx';
import { Past } from './Past.tsx';
import { useChat, useLedger } from './useChat.ts';
import { homeCopy } from '../../i18n/home.ts';
import { talkCopy } from '../../i18n/talk.ts';
import { useCopy } from '../../i18n/useCopy.ts';
import { useJobs } from '../../state/jobs.ts';
import { takeOpened } from '../../nudges/opened.ts';
import { useNotes } from '../../state/notes.ts';
import { useNow } from '../../state/store.ts';
import { Fade } from '../../ui/Fade.tsx';
import { Icon } from '../../ui/Icon.tsx';
import { feedback, Panel, Round, T, Tap, typed, useKeyboardTop, useReducedMotion, Whisper, Wide } from '../../ui/kit.tsx';
import { Rise } from '../../ui/night.tsx';
import { Row } from '../../ui/Row.tsx';
import { Clock } from '../../ui/Screen.tsx';
import { air, c, EDGE, PAD, radius, RING, tall, TEXT } from '../../ui/tokens.ts';
import { ToneContext } from '../../ui/tone.ts';

/** The microphone here, over the one in the bar it was opened from. */
const MIC = 64;
/** From the bottom of the bar to the middle of its microphone. */
const MIDDLE = 27;
/** The two buttons at the top. */
const TOP = 44;
/** The last line of the answer before this one stays in sight, so that they know they can go up. */
const PEEK = 60;
/** What fits over the microphone at a glance. Anything longer is read with the answer. */
const SHORT = 130;

/** A soft ring that swells with the voice. */
function Halo({ on, waits, levels, colour }: { on: boolean; /** She asked something, so this is where the answer goes. */ waits: boolean; levels?: SharedValue<number[]>; colour: string }) {
  const beat = useSharedValue(0);
  useEffect(() => {
    if (!on || levels) return;
    beat.value = withRepeat(withSequence(withTiming(0.7, { duration: 420 }), withTiming(0.15, { duration: 520 })), -1);
    return () => { cancelAnimation(beat); beat.value = 0; };
  }, [on, levels, beat]);
  const ring = useAnimatedStyle(() => {
    const now = levels ? levels.value.slice(-3).reduce((n, x) => Math.max(n, x), 0) : beat.value;
    return { opacity: withTiming(on || waits ? 1 : 0, { duration: 180 }), transform: [{ scale: on ? withTiming(1.12 + 0.42 * now, { duration: 130 }) : withTiming(waits ? 1.3 : 1, { duration: waits ? 520 : 130 }) }] };
  }, [on, waits, levels]);
  return <Animated.View pointerEvents="none" style={[{ position: 'absolute', width: MIC, height: MIC, borderRadius: MIC / 2, backgroundColor: colour }, ring]} />;
}

/**
 * The coach has the page to itself. The sky opens out of the microphone, and its button stays where the finger was. The
 * conversation is one page: what they asked before is above, and the newest question has the screen.
 */
export default function Ask() {
  const s = useLedger();
  const { lang, copy } = useCopy();
  const t = useNow();
  const { q, share, chat, begin } = useLocalSearchParams<{ q?: string; share?: string; chat?: string; /** She speaks first. */ begin?: string }>();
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
  const talk = useChat({ ideas, chat });
  const { asked, past, turn, shop, note, live, listening, thinking, working, hearing, typing, draft, asksFirst } = talk;
  const say = talkCopy[lang];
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
    if (chat) return;
    if (share) talk.compare(q);
    else if (q) talk.ask(q);
    else if (begin && talk.begin(takeOpened(begin))) return;
    // The person got here by tapping a microphone, so start listening.
    else if (live) talk.listen();
  }, [q, share, begin]);

  const content = useAnimatedStyle(() => ({ opacity: interpolate(open.value, [0.78, 1], [0, 1], 'clamp') }));
  const button = useAnimatedStyle(() => ({ transform: [{ scale: interpolate(open.value, [0, 1], [54 / MIC, 1]) }] }));
  const { ink } = air;
  const speaking = listening || thinking;
  const resting = !turn && !speaking && !asksFirst;
  const examples = (
    <Wide style={{ gap: 8 }}>
      <Whisper>{copy.ask.tryOne}</Whisper>
      <Panel>
        {/* A tap says the sentence for them, so it ends in the arrow that sends and not in the one that opens a page. */}
        {ideas.filter((x) => x !== asked).slice(0, shop ? 1 : 3).map((x, i) => <Row key={x} first={!i} title={x} onPress={() => talk.ask(x)} arrow="none" right={<Icon name="send" size={16} color={c.sub} />} />)}
      </Panel>
      {live ? null : <Whisper>{copy.ask.footSample}</Whisper>}
    </Wide>
  );
  const rest = <Rise key={`rest-${note}`} still={reduced}><Big>{note || copy.ask.title}</Big>{note ? null : <View style={{ paddingTop: 16 }}><Small>{copy.ask.mix}</Small></View>}</Rise>;

  const pad = Math.max(inset.bottom, 12);
  const top = Math.max(inset.top, 12) + TOP;
  const [low, setLow] = useState(MIC + pad);
  const [seen, setSeen] = useState(0);
  /** What the newest question has for itself: everything between the two bars but the peek. */
  const room = Math.max(0, seen - top - low - (past.length ? PEEK : 0));
  const y = useSharedValue(0);
  /** How much is still below what they see. */
  const more = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler({ onScroll: (e) => { y.value = e.contentOffset.y; more.value = e.contentSize.height - e.layoutMeasurement.height - e.contentOffset.y; } });
  const page_ = useRef<ScrollViewInstance>(null);
  const above = useRef<View>(null);
  // The newest question takes the screen before anyone sees it anywhere else, and the ones above it have moved up by then.
  useLayoutEffect(() => {
    const height = (above.current as unknown as { offsetHeight?: number } | null)?.offsetHeight ?? 0;
    page_.current?.scrollTo({ y: Math.max(0, height - PEEK), animated: false });
  }, [past.length, turn?.id, speaking, talk.chat, seen, shop]);
  /** Only what passes under the microphone needs something to pass under. Otherwise the sky goes all the way down. */
  const under = useAnimatedStyle(() => ({ opacity: Math.max(0, Math.min(1, more.value / 24)) }));

  const quote = turn && !thinking && turn.say && turn.say.length <= SHORT && !saidLarge(turn) ? `“${turn.say}”` : undefined;
  const long = turn && turn.say.length > SHORT && !saidLarge(turn);
  const showHow = () => router.push({ pathname: '/how', params: { chat: talk.chat, turn: turn!.id } });
  const composer = typing ? (
    <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center', minHeight: MIC, marginHorizontal: -PAD }}>
      <TextInput autoFocus value={draft} onChangeText={talk.setDraft} onSubmitEditing={() => (draft.trim() ? talk.ask(draft) : talk.stopTyping())} placeholder={copy.ask.typeLabel} placeholderTextColor={c.sub} accessibilityLabel={copy.ask.typeLabel} returnKeyType="send" style={[typed(lang), { flex: 1, minWidth: 0, height: tall.button, borderRadius: radius.inner, borderWidth: RING, borderColor: c.ink, backgroundColor: c.page, paddingHorizontal: PAD }]} />
      <Round icon={draft.trim() ? 'send' : 'mic'} size={tall.button} label={draft.trim() ? copy.ask.typeLabel : copy.close} onPress={() => (draft.trim() ? talk.ask(draft) : talk.stopTyping())} fill={draft.trim() ? ink : c.soft} color={draft.trim() ? c.page : ink} />
    </View>
  ) : (
    <View style={{ height: MIC, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      <Animated.View style={[{ flex: 1, alignItems: 'flex-start' }, content]}><Round icon="keyboard" size={48} label={copy.ask.type} onPress={talk.type} /></Animated.View>
      <Animated.View style={button}>
        <Halo on={hearing && !reduced} waits={!speaking && !!turn && /[?？]\s*$/.test(turn.say)} levels={talk.levels} colour={c.halo} />
        <Tap accessibilityLabel={!live ? copy.ask.sampleLabel : listening ? copy.ask.done : copy.askByVoice} onPress={() => { feedback('tick'); talk.listen(); }} style={{ width: MIC, height: MIC, borderRadius: MIC / 2, backgroundColor: ink, alignItems: 'center', justifyContent: 'center' }}><Icon name={live && hearing ? 'check' : 'mic'} size={26} color={c.page} /></Tap>
      </Animated.View>
      <Animated.View style={[{ flex: 1, alignItems: 'flex-end' }, content]}><Round icon="close" size={48} label={copy.close} onPress={close} /></Animated.View>
    </View>
  );
  const corner = { width: TOP, height: TOP, alignItems: 'center', justifyContent: 'center' } as const;
  return (
    <ToneContext value={air}>
      <View style={{ flex: 1, overflow: 'hidden' }} onLayout={(e) => { const { width, height } = e.nativeEvent.layout; setPage((was) => was ?? { width, height }); }}>
        {page ? <Bloom open={open} x={page.width / 2} y={page.height - pad - MIDDLE} width={page.width} height={page.height}><Sky part={sky.part} /></Bloom> : null}
        <View style={{ flex: 1, maxHeight: keyboard.open ? keyboard.bottom : undefined }}>
          <Animated.View style={[{ flex: 1 }, content]} onLayout={(e) => setSeen(e.nativeEvent.layout.height)}>
            {shop ? (
              <View style={{ flex: 1, paddingTop: top, paddingBottom: low + 16, paddingHorizontal: TEXT }}>
                <ShopAnswer key={shop} shared heard={asked} still={reduced} onClose={close} onList={() => router.replace('/helper')}>{examples}</ShopAnswer>
              </View>
            ) : (
              <Animated.ScrollView ref={page_ as never} onContentSizeChange={(_, h) => { more.value = h - seen - y.value; }} onScroll={onScroll} scrollEventThrottle={16} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: top, paddingBottom: low, paddingHorizontal: TEXT }}>
                <View ref={above as never} collapsable={false}>{past.map((x) => <Past key={x.id} turn={x} ledger={s} />)}</View>
                <View style={{ minHeight: room }}>
                  <Live turn={turn} before={past.at(-1)} ledger={s} lang={lang} asked={asked} working={working?.line} listening={listening} hearing={hearing} thinking={thinking} levels={talk.levels} rest={rest} still={reduced} />
                  {long ? <Rise key={`long-${turn.id}`} still={reduced}><T color={c.onSky} style={{ paddingTop: 16 }}>{turn.say}</T></Rise> : null}
                  {turn && !speaking && !quote && turn.how?.did.length ? (
                    <Rise key={`how-${turn.id}`} still={reduced}>
                      <Tap onPress={showHow} hitSlop={8} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', paddingTop: 16 }}><T size="small" w="m" color={c.onSky}>{say.how.open}</T><Icon name="next" size={16} color={c.onSky} /></Tap>
                    </Rise>
                  ) : null}
                  {asksFirst ? <View style={{ paddingTop: 24 }}><AskFirst onYes={talk.turnOn} onNo={talk.notNow} still={reduced} /></View> : null}
                  {resting && !keyboard.open ? <><View style={{ flex: 1, minHeight: 24 }} />{examples}</> : null}
                </View>
              </Animated.ScrollView>
            )}
          </Animated.View>
          <Clock scroll={y} room={top - inset.top} />
          <Animated.View style={[{ position: 'absolute', top: top - TOP, left: EDGE - 4, right: EDGE - 4, flexDirection: 'row', justifyContent: 'space-between' }, content]}>
            <Tap accessibilityLabel={say.chats.old} onPress={() => { talk.stop(); router.push('/chats'); }} style={corner}><Icon name="clock" size={22} color={c.onSky} /></Tap>
            {past.length || turn ? <Tap accessibilityLabel={say.chats.fresh} onPress={talk.fresh} style={corner}><Icon name="add" size={22} color={c.onSky} /></Tap> : null}
          </Animated.View>
          <View onLayout={(e) => setLow(e.nativeEvent.layout.height)} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: TEXT, paddingBottom: keyboard.open ? 12 : pad + MIDDLE - MIC / 2 }}>
            <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: c.page }, under]}><Fade height={48} /></Animated.View>
            {keyboard.open ? null : quote ? <Rise key={quote} still={reduced}>
              <Tap accessibilityHint={say.how.open} onPress={showHow} hitSlop={8} style={{ paddingTop: 4, flexDirection: 'row', alignItems: 'flex-end', gap: 8 }}>
                <T color={c.onSky} style={{ flex: 1 }}>{quote}</T><View style={{ height: 24, justifyContent: 'center' }}><Icon name="next" size={16} color={c.faint} /></View>
              </Tap>
            </Rise>
              : turn && thinking && working ? <Rise key={working.line} still={reduced}><T w="m" color={c.sub} style={{ paddingTop: 4 }}>{working.line}</T></Rise> : null}
            {turn && !speaking && !keyboard.open ? <Rise key={`next-${turn.id}`} still={reduced}><View style={{ paddingTop: 12 }}><Next turn={turn} onAsk={talk.ask} /></View></Rise> : null}
            {live && hearing ? <T w="m" color={c.onSky} style={{ textAlign: 'center', paddingTop: 16, paddingBottom: 24 }}>{say.tapWhenDone}</T> : <View style={{ height: 16 }} />}
            {composer}
          </View>
        </View>
      </View>
    </ToneContext>
  );
}
