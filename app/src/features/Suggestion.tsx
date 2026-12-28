import { useEffect, type ReactNode } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { rupees } from '../core/format.ts';
import { Card, T, useReducedMotion } from '../ui/kit.tsx';
import { c } from '../ui/tokens.ts';

/** The one thing a page asks them to decide: why now, what it is, one line about it, and then the choices. */
export function Suggestion({ why, soon, title, amount, body, children }: { why: string; /** Money leaves within two days. */ soon?: boolean; title: string; amount?: number; body?: ReactNode; children: ReactNode }) {
  const still = useReducedMotion();
  const p = useSharedValue(still ? 1 : 0);
  useEffect(() => { if (!still) p.value = withDelay(120, withTiming(1, { duration: 420, easing: Easing.out(Easing.cubic) })); }, [still, p]);
  const rise = useAnimatedStyle(() => ({ opacity: p.value, transform: [{ translateY: 10 * (1 - p.value) }] }));
  return (
    <Animated.View style={rise}>
      <Card style={{ gap: 16 }}>
        <View style={{ gap: 4 }}>
          <T size="small" w={soon ? 'm' : 'r'} color={soon ? c.low : c.sub}>{why}</T>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 12 }}>
            <T size="big" w="s" accessibilityRole="header" style={{ flex: 1 }}>{title}</T>
            {amount === undefined ? null : <T size="big" w="s">{rupees(amount)}</T>}
          </View>
          {typeof body === 'string' ? <T color={c.sub}>{body}</T> : body}
        </View>
        {children}
      </Card>
    </Animated.View>
  );
}
