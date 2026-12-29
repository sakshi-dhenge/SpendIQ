import { useFocusEffect, useIsFocused } from 'expo-router';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, AppState, BackHandler, Platform, ScrollView, View, type ScrollViewInstance, type ViewInstance } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { recapCopy } from '../../i18n/recap.ts';
import { useCopy } from '../../i18n/useCopy.ts';
import { coach } from '../../services/coach.ts';
import { Icon, type IconName } from '../../ui/Icon.tsx';
import { T, Tap, useReducedMotion } from '../../ui/kit.tsx';
import { radius, RING, tall } from '../../ui/tokens.ts';
import { canPause, runs } from './clock.ts';
import type { LookColours } from './look.ts';

const WEB = Platform.OS === 'web';
const SIDE = 24;
const LINE = 4;
/** A page takes about this long to move. A second tap in that time counts from where it is going. */
const MOVING_MS = 600;

export type Shown = { here: boolean; still: boolean; width: number; height: number; restart: () => void };
type Props = {
  /** Seconds for each page. */
  seconds: number[];
  /** Whether each page is waiting for an answer. */
  waits: boolean[];
  /** What Listen reads for a page. */
  words: (i: number) => string;
  colours: LookColours;
  font?: string;
  start?: number;
  onClose: () => void;
  children: (i: number, shown: Shown) => ReactNode;
};

/** The web answers yes for everybody, because a browser can't tell. */
function useScreenReader() {
  const [on, set] = useState(false);
  useEffect(() => {
    if (WEB) return;
    void AccessibilityInfo.isScreenReaderEnabled().then(set);
    const sub = AccessibilityInfo.addEventListener('screenReaderChanged', set);
    return () => sub.remove();
  }, []);
  return on;
}

function useAwake() {
  const [awake, set] = useState(AppState.currentState !== 'background');
  useEffect(() => { const sub = AppState.addEventListener('change', (s) => set(s === 'active')); return () => sub.remove(); }, []);
  return awake;
}

function Time({ p, state, colours }: { p: SharedValue<number>; state: 'done' | 'now' | 'next'; colours: LookColours }) {
  const fill = useAnimatedStyle(() => ({ transform: [{ scaleX: state === 'done' ? 1 : state === 'now' ? p.value : 0 }] }), [state]);
  return (
    <View style={{ flex: 1, height: LINE, borderRadius: LINE / 2, backgroundColor: colours.track, overflow: 'hidden' }}>
      <Animated.View style={[{ flex: 1, borderRadius: LINE / 2, backgroundColor: colours.ink, transformOrigin: [0, 0, 0] }, fill]} />
    </View>
  );
}

type TopProps = { icon: IconName; label: string; onPress: () => void; on?: boolean; ink: string; written: { fontFamily: string } | null };
const Top = ({ icon, label, onPress, on, ink, written }: TopProps) => (
  <Tap onPress={onPress} accessibilityState={on === undefined ? undefined : { selected: on }} style={{ height: 44, paddingHorizontal: 8, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
    <Icon name={icon} size={20} color={ink} />
    <T w="s" color={ink} style={written}>{label}</T>
  </Tap>
);

/** Full pages that move up, each for its own time. The clock is the pager's, and what is on a page is not its business. */
export function Pager({ seconds, waits, words, colours, font, start = 0, onClose, children }: Props) {
  const { lang } = useCopy();
  const say = recapCopy[lang];
  const inset = useSafeAreaInsets();
  const still = useReducedMotion();
  const reader = useScreenReader();
  const awake = useAwake();
  const focused = useIsFocused();
  const count = seconds.length;
  const [box, setBox] = useState<{ width: number; height: number }>();
  const [i, setI] = useState(Math.min(Math.max(0, start), count - 1));
  const [paused, setPaused] = useState(false);
  const [touched, setTouched] = useState(false);
  const [dragged, setDragged] = useState(false);
  const [talking, setTalking] = useState(false);
  const [again, setAgain] = useState(0);
  const list = useRef<ScrollViewInstance>(null);
  const pages = useRef<(ViewInstance | null)[]>([]);
  const p = useSharedValue(0);

  const last = i === count - 1;
  const calm = still || reader;
  const running = !!box && runs({ open: focused && awake, paused, held: touched || dragged, talking, waits: waits[i], last, calm });

  const moving = useRef({ to: i, until: 0 });
  const from = () => (Date.now() < moving.current.until ? moving.current.to : i);
  const go = (to: number) => {
    if (!box || to < 0 || to >= count) return;
    moving.current = { to, until: Date.now() + MOVING_MS };
    list.current?.scrollTo({ y: to * box.height, animated: !still });
    // Without a movement the web sends its scroll late or not at all.
    if (still) setI(to);
  };
  const next = () => (last ? onClose() : go(from() + 1));
  const back = () => go(from() - 1);

  // The page starts again from zero when it is another one, was answered, or shows something new.
  const turn = `${i} ${waits[i]} ${again}`;
  const time = useRef({ turn: '', gone: 0 });
  useEffect(() => {
    const t = time.current;
    if (t.turn !== turn) { [t.turn, t.gone] = [turn, 0]; cancelAnimation(p); p.value = last ? 1 : 0; }
    if (!running) return;
    const [began, left] = [Date.now(), Math.max(0, seconds[i] * 1000 - t.gone)];
    p.value = withTiming(1, { duration: left, easing: Easing.linear });
    const timer = setTimeout(() => go(i + 1), left);
    return () => { clearTimeout(timer); cancelAnimation(p); t.gone += Date.now() - began; };
  }, [turn, running]);

  const voice = useRef(0);
  const hush = () => { if (!voice.current) return; voice.current = 0; coach.hush(); setTalking(false); };
  const listen = () => {
    if (talking) return hush();
    const mine = (voice.current = Date.now());
    setTalking(true);
    void coach.speak(words(i), lang).catch(() => {}).then(() => { if (voice.current === mine) { voice.current = 0; setTalking(false); } });
  };
  useEffect(() => hush, [i, focused, awake]);

  // After a turn of the phone the same page stays in front.
  useEffect(() => { if (box) list.current?.scrollTo({ y: i * box.height, animated: false }); }, [box?.height]);

  const keys = { next, back, close: onClose, pause: () => { if (canPause({ last, calm })) setPaused(!paused); }, rest: () => { if (canPause({ last, calm })) setPaused(true); } };
  const now = useRef({ ...keys, i });
  now.current = { ...keys, i };
  useFocusEffect(useCallback(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { if (now.current.i) now.current.back(); else now.current.close(); return true; });
    return () => sub.remove();
  }, []));
  useEffect(() => {
    if (!WEB || !focused) return;
    const press = (e: KeyboardEvent) => {
      const on = now.current;
      const does = ({ ArrowDown: on.next, ArrowRight: on.next, PageDown: on.next, ArrowUp: on.back, ArrowLeft: on.back, PageUp: on.back, Escape: on.close } as Record<string, (() => void) | undefined>)[e.key] ?? (e.key === ' ' && e.target === document.body ? on.pause : undefined);
      // Down on the last page would close it by surprise.
      if (does) { e.preventDefault(); if (does !== on.next || on.i < count - 1) does(); }
      // Somebody moving through the buttons needs the page to stay.
      if (e.key === 'Tab') on.rest();
    };
    const up = () => setTouched(false);
    window.addEventListener('keydown', press);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    return () => { window.removeEventListener('keydown', press); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); };
  }, [focused, count]);
  useEffect(() => { if (WEB) pages.current.forEach((v, k) => (v as unknown as HTMLElement | null)?.toggleAttribute('inert', k !== i)); }, [i, box]);

  const mouse = WEB ? { onPointerDown: (e: { nativeEvent: { pointerType?: string } }) => { if (e.nativeEvent.pointerType === 'mouse') setTouched(true); } } : {};
  const written = font ? { fontFamily: font } : null;
  const look = { ink: colours.ink, written };

  return (
    <View style={{ flex: 1, backgroundColor: colours.page, paddingTop: Math.max(inset.top, 8), paddingBottom: Math.max(inset.bottom, 12) }}>
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden style={{ flexDirection: 'row', gap: 4, paddingTop: 8, paddingHorizontal: SIDE }}>
        {seconds.map((_, k) => <Time key={k} p={p} state={k < i ? 'done' : k === i ? 'now' : 'next'} colours={colours} />)}
      </View>
      <View style={{ height: 44, flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: SIDE - 8 }}>
        <Top {...look} icon="close" label={say.close} onPress={onClose} />
        {canPause({ last, calm }) ? <Top {...look} icon={paused ? 'play' : 'pause'} label={paused ? say.play : say.pause} onPress={() => setPaused(!paused)} /> : null}
        <Top {...look} icon="sound" label={talking ? say.stop : say.listen} on={talking} onPress={listen} />
      </View>
      <View
        style={{ flex: 1, ...(WEB ? { userSelect: 'none' } : null) }}
        onLayout={(e) => { const { width, height } = e.nativeEvent.layout; if (width !== box?.width || height !== box?.height) setBox({ width, height }); }}
        onTouchStart={() => setTouched(true)} onTouchEnd={() => setTouched(false)} onTouchCancel={() => setTouched(false)} {...mouse}>
        {box ? (
          <ScrollView
            ref={list} pagingEnabled showsVerticalScrollIndicator={false} overScrollMode="never" bounces={false} scrollEventThrottle={16}
            contentOffset={{ x: 0, y: i * box.height }}
            onScrollBeginDrag={() => { moving.current.until = 0; setDragged(true); }} onScrollEndDrag={() => setDragged(false)}
            onScroll={(e) => { const k = Math.round(e.nativeEvent.contentOffset.y / box.height); if (k !== i && k >= 0 && k < count) setI(k); }}>
            {seconds.map((_, k) => (
              <View key={k} ref={(v) => { pages.current[k] = v; }} accessibilityElementsHidden={k !== i} importantForAccessibility={k === i ? 'auto' : 'no-hide-descendants'} aria-hidden={k !== i} style={{ width: box.width, height: box.height, overflow: 'hidden' }}>
                {children(k, { here: k === i, still, width: box.width, height: box.height, restart: () => setAgain((n) => n + 1) })}
              </View>
            ))}
          </ScrollView>
        ) : null}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingTop: 8, paddingHorizontal: SIDE }}>
        <View accessibilityLiveRegion="polite" style={{ flex: 1 }}>
          <T w="s" color={colours.ink} style={written}>{say.of(i + 1, count)}</T>
          {(waits[i] && !last) || paused ? <T size="small" color={colours.ink} style={written}>{waits[i] && !last ? say.waits : say.paused}</T> : null}
        </View>
        {i ? (
          <Tap accessibilityLabel={say.back} onPress={back} style={{ width: tall.button, height: tall.button, borderRadius: tall.button / 2, alignItems: 'center', justifyContent: 'center', boxShadow: `inset 0 0 0 ${RING}px ${colours.ink}` }}>
            <Icon name="up" size={20} color={colours.ink} />
          </Tap>
        ) : null}
        <Tap onPress={next} style={{ height: tall.button, borderRadius: radius.full, paddingHorizontal: 24, backgroundColor: colours.ink, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <T w="s" color={colours.page} style={written}>{last ? say.close : say.next}</T>
          {last ? null : <Icon name="down" size={20} color={colours.page} />}
        </Tap>
      </View>
    </View>
  );
}
