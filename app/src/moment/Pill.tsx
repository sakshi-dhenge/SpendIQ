import { useEffect, useState } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import type { Pill as PillData } from '../guard/types.ts';
import { Icon } from '../ui/Icon.tsx';
import { T, Tap, useReducedMotion } from '../ui/kit.tsx';
import { night } from '../ui/tokens.ts';

const DEVANAGARI = /[\u0900-\u097F]/;
/** The camera sits in the middle, so each half must fit its text beside it. */
const wideFor = (text: string) => Math.max(184, 2 * (28 + text.length * (DEVANAGARI.test(text) ? 7.6 : 8.2)));
const SMALL = 38;
const R = 14.5;

/** The same pill the Android overlay draws, for the web demo and inside the app. */
export function Pill({ data, onPress, collapseAfter = 4000, startSmall = false, hold = false }: { data: PillData; onPress: () => void; collapseAfter?: number; startSmall?: boolean; /** Stays wide for as long as this is set. */ hold?: boolean }) {
  const [small, setSmall] = useState(startSmall && !hold);
  const reduced = useReducedMotion();
  const WIDE = wideFor(data.text);
  const wide = useSharedValue(startSmall && !hold ? 0 : 1);
  const tone = data.tone === 'ok' ? night.ink : night.low;
  useEffect(() => {
    if (hold || startSmall) return setSmall(!hold);
    setSmall(false);
    const t = setTimeout(() => setSmall(true), collapseAfter);
    return () => clearTimeout(t);
  }, [data.text, collapseAfter, hold, startSmall]);
  useEffect(() => {
    wide.value = withTiming(small ? 0 : 1, { duration: reduced ? 0 : 350 });
  }, [small, reduced, wide]);
  const shell = useAnimatedStyle(() => ({ width: SMALL + (WIDE - SMALL) * wide.value }), [WIDE]);
  const full = useAnimatedStyle(() => ({ opacity: wide.value }));
  const ring = useAnimatedStyle(() => ({ opacity: 1 - wide.value }));
  const round = 2 * Math.PI * R;
  return (
    <Tap style={{ minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' }} accessibilityLabel={data.label} onPress={onPress}>
      <Animated.View style={[{ height: SMALL, borderRadius: SMALL / 2, backgroundColor: night.bg, overflow: 'hidden', alignItems: 'center' }, shell]}>
        <Animated.View style={[{ position: 'absolute', width: WIDE, height: SMALL, paddingHorizontal: 13, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, full]}>
          <Icon name={data.icon === 'other' ? 'target' : data.icon} size={20} color={tone} weight={2} />
          <T w="s" color="#fff" style={{ fontSize: 14 }}>{data.text}</T>
        </Animated.View>
        <Animated.View style={[{ position: 'absolute', top: 3 }, ring]}>
          <Svg width={32} height={32} viewBox="0 0 32 32">
            <Circle cx={16} cy={16} r={R} fill="none" stroke={night.ring} strokeWidth={3} />
            <Circle cx={16} cy={16} r={R} fill="none" stroke={tone} strokeWidth={3} strokeLinecap="round" strokeDasharray={`${round * data.fraction} ${round}`} transform="rotate(-90 16 16)" />
          </Svg>
        </Animated.View>
        <View style={{ position: 'absolute', top: 12, width: 14, height: 14, borderRadius: 7, backgroundColor: '#0b0d0f', borderWidth: 3, borderColor: '#12161a' }} />
      </Animated.View>
    </Tap>
  );
}
