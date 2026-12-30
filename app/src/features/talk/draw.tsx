import { useEffect, useRef, useState, type ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { usePanGesture, type PanGestureConfig } from 'react-native-gesture-handler';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import type { Ledger } from '../../core/ask.ts';
import type { Lang } from '../../core/types.ts';
import { COLUMN, T, Tap } from '../../ui/kit.tsx';
import { Row } from '../../ui/Row.tsx';
import { c, radius, tall } from '../../ui/tokens.ts';
import { Turn } from '../../ui/Unfold.tsx';
import { Payments } from './Rows.tsx';

/** How thick a bar is on a picture of its own, under its title. */
export const BAR = 12;
/** The pieces of one bar read as one: only its two ends are round, and the cuts between them are straight. */
export const ends = (i: number, of: number) => { const [out, cut] = [radius.mark, radius.mark / 4]; const [l, r] = [i ? cut : out, i < of - 1 ? cut : out]; return { borderTopLeftRadius: l, borderBottomLeftRadius: l, borderTopRightRadius: r, borderBottomRightRadius: r }; };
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

/** What the picture found, on top of it. The answer over the card leads, so this is quieter. */
export const Title = ({ children }: { children: string }) => <T w="m" accessibilityRole="header">{children}</T>;

/** A name and an amount in a list. All names are one size, so they stand in line and on one line. All amounts are one size too, so they stand under each other. The first one, the largest or the best, has the weight. */
export const Named = ({ first, children }: { first?: boolean; children: string }) => <T w={first ? 's' : 'r'} numberOfLines={2} style={{ flexShrink: 1 }}>{children}</T>;
export const Worth = ({ first, color, children }: { first?: boolean; color?: string; children: string }) => <T w={first ? 's' : 'm'} color={color ?? c.ink} style={COLUMN}>{children}</T>;
/** "Show 2 more", the same small line as on Home. */
export const Fold = ({ label, open, onPress }: { label: string; open: boolean; onPress: () => void }) => (
  <Tap onPress={onPress} hitSlop={4} accessibilityState={{ expanded: open }} aria-expanded={open} style={{ minHeight: tall.small, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
    <T size="small" w="m" color={c.sub}>{label}</T><Turn open={open} />
  </Tap>
);

/** Under a picture: what was touched, and its payments when the row is opened. */
export function Picked({ name, note, right, ids, ledger, lang }: { name: string; note?: string; right?: string; ids: string[]; ledger: Ledger; lang: Lang }) {
  const [open, setOpen] = useState(false);
  return (
    <Row compact title={<Named>{name}</Named>} note={note} right={right ? <T w="s" style={COLUMN}>{right}</T> : undefined} {...(ids.length && { open, onPress: () => setOpen(!open) })}>
      {ids.length ? <View><Payments key={ids[0]} ids={ids} l={ledger} lang={lang} /></View> : null}
    </Row>
  );
}

/** The colour of a part beside its name. */
export const Swatch = ({ colour, size = 12 }: { colour: string; size?: number }) => <View style={{ width: size, height: size, borderRadius: size / 3, backgroundColor: colour }} />;
/** Which colour is which, where the parts can't carry their names. */
export const Key = ({ items }: { items: { name: string; colour: string }[] }) => (
  <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 16, rowGap: 4 }}>
    {items.map((x) => <View key={x.name} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Swatch colour={x.colour} /><T size="small" color={c.sub}>{x.name}</T></View>)}
  </View>
);
/** What is under the finger, part by part. It names the colours too, so the picture needs no key. */
export function Kinds({ name, note, rows, ledger, lang }: { name?: string; note?: string; rows: { key: string; name: string; right: string; ids: string[]; colour: string }[]; ledger: Ledger; lang: Lang }) {
  const [open, setOpen] = useState<string>();
  return (
    <View>
      {name ? <Row compact title={<T w="s">{name}</T>} note={note} /> : null}
      {rows.map((x, i) => (
        <Row compact key={x.key} first={!name && !i} title={<View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Swatch colour={x.colour} /><Named>{x.name}</Named></View>} right={<Worth>{x.right}</Worth>} {...(x.ids.length && { open: open === x.key, onPress: () => setOpen(open === x.key ? undefined : x.key) })}>
          {x.ids.length ? <View><Payments ids={x.ids} l={ledger} lang={lang} /></View> : null}
        </Row>
      ))}
    </View>
  );
}

/** About how wide a word is drawn, enough to keep two of them apart. Our letters are wider than Latin ones. */
export const wide = (text: string, size: 'tiny' | 'small') => 4 + [...text].reduce((n, x) => n + (/\p{M}/u.test(x) ? 0.25 : /[\u0900-\u0dff]/.test(x) ? 0.8 : /[A-Zmw₹%]/.test(x) ? 0.72 : /[ .,ilj]/.test(x) ? 0.3 : 0.56), 0) * (size === 'tiny' ? 12 : 14);

/**
 * A finger along things that stand side by side, each `slot` wide. An up or down move still belongs to the page. `press` is for a
 * tap on one of them: a mouse that lets go after sliding also presses where it began, and that isn't meant.
 */
export function useSlide(left: number, slot: number, count: number, pick: (i: number) => void) {
  const last = useSharedValue(-1);
  /** When the last slide ended, and never while one goes on. */
  const ended = useRef(0);
  const slid = (going: boolean) => { ended.current = going ? Infinity : Date.now(); };
  const move = (e: { x: number }) => {
    'worklet';
    const i = Math.min(count - 1, Math.max(0, Math.floor((e.x - left) / Math.max(1, slot))));
    if (last.value !== i) { last.value = i; scheduleOnRN(pick, i); }
  };
  const config: PanGestureConfig = { activeOffsetX: [-8, 8], failOffsetY: [-8, 8], onActivate: (e) => { 'worklet'; scheduleOnRN(slid, true); move(e); }, onUpdate: move, onDeactivate: () => { 'worklet'; last.value = -1; scheduleOnRN(slid, false); } };
  return { gesture: usePanGesture(config), press: (i: number) => { if (Date.now() - ended.current > 250) pick(i); } };
}
