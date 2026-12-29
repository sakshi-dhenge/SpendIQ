import { useEffect, useRef } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { Easing, FadeIn, FadeOut, SlideInUp, SlideOutUp, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import type { Nudge, Pill } from '../guard/types.ts';
import { momentCopy } from '../i18n/moment.ts';
import { T, useReducedMotion } from '../ui/kit.tsx';
import { NightButton } from '../ui/night.tsx';
import { night, outside, PAD, radius } from '../ui/tokens.ts';

/** As in `PauseWindow.kt`. */
const STAYS = 5000;
/** A large rupee sign has room of its own on its left. Without this it stands a little inside the words below it. */
const OPTICAL = -2;

/**
 * A shop has opened while its budget is over, and they asked for this moment before going in. One number, what else the money
 * is for, and one way out. It asks nothing: left alone, it goes by itself. A tap beside it lets them straight in.
 */
export function Pause({ says, tone, top, onGo, onLeave }: { says: Nudge; tone: Pill['tone']; top: number; onGo: () => void; onLeave: () => void }) {
  const reduced = useReducedMotion();
  const left = useSharedValue(1);
  const go = useRef(onGo);
  go.current = onGo;
  useEffect(() => {
    left.value = withTiming(0, { duration: STAYS, easing: Easing.linear });
    const id = setTimeout(() => go.current(), STAYS);
    return () => clearTimeout(id);
  }, [left]);
  const time = useAnimatedStyle(() => ({ transform: [{ scaleX: left.value }] }));
  const [before, amount, after] = says.title.split(/(₹[\d,.]+)/);
  return (
    <Animated.View entering={reduced ? undefined : FadeIn.duration(220)} exiting={reduced ? undefined : FadeOut.duration(200)} style={{ position: 'absolute', inset: 0 }}>
      <Pressable accessibilityLabel="Go on" onPress={onGo} style={{ position: 'absolute', inset: 0, backgroundColor: outside.veil }} />
      <Animated.View accessibilityLiveRegion="polite" entering={reduced ? undefined : SlideInUp.duration(460).easing(Easing.bezier(0.2, 0.9, 0.25, 1))} exiting={reduced ? undefined : SlideOutUp.duration(220)} style={{ marginTop: top, marginHorizontal: 8, borderRadius: radius.night, backgroundColor: night.bg, borderWidth: 1, borderColor: night.rim, padding: PAD + 6, overflow: 'hidden' }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
          <T size="hero" w="s" color={tone === 'over' ? night.over : night.low} style={{ marginLeft: OPTICAL }}>{amount ?? before}</T>
          <T size="small" color={night.sub}>{says.days}</T>
        </View>
        {amount ? <T size="big" w="m" color={night.ink}>{after.trim()}</T> : null}
        <T color={night.sub} style={{ marginTop: 8, marginBottom: 24 }}>{says.pause}</T>
        <NightButton label={momentCopy['en-IN'].notToday} kind="light" onPress={onLeave} />
        <Animated.View style={[{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 3, backgroundColor: night.sub, transformOrigin: '0% 50%' }, time]} />
      </Animated.View>
    </Animated.View>
  );
}
