import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { Fit, Shot, useSheet } from './Print.tsx';
import { INK, PICTURES, RED } from './style.ts';

/** Where the water leaves the tap, and how wide it is there, in parts of the picture's width. */
const MOUTH = { x: 0.893, y: 0.855, drop: 0.085, fall: 0.27 };
const FALLS = 5;

/** The tap drips a few times and then holds a drop. */
export function Dripping() {
  const { here, still } = useSheet();
  const p = useSharedValue(REST);
  useEffect(() => {
    if (still || !here) { p.value = REST; return; }
    p.value = withDelay(500, withSequence(withTiming(0, { duration: 0 }), withRepeat(withTiming(1, { duration: 1100, easing: Easing.in(Easing.quad) }), FALLS, false), withTiming(0, { duration: 0 }), withTiming(REST, { duration: 700 })));
  }, [here, still]);
  const shape = 1 / (MOUTH.y + MOUTH.drop * 1.4 + MOUTH.fall);
  return <Fit shape={shape}>{(w) => <Water w={w} p={p} />}</Fit>;
}
const REST = 0.45;
function Water({ w, p }: { w: number; p: { value: number } }) {
  const falls = useAnimatedStyle(() => ({ opacity: Math.min(1, (1 - p.value) * 6), transform: [{ translateY: p.value * w * MOUTH.fall }] }), [w]);
  const size = w * MOUTH.drop;
  return (
    <>
      <Shot name="tap" wide={w} />
      <Animated.View style={[{ position: 'absolute', left: w * MOUTH.x - size / 2, top: w * MOUTH.y }, falls]}>
        <Svg width={size} height={size * 1.4} viewBox="0 0 20 28"><Path fill={RED} d="M10 0C12 7 19 12 19 18.500A9 9 0 0 1 1 18.500C1 12 8 7 10 0Z" /></Svg>
      </Animated.View>
    </>
  );
}

const BAR = 30;
const EDGE = 1.5;
/** From 0 to 1 while a goal goes from where the month began to where it is now. */
function useFilling(was: number, now: number) {
  const { here, still } = useSheet();
  const p = useSharedValue(still ? now : was);
  useEffect(() => { if (still) p.value = now; else if (here) p.value = withDelay(450, withTiming(now, { duration: 1600, easing: Easing.bezier(0.4, 0, 0.2, 1) })); }, [here, still, now]);
  return p;
}
type Filling = { value: number };
/** What is inside is there from the left up to `p`. Only the two moves against each other change. */
function Upto({ p, width, height, children }: { p: Filling; width: number; height: number; children: React.ReactNode }) {
  const window = useAnimatedStyle(() => ({ transform: [{ translateX: (p.value - 1) * width }] }), [width]);
  const inside = useAnimatedStyle(() => ({ transform: [{ translateX: (1 - p.value) * width }] }), [width]);
  return (
    <View style={{ position: 'absolute', left: 0, top: 0, width, height, overflow: 'hidden' }}>
      <Animated.View style={[{ width, height, overflow: 'hidden' }, window]}><Animated.View style={inside}>{children}</Animated.View></Animated.View>
    </View>
  );
}
/** The suitcase is packed from the left, in step with the bar it stands on. */
export function Packing({ was, now, hasCase }: { was: number; now: number; hasCase: boolean }) {
  const { room, tight } = useSheet();
  const p = useFilling(was, now);
  const wide = room - EDGE * 2;
  return (
    <View style={hasCase ? { flex: 1 } : null}>
      {hasCase ? (
        <Fit shape={PICTURES.suitcase.shape} style={{ marginVertical: tight ? 4 : 12 }}>
          {(w) => <><Shot name="suitcase" wide={w} faint /><Upto p={p} width={w} height={w / PICTURES.suitcase.shape}><Shot name="suitcase" wide={w} /></Upto></>}
        </Fit>
      ) : null}
      <View style={{ height: BAR, padding: EDGE, boxShadow: `inset 0 0 0 ${EDGE}px ${INK}` }}>
        <View style={{ width: wide, height: BAR - EDGE * 2 }}><Upto p={p} width={wide} height={BAR - EDGE * 2}><View style={{ width: wide, height: BAR, backgroundColor: RED }} /></Upto></View>
      </View>
    </View>
  );
}
