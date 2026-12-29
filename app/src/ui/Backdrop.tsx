import { useIsFocused } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useReducedMotion } from './kit.tsx';
import { useLook } from './useLook.ts';

/** One painted sky for a light page and the same one at night for a dark page. Each ends in the page's own colour. */
const SKIES = {
  light: { sky: require('../../assets/sky/evening.webp'), clouds: require('../../assets/sky/evening-clouds.webp') },
  dark: { sky: require('../../assets/sky/night.webp'), clouds: require('../../assets/sky/night-clouds.webp') },
};
/** The clouds are painted this much wider than the sky on each side, as a share of its width. */
const SPARE = 36 / 390;

/** The sky behind every page. Its clouds glide in once and come to rest: a movement that never ends would keep the screen drawing 120 times a second. */
export function Backdrop() {
  const { sky, clouds } = SKIES[useLook()];
  const still = useReducedMotion();
  const focused = useIsFocused();
  const [width, setWidth] = useState(0);
  const glide = useSharedValue(still ? 1 : 0);
  const glided = useRef(false);
  useEffect(() => {
    // Starting over on every return would snap the clouds back in full view.
    if (still || !focused || glided.current) return;
    glided.current = true;
    glide.value = withTiming(1, { duration: 5000, easing: Easing.out(Easing.cubic) });
  }, [focused, still, glide]);
  const spare = width * SPARE;
  const drift = useAnimatedStyle(() => ({ transform: [{ translateX: spare * 0.85 * (glide.value - 1) }] }));
  return (
    <View pointerEvents="none" accessible={false} importantForAccessibility="no-hide-descendants" onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]}>
      <Image source={sky} resizeMode="stretch" fadeDuration={0} style={fill} />
      {width ? <Animated.View style={[{ position: 'absolute', top: 0, bottom: 0, left: -spare, width: width + spare * 2 }, drift]}><Image source={clouds} resizeMode="stretch" fadeDuration={0} style={fill} /></Animated.View> : null}
    </View>
  );
}
const fill = { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' } as const;
