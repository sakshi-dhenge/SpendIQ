import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { night } from '../ui/tokens.ts';

function Voice({ i, active }: { i: number; active: boolean }) {
  const h = useSharedValue(0.15);
  useEffect(() => {
    if (!active) return;
    const peak = 0.35 + 0.65 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.6));
    h.value = withDelay((i % 7) * 60, withRepeat(withSequence(withTiming(peak, { duration: 260 + (i % 5) * 50 }), withTiming(0.18, { duration: 300 })), -1, true));
  }, [active, h, i]);
  const style = useAnimatedStyle(() => ({ transform: [{ scaleY: h.value }] }));
  return <Animated.View style={[{ width: 3, height: 40, borderRadius: 2, backgroundColor: night.ink }, style]} />;
}

export const VoiceBars = ({ active }: { active: boolean }) => (
  <View accessible={false} style={{ height: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
    {Array.from({ length: 36 }, (_, i) => <Voice key={i} i={i} active={active} />)}
  </View>
);
