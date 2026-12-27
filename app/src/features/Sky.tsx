import { useIsFocused } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import type { DayPart } from '../brain/now.ts';
import { useReducedMotion } from '../ui/kit.tsx';
import { SKIES } from './sky.ts';

/** The clouds are painted this much wider than the sky on each side, as a share of its width. */
const SPARE = 36 / 390;
/** Pulling the page down shows more sky, never a white gap. */
const ABOVE = 600;

/**
 * The sky for this part of the day, behind the top of a page. Its clouds glide in and come to rest: a movement that never
 * ends would keep the screen drawing 120 times a second. `scroll` lets it leave a little slower than the page does.
 */
export function Sky({ part, scroll }: { part: DayPart; scroll?: SharedValue<number> }) {
  const still = useReducedMotion();
  const focused = useIsFocused();
  const [width, setWidth] = useState(0);
  const [last, setLast] = useState<DayPart>();
  const before = useRef(part);
  const fade = useSharedValue(1);
  const glide = useSharedValue(still ? 1 : 0);

  useEffect(() => {
    if (before.current === part) return;
    setLast(before.current);
    before.current = part;
    fade.value = 0;
    fade.value = withTiming(1, { duration: still ? 200 : 1100, easing: Easing.inOut(Easing.quad) });
  }, [part, still, fade]);
  useEffect(() => {
    if (still || !focused) return;
    glide.value = 0;
    glide.value = withTiming(1, { duration: 9000, easing: Easing.out(Easing.cubic) });
  }, [focused, part, still, glide]);

  const spare = width * SPARE;
  const page = useAnimatedStyle(() => ({ transform: [{ translateY: (scroll?.value ?? 0) * 0.38 }] }));
  const drift = useAnimatedStyle(() => ({ transform: [{ translateX: spare * 0.85 * (glide.value - 1) }, { translateY: (scroll?.value ?? 0) * 0.12 }] }));
  const arrive = useAnimatedStyle(() => ({ opacity: fade.value }));
  const { sky, clouds, top } = SKIES[part];
  return (
    <View pointerEvents="none" accessible={false} importantForAccessibility="no-hide-descendants" onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={StyleSheet.absoluteFill}>
      <Animated.View style={[StyleSheet.absoluteFill, page]}>
        {last && last !== part ? <Image source={SKIES[last].sky} resizeMode="stretch" fadeDuration={0} style={fill} /> : null}
        <Animated.View style={[StyleSheet.absoluteFill, arrive]}>
          <View style={{ position: 'absolute', top: -ABOVE, left: 0, right: 0, height: ABOVE + 1, backgroundColor: top }} />
          <Image source={sky} resizeMode="stretch" fadeDuration={0} style={fill} />
          {width ? <Animated.View style={[{ position: 'absolute', top: 0, bottom: 0, left: -spare, width: width + spare * 2 }, drift]}><Image source={clouds} resizeMode="stretch" fadeDuration={0} style={fill} /></Animated.View> : null}
        </Animated.View>
      </Animated.View>
    </View>
  );
}
const fill = { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' } as const;
