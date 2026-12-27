import { createContext, useCallback, useContext, useRef } from 'react';
import type { ViewInstance } from 'react-native';
import Animated, { Easing, scrollTo, useAnimatedReaction, useAnimatedRef, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';

/** How a row opens. The page moves with it, so both have to take the same time. */
export const OPENS = 300;
export const EASE = Easing.out(Easing.cubic);
/** Kept free under what opened, and above the row it belongs to. */
const UNDER = 28;
const OVER = 130;

type Reveal = (top: number, height: number) => void;
export const RevealContext = createContext<Reveal | undefined>(undefined);

/** For the page: when a row near the bottom opens, the page moves up with it, so what opened is never left under the edge. */
export function usePageReveal(y: SharedValue<number>, still: boolean) {
  const ref = useAnimatedRef<Animated.ScrollView>();
  const from = useSharedValue(0);
  const by = useSharedValue(0);
  const p = useSharedValue(0);
  useAnimatedReaction(() => p.value, (v) => { if (by.value > 0) scrollTo(ref, 0, from.value + by.value * v, false); });
  const reveal = useCallback<Reveal>((top, height) => {
    (ref.current as unknown as ViewInstance | null)?.measureInWindow((_x, start, _w, tall) => {
      const move = Math.min(top + height + UNDER - (start + tall), top - start - OVER);
      if (move <= 0) return;
      from.value = y.value;
      by.value = move;
      p.value = 0;
      p.value = withTiming(1, { duration: still ? 1 : OPENS, easing: EASE });
    });
  }, [ref, y, from, by, p, still]);
  /** A finger on the page takes over. */
  const letGo = () => { 'worklet'; by.value = 0; };
  return { ref, reveal, letGo };
}

/** For what opens: called once its height is known. */
export function useReveal() {
  const reveal = useContext(RevealContext);
  const box = useRef<ViewInstance>(null);
  const show = (height: number) => { if (reveal) box.current?.measureInWindow((_x, top) => reveal(top, height)); };
  return { box, show };
}
