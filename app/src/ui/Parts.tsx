import { useEffect, type ReactNode } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { radius } from './tokens.ts';

/** How thick a bar is when it is the picture. */
export const THICK = 12;
const GROWS = { duration: 460, easing: Easing.bezier(0.2, 0.7, 0.1, 1) } as const;

/** A bar comes out from its start and a column up from its foot, one shortly after the other. */
export function Grow({ i, up, still, children, style }: { i: number; up?: boolean; still: boolean; children: ReactNode; style?: object }) {
  const p = useSharedValue(still ? 1 : 0);
  useEffect(() => { if (!still) p.value = withDelay(120 + Math.min(i, 8) * 50, withTiming(1, GROWS)); }, [still, i, p]);
  const grow = useAnimatedStyle(() => ({ transform: [up ? { scaleY: Math.max(0.001, p.value) } : { scaleX: Math.max(0.001, p.value) }] }), [up]);
  return <Animated.View style={[{ transformOrigin: up ? 'bottom' : 'left' }, style, grow]}>{children}</Animated.View>;
}

/** One solid bar in parts. It is how a budget looks everywhere: in Chanakya's answers, on its own page and on the card. Never a row of sticks. */
export function Parts({ parts }: { parts: { size: number; colour: string }[] }) {
  const shown = parts.filter((x) => x.size > 0);
  const all = shown.reduce((n, x) => n + x.size, 0) || 1;
  return (
    <View style={{ flexDirection: 'row', height: THICK, gap: 2, borderRadius: radius.mark / 2, overflow: 'hidden' }}>
      {shown.map((x, i) => <View key={i} style={{ flexGrow: Math.max(0.015, x.size / all), flexBasis: 0, backgroundColor: x.colour }} />)}
    </View>
  );
}
