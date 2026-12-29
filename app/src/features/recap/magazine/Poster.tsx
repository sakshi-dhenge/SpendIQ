import { useEffect, useState, type ReactNode } from 'react';
import { Image, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { create } from 'zustand';
import { T, Tap } from '../../../ui/kit.tsx';
import { radius, RING, tall } from '../../../ui/tokens.ts';
import type { PageProps } from '../look.ts';
import { PICTURES } from './pictures.ts';
import { DRAWN, headline, LAMP, line, reading, SMALL, sum, type Ground } from './style.ts';
import type { PictureName } from './drawings.ts';

/** One line of a headline: its size, and where its feet stand on the drawn page. */
export type Line = { text: string; size: number; feet: number };
/** From `from` to `to` is what the drawing needs of the drawn page. `behind` lies under the picture, and `front` over it. */
export type Drawing = { from: number; to: number; behind: Line[]; front?: Line[]; picture?: PictureName; label: string };
type Props = Pick<PageProps, 'width' | 'height' | 'top' | 'bottom' | 'here' | 'still'> & { at: number; ground: Ground; drawing: Drawing; /** Lies on the drawing, at its own size. */ over?: (k: number) => ReactNode; children: ReactNode };

const GAP = 8;
/** Where headlines and sentences start. */
const EDGE = 24;
/** On a tablet a poster grows only so far. */
const LARGEST = 1.4;
/** What stands under the drawing, before it has been measured. */
const FOOT = 84;
const DRIFT = 32;
const DRIFT_MS = 1100;

/** The page in front, so that only its picture and those beside it are held in memory. */
const useFront = create<{ at: number }>()(() => ({ at: 0 }));

function Picture({ name, k, here, still }: { name: PictureName; k: number; here: boolean; still: boolean }) {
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

const Lines = ({ lines, k, from, left, ink }: { lines: Line[]; k: number; from: number; left: number; ink: string }) => lines.map((x, i) => (
  <Text key={`${i}${x.text}`} allowFontScaling={false} numberOfLines={1} style={[headline(x.text, x.size * k, (x.feet - from) * k), { position: 'absolute', left, color: ink, width: 2 * DRAWN * k }]}>{x.text}</Text>
));

const Lamp = ({ at }: { at: number }) => (
  <Svg pointerEvents="none" width="100%" height="100%" style={{ position: 'absolute' }}>
    <Defs><RadialGradient id={`lamp${at}`} cx="28%" cy="24%" rx="85%" ry="52%"><Stop offset="0" stopColor={LAMP} stopOpacity="0.2" /><Stop offset="1" stopColor={LAMP} stopOpacity="0" /></RadialGradient></Defs>
    <Rect width="100%" height="100%" fill={`url(#lamp${at})`} />
  </Svg>
);

/** A full page: a drawing as large as it fits, and under it the sentences at a size that can always be read. */
export function Poster({ width, height, top, bottom, here, still, at, ground, drawing, over, children }: Props) {
  const [foot, setFoot] = useState(FOOT);
  const front = useFront((s) => s.at);
  useEffect(() => { if (here) useFront.setState({ at }); }, [here, at]);
  const { from, to, behind, front: before = [], picture, label } = drawing;
  const room = height - top - bottom - foot - 2 * GAP;
  const k = Math.max(0.3, Math.min(width / DRAWN, room / (to - from), LARGEST));
  const spare = Math.max(0, room - (to - from) * k);
  // Type alone stands in the middle of the page, and a picture near its top.
  const start = top + spare / (picture ? 3 : 2);
  const side = (width - DRAWN * k) / 2;
  const near = here || Math.abs(front - at) <= 1;
  return (
    <View style={{ width, height, backgroundColor: ground.page }}>
      {ground.dark ? null : <Lamp at={at} />}
      <View accessible accessibilityRole="header" accessibilityLabel={label} style={{ position: 'absolute', left: side, top: start, width: DRAWN * k, height: (to - from) * k }}>
        <View aria-hidden pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }}>
          <Lines lines={behind} k={k} from={from} left={EDGE - side} ink={ground.ink} />
          {picture && near ? <View style={{ position: 'absolute', left: 0, top: -from * k }}><Picture name={picture} k={k} here={here} still={still} /></View> : null}
          <Lines lines={before} k={k} from={from} left={EDGE - side} ink={ground.ink} />
        </View>
      </View>
      {over ? <View pointerEvents="none" style={{ position: 'absolute', left: side, top: start - from * k, width: DRAWN * k }}>{over(k)}</View> : null}
      <View onLayout={(e) => setFoot(Math.ceil(e.nativeEvent.layout.height))} style={{ position: 'absolute', left: 0, right: 0, top: start + (to - from) * k + GAP, paddingHorizontal: EDGE, gap: 4 }}>
        {children}
      </View>
    </View>
  );
}

export const Said = ({ children, color, strong }: { children: string; color: string; strong?: boolean }) => <T w={strong ? 's' : 'm'} color={color} style={[reading, { fontFamily: strong ? SMALL.s : SMALL.r }]}>{children}</T>;
/** Two lines, the strongest words on the cover after its headlines. */
export const Sum = ({ children, color, k }: { children: string[]; color: string; k: number }) => <View>{children.map((s) => <T key={s} w="s" color={color} style={[sum(k), { fontFamily: SMALL.s, textAlign: 'center' }]}>{s}</T>)}</View>;
export const Point = ({ children, color }: { children: string; color: string }) => <T w="s" color={color} style={[line, { fontFamily: SMALL.s, textAlign: 'center' }]}>{children}</T>;
export const Credit = ({ children, color }: { children: string; color: string }) => <T size="small" color={color} style={{ fontFamily: SMALL.r }}>{children}</T>;

/** Two of these weigh the same unless one is `quiet`. */
export function Act({ label, onPress, ground, quiet, grow }: { label: string; onPress: () => void; ground: Ground; quiet?: boolean; grow?: boolean }) {
  return (
    <Tap onPress={onPress} style={{ minHeight: tall.button, borderRadius: radius.full, paddingHorizontal: 12, paddingVertical: 8, alignItems: 'center', justifyContent: 'center', ...(grow && { flex: 1 }), ...(quiet ? { boxShadow: `inset 0 0 0 ${RING}px ${ground.ink}` } : { backgroundColor: ground.ink }) }}>
      <T w="s" color={quiet ? ground.ink : ground.page} style={[line, { fontFamily: SMALL.s, textAlign: 'center' }]}>{label}</T>
    </Tap>
  );
}
