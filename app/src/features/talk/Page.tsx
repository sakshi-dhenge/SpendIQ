import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { BackHandler, View, type ScrollViewInstance } from 'react-native';
import Animated, { Easing, interpolate, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';
import { asksFor, ideasFor } from '../../brain/now.ts';
import type { Ledger } from '../../core/ask.ts';
import { monthName } from '../../core/format.ts';
import { missingStart, monthState } from '../../core/money.ts';
import { draw } from '../../core/screen.ts';
import type { Lang } from '../../core/types.ts';
import { homeCopy } from '../../i18n/home.ts';
import { shoppingCopy } from '../../i18n/shopping.ts';
import { talkCopy, VOICE_NAME } from '../../i18n/talk.ts';
import { useCopy } from '../../i18n/useCopy.ts';
import { takeOpened } from '../../nudges/opened.ts';
import { useAI } from '../../state/ai.ts';
import { useNow } from '../../state/store.ts';
import { blocksOf } from '../../ai/agent/words.ts';
import { Fade } from '../../ui/Fade.tsx';
import { Icon } from '../../ui/Icon.tsx';
import { Panel, Round, T, Tap, useKeyboardTop, useReducedMotion, Whisper, Wide } from '../../ui/kit.tsx';
import { Rise } from '../../ui/night.tsx';
import { RevealContext, usePageReveal } from '../../ui/reveal.ts';
import { Row } from '../../ui/Row.tsx';
import { air, c, EDGE, PAD, tall, TEXT } from '../../ui/tokens.ts';
import { ToneContext } from '../../ui/tone.ts';
import { Bloom } from '../Bloom.tsx';
import { ShopAnswer } from '../ShopAnswer.tsx';
import { Backdrop } from '../../ui/Backdrop.tsx';
import { useStarters } from '../person';
import { Answer, Bubble, Thinking } from './Answer.tsx';
import { AskFirst } from './AskFirst.tsx';
import { Composer } from './Composer.tsx';
import { Hearing } from './Hearing.tsx';
import { useChat, useLedger } from './useChat.ts';

/** The line with the name and the buttons, under the clock. */
const BAR = 48;
/** How long after an answer its page may still change height. */
const SETTLES = 900;
/** From the bottom of the bar on Home to the middle of its microphone, which the page opens out of. */
const MIDDLE = 27;
/** From one question to the next. */
const BETWEEN = 32;
/** How far up they have to be before a button offers the way back down. */
const FAR = 240;

/** The page's own calm ground once there is something to read: one colour, and a little of the backdrop at the top. */
function Ground({ soft, height }: { soft: string; height: number }) {
  const id = `ground${useId().replace(/\W/g, '')}`;
  return (
    <Svg width="100%" height="100%">
      <Defs><LinearGradient id={id} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={soft} stopOpacity="0.5" /><Stop offset={String(Math.min(1, 160 / Math.max(1, height)))} stopColor={soft} stopOpacity="1" /><Stop offset="1" stopColor={soft} stopOpacity="1" /></LinearGradient></Defs>
      <Rect width="100%" height="100%" fill={`url(#${id})`} />
    </Svg>
  );
}

/** One true thing about their month, worked out here. */
function helloFor(l: Ledger, now: Date, lang: Lang): string | undefined {
  const say = talkCopy[lang].hello;
  const d = draw({ as: 'versus', of: { period: 'this_month' }, than: 'last_month' }, l, now);
  if (d?.as === 'versus' && d.whole) {
    const by = d.slices[0].amount - d.slices[1].amount;
    if (Math.abs(by) >= 100) return (by < 0 ? say.lighter : say.heavier)(Math.abs(by), monthName(new Date(now.getFullYear(), now.getMonth() - 1, 1), lang));
  }
  if (missingStart(l, now)) return undefined;
  const { left } = monthState(l.categories, l.spends, now);
  return left > 0 ? say.left(left) : undefined;
}

/**
 * A conversation with Chanakya. What they said is on the right, and her answer is plain words on the page with one picture that
 * proves it. The newest question goes to the top, so its answer is read from the start, and the field never leaves the bottom.
 */
export default function Ask() {
  const s = useLedger();
  const { lang, copy } = useCopy();
  const t = useNow();
  const { q, share, chat, begin, type } = useLocalSearchParams<{ q?: string; share?: string; chat?: string; /** She speaks first. */ begin?: string; /** Opened by a button that isn't a microphone, so she waits. */ type?: string }>();
  const inset = useSafeAreaInsets();
  const [page, setPage] = useState<{ width: number; height: number }>();
  const reduced = useReducedMotion();
  const keyboard = useKeyboardTop();
  const ai = useAI((x) => x.on);
  const starters = useStarters();
  // What nobody would guess comes first, until they have done it once.
  const ideas = useMemo(() => starters ?? [
    ...(ai ? asksFor(s, t) : ideasFor(s, t).slice(0, 2)),
    ...(s.spends.some((x) => x.source === 'plan') ? [] : [homeCopy[lang].hintSay]),
    shoppingCopy[lang].idea,
  ], [s, t.getTime(), lang, ai, starters]);
  const talk = useChat({ ideas, chat });
  const { turns, asked, shop, note, live, thinking, asksFirst } = talk;
  const say = talkCopy[lang];
  const open = useSharedValue(0);

  useEffect(() => {
    if (page) open.value = withTiming(1, { duration: reduced ? 0 : 520, easing: Easing.bezier(0.3, 0, 0.1, 1) });
  }, [!page, open, reduced]);
  const leave = () => (router.canGoBack() ? router.back() : router.replace('/'));
  const closing = useRef(false);
  const close = () => {
    if (closing.current) return;
    closing.current = true;
    talk.stop();
    if (reduced) return leave();
    open.value = withTiming(0, { duration: 320, easing: Easing.bezier(0.4, 0, 0.6, 1) }, (done) => { if (done) scheduleOnRN(leave); });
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
    else if (live && !type) talk.listen();
  }, [q, share, begin]);

  const content = useAnimatedStyle(() => ({ opacity: interpolate(open.value, [0.72, 1], [0, 1], 'clamp') }));
  // Three buttons under the page need a little air above them. The thin line of gestures has its own.
  const pad = inset.bottom > 40 ? inset.bottom + 8 : Math.max(inset.bottom, 12);
  const top = Math.max(inset.top, 12) + BAR;
  const [low, setLow] = useState(tall.button + pad);
  const [seen, setSeen] = useState(0);
  const waiting = thinking || asksFirst || !!asked;
  const empty = !turns.length && !waiting;
  /** The newest question and its answer have at least the screen for themselves. */
  const room = Math.max(0, seen - top - low - 24);

  const y = useSharedValue(0);
  const { ref, reveal, letGo } = usePageReveal(y, reduced);
  const list = useRef<ScrollViewInstance>(null);
  const hold = useCallback((view: ScrollViewInstance | null) => { ref(view as never); list.current = view; }, [ref]);
  const [away, setAway] = useState(false);
  const last = useSharedValue(false);
  const onScroll = useAnimatedScrollHandler({
    onScroll: (e) => {
      y.value = e.contentOffset.y;
      const far = e.contentSize.height - e.layoutMeasurement.height - e.contentOffset.y > FAR;
      if (far !== last.value) { last.value = far; scheduleOnRN(setAway, far); }
    },
    onBeginDrag: letGo,
  });
  /** Where the newest question starts. It goes to the top when it is asked, and stays there while its answer comes. */
  const start = useRef(0);
  const toNewest = (animated: boolean) => list.current?.scrollTo({ y: Math.max(0, start.current - top - 8), animated });
  const count = turns.length + (waiting ? 1 : 0);
  const placed = useRef(0);
  /** The keyboard closes and cards arrive while the page moves, and each changes its height. So it is brought back to its place until the answer has settled or a finger is on it. */
  const held = useRef(false);
  const settle = useRef<ReturnType<typeof setTimeout>>(undefined);
  const release = () => { clearTimeout(settle.current); held.current = false; };
  useEffect(() => {
    clearTimeout(settle.current);
    if (!waiting) settle.current = setTimeout(release, SETTLES);
    return () => clearTimeout(settle.current);
  }, [waiting, turns.length, talk.chat]);
  const onNewest = (at: number) => {
    start.current = at;
    if (placed.current === count) return;
    held.current = true;
    // The first time there is nothing to move away from.
    const animated = placed.current > 0 && !reduced;
    placed.current = count;
    requestAnimationFrame(() => toNewest(animated));
  };
  useEffect(() => { placed.current = 0; }, [talk.chat]);
  // A question that was taken back has left its place to the next one.
  useEffect(() => { placed.current = Math.min(placed.current, count); }, [count]);

  const ground = useAnimatedStyle(() => ({ opacity: withTiming(empty && !shop ? 0 : 1, { duration: reduced ? 0 : 320 }) }), [empty, shop, reduced]);
  // The card with their words opens where the examples are, and half a sentence behind it is only noise.
  const aside = useAnimatedStyle(() => ({ opacity: withTiming(talk.saying ? 0 : 1, { duration: reduced ? 0 : 200 }) }), [!talk.saying, reduced]);
  const barGround = useAnimatedStyle(() => ({ opacity: Math.max(0, Math.min(1, (y.value - 4) / 28)) }));
  const examples = (
    <Wide style={{ gap: 8 }}>
      <Whisper>{copy.ask.tryOne}</Whisper>
      <Panel>
        {/* A tap says the sentence for them, so it ends in the arrow that sends and not in the one that opens a page. */}
        {ideas.slice(0, shop ? 1 : 3).map((x, i) => <Row key={x} first={!i} title={x} onPress={() => talk.ask(x)} arrow="none" right={<Icon name="send" size={16} color={c.sub} />} />)}
      </Panel>
      {live ? null : <Whisper>{copy.ask.footSample}</Whisper>}
    </Wide>
  );
  const hello = useMemo(() => (empty ? helloFor(s, t, lang) : undefined), [empty, s, t.getTime(), lang]);
  const status = note || (live && talk.hearing && !talk.saying ? say.tapWhenDone : '');
  const statusLine = <T size="small" w="m" color={c.onSky} accessibilityLiveRegion="polite" style={{ textAlign: 'center', paddingHorizontal: PAD }}>{status}</T>;
  const corner = { width: 44, height: BAR, alignItems: 'center', justifyContent: 'center' } as const;
  // With its cards there already, the question is an answer without its words.
  const early = waiting ? talk.early : undefined;
  const shown = early ? [...turns, early] : turns;
  const newest = waiting && !early ? undefined : shown.at(-1);
  return (
    <ToneContext value={air}>
      <View style={{ flex: 1, overflow: 'hidden' }} onLayout={(e) => { const { width, height } = e.nativeEvent.layout; setPage((was) => was ?? { width, height }); }}>
        {page ? (
          <Bloom open={open} x={page.width / 2} y={page.height - pad - MIDDLE} width={page.width} height={page.height}>
            <Backdrop />
            <Animated.View style={[{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }, ground]}><Ground soft={c.chat} height={page.height} /></Animated.View>
          </Bloom>
        ) : null}
        {/* Once it moves there is only the calm colour, so nothing is read across a change of colour. */}
        <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: c.chat }, barGround]} />
        <Animated.View style={[{ flex: 1, maxHeight: keyboard.open ? keyboard.bottom : undefined }, content]} onLayout={(e) => setSeen(e.nativeEvent.layout.height)}>
          {shop ? (
            <View style={{ flex: 1, paddingTop: top, paddingBottom: low + 16, paddingHorizontal: TEXT }}>
              <ShopAnswer key={shop} shared heard={q ?? ''} still={reduced} onClose={close} onList={() => router.replace('/helper')}>{examples}</ShopAnswer>
            </View>
          ) : (
            <Animated.ScrollView ref={hold as never} onScroll={onScroll} scrollEventThrottle={16} onContentSizeChange={() => { if (held.current) toNewest(!reduced); }} onTouchStart={release} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" showsVerticalScrollIndicator={false} contentContainerStyle={{ flexGrow: 1, paddingTop: top + 8, paddingBottom: low + 16, paddingHorizontal: TEXT }}>
              <RevealContext.Provider value={reveal}>
                {empty ? (
                  <View style={{ flex: 1, justifyContent: 'space-between', gap: 24, paddingTop: 32 }}>
                    <Rise still={reduced}>
                      <T size="title" w="s" accessibilityRole="header">{say.hello.title}</T>
                      {hello ? <T size="big" words={blocksOf(hello)[0].spans} style={{ paddingTop: 8 }} /> : <T style={{ paddingTop: 8 }}>{copy.ask.mix}</T>}
                    </Rise>
                    <Rise still={reduced} wait={120}><Animated.View pointerEvents={talk.saying ? 'none' : 'auto'} style={aside}>{examples}</Animated.View></Rise>
                  </View>
                ) : null}
                {shown.map((x, i) => {
                  const mine = x === newest;
                  return (
                    <View key={x.id} onLayout={mine ? (e) => onNewest(e.nativeEvent.layout.y) : undefined} style={{ paddingBottom: BETWEEN, minHeight: mine ? room : undefined }}>
                      <Answer turn={x} thinking={x === early ? talk.doing : undefined} ledger={s} chat={talk.chat} newest={mine && i === shown.length - 1} fresh={(x === early || talk.came.has(x.id)) && !reduced} onAsk={talk.ask} onAloud={process.env.EXPO_PUBLIC_QUIET ? undefined : talk.aloud} />
                    </View>
                  );
                })}
                {waiting && !early ? (
                  <View key="now" onLayout={(e) => onNewest(e.nativeEvent.layout.y)} style={{ minHeight: room, gap: 16 }}>
                    {asked ? <Rise still={reduced}><Bubble spoken={talk.spoken}>{asked}</Bubble></Rise> : null}
                    {asksFirst ? <AskFirst onYes={talk.turnOn} onNo={talk.notNow} still={reduced} />
                      : talk.listening ? null : <Thinking line={talk.doing} still={reduced} />}
                  </View>
                ) : null}
              </RevealContext.Provider>
            </Animated.ScrollView>
          )}
          <View style={{ position: 'absolute', top: 0, left: 0, right: 0, paddingTop: top - BAR }}>
            <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: c.chat }, barGround]} />
            <View style={{ height: BAR, flexDirection: 'row', alignItems: 'center', paddingHorizontal: EDGE - 4 }}>
              <Tap accessibilityLabel={copy.back} onPress={close} style={corner}><Icon name="back" size={24} /></Tap>
              <T size="big" w="s" accessibilityRole="header" style={{ flex: 1 }}>{VOICE_NAME}</T>
              <Tap accessibilityLabel={say.chats.old} onPress={() => { talk.stop(); router.push('/chats'); }} style={corner}><Icon name="clock" /></Tap>
              {turns.length ? <Tap accessibilityLabel={say.chats.fresh} onPress={talk.fresh} style={corner}><Icon name="write" /></Tap> : null}
            </View>
          </View>
          <View pointerEvents="box-none" onLayout={(e) => setLow(e.nativeEvent.layout.height)} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingBottom: keyboard.open ? 12 : pad, gap: 12 }}>
            {empty || shop ? null : <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 4, bottom: 0, backgroundColor: c.chat }}><Fade height={32} color={c.chat} /></View>}
            {away && !waiting ? <View style={{ position: 'absolute', top: -56, alignSelf: 'center' }}><Round icon="down" size={44} label={say.latest} fill={c.page} onPress={() => list.current?.scrollToEnd({ animated: !reduced })} /></View> : null}
            {status ? <Rise key={note} still={reduced}>{talk.resend ? <Tap onPress={talk.resend} style={{ minHeight: 44, justifyContent: 'center' }}>{statusLine}</Tap> : statusLine}</Rise> : null}
            {talk.saying ? <Hearing words={talk.saying} still={reduced} /> : null}
            <Composer talk={talk} lang={lang} still={reduced} />
          </View>
        </Animated.View>
      </View>
    </ToneContext>
  );
}
