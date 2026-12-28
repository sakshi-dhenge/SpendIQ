import { router, type Href } from 'expo-router';
import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { FadeOut, SlideInUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { nudgeCopy } from '../i18n/nudges.ts';
import { useBanner } from '../nudges/banner.ts';
import { useStore } from '../state/store.ts';
import { Icon } from '../ui/Icon.tsx';
import { T, Tap, useReducedMotion } from '../ui/kit.tsx';
import { EDGE, night, PAD, radius } from '../ui/tokens.ts';

const STAYS_MS = 9000;
const hide = () => useBanner.setState({ nudge: undefined });

/** A nudge as it would reach the lock screen, in the coach's black. */
export function NudgeBanner() {
  const nudge = useBanner((s) => s.nudge);
  const lang = useStore((s) => s.profile.lang);
  const inset = useSafeAreaInsets();
  const reduced = useReducedMotion();
  useEffect(() => {
    if (!nudge) return;
    const id = setTimeout(hide, STAYS_MS);
    return () => clearTimeout(id);
  }, [nudge]);
  if (!nudge) return null;
  const open = () => { hide(); router.navigate(nudge.route as Href); };
  return (
    <Animated.View accessibilityLiveRegion="polite" entering={reduced ? undefined : SlideInUp.duration(320)} exiting={reduced ? undefined : FadeOut.duration(140)} style={{ position: 'absolute', top: Math.max(inset.top, 8) + 4, left: EDGE, right: EDGE, backgroundColor: night.bg, borderRadius: radius.card, flexDirection: 'row', alignItems: 'flex-start' }}>
      <Tap onPress={open} style={{ flex: 1, paddingLeft: PAD, paddingVertical: PAD, gap: 4 }}>
        <T w="s" size="big" color={night.ink}>{nudge.title}</T>
        <T color={night.sub}>{nudge.body}</T>
      </Tap>
      <View style={{ padding: 4 }}>
        <Tap accessibilityLabel={nudgeCopy(lang).settings.close} onPress={hide} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><Icon name="close" size={18} color={night.sub} /></Tap>
      </View>
    </Animated.View>
  );
}
