import { useEffect, useState, type ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming, type SharedValue } from 'react-native-reanimated';
import type { Ledger } from '../../core/ask.ts';
import type { Lang } from '../../core/types.ts';
import { COLUMN, T } from '../../ui/kit.tsx';
import { Row } from '../../ui/Row.tsx';
import { Payments } from './Rows.tsx';

/** How thick a bar is on a picture of its own, under its title. */
export const BAR = 16;
export const hidden = { accessible: false, importantForAccessibility: 'no-hide-descendants', 'aria-hidden': true } as const;

/** A picture draws itself once, in the order it is read, after its card has come in. Everything on it moves with this one value. */
const DRAWS = { wait: 140, takes: 520 };
export function useDraw(still: boolean) {
  const at = useSharedValue(still ? 1 : 0);
  useEffect(() => { at.value = still ? 1 : withDelay(DRAWS.wait, withTiming(1, { duration: DRAWS.takes, easing: Easing.linear })); }, [still, at]);
  return at;
}
export type At = SharedValue<number>;
/** The share of the whole that one of `of` parts takes, so that the first is done before the last begins to end. */
const LENGTH = 0.55;
export const turnOf = (i: number, of: number): [number, number] => { const from = of > 1 ? ((1 - LENGTH) * i) / (of - 1) : 0; return [from, from + LENGTH]; };

/** A part that grows out from where it starts. */
export function Drawn({ at, turn: [from, to], out, style, children }: { at: At; turn: [number, number]; out: 'left' | 'right' | 'bottom'; style?: StyleProp<ViewStyle>; children?: ReactNode }) {
  const grow = useAnimatedStyle(() => {
    const t = Math.min(1, Math.max(0, (at.value - from) / (to - from)));
    const k = Math.max(0.001, 1 - (1 - t) ** 3);
    return { transform: [out === 'bottom' ? { scaleY: k } : { scaleX: k }] };
  }, [from, to, out]);
  return <Animated.View style={[{ transformOrigin: out }, style, grow]}>{children}</Animated.View>;
}
/** Words that belong to a part, once it is there. */
export function Said({ at, from, touch, style, children }: { at: At; from: number; /** It holds something to press. */ touch?: boolean; style?: StyleProp<ViewStyle>; children: ReactNode }) {
  const shown = useAnimatedStyle(() => ({ opacity: Math.min(1, Math.max(0, (at.value - from) / Math.max(0.01, 1 - from))) }), [from]);
  return <Animated.View pointerEvents={touch ? 'auto' : 'none'} style={[style, shown]}>{children}</Animated.View>;
}

/** What the picture found, on top of it. */
export const Title = ({ children }: { children: string }) => <T w="s" accessibilityRole="header">{children}</T>;

/** Under a picture: what was touched, and its payments when the row is opened. */
export function Picked({ name, note, right, ids, ledger, lang }: { name: string; note?: string; right?: string; ids: string[]; ledger: Ledger; lang: Lang }) {
  const [open, setOpen] = useState(false);
  return (
    <Row title={name} note={note} right={right ? <T w="s" style={COLUMN}>{right}</T> : undefined} {...(ids.length && { open, onPress: () => setOpen(!open) })}>
      {ids.length ? <View><Payments key={ids[0]} ids={ids} l={ledger} lang={lang} /></View> : null}
    </Row>
  );
}
