import { useEffect, useState, type ReactNode } from 'react';
import { Image, Text, View } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withTiming } from 'react-native-reanimated';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { create } from 'zustand';
import { T, Tap } from '../../../ui/kit.tsx';
import { radius, RING, tall } from '../../../ui/tokens.ts';
import type { PageProps } from '../look.ts';
import type { Drawing, Line, Print } from './drawings.ts';
import { DROP, PICTURES } from './pictures.ts';
import { DRAWN, headline, LAMP, line, PRINT, printed, reading, smallIn, type Ground } from './style.ts';
import type { PictureName } from './tell.ts';

type Moves = Pick<PageProps, 'here' | 'still'>;
type Props = Moves & Pick<PageProps, 'width' | 'height' | 'top' | 'bottom'> & { at: number; ground: Ground; drawing: Drawing; /** What the page is called. */ name?: string; children: ReactNode };

const GAP = 8;
/** Where headlines and sentences start. */
const EDGE = 24;
/** The line with the page's name, over the drawing. */
const NAME = 30;
/** On a tablet a poster grows only so far. */
const LARGEST = 1.4;
/** What stands under the drawing, before it has been measured. */
const FOOT = 84;
const DRIFT = 32;
const DRIFT_MS = 1100;

/** The page in front, so that only its picture and those beside it are held in memory. */
const useFront = create<{ at: number }>()(() => ({ at: 0 }));

function Picture({ name, k, here, still }: Moves & { name: PictureName; k: number }) {
  const { source, x, y, width, tall } = PICTURES[name];
  const off = useSharedValue(still ? 0 : DRIFT);
  const seen = useSharedValue(still ? 1 : 0);
  useEffect(() => {
    if (still) off.value = 0;
    else off.value = here ? withTiming(0, { duration: DRIFT_MS, easing: Easing.out(Easing.cubic) }) : DRIFT;
  }, [here, still, off]);
  const moves = useAnimatedStyle(() => ({ opacity: seen.value, transform: [{ translateY: off.value }] }));
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: x * k, top: y * k, width: width * k, height: width * tall * k }, moves]}>
      <Image source={source} fadeDuration={0} onLoad={() => { seen.value = still ? 1 : withTiming(1, { duration: 220 }); }} style={{ width: '100%', height: '100%' }} accessibilityElementsHidden importantForAccessibility="no" />
    </Animated.View>
  );
}

const FALL_MS = 1900;
/** It swells at the tap, falls, and is gone where the amount stands. With reduced motion it hangs in the air. */
function Drop({ k, here, still }: Moves & { k: number }) {
  const { source, x, y, width, tall, falls } = DROP;
  const p = useSharedValue(still ? 0.62 : 0);
  useEffect(() => {
    cancelAnimation(p);
    if (still) { p.value = 0.62; return; }
    p.value = 0;
    if (here) p.value = withDelay(DRIFT_MS, withRepeat(withTiming(1, { duration: FALL_MS, easing: Easing.linear }), -1));
    return () => cancelAnimation(p);
  }, [here, still, p]);
  const moves = useAnimatedStyle(() => {
    const down = Math.max(0, (p.value - 0.4) / 0.6);
    return { opacity: Math.min(1, p.value / 0.25) * Math.min(1, (1 - p.value) / 0.12), transform: [{ translateY: down * down * falls * k }] };
  });
  return <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: x * k, top: y * k, width: width * k, height: width * tall * k }, moves]}><Image source={source} fadeDuration={0} style={{ width: '100%', height: '100%' }} accessibilityElementsHidden importantForAccessibility="no" /></Animated.View>;
}

const Lines = ({ lines, k, from, left, ink }: { lines: Line[]; k: number; from: number; left: number; ink: string }) => lines.map((x, i) => (
  <Text key={`${i}${x.text}`} allowFontScaling={false} numberOfLines={1} style={[headline(x.text, x.size * k, (x.feet - from) * k), { position: 'absolute', left, color: ink, width: 2 * DRAWN * k }]}>{x.text}</Text>
));

/** The box is turned about the feet of the large line. */
function Printed({ print: { x, width, turn, large, small }, k, from }: { print: Print; k: number; from: number }) {
  const middle = { position: 'absolute', left: 0, right: 0, textAlign: 'center', color: PRINT } as const;
  return (
    <View style={{ position: 'absolute', left: x * k, top: (large.feet - from - large.size) * k, width: width * k, height: large.size * 2 * k, transform: [{ rotate: `${turn}deg` }] }}>
      <Text allowFontScaling={false} numberOfLines={1} style={[headline(large.text, large.size * k, large.size * k), middle]}>{large.text}</Text>
      <Text allowFontScaling={false} numberOfLines={1} style={[printed(small.size, k), middle, { ...smallIn(small.text, 's'), top: (large.size + small.feet - large.feet - small.size) * k }]}>{small.text}</Text>
    </View>
  );
}

const Lamp = ({ at }: { at: number }) => (
  <Svg pointerEvents="none" width="100%" height="100%" style={{ position: 'absolute' }}>
    <Defs><RadialGradient id={`lamp${at}`} cx="28%" cy="24%" rx="85%" ry="52%"><Stop offset="0" stopColor={LAMP} stopOpacity="0.2" /><Stop offset="1" stopColor={LAMP} stopOpacity="0" /></RadialGradient></Defs>
    <Rect width="100%" height="100%" fill={`url(#lamp${at})`} />
  </Svg>
);

/** A full page: its name, a drawing as large as it fits, and under it the sentences at a size that can always be read. */
export function Poster({ width, height, top, bottom, here, still, at, ground, name, drawing, children }: Props) {
  const [foot, setFoot] = useState(FOOT);
  const front = useFront((s) => s.at);
  useEffect(() => { if (here) useFront.setState({ at }); }, [here, at]);
  const { from, to, behind, front: before = [], print, picture, label } = drawing;
  const over = name ? NAME : 0;
  const room = height - top - bottom - over - foot - 2 * GAP;
  const k = Math.max(0.3, Math.min(width / DRAWN, room / (to - from), LARGEST));
  const spare = Math.max(0, room - (to - from) * k);
  // Type alone stands in the middle of the page, and a picture near its top.
  const start = top + over + spare / (picture ? 3 : 2);
  const side = (width - DRAWN * k) / 2;
  const near = here || Math.abs(front - at) <= 1;
  return (
    <View style={{ width, height, backgroundColor: ground.page }}>
      {ground.dark ? null : <Lamp at={at} />}
      {name ? <T w="s" color={ground.ink} numberOfLines={1} style={[reading, { ...smallIn(name, 's'), position: 'absolute', left: EDGE, right: EDGE, top: start - over }]}>{name}</T> : null}
      <View accessible accessibilityRole="header" accessibilityLabel={label} style={{ position: 'absolute', left: side, top: start, width: DRAWN * k, height: (to - from) * k }}>
        <View aria-hidden pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }}>
          <Lines lines={behind} k={k} from={from} left={EDGE - side} ink={ground.ink} />
          {picture && near ? <View style={{ position: 'absolute', left: 0, top: -from * k }}><Picture name={picture} k={k} here={here} still={still} />{picture === 'tap' ? <Drop k={k} here={here} still={still} /> : null}</View> : null}
          {print ? <Printed print={print} k={k} from={from} /> : null}
          <Lines lines={before} k={k} from={from} left={EDGE - side} ink={ground.ink} />
        </View>
      </View>
      <View onLayout={(e) => setFoot(Math.ceil(e.nativeEvent.layout.height))} style={{ position: 'absolute', left: 0, right: 0, top: start + (to - from) * k + GAP, paddingHorizontal: EDGE, gap: 4 }}>
        {children}
      </View>
    </View>
  );
}

const BAR = 28;
const FILL_MS = 1800;
/** It fills from where the month started to where it is now. */
export function Bar({ was, now, ground, here, still }: Moves & { was: number; now: number; ground: Ground }) {
  const [wide, setWide] = useState(0);
  const p = useSharedValue(still ? now : was);
  useEffect(() => { p.value = still ? now : here ? withDelay(500, withTiming(now, { duration: FILL_MS, easing: Easing.inOut(Easing.cubic) })) : was; }, [was, now, here, still, p]);
  const fills = useAnimatedStyle(() => ({ transform: [{ translateX: (Math.min(1, p.value) - 1) * wide }] }));
  return (
    <View onLayout={(e) => setWide(e.nativeEvent.layout.width)} aria-hidden style={{ height: BAR, borderRadius: radius.full, backgroundColor: ground.track, overflow: 'hidden', marginBottom: 8 }}>
      <Animated.View style={[{ width: wide, height: BAR, borderRadius: radius.full, backgroundColor: ground.ink }, fills]} />
    </View>
  );
}

export const Said = ({ children, color, strong }: { children: string; color: string; strong?: boolean }) => <T w={strong ? 's' : 'm'} color={color} style={[reading, smallIn(children, strong ? 's' : 'r')]}>{children}</T>;
export const Credit = ({ children, color }: { children: string; color: string }) => <T size="small" color={color} style={smallIn(children, 'r')}>{children}</T>;

/** The main one is filled, and the `quiet` one is an outline. */
export function Act({ label, onPress, ground, quiet }: { label: string; onPress: () => void; ground: Ground; quiet?: boolean }) {
  return (
    <Tap onPress={onPress} style={{ flex: 1, minHeight: tall.button, borderRadius: radius.full, paddingHorizontal: 12, paddingVertical: 8, alignItems: 'center', justifyContent: 'center', ...(quiet ? { boxShadow: `inset 0 0 0 ${RING}px ${ground.ink}` } : { backgroundColor: ground.ink }) }}>
      <T w="s" color={quiet ? ground.ink : ground.page} style={[line, { ...smallIn(label, 's'), textAlign: 'center' }]}>{label}</T>
    </Tap>
  );
}
