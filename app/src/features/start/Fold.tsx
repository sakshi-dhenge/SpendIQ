import { useEffect, useRef, useState, type ReactNode } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

const MS = 260;

/** Opens and closes to the height of what is inside. Once open it has no fixed height, so its content may still grow. */
export function Fold({ open, appear, still, children }: { open: boolean; /** Opens as it arrives. */ appear?: boolean; still: boolean; children: ReactNode }) {
  const [phase, setPhase] = useState<'open' | 'moving' | 'shut'>(!open ? 'shut' : appear && !still ? 'moving' : 'open');
  const full = useRef(0);
  const h = useSharedValue(0);
  const was = useRef(open);
  useEffect(() => {
    if (was.current === open) return;
    was.current = open;
    if (still) return setPhase(open ? 'open' : 'shut');
    h.value = open ? 0 : full.current;
    setPhase('moving');
  }, [open, still, h]);
  useEffect(() => {
    if (phase !== 'moving') return;
    if (!open) h.value = withTiming(0, { duration: MS, easing: Easing.out(Easing.cubic) });
    const done = setTimeout(() => setPhase(open ? 'open' : 'shut'), MS + 40);
    return () => clearTimeout(done);
  }, [phase, open, h]);
  const style = useAnimatedStyle(() => ({ height: h.value }));
  if (phase === 'shut') return null;
  const moving = phase === 'moving';
  return (
    <Animated.View style={moving ? [{ overflow: 'hidden' }, style] : { height: 'auto' }}>
      <View
        onLayout={(e) => {
          full.current = e.nativeEvent.layout.height;
          if (moving && open) h.value = withTiming(full.current, { duration: MS, easing: Easing.out(Easing.cubic) });
        }}
        style={moving ? { position: 'absolute', top: 0, left: 0, right: 0 } : null}>
        {children}
      </View>
    </Animated.View>
  );
}
