import * as Haptics from 'expo-haptics';
import { usePanGesture, type PanGestureConfig } from 'react-native-gesture-handler';
import { scheduleOnRN } from 'react-native-worklets';
import { isLoaded } from 'expo-font';
import { useEffect, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Keyboard, Platform, Pressable, StyleSheet, Text, useWindowDimensions, View, type PressableProps, type StyleProp, type TextProps, type TextStyle, type ViewStyle } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion as useReducedAtLaunch, useSharedValue, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import type { CategoryIcon } from '../core/types.ts';
import { rupees } from '../core/format.ts';
import { Icon, type IconName } from './Icon.tsx';
import { isSolid, Solid, type SolidName } from './Solid.tsx';
import { c, categoryColour, deva, font, radius } from './tokens.ts';

type Size = 'hero' | 'title' | 'h1' | 'big' | 'body' | 'small' | 'tiny';
const SIZES: Record<Size, TextStyle> = {
  hero: { fontSize: 48, lineHeight: 54, letterSpacing: -1.8 },
  title: { fontSize: 28, lineHeight: 34, letterSpacing: -0.8 },
  h1: { fontSize: 24, lineHeight: 30, letterSpacing: -0.6 },
  big: { fontSize: 18, lineHeight: 24, letterSpacing: -0.35 },
  body: { fontSize: 16, lineHeight: 22, letterSpacing: -0.1 },
  small: { fontSize: 14, lineHeight: 19 },
  tiny: { fontSize: 12, lineHeight: 16 },
};

const DEVANAGARI = /[\u0900-\u097F]/;
/** An amount or a number with its signs. Inside a Hindi or Marathi sentence it keeps the look it has everywhere else. */
const FIGURES = /([₹−-]?₹?\d[\d,.:]*)/;
const mixed = (n: ReactNode, family: string): ReactNode => (typeof n === 'string' && FIGURES.test(n) ? n.split(FIGURES).map((x, i) => (i % 2 ? <Text key={i} style={{ fontFamily: family }}>{x}</Text> : x)) : n);
const flat = (n: ReactNode): string => (typeof n === 'string' || typeof n === 'number' ? String(n) : Array.isArray(n) ? n.map(flat).join('') : '');

const num = (x: unknown) => (typeof x === 'number' ? x : 0);

/** For amounts that line up under each other. Everywhere else digits keep their own widths. */
export const COLUMN = { fontVariant: ['tabular-nums' as const] };

export type TProps = TextProps & { size?: Size; w?: 'r' | 'm' | 's'; color?: string; style?: StyleProp<TextStyle> };
export function T({ size = 'body', w = 'r', color = c.ink, style, children, ...rest }: TProps) {
  const isDeva = DEVANAGARI.test(flat(children));
  const family = isDeva ? deva[w] : font[w];
  const s = SIZES[size];
  const own = StyleSheet.flatten(style);
  const size1 = own?.fontSize ?? s.fontSize ?? 16;
  // The signs above the letters are taller than the line, and a text is cut at its own edge. This makes the room without moving a word.
  const above = Math.ceil(size1 * 0.12);
  // Its letters hang from a line near the top, so beside an icon or inside a button they look too high until they move down a little.
  const down = Math.round(size1 * 0.1);
  return (
    <Text
      maxFontSizeMultiplier={1.2}
      {...rest}
      style={[
        s,
        { color },
        isLoaded(family) ? { fontFamily: family } : { fontWeight: w === 's' ? '600' : w === 'm' ? '500' : '400' },
        style,
        // Devanagari looks smaller than Latin at the same size, needs room above the headline, and loses clarity with tight tracking.
        isDeva && { letterSpacing: 0, fontSize: Math.round(size1 * 1.05 * 2) / 2, lineHeight: Math.max(own?.lineHeight ?? 0, Math.round(size1 * 1.45)), paddingTop: num(own?.paddingTop ?? own?.paddingVertical ?? own?.padding) + above + down, marginTop: num(own?.marginTop ?? own?.marginVertical ?? own?.margin) - above, marginBottom: num(own?.marginBottom ?? own?.marginVertical ?? own?.margin) - down },
      ]}>
      {isDeva && isLoaded(font[w]) ? mixed(children, font[w]) : children}
    </Text>
  );
}

/** The field draws its own focus border, so the browser's blue box is switched off. */
export const noOutline = Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null;

/** Known from the first render: dropping an entering animation after it has mounted can leave the view invisible on Android. */
export function useReducedMotion() {
  const [reduced, set] = useState(useReducedAtLaunch());
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(set);
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', set);
    return () => sub.remove();
  }, []);
  return reduced;
}

export function feedback(kind: 'tick' | 'confirm') {
  if (Platform.OS === 'android') {
    void Haptics.performAndroidHapticsAsync(kind === 'tick' ? Haptics.AndroidHaptics.Segment_Tick : Haptics.AndroidHaptics.Confirm);
  } else if (Platform.OS === 'ios') {
    if (kind === 'tick') void Haptics.selectionAsync();
    else void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }
}

/** A vertical move belongs to the page. Only new days cross from the UI thread into React. */
export function useDayDrag(width: number, span: number, first: number, read: (day: number, previous: number) => void, end?: () => void) {
  const last = useSharedValue(-1);
  const move = (event: { x: number }) => {
    'worklet';
    const day = Math.min(span, Math.max(first, Math.round(event.x * span / width)));
    if (last.value !== day) {
      scheduleOnRN(read, day, last.value);
      last.value = day;
    }
  };
  const config: PanGestureConfig & { touchAction?: 'pan-y' } = {
    // Gesture Handler 3.3 resets the detector's web touchAction when the pan config changes.
    touchAction: Platform.OS === 'web' ? 'pan-y' : undefined,
    enabled: width > 0 && span >= first,
    activeOffsetX: [-8, 8],
    failOffsetY: [-8, 8],
    onActivate: move,
    onUpdate: move,
    onDeactivate: () => {
      'worklet';
      last.value = -1;
      if (end) scheduleOnRN(end);
    },
  };
  return usePanGesture(config);
}

export function useKeyboardTop() {
  const { height } = useWindowDimensions();
  const [top, setTop] = useState<number | undefined>(() => Keyboard.metrics?.()?.screenY);
  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', (e) => setTop(e.endCoordinates.screenY));
    const hide = Keyboard.addListener('keyboardDidHide', () => setTop(undefined));
    return () => { show.remove(); hide.remove(); };
  }, []);
  return { open: top !== undefined, bottom: Math.min(height, top ?? height) };
}

/** Turns over to a new amount: the old one leaves upward as the new one arrives. It never counts through sums that aren't true. */
export function Amount({ value, ...rest }: Omit<TProps, 'children'> & { value: number }) {
  const still = useReducedMotion();
  const [turn, setTurn] = useState({ n: 0, values: [value, value] });
  const at = useSharedValue(0);
  if (turn.values[turn.n % 2] !== value) {
    const n = turn.n + 1;
    setTurn({ n, values: n % 2 ? [turn.values[0], value] : [value, turn.values[1]] });
  }
  useEffect(() => { at.value = still ? turn.n : withTiming(turn.n, { duration: 340, easing: Easing.out(Easing.cubic) }); }, [turn.n, still, at]);
  return (
    <View>
      {turn.values.map((v, slot) => <Side key={slot} slot={slot} at={at} on={slot === turn.n % 2}><T {...rest} accessibilityLabel={rupees(v)}>{rupees(v)}</T></Side>)}
    </View>
  );
}
/** One of the two amounts. The one on show makes the room, and the other waits behind it. */
function Side({ slot, at, on, children }: { slot: number; at: SharedValue<number>; on: boolean; children: ReactNode }) {
  const style = useAnimatedStyle(() => {
    const d = Math.round((at.value - slot) / 2) * 2 + slot - at.value;
    return { opacity: Math.max(0, 1 - Math.abs(d) * 1.4), transform: [{ translateY: d * 9 }] };
  });
  return <Animated.View accessibilityElementsHidden={!on} importantForAccessibility={on ? 'auto' : 'no-hide-descendants'} aria-hidden={!on} style={[on ? null : { position: 'absolute', top: 0, left: 0 }, style]}>{children}</Animated.View>;
}

const Press = Animated.createAnimatedComponent(Pressable);
/** Gives a little under the finger, and comes back slower than it went. */
export function Tap({ style, children, onPressIn, onPressOut, ...rest }: PressableProps & { style?: StyleProp<ViewStyle>; children?: ReactNode }) {
  const [down, setDown] = useState(false);
  const rests = StyleSheet.flatten(style)?.opacity ?? 1;
  return (
    <Press
      accessibilityRole="button"
      {...rest}
      onPressIn={(e) => { setDown(true); onPressIn?.(e); }}
      onPressOut={(e) => { setDown(false); onPressOut?.(e); }}
      style={[
        style,
        { opacity: down ? 0.7 : rests, transform: [{ scale: down ? 0.975 : 1 }], transitionProperty: ['opacity', 'transform'], transitionDuration: down ? 90 : 260, transitionTimingFunction: 'ease-out' },
        Platform.OS === 'web' ? ({ cursor: rest.disabled ? 'default' : 'pointer' } as ViewStyle) : null,
      ]}>
      {children}
    </Press>
  );
}

/** The soft white card that every page is made of. What it holds keeps 16 px from its sides. */
export const Panel = ({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) => (
  <View style={[{ backgroundColor: c.panel, borderRadius: radius.card, paddingHorizontal: 16 }, style]}>{children}</View>
);

/** Words or a drawing straight on the sky, in line with the words of a card's title. */
export const OnPage = ({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) => <View style={[{ paddingHorizontal: 8 }, style]}>{children}</View>;

/** One group: a quiet name on the sky and its card. */
export const Section = ({ label, right, children, style, card }: { label?: string; right?: ReactNode; children: ReactNode; style?: StyleProp<ViewStyle>; /** For the card itself. */ card?: StyleProp<ViewStyle> }) => (
  <View style={[{ marginTop: label ? 14 : 4 }, style]}>
    {label ? <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 12, marginBottom: 8, paddingHorizontal: 8 }}><T size="small" w="m" color={c.onSky} accessibilityRole="header">{label}</T>{right}</View> : null}
    <Panel style={card}>{children}</Panel>
  </View>
);

/** One line of a list on a card. The hairline above it starts where its words do. */
export function Row({ icon, title, note, right, below, onPress, first, chevron = !!onPress && right === undefined, label, on, role = 'switch' }: {
  icon?: IconName | ReactNode; title: ReactNode; note?: ReactNode; right?: ReactNode; /** Goes under the words, at full width. */ below?: ReactNode;
  onPress?: () => void; first?: boolean; chevron?: boolean; label?: string;
  /** Makes the row a switch, drawn at its right unless `right` draws it another way. Without `onPress` it can't be turned. */
  on?: boolean; role?: 'switch' | 'checkbox';
}) {
  const words = (x: ReactNode, big: boolean) => (typeof x === 'string' ? big ? <T w="m" style={{ letterSpacing: -0.15 }}>{x}</T> : <T size="small" color={c.sub}>{x}</T> : x);
  const turns = on !== undefined;
  const inside = (
    <>
      {icon ? <View style={[{ minWidth: 24, alignItems: 'center' }, below ? { height: 60, justifyContent: 'center' } : null]}>{typeof icon === 'string' ? <Icon name={icon as IconName} size={23} /> : icon}</View> : null}
      <View style={{ flex: 1, borderTopWidth: first ? 0 : StyleSheet.hairlineWidth, borderColor: c.edge, paddingVertical: 13, minHeight: 60, justifyContent: 'center', gap: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ flex: 1, gap: 1 }}>{words(title, true)}{note ? words(note, false) : null}</View>
          {turns ? right ?? <Toggle on={on} /> : right}
          {chevron && !turns ? <Icon name="next" size={16} color={c.faint} /> : null}
        </View>
        {below}
      </View>
    </>
  );
  const style = { flexDirection: 'row', alignItems: below ? 'flex-start' : 'center', gap: 13 } as const;
  const turn = turns ? ({ accessibilityRole: role, accessibilityState: { checked: on, disabled: !onPress }, 'aria-checked': on } as const) : null;
  return onPress ? <Tap accessibilityLabel={label} {...turn} onPress={onPress} style={style}>{inside}</Tap> : <View accessible={turns || undefined} accessibilityLabel={turns ? label : undefined} {...turn} style={style}>{inside}</View>;
}

/** One of a few answers. */
export function Chip({ label, on, onPress, said }: { label: string; on?: boolean; onPress: () => void; /** For a screen reader, when the label alone doesn't say what it acts on. */ said?: string }) {
  return (
    <Tap accessibilityLabel={said} accessibilityState={on === undefined ? undefined : { selected: on }} onPress={onPress} style={{ minHeight: 44, borderRadius: 22, paddingHorizontal: 17, paddingVertical: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? c.ink : c.soft }}>
      <T w="s" color={on ? '#fff' : c.ink} style={{ fontSize: 15, lineHeight: 20 }}>{label}</T>
    </Tap>
  );
}

const tileOf = (icon: string) => (icon in categoryColour ? categoryColour[icon as CategoryIcon] : categoryColour.other);

/** The tile in front of a row, in its category's colour or grey. An icon with no solid version is drawn as a heavier line. */
export function Badge({ icon, saved, weight = 2, size = 36 }: { icon: IconName | SolidName; /** Green, only for money that was saved. */ saved?: boolean; weight?: number; size?: number }) {
  const { bg, fg } = saved ? { bg: c.savedSoft, fg: c.saved } : tileOf(icon);
  return (
    <View style={{ width: size, height: size, borderRadius: size / 3, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}>
      {isSolid(icon) ? <Solid name={icon} size={Math.round(size * 0.55)} color={fg} on={bg} /> : <Icon name={icon} size={Math.round(size * 0.5)} color={fg} weight={weight} />}
    </View>
  );
}

/** Drawn only. The row around it is the switch, so the whole row can be tapped and is read out once. */
export function Toggle({ on }: { on: boolean }) {
  const still = useReducedMotion();
  const p = useSharedValue(on ? 1 : 0);
  useEffect(() => { p.value = still ? Number(on) : withSpring(Number(on), { damping: 22, stiffness: 340, mass: 0.7 }); }, [on, still, p]);
  const fill = useAnimatedStyle(() => ({ opacity: Math.max(0, Math.min(1, p.value)) }));
  const knob = useAnimatedStyle(() => ({ transform: [{ translateX: 18 * p.value }] }));
  return (
    <View style={{ width: 46, height: 28, borderRadius: 14, padding: 3, backgroundColor: c.step }}>
      <Animated.View style={[StyleSheet.absoluteFill, { borderRadius: 14, backgroundColor: c.ink }, fill]} />
      <Animated.View style={[{ width: 22, height: 22, borderRadius: 11, backgroundColor: c.page }, knob]} />
    </View>
  );
}

export const CategoryBadge = ({ icon, size }: { icon: CategoryIcon; size?: number }) => <Badge icon={icon} size={size} />;
export const SavedBadge = ({ size }: { size?: number }) => <Badge icon="check" saved size={size} />;

export const Bar = ({ fraction, color = c.ink, track = c.track, height = 4 }: { fraction: number; color?: string; track?: string; height?: number }) => (
  <View style={{ height, borderRadius: height / 2, backgroundColor: track, overflow: 'hidden' }}>
    <View style={{ width: `${Math.max(0, Math.min(1, fraction)) * 100}%`, height, borderRadius: height / 2, backgroundColor: color }} />
  </View>
);

export function Button({ label, onPress, kind = 'ink', icon, disabled }: { label: string; onPress: () => void; kind?: 'ink' | 'soft'; icon?: IconName; disabled?: boolean }) {
  const fg = kind === 'ink' ? '#fff' : c.ink;
  return (
    <Tap
      onPress={onPress}
      disabled={disabled}
      style={{ minHeight: 56, borderRadius: 19, backgroundColor: kind === 'ink' ? c.ink : c.soft, opacity: disabled ? 0.4 : 1, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 }}>
      {icon ? <Icon name={icon} size={18} color={fg} /> : null}
      <T w="s" color={fg} style={{ fontSize: 17 }}>{label}</T>
    </Tap>
  );
}
