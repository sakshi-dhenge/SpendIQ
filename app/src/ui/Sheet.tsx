import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { BackHandler, Platform, Pressable, StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture, type PanGestureConfig } from 'react-native-gesture-handler';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { useCopy } from '../i18n/useCopy.ts';
import { useReducedMotion } from './kit.tsx';
import { c, EDGE, PAD, radius } from './tokens.ts';

/** Pulled this far, or thrown, it goes. */
const FAR = 84;
const FAST = 700;

/** A card that comes up from the bottom over the page. It follows the finger down, and closes on a tap outside, a pull or Back. */
export function Sheet({ children, onClose }: { children: ReactNode; onClose: () => void }) {
  const still = useReducedMotion();
  const inset = useSafeAreaInsets();
  const { copy } = useCopy();
  const [height, setHeight] = useState(0);
  /** 1 is out of sight, 0 is in place. */
  const away = useSharedValue(1);
  const pulled = useSharedValue(0);
  const going = useRef(false);
  useEffect(() => { if (height && !going.current) away.value = still ? 0 : withSpring(0, { damping: 26, stiffness: 250, mass: 0.85 }); }, [!height, still, away]);
  const close = () => {
    if (going.current) return;
    going.current = true;
    if (still) return onClose();
    away.value = withTiming(1, { duration: 230, easing: Easing.in(Easing.quad) }, (done) => { if (done) scheduleOnRN(onClose); });
  };
  const shut = useRef(close);
  shut.current = close;
  const [leave] = useState(() => () => shut.current());
  useFocusEffect(useCallback(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { leave(); return true; });
    return () => sub.remove();
  }, [leave]));
  const config: PanGestureConfig & { touchAction?: 'none' } = {
    touchAction: Platform.OS === 'web' ? 'none' : undefined,
    activeOffsetY: [-12, 8],
    failOffsetX: [-14, 14],
    onUpdate: (e) => { 'worklet'; pulled.value = e.translationY > 0 ? e.translationY : e.translationY / 8; },
    onDeactivate: (e) => {
      'worklet';
      if (e.translationY > FAR || e.velocityY > FAST) scheduleOnRN(leave);
      else pulled.value = withSpring(0, { damping: 24, stiffness: 260, mass: 0.8 });
    },
  };
  const pull = usePanGesture(config);
  const down = height + inset.bottom + 24;
  const dim = useAnimatedStyle(() => ({ opacity: Math.max(0, Math.min(1, 1 - away.value)) * (1 - Math.max(0, pulled.value) / (down * 1.6)) }), [down]);
  const card = useAnimatedStyle(() => ({ opacity: height ? 1 : 0, transform: [{ translateY: away.value * down + pulled.value }] }), [down, height]);
  return (
    <View style={{ flex: 1, justifyContent: 'flex-end', overflow: 'hidden' }}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: c.dim }, dim]}><Pressable accessibilityLabel={copy.close} onPress={close} style={{ flex: 1 }} /></Animated.View>
      <GestureDetector gesture={pull} touchAction="none">
        <Animated.View accessibilityViewIsModal onLayout={(e) => setHeight(e.nativeEvent.layout.height)} style={[{ marginHorizontal: EDGE, marginBottom: Math.max(EDGE, inset.bottom), borderRadius: radius.sheet, backgroundColor: c.page, paddingHorizontal: PAD, paddingTop: 8, paddingBottom: PAD }, card]}>
          <View style={{ width: 40, height: 4, borderRadius: radius.full, backgroundColor: c.step, alignSelf: 'center', marginBottom: 16 }} />
          {children}
        </Animated.View>
      </GestureDetector>
    </View>
  );
}
