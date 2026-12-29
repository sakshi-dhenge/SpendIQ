import { useEffect, useRef, useState, type ReactNode } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { rupees } from '../core/format.ts';
import { Icon, type IconName } from './Icon.tsx';
import { COLUMN, Hair, T, Tap, useReducedMotion, type Size } from './kit.tsx';
import { LEAST, layersOf } from './layers.ts';
import { EASE } from './reveal.ts';
import { c } from './tokens.ts';
import { Turn, Unfold } from './Unfold.tsx';

export const MOVES = 700;
const WIDE = 10, GAP = 3;

/** Amounts on their way to new ones, together, so that what leaves one is in another at every moment. `grow` starts them at nothing. */
export function useMoving(to: number[], grow?: boolean): number[] {
  const still = useReducedMotion();
  const [at, setAt] = useState(() => (grow && !still ? to.map(() => 0) : to));
  const now = useRef(at);
  now.current = at;
  useEffect(() => {
    const from = to.map((_, i) => now.current[i] ?? 0);
    if (still || to.every((n, i) => n === from[i])) { setAt(to); return; }
    let frame = 0;
    const began = Date.now();
    const step = () => {
      const k = Math.min(1, (Date.now() - began) / MOVES);
      const z = 1 - (1 - k) ** 3;
      const go = from.map((x, i) => x + (to[i]! - x) * z);
      const whole = go.map(Math.round);
      // The last one takes what rounding leaves over, so they add up all the way.
      if (whole.length > 1) whole[whole.length - 1] = Math.round(go.reduce((a, b) => a + b, 0)) - whole.slice(0, -1).reduce((a, b) => a + b, 0);
      setAt(k < 1 ? whole : to);
      if (k < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [to.join(), still]);
  return at.length === to.length ? at : to;
}

/** A size that glides to where it belongs. The first one is simply there. */
export function useGlide(to: number) {
  const still = useReducedMotion();
  const at = useSharedValue(to);
  const placed = useRef(false);
  useEffect(() => {
    if (!to) return;
    at.value = placed.current && !still ? withTiming(to, { duration: MOVES, easing: Easing.out(Easing.cubic) }) : to;
    placed.current = true;
  }, [to, still, at]);
  return at;
}

export type Part = {
  id: string; name: string; amount: number; colour: string;
  /** What it takes of the bank, when that isn't the amount beside it. */
  size?: number;
  icon?: IconName; ink?: string; quiet?: boolean; big?: Size; note?: { text: string; colour?: string };
  onPress?: () => void; /** Whether `inside` is on show. */ open?: boolean; inside?: ReactNode;
};

/**
 * The bank from top to bottom: one slim column in as many colours as the money has uses, and beside each part its name
 * and amount. A part is as tall as its share, so money that moves from one to another is seen moving. A colour means the
 * same on every page: the greys are needed, light green could be kept, and green is kept.
 */
export function BankLevel({ parts, tall }: { parts: Part[]; /** All parts together. */ tall: number }) {
  const heights = layersOf(parts.map((p) => p.size ?? p.amount), tall);
  const amounts = useMoving(parts.map((p) => p.amount), true);
  return <View style={{ gap: GAP }}>{parts.map((p, i) => <Line key={p.id} part={p} amount={amounts[i]!} to={heights[i]!} at={i} last={i === parts.length - 1} />)}</View>;
}

function Line({ part: p, amount, to, at: i, last }: { part: Part; amount: number; to: number; at: number; last: boolean }) {
  const still = useReducedMotion();
  const height = useGlide(to);
  const come = useSharedValue(still ? 1 : 0);
  useEffect(() => { come.value = still ? 1 : withDelay(i * 110, withTiming(1, { duration: 340, easing: EASE })); }, [still, come, i]);
  const box = useAnimatedStyle(() => ({ minHeight: height.value }));
  const pour = useAnimatedStyle(() => ({ transform: [{ scaleY: come.value }] }));
  const words = useAnimatedStyle(() => ({ opacity: come.value, transform: [{ translateY: 6 * (1 - come.value) }] }));
  const ink = p.ink ?? (p.quiet ? c.sub : undefined);
  const opens = p.open !== undefined;
  const line = (
    <>
      {p.icon ? <Icon name={p.icon} size={20} color={ink} /> : null}
      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <T w={p.quiet ? 'r' : 'm'} color={ink} style={{ flexShrink: 1 }}>{p.name}</T>
          {opens ? <Turn open={!!p.open} /> : p.onPress ? <Icon name="next" size={16} color={c.faint} /> : null}
        </View>
        {p.note ? <T size="small" color={p.note.colour ?? c.sub}>{p.note.text}</T> : null}
      </View>
      <T size={p.big ?? 'big'} w="s" color={p.quiet ? undefined : ink} style={COLUMN}>{rupees(amount)}</T>
    </>
  );
  const shape = { flexGrow: 1, flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: LEAST - 1 } as const;
  const said = [p.name, rupees(p.amount), p.note?.text].filter(Boolean).join(', ');
  return (
    <Animated.View style={[{ flexDirection: 'row', gap: 16 }, box]}>
      <Animated.View style={[{ width: WIDE, backgroundColor: (p.size ?? p.amount) > 0 ? p.colour : c.track, transformOrigin: 'top', ...(i ? null : { borderTopLeftRadius: WIDE / 2, borderTopRightRadius: WIDE / 2 }), ...(last ? { borderBottomLeftRadius: WIDE / 2, borderBottomRightRadius: WIDE / 2 } : null) }, pour]} />
      <Animated.View style={[{ flex: 1 }, words]}>
        {i ? <Hair /> : null}
        {p.onPress ? <Tap accessibilityLabel={said} {...(opens ? { accessibilityState: { expanded: p.open }, 'aria-expanded': p.open } : null)} onPress={p.onPress} style={shape}>{line}</Tap>
          : <View accessible accessibilityLabel={said} style={shape}>{line}</View>}
        {p.inside ? <Unfold open={!!p.open}>{p.inside}</Unfold> : null}
      </Animated.View>
    </Animated.View>
  );
}

/** What the level divides: the name at the left, the whole amount at the right. */
export function LevelTop({ name, amount, colour, onPress }: { name: string; amount: number; colour?: string; onPress?: () => void }) {
  const inside = <><T size="big" w="s" accessibilityRole="header">{name}</T><T size="h1" w="s" color={colour} style={COLUMN}>{rupees(amount)}</T></>;
  const shape = { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 } as const;
  return onPress ? <Tap accessibilityLabel={`${name}, ${rupees(amount)}`} hitSlop={8} onPress={onPress} style={shape}>{inside}</Tap> : <View style={shape}>{inside}</View>;
}
