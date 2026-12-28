import { useIsFocused } from 'expo-router';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import type { DayPart } from '../brain/now.ts';
import { useReducedMotion } from '../ui/kit.tsx';
import { SKIES } from './sky.ts';

/** The clouds are painted this much wider than the sky on each side, as a share of its width. The sky cuts them, or the page could be moved sideways by as much. */
const SPARE = 36 / 390;
/** Pulling the page down shows more sky, never a white gap. */
const ABOVE = 600;
/** The skies on the way to each part of the day. */
const WAY: Record<DayPart, DayPart[]> = { morning: ['night', 'morning'], day: ['morning', 'day'], evening: ['morning', 'day', 'evening'], night: ['morning', 'day', 'evening', 'night'] };

/**
 * The sky for this part of the day, behind the top of a page. Its clouds glide in and come to rest: a movement that never
 * ends would keep the screen drawing 120 times a second. `scroll` lets it leave a little slower than the page does.
 * `day` is how much of the day has passed on screen: from 0, dawn, to 1, now.
 */
export function Sky({ part, scroll, day }: { part: DayPart; scroll?: SharedValue<number>; day?: SharedValue<number> }) {
  const still = useReducedMotion();
  const focused = useIsFocused();
  const [width, setWidth] = useState(0);
  const [last, setLast] = useState<DayPart>();
  const before = useRef(part);
  const fade = useSharedValue(1);
  const glide = useSharedValue(still ? 1 : 0);
  const glided = useRef<DayPart>(undefined);

  useEffect(() => {
    if (before.current === part) return;
    setLast(before.current);
    before.current = part;
    fade.value = 0;
    fade.value = withTiming(1, { duration: still ? 200 : 1100, easing: Easing.inOut(Easing.quad) });
  }, [part, still, fade]);
  useEffect(() => {
    // Once for each sky. Starting over on every return would snap the clouds back in full view.
    if (still || !focused || glided.current === part) return;
    glided.current = part;
    glide.value = 0;
    glide.value = withTiming(1, { duration: 5000, easing: Easing.out(Easing.cubic) });
  }, [focused, part, still, glide]);

  const way = day && !still ? WAY[part] : last && last !== part ? [last, part] : [part];
  const spare = width * SPARE;
  const page = useAnimatedStyle(() => ({ transform: [{ translateY: (scroll?.value ?? 0) * 0.38 }] }));
  const drift = useAnimatedStyle(() => ({ transform: [{ translateX: spare * 0.85 * (glide.value - 1) }, { translateY: (scroll?.value ?? 0) * 0.12 }] }));
  const arrive = useAnimatedStyle(() => ({ opacity: fade.value }));
  return (
    <View pointerEvents="none" accessible={false} importantForAccessibility="no-hide-descendants" onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]}>
      <Animated.View style={[StyleSheet.absoluteFill, page]}>
        {way.map((p, i) => (
          <Layer key={p} i={i} of={way.length} day={day} fade={i && i === way.length - 1 ? fade : undefined}>
            <View style={{ position: 'absolute', top: -ABOVE, left: 0, right: 0, height: ABOVE + 1, backgroundColor: SKIES[p].top }} />
            <Image source={SKIES[p].sky} resizeMode="stretch" fadeDuration={0} style={fill} />
          </Layer>
        ))}
        {width ? <Animated.View style={[{ position: 'absolute', top: 0, bottom: 0, left: -spare, width: width + spare * 2 }, drift]}><Animated.View key={part} style={[StyleSheet.absoluteFill, arrive]}><Image source={SKIES[part].clouds} resizeMode="stretch" fadeDuration={0} style={fill} /></Animated.View></Animated.View> : null}
      </Animated.View>
    </View>
  );
}
const fill = { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' } as const;

/** One sky on the way. It comes up over the one before it, and isn't drawn at all once the next one covers it. */
function Layer({ i, of, day, fade, children }: { i: number; of: number; day?: SharedValue<number>; fade?: SharedValue<number>; children: ReactNode }) {
  const style = useAnimatedStyle(() => {
    const at = (day ? day.value : 1) * (of - 1) - i;
    const shown = i === 0 ? 1 : Math.max(0, Math.min(1, at + 1));
    return { opacity: at >= 1 && (!day || day.value < 1) ? 0 : shown * (fade?.value ?? 1) };
  }, [i, of]);
  return <Animated.View style={[StyleSheet.absoluteFill, style]}>{children}</Animated.View>;
}
