import { useEffect } from 'react';
import { Image, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { PICTURES } from './pictures.ts';
import { GOLD, GROUND } from './style.ts';

const BAR = 18;
const TALL = 74;
const GO = { duration: 2600, easing: Easing.inOut(Easing.cubic) };

type Props = { was: number; now: number; width: number; rider: 'boat' | 'train'; here: boolean; still: boolean };
/** The way to the goal: a bar that fills from where the month began, with a boat or a train at the end of it. */
export function Voyage({ was, now, width, rider, here, still }: Props) {
  const [from, to] = [Math.min(1, was), Math.min(1, now)];
  const at = useSharedValue(still ? to : from);
  useEffect(() => {
    if (still) at.value = to;
    else if (here) at.value = withDelay(700, withTiming(to, GO));
  }, [here, still, to, at]);
  const { source, width: w, height: h } = PICTURES[`goal-${rider}`];
  const size = { width: rider === 'boat' ? (TALL * w) / h : (0.68 * TALL * w) / h, height: rider === 'boat' ? TALL : 0.68 * TALL };
  const fill = useAnimatedStyle(() => ({ transform: [{ translateX: (at.value - 1) * width }] }), [width]);
  const ride = useAnimatedStyle(() => ({ transform: [{ translateX: Math.max(0, Math.min(width - size.width, at.value * width - size.width / 2)) }] }), [width, size.width]);
  const { ink, page } = GROUND.bay;
  return (
    <View style={{ width }}>
      <Animated.View style={[{ width: size.width, height: size.height, marginBottom: -4, zIndex: 1 }, ride]}>
        <Image source={source} fadeDuration={0} style={size} />
      </Animated.View>
      <View style={{ height: BAR, borderRadius: BAR / 2, overflow: 'hidden', backgroundColor: page, boxShadow: `0 0 0 2px ${ink}` }}>
        <Animated.View style={[{ width, height: BAR, borderRadius: BAR / 2, backgroundColor: GOLD }, fill]} />
      </View>
    </View>
  );
}
