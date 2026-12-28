import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Platform, View } from 'react-native';
import { GestureDetector, usePanGesture, type PanGestureConfig } from 'react-native-gesture-handler';
import Animated, { Easing, interpolate, useAnimatedStyle, useDerivedValue, useSharedValue, withDelay, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';
import { slackAt, stateAt, type MonthPace } from '../core/pace.ts';
import { feedback, T, useReducedMotion } from '../ui/kit.tsx';
import { c, radius } from '../ui/tokens.ts';

/** Two for each day. */
const TICKS = 62;
const HIGH = 28;
const FOOT = 26;
const LABEL = 84;
const WIDE = 2.2;

/** Every tick in one path, so all of them cost the same to draw as one. */
const ticks = (width: number, top: number) => Array.from({ length: TICKS }, (_, k) => `M${(WIDE / 2 + (k * (width - WIDE)) / (TICKS - 1)).toFixed(2)} ${top}V${FOOT}`).join('');

/** Shows the ticks from `from` to `to`. The ticks stand still while the window slides over them, so nothing but transforms ever changes. */
function Window({ from, to, width, children, tall }: { from?: SharedValue<number>; to: SharedValue<number>; width: number; children: ReactNode; tall?: SharedValue<number> }) {
  const end = useAnimatedStyle(() => ({ transform: [{ translateX: to.value - width }] }), [width]);
  const back = useAnimatedStyle(() => ({ transform: [{ translateX: width - to.value }] }), [width]);
  const start = useAnimatedStyle(() => ({ transform: [{ translateX: from?.value ?? 0 }] }));
  const home = useAnimatedStyle(() => ({ transform: [{ translateX: -(from?.value ?? 0) }, { translateY: tall ? (FOOT / 2) * (1 - tall.value) : 0 }, { scaleY: tall?.value ?? 1 }] }));
  const pane = { position: 'absolute', left: 0, top: -2, width, height: HIGH + 4, overflow: 'hidden' } as const;
  return (
    <Animated.View style={[pane, end]}>
      <Animated.View style={[{ width, height: HIGH + 4 }, back]}>
        <Animated.View style={[{ ...pane, top: 0 }, start]}><Animated.View style={[{ paddingTop: 2 }, home]}>{children}</Animated.View></Animated.View>
      </Animated.View>
    </Animated.View>
  );
}

/**
 * The month as fine ticks. Dark ones are money spent. The tall ones lie between that and the day: green when more of
 * the month has gone than of the money, amber when the money is ahead. It opens by playing the month up to today, and a
 * finger can take it back to any day.
 */
export function MonthLine({ pace, words, says, today, day, onRead }: {
  pace: MonthPace;
  /** What to call each state. */
  words: Record<MonthPace['state'], string>;
  /** A fuller sentence for today, when the page has one. */
  says?: string;
  today: string;
  /** The short name of a day being read. */
  day: (n: number) => string;
  onRead: (read?: { day: number; spent: number }) => void;
}) {
  const still = useReducedMotion();
  const held = useSharedValue(0);
  const [width, setWidth] = useState(0);
  const [read, setRead] = useState<number>();
  const { at, spent0, gone, days } = pace;

  /** The day on show, as a share of the month. Everything else follows from it. */
  const x = useSharedValue(still ? gone : 0);
  /** After a purchase the line moves from what it was instead of jumping. */
  const extra = useSharedValue(0);
  const tall = useSharedValue(still ? 1 : 0.62);
  /** The day's name waits until the line has reached it. */
  const named = useSharedValue(still ? 1 : 0);
  const last = useSharedValue(-1);
  const now = useSharedValue(gone);
  const [was, setWas] = useState(pace.spent);
  if (was !== pace.spent) setWas(pace.spent);

  useEffect(() => {
    if (!width || still) return;
    x.value = withDelay(220, withTiming(gone, { duration: 1500, easing: Easing.inOut(Easing.cubic) }));
    named.value = withDelay(1480, withTiming(1, { duration: 260 }));
    tall.value = withDelay(1540, withSpring(1, { damping: 11, stiffness: 210, mass: 0.6 }));
  }, [!width, still]);
  useEffect(() => {
    const from = now.value;
    now.value = gone;
    if (!width || from === gone) return;
    x.value = still ? gone : withTiming(gone, { duration: 700, easing: Easing.out(Easing.cubic) });
  }, [gone]);
  useEffect(() => {
    if (still || was === pace.spent) return;
    extra.value = was - pace.spent;
    extra.value = withTiming(0, { duration: 800, easing: Easing.out(Easing.cubic) });
  }, [pace.spent]);

  const step = width ? (width - WIDE) / (TICKS - 1) : 0;
  /** Windows open and close between two ticks, so none is ever cut. */
  const edge = (share: number) => {
    'worklet';
    const n = Math.round(Math.max(0, Math.min(1, share)) * TICKS);
    return n >= TICKS ? width : Math.max(0, WIDE / 2 + (n - 0.5) * step);
  };
  const spent = useDerivedValue(() => interpolate(x.value, at, spent0, 'clamp') + extra.value * (held.value ? 0 : 1), [at, spent0]);
  const fast = useDerivedValue(() => spent.value > x.value + slackAt(x.value) || spent.value > 1);
  const dark = useDerivedValue(() => edge(fast.value ? Math.min(x.value, spent.value) : spent.value), [width]);
  const top = useDerivedValue(() => Math.max(dark.value, edge(fast.value ? spent.value : x.value)), [width]);
  const green = useAnimatedStyle(() => ({ opacity: fast.value ? 0 : 1 }));
  const amber = useAnimatedStyle(() => ({ opacity: fast.value ? 1 : 0 }));
  const flag = useAnimatedStyle(() => ({ opacity: named.value, transform: [{ translateX: Math.max(-(LABEL / 2) + 18, Math.min(width - LABEL / 2 - 18, x.value * width - LABEL / 2)) }] }), [width]);
  // The ends of the month step aside for the day on show.
  const first = useAnimatedStyle(() => ({ opacity: interpolate(x.value * width, [58, 78], [0, 1], 'clamp') }), [width]);
  const end = useAnimatedStyle(() => ({ opacity: interpolate(x.value * width, [width - 58, width - 40], [1, 0], 'clamp') }), [width]);
  const head = useAnimatedStyle(() => ({ opacity: held.value, transform: [{ translateX: Math.min(width - 2, x.value * width - 1) }, { scaleY: 0.6 + 0.4 * held.value }] }), [width]);

  const say = (n: number, before: number) => {
    if (before >= 0) feedback('tick');
    setRead(n);
    onRead({ day: n, spent: spent0[Math.min(n, spent0.length - 1)] });
  };
  const done = () => { setRead(undefined); onRead(undefined); };
  const move = (e: { x: number }) => {
    'worklet';
    x.value = Math.max(0.5 / days, Math.min(gone, e.x / width));
    const n = Math.max(1, Math.min(Math.ceil(gone * days), Math.ceil(x.value * days)));
    if (last.value !== n) { scheduleOnRN(say, n, last.value); last.value = n; }
  };
  const config: PanGestureConfig & { touchAction?: 'pan-y' } = {
    touchAction: Platform.OS === 'web' ? 'pan-y' : undefined,
    enabled: width > 0,
    activeOffsetX: [-6, 6],
    failOffsetY: [-10, 10],
    onActivate: (e) => { 'worklet'; held.value = withTiming(1, { duration: 120 }); move(e); },
    onUpdate: move,
    onDeactivate: () => {
      'worklet';
      last.value = -1;
      held.value = withTiming(0, { duration: 200 });
      x.value = withSpring(gone, { damping: 24, stiffness: 190, mass: 0.9 });
      scheduleOnRN(done);
    },
  };
  const drag = usePanGesture(config);

  const lines = useMemo(() => (width ? { low: ticks(width, 8), high: ticks(width, 2) } : undefined), [width]);
  const drawn = (d: string, colour: string, opacity = 1, weight = WIDE) => <Svg width={width} height={HIGH}><Path d={d} stroke={colour} strokeOpacity={opacity} strokeWidth={weight} strokeLinecap="round" /></Svg>;
  const shown = read ? { spent: spent0[Math.min(read, spent0.length - 1)], gone: Math.min(gone, read / days) } : { spent: pace.spent, gone };
  const status = read ? words[stateAt(shown.spent, shown.gone)] : says ?? words[pace.state];
  return (
    <GestureDetector gesture={drag} touchAction="pan-y">
      <View
        accessible accessibilityRole="adjustable" accessibilityLabel={`${status}. ${Math.round(shown.spent * 100)}%`} accessibilityValue={{ text: read ? day(read) : today }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(e) => { const n = Math.max(1, Math.min(Math.ceil(gone * days), (read ?? Math.ceil(gone * days)) + (e.nativeEvent.actionName === 'increment' ? 1 : -1))); x.value = Math.min(gone, n / days); say(n, -1); }}
        style={{ paddingTop: 8, paddingBottom: 8, marginVertical: -8 }}>
        <T size="big" w="s" numberOfLines={2}>{status}</T>
        <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ height: HIGH, marginTop: 8 }}>
          {lines ? (
            <>
              <View style={{ position: 'absolute' }}>{drawn(lines.low, c.ink, 0.34)}</View>
              <Window to={dark} width={width}>{drawn(lines.low, c.ink, 0.8)}</Window>
              <Animated.View style={[{ position: 'absolute', left: 0, top: 0 }, green]}><Window from={dark} to={top} width={width} tall={tall}>{drawn(lines.high, c.skySaved, 1)}</Window></Animated.View>
              <Animated.View style={[{ position: 'absolute', left: 0, top: 0 }, amber]}><Window from={dark} to={top} width={width} tall={tall}>{drawn(lines.high, c.skyFast, 1)}</Window></Animated.View>
              <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, top: -4, width: 2, height: HIGH + 4, borderRadius: radius.full, backgroundColor: c.ink }, head]} />
            </>
          ) : null}
        </View>
        {/* The two ends of the month, and the day the line has come to. */}
        <View style={{ height: 24, marginTop: 4, alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' }}>
          <Animated.View style={first}><T size="tiny" color={c.onSky}>{day(1)}</T></Animated.View>
          <Animated.View style={end}><T size="tiny" color={c.onSky}>{String(days)}</T></Animated.View>
          {width ? <Animated.View style={[{ position: 'absolute', left: 0, width: LABEL, alignItems: 'center' }, flag]}>{/* White with round ends, like everything else that can be taken hold of. */}<View style={{ borderRadius: radius.full, backgroundColor: c.panel, paddingHorizontal: 8, paddingVertical: 4 }}><T size="tiny" w="s">{read ? day(read) : today}</T></View></Animated.View> : null}
        </View>
      </View>
    </GestureDetector>
  );
}
