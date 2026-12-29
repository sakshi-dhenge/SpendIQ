import { usePathname } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { didCopy } from '../i18n/did.ts';
import { forgetDid, useJustDid } from '../state/justDid.ts';
import { useStore } from '../state/store.ts';
import { Chip, T, useReducedMotion } from '../ui/kit.tsx';
import { c, EDGE, PAD, radius } from '../ui/tokens.ts';

const STAYS_MS = 6000;
/** Clears the bar under the main pages, and the button some others keep in the same place. */
const OVER = 72;
/** Pages with nothing at the bottom, where it would hang in the air. */
const OPEN = /^\/(add|helper|repeats|where|category)/;

/** Cards that come up from the bottom, with something to tap just where it hangs. */
const SHEET = /^\/(skip|wallet|payment|money|mail|how|language)$/;

/** Says what was just done, with Undo beside it, at the bottom of every page. */
export function JustDid() {
  const { said } = useJustDid();
  const lang = useStore((s) => s.profile.lang);
  const still = useReducedMotion();
  const inset = useSafeAreaInsets();
  const path = usePathname();
  const over = OPEN.test(path) ? 0 : OVER;
  useEffect(() => { if (SHEET.test(path)) forgetDid(); }, [path]);
  /** The words stay while the card leaves. */
  const [shown, setShown] = useState(said);
  if (said && said !== shown) setShown(said);
  const p = useSharedValue(0);
  useEffect(() => {
    if (!said) {
      p.value = withTiming(0, { duration: still ? 0 : 180 }, (done) => { if (done) scheduleOnRN(setShown, undefined); });
      return;
    }
    p.value = still ? 1 : withSpring(1, { damping: 22, stiffness: 260, mass: 0.8 });
    const id = setTimeout(forgetDid, STAYS_MS);
    return () => clearTimeout(id);
  }, [said, still, p]);
  const style = useAnimatedStyle(() => ({ opacity: Math.min(1, p.value * 1.4), transform: [{ translateY: 24 * (1 - p.value) }] }));
  if (!shown) return null;
  // The card is still there while it leaves, so a second tap must not undo twice.
  const back = () => { if (useJustDid.getState().said !== shown) return; forgetDid(); shown.undo?.(); };
  return (
    <Animated.View accessibilityLiveRegion="polite" pointerEvents="box-none" style={[{ position: 'absolute', left: EDGE, right: EDGE, bottom: Math.max(inset.bottom, 12) + (shown.over ?? over) }, style]}>
      <View style={{ minHeight: 56, borderRadius: radius.card, backgroundColor: c.page, boxShadow: `0 8px 24px ${c.shade}`, paddingLeft: PAD, paddingRight: 8, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <T w="m" style={{ flex: 1 }}>{shown.text}</T>
        {shown.undo ? <Chip label={didCopy[lang].undo} onPress={back} /> : null}
      </View>
    </Animated.View>
  );
}
