import { useEffect, useState } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import type { Pill as PillData } from '../guard/types.ts';
import { Icon } from '../ui/Icon.tsx';
import { T, Tap, useReducedMotion } from '../ui/kit.tsx';
import { night, outside } from '../ui/tokens.ts';

/** Marks above and below a letter take no room of their own. */
const wide = (text: string) => text.replace(/[\u0900-\u0902\u093C\u0941-\u0948\u094D]/g, '').length * 8.4;
/** The camera sits in the middle, so the words part around it: before the amount, or where the two sides come out most even when the amount comes first. */
function around(text: string) {
  const words = text.split(' ');
  const cuts = words.map((_, i) => {
    const [a, b] = [words.slice(0, i).join(' '), words.slice(i).join(' ')];
    return { a, b, side: Math.max(ICON + (a ? 4 + wide(a) : 0), wide(b)) };
  });
  const amount = words.findIndex((w) => w.startsWith('₹'));
  const best = amount > 0 ? cuts[amount] : cuts.reduce((x, y) => (y.side < x.side ? y : x));
  return { ...best, width: Math.max(184, 2 * (best.side + EDGE + CAMERA)) };
}
const ICON = 20;
const EDGE = 13;
/** From the middle of the camera to the nearest word. */
const CAMERA = 13;
const SMALL = 38;
const briefWidth = (amount: string) => 2 * (Math.max(ICON, wide(amount)) + EDGE + CAMERA);

/** The same pill the Android overlay draws, for the web demo and inside the app. */
export function Pill({ data, onPress, collapseAfter = 4000, startSmall = false, hold = false }: { data: PillData; onPress: () => void; collapseAfter?: number; startSmall?: boolean; /** Stays wide for as long as this is set. */ hold?: boolean }) {
  const [small, setSmall] = useState(startSmall && !hold);
  const reduced = useReducedMotion();
  const { a, b, width: WIDE } = around(data.text);
  // Small, it is what the phone itself shows: the icon on one side of the camera and the amount on the other.
  const BRIEF = briefWidth(data.short);
  const open = useSharedValue(startSmall && !hold ? 0 : 1);
  const tone = data.tone === 'over' ? outside.over : data.tone === 'low' ? night.low : night.saved;
  useEffect(() => {
    if (hold || startSmall) return setSmall(!hold);
    setSmall(false);
    const t = setTimeout(() => setSmall(true), collapseAfter);
    return () => clearTimeout(t);
  }, [data.text, collapseAfter, hold, startSmall]);
  useEffect(() => {
    open.value = withTiming(small ? 0 : 1, { duration: reduced ? 0 : 350 });
  }, [small, reduced, open]);
  const shell = useAnimatedStyle(() => ({ width: BRIEF + (WIDE - BRIEF) * open.value }), [WIDE, BRIEF]);
  const full = useAnimatedStyle(() => ({ opacity: open.value }));
  const brief = useAnimatedStyle(() => ({ opacity: 1 - open.value }));
  return (
    <Tap style={{ minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' }} accessibilityLabel={data.label} onPress={onPress}>
      <Animated.View style={[{ height: SMALL, borderRadius: SMALL / 2, backgroundColor: night.bg, overflow: 'hidden', alignItems: 'center' }, shell]}>
        <Animated.View style={[{ position: 'absolute', width: WIDE, height: SMALL, paddingHorizontal: EDGE, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, full]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Icon name={data.icon} size={ICON} color={tone} />
            {a ? <T size="small" w="s" color={tone} numberOfLines={1}>{a}</T> : null}
          </View>
          <T size="small" w="s" color={tone} numberOfLines={1}>{b}</T>
        </Animated.View>
        <Animated.View style={[{ position: 'absolute', width: BRIEF, height: SMALL, paddingHorizontal: EDGE, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, brief]}>
          <Icon name={data.icon} size={ICON} color={tone} />
          <T size="small" w="s" color={tone} numberOfLines={1}>{data.short}</T>
        </Animated.View>
        <View style={{ position: 'absolute', top: 12, width: 14, height: 14, borderRadius: 14 / 2, backgroundColor: outside.lens, borderWidth: 3, borderColor: outside.lensRim }} />
      </Animated.View>
    </Tap>
  );
}
