import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import { rupees } from '../core/format.ts';
import { useReducedMotion } from './kit.tsx';
import { c, font } from './tokens.ts';

/** How far each glyph of Figtree SemiBold moves the next one, in thousandths of the size. With these, digits can travel without being measured. */
const ADVANCE: Record<string, number> = { 0: 645, 1: 419, 2: 571, 3: 551, 4: 628, 5: 578, 6: 574, 7: 548, 8: 613, 9: 574, ',': 245, '₹': 609, '-': 411 };
const TRACK = -0.03;
const SPRING = { damping: 22, stiffness: 210, mass: 0.9 };

const wide = (s: string) => [...s].reduce((n, ch) => n + (ADVANCE[ch] ?? 600) / 1000 + TRACK, 0) - TRACK;
/** The size at which an amount fits its room. */
export const fitted = (value: number, size: number, width: number) => Math.min(size, Math.floor(width / wide(rupees(value))));

type Turn = { n: number; down: boolean; glyphs: [string, string] };

/** One place in the number. The new digit waits out of sight in the other slot, then both turn together. */
function Place({ glyph, x, size, color, delay, down, still, here }: { glyph: string; x: number; size: number; color: string; delay: number; down: boolean; still: boolean; /** Part of the number the page opened with, so it is there from the first moment. */ here: boolean }) {
  const [turn, setTurn] = useState<Turn>({ n: 0, down, glyphs: [glyph, ''] });
  const at = useSharedValue(still || here ? 0 : -1);
  const left = useSharedValue(x);
  if (turn.glyphs[turn.n % 2] !== glyph) {
    const n = turn.n + 1;
    setTurn({ n, down, glyphs: n % 2 ? [turn.glyphs[0], glyph] : [glyph, turn.glyphs[1]] });
  }
  useEffect(() => {
    if (still) at.value = turn.n;
    else at.value = withDelay(delay, withTiming(turn.n, { duration: 480, easing: Easing.bezier(0.3, 0, 0.1, 1) }));
  }, [turn.n, still, at, delay]);
  useEffect(() => { left.value = still ? x : withSpring(x, SPRING); }, [x, still, left]);
  const place = useAnimatedStyle(() => ({ transform: [{ translateX: left.value }] }));
  return (
    <Animated.View style={[{ position: 'absolute', left: 0, top: 0, width: size, height: size * 1.12, overflow: 'hidden' }, place]}>
      <Slot slot={0} at={at} glyph={turn.glyphs[0]} down={turn.down} size={size} color={color} />
      <Slot slot={1} at={at} glyph={turn.glyphs[1]} down={turn.down} size={size} color={color} />
    </Animated.View>
  );
}

function Slot({ slot, at, glyph, down, size, color }: { slot: 0 | 1; at: SharedValue<number>; glyph: string; down: boolean; size: number; color: string }) {
  const style = useAnimatedStyle(() => {
    // Each slot is on show at every second turn: how far away is its nearest one?
    const near = Math.round((at.value - slot) / 2) * 2 + slot;
    const d = near - at.value;
    return { opacity: Math.max(0, 1 - Math.abs(d) * 1.7), transform: [{ translateY: d * size * 0.9 * (down ? -1 : 1) }] };
  });
  return (
    <Animated.Text allowFontScaling={false} style={[{ position: 'absolute', left: 0, top: 0, width: size, fontFamily: font.s, fontSize: size, lineHeight: size * 1.12, color, includeFontPadding: false }, style]}>
      {glyph}
    </Animated.Text>
  );
}

/** The one big number on a page. Each digit turns over on its own when the money changes, and the rest slide to make room. */
export function Rolling({ value, size, width, color = c.ink, quick }: { value: number; size: number; /** The room it has. A longer number is set smaller. */ width: number; color?: string; /** Follows a finger, so it changes at once. */ quick?: boolean }) {
  const reduced = useReducedMotion();
  const still = reduced || !!quick;
  const before = useRef(value);
  const down = value < before.current;
  const [opening, setOpening] = useState(true);
  useEffect(() => { before.current = value; }, [value]);
  const rise = useSharedValue(still ? 1 : 0);
  useEffect(() => { setOpening(false); if (!still) rise.value = withTiming(1, { duration: 420, easing: Easing.out(Easing.cubic) }); }, []);
  const arrive = useAnimatedStyle(() => ({ opacity: 0.2 + 0.8 * rise.value, transform: [{ translateY: 8 * (1 - rise.value) }] }));
  const text = rupees(value);
  const fits = fitted(value, size, width);
  let x = 0;
  return (
    <View accessible accessibilityRole="header" accessibilityLabel={text} style={{ height: size * 1.12, width: Math.ceil(wide(text) * fits), justifyContent: 'flex-end' }}>
      <Animated.View style={[{ height: fits * 1.12 }, arrive]}>
        {[...text].map((glyph, i, all) => {
          const at = x;
          x += ((ADVANCE[glyph] ?? 600) / 1000 + TRACK) * fits;
          // Counted from the right, so the hundreds stay the hundreds when a digit comes or goes on the left.
          return <Place key={glyph === '₹' || glyph === '-' ? glyph : all.length - i} glyph={glyph} x={at} size={fits} color={color} delay={(all.length - 1 - i) * 26} down={down} still={still} here={opening} />;
        })}
      </Animated.View>
    </View>
  );
}
