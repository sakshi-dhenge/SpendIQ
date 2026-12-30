import * as Haptics from 'expo-haptics';
import { isLoaded } from 'expo-font';
import { Children, createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Keyboard, Platform, Pressable, StyleSheet, Text, useWindowDimensions, View, type PressableProps, type StyleProp, type TextProps, type TextStyle, type ViewStyle } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion as useReducedAtLaunch, useSharedValue, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import type { CategoryIcon, Lang } from '../core/types.ts';
import { rupees } from '../core/format.ts';
import { Icon, type IconName } from './Icon.tsx';
import { isSolid, Solid, type SolidName } from './Solid.tsx';
import { hasLetters, LETTERS, lettersFor } from './letters.ts';
import { c, categoryColour, font, PAD, radius, RING, tall } from './tokens.ts';

export type Size = 'hero' | 'lead' | 'title' | 'h1' | 'say' | 'big' | 'body' | 'small' | 'tiny';
/**
 * The nine sizes. Each has one job: the page's amount, the amount of an answer, a page's name or main sentence, the name of a page
 * behind another, an answer of more than two lines, what leads a card, reading and rows, what explains a row, and the marks of a chart. Lines stand on a grid of 4.
 */
const SIZES: Record<Size, { fontSize: number; lineHeight: number; letterSpacing: number }> = {
  hero: { fontSize: 48, lineHeight: 56, letterSpacing: -1.2 },
  lead: { fontSize: 42, lineHeight: 44, letterSpacing: -1.2 },
  title: { fontSize: 32, lineHeight: 40, letterSpacing: -0.6 },
  h1: { fontSize: 24, lineHeight: 32, letterSpacing: -0.35 },
  say: { fontSize: 20, lineHeight: 28, letterSpacing: -0.25 },
  big: { fontSize: 18, lineHeight: 24, letterSpacing: -0.2 },
  body: { fontSize: 16, lineHeight: 24, letterSpacing: 0 },
  small: { fontSize: 14, lineHeight: 20, letterSpacing: 0 },
  tiny: { fontSize: 12, lineHeight: 16, letterSpacing: 0.1 },
};

/** The type of a field, which can't hold a `T`. */
export const typed = (lang: Lang, size: Size = 'body', w: 'r' | 'm' | 's' = 'm') => ({ fontFamily: (lang === 'en-IN' || !hasLetters(lang) ? font : LETTERS[lang])[w], fontSize: SIZES[size].fontSize, color: c.ink, padding: 0, ...(Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null) });

/** An amount or a number with its signs. Inside a sentence in our letters it keeps the look it has everywhere else. */
const FIGURES = /([₹−-]?₹?\d[\d,.:]*)/;
const mixed = (n: ReactNode, family: string): ReactNode => (typeof n === 'string' && FIGURES.test(n) ? n.split(FIGURES).map((x, i) => (i % 2 ? <Text key={i} style={{ fontFamily: family }}>{x}</Text> : x)) : n);
const flat = (n: ReactNode): string => (typeof n === 'string' || typeof n === 'number' ? String(n) : Array.isArray(n) ? n.map(flat).join('') : '');

const num = (x: unknown) => (typeof x === 'number' ? x : 0);

/** For amounts that line up under each other. Everywhere else digits keep their own widths. */
export const COLUMN = { fontVariant: ['tabular-nums' as const] };

/** A few words of a sentence, in bold or to press. */
export type Words = { text: string; bold?: boolean; /** An amount among quieter words. */ stands?: boolean; onPress?: () => void };
export type TProps = TextProps & { size?: Size; w?: 'r' | 'm' | 's'; color?: string; /** A sentence in pieces, in place of children. */ words?: Words[]; /** How many of its `words` can be seen. The others keep their place, so nothing moves as they come. */ shown?: number; style?: StyleProp<TextStyle> };
/** A number and its unit stay on one line: "8 pm", "17 February". */
const tied = (x: ReactNode) => (typeof x === 'string' ? together(x.replace(/(\d) (?=[ap]m\b|(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec))/g, '$1\u00a0')) : x);
/** The last words stay together too, two at least and more when they are short, so no line ends in one word alone. */
const together = (x: string) => x.replace(/^(.*\S) (?=(\S+) (\S+)$)/s, (all, start: string, a: string, b: string) => (a.length + b.length < 7 ? `${start}\u00a0` : all)).replace(/ (\S+)$/, '\u00a0$1');

/** Where the word after `n` words begins. */
function after(text: string, n: number): number {
  const word = /\S+\s*/g;
  for (let k = 0; k < n; k++) if (!word.exec(text)) return text.length;
  return n > 0 ? word.lastIndex : 0;
}

export function T({ size = 'body', w = 'r', color = c.ink, words, shown = Infinity, style, children: said, ...rest }: TProps) {
  const children = tied(said);
  const ours = lettersFor(words ? words.map((x) => x.text).join('') : flat(children));
  const family = (ours ?? font)[w];
  const written = (n: ReactNode, w: 'r' | 'm' | 's') => (ours && isLoaded(font[w]) ? mixed(n, font[w]) : n);
  const s = SIZES[size];
  const own = StyleSheet.flatten(style);
  const size1 = own?.fontSize ?? s.fontSize ?? 16;
  // The room for signs above and below the letters is taken back by a margin, so no word moves. `down` puts letters that hang from a line in the middle, beside an icon or inside a button.
  const [above, below, down] = ours ? [Math.ceil(size1 * ours.above), Math.ceil(size1 * ours.below), Math.round(size1 * ours.down)] : [0, 0, 0];
  let left = shown;
  return (
    <Text
      maxFontSizeMultiplier={1.2}
      {...rest}
      style={[
        s,
        { color },
        isLoaded(family) ? { fontFamily: family } : { fontWeight: w === 's' ? '600' : w === 'm' ? '500' : '400' },
        style,
        // Our letters need taller lines, and lose clarity with tight tracking.
        // Only a browser can widen a space.
        ours?.between && Platform.OS === 'web' ? ({ wordSpacing: `${ours.between}em` } as object) : undefined,
        ours && { letterSpacing: 0, fontSize: Math.round(size1 * ours.size * 2) / 2, lineHeight: Math.max(own?.lineHeight ?? 0, Math.round(size1 * ours.line)), paddingTop: num(own?.paddingTop ?? own?.paddingVertical ?? own?.padding) + above + down, paddingBottom: num(own?.paddingBottom ?? own?.paddingVertical ?? own?.padding) + below, marginTop: num(own?.marginTop ?? own?.marginVertical ?? own?.margin) - above, marginBottom: num(own?.marginBottom ?? own?.marginVertical ?? own?.margin) - down - below },
      ]}>
      {words ? words.map((x, i) => {
        const own = x.bold ? 's' : x.stands ? 'm' : w;
        const text = tied(x.text) as string;
        const cut = left === Infinity ? text.length : after(text, left);
        left -= text.match(/\S+/g)?.length ?? 0;
        return <Text key={i} onPress={x.onPress} style={[isLoaded((ours ?? font)[own]) ? { fontFamily: (ours ?? font)[own] } : { fontWeight: x.bold ? '600' : x.stands ? '500' : undefined }, x.stands && { color: c.ink }]}>{written(text.slice(0, cut), own)}{cut < text.length ? <Text style={{ color: 'transparent' }}>{written(text.slice(cut), own)}</Text> : null}</Text>;
      }) : written(children, w)}
    </Text>
  );
}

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

/** In a chat, where a card stands on one calm colour and not on the painted sky. */
export const LiftedContext = createContext(false);
/** How a thing stands on that ground: a question to press close to it, a card a little over it, the field over the words that move under it. The rim is part of the shade, so it takes no room and words stay in line. */
/** Half a point in a browser, where `hairlineWidth` is a whole one. */
const RIM = Platform.OS === 'web' ? 0.5 : StyleSheet.hairlineWidth;
const SHADES = { near: [], card: ['0 8px 24px'], over: ['0 2px 8px', '0 8px 32px'] };
export const lifted = (how: keyof typeof SHADES = 'card') => ({ backgroundColor: c.card, boxShadow: [`0 0 0 ${RIM}px ${c.rim}`, ...['0 1px 2px', ...SHADES[how]].map((x) => `${x} ${c.cast}`)].join(', ') });

/** The one hairline, above everything in a list but the first. It starts where the words do: `from` is the room its picture takes. */
export const Hair = ({ from = 0 }: { from?: number }) => <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: from, right: 0, height: StyleSheet.hairlineWidth, backgroundColor: useContext(LiftedContext) ? c.line : c.edge }} />;

/** The soft white card that every page is made of, for rows. With the room every row has, its first words are as far from the top as from the side. */
export const Panel = ({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) => (
  <View style={[{ borderRadius: radius.card, paddingHorizontal: PAD, paddingVertical: 4 }, useContext(LiftedContext) ? lifted() : { backgroundColor: c.panel }, style]}>{children}</View>
);
/** The same card for anything that isn't a row: words, a drawing, a pair of buttons. */
export const Card = ({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) => <Panel style={[{ paddingVertical: PAD, gap: 12 }, style]}>{children}</Panel>;

/** The quiet name of a group, on its own card, and what belongs at the end of that line. */
export const Cap = ({ children, right }: { children: string; right?: ReactNode }) => (
  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12, paddingTop: 12 }}>
    <T size="small" w="m" color={c.sub} accessibilityRole="header">{children}</T>
    {right}
  </View>
);

/** Words or a drawing straight on the backdrop, in line with what the cards hold. */
export const OnPage = ({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) => <View style={[{ paddingHorizontal: PAD }, style]}>{children}</View>;
/** A page of the coach has no cards of its own, so its words keep the whole distance. This lets a card reach its usual place there. */
export const Wide = ({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) => <View style={[{ marginHorizontal: -PAD }, style]}>{children}</View>;

/** One group: a quiet name on the backdrop and its card. The page keeps 12 between any two things, and a name asks for 12 more. */
export const Section = ({ label, right, children }: { label?: string; right?: ReactNode; children: ReactNode }) => (
  <View style={{ marginTop: label ? 12 : 0, gap: 8 }}>
    {label ? <OnPage style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 }}><T size="small" w="m" color={c.onSky} accessibilityRole="header">{label}</T>{right}</OnPage> : null}
    <Panel>{children}</Panel>
  </View>
);

/** Said once, at the foot of a page that shows made-up or simulated things. */
export const Whisper = ({ children }: { children: string }) => <OnPage><T size="small" color={c.onSky}>{children}</T></OnPage>;

const tileOf = (icon: string) => (icon in categoryColour ? categoryColour[icon as CategoryIcon] : categoryColour.other);

/** The tile in front of a row, in its category's colour or grey. An icon with no solid version is drawn as a line. */
export function Badge({ icon, saved, size = tall.picture, tile }: { icon: IconName | SolidName; /** Green, only for money that was saved. */ saved?: boolean; size?: number; /** The colours it has in the picture over it. */ tile?: { bg: string; fg: string } }) {
  const { bg, fg } = tile ?? (saved ? { bg: c.savedSoft, fg: c.saved } : tileOf(icon));
  return (
    <View style={{ width: size, height: size, borderRadius: size / 3, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}>
      {isSolid(icon) ? <Solid name={icon} size={Math.round(size * 0.55)} color={fg} on={bg} /> : <Icon name={icon} size={Math.round(size * 0.5)} color={fg} />}
    </View>
  );
}

/** Drawn only. The row around it is the switch, so the whole row can be tapped and is read out once. */
export function Toggle({ on }: { on: boolean }) {
  const still = useReducedMotion();
  const p = useSharedValue(on ? 1 : 0);
  useEffect(() => { p.value = still ? Number(on) : withSpring(Number(on), { damping: 22, stiffness: 340, mass: 0.7 }); }, [on, still, p]);
  const fill = useAnimatedStyle(() => ({ opacity: Math.max(0, Math.min(1, p.value)) }));
  const knob = useAnimatedStyle(() => ({ transform: [{ translateX: 20 * p.value }] }));
  return (
    <View style={{ width: 48, height: 28, borderRadius: radius.full, padding: 2, backgroundColor: c.step }}>
      <Animated.View style={[StyleSheet.absoluteFill, { borderRadius: radius.full, backgroundColor: c.ink }, fill]} />
      <Animated.View style={[{ width: 24, height: 24, borderRadius: radius.full, backgroundColor: c.page }, knob]} />
    </View>
  );
}

export const CategoryBadge = ({ icon, size }: { icon: CategoryIcon; size?: number }) => <Badge icon={icon} size={size} />;
export const SavedBadge = ({ size }: { size?: number }) => <Badge icon="check" saved size={size} />;

/** A mark in a drawing or its key. `ring` is an outline only. */
export const Dot = ({ size = 8, color = c.ink, ring, style }: { size?: number; color?: string; ring?: 'solid' | 'dashed'; style?: StyleProp<ViewStyle> }) => (
  <View style={[{ width: size, height: size, borderRadius: size / 2 }, ring ? { borderWidth: RING, borderColor: color, borderStyle: ring } : { backgroundColor: color }, style]} />
);

type Press = { label: string; onPress: () => void; icon?: IconName; disabled?: boolean; /** For a screen reader, when the label alone doesn't say what it acts on. */ said?: string };
/** Everything to press has round ends, and there are two sizes: this one, and `Chip` beside words. Black is the likely answer, and a page or card has at most one. */
export function Button({ label, onPress, kind = 'ink', icon, disabled, said, style }: Press & { kind?: 'ink' | 'soft'; style?: StyleProp<ViewStyle> }) {
  const fg = kind === 'ink' ? c.page : c.ink;
  return (
    <Tap
      onPress={onPress} disabled={disabled} accessibilityLabel={said}
      style={[{ minHeight: tall.button, borderRadius: radius.full, backgroundColor: kind === 'ink' ? c.ink : c.soft, opacity: disabled ? 0.4 : 1, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16, paddingVertical: 8 }, style]}>
      {icon ? <Icon name={icon} size={20} color={fg} /> : null}
      <T w="s" color={fg} style={{ textAlign: 'center', flexShrink: 1 }}>{label}</T>
    </Tap>
  );
}

/** Two or three buttons in one line, sharing it equally. */
export const Pair = ({ children }: { children: ReactNode }) => <View style={{ flexDirection: 'row', gap: 8 }}>{Children.map(children, (x) => (x ? <View style={{ flex: 1 }}>{x}</View> : null))}</View>;

/** The small button, beside words or among a few answers. `on` marks the one that is chosen or likely. */
export function Chip({ label, on, onPress, icon, said, pick, sky }: Press & { on?: boolean; /** One of a few that exclude each other. */ pick?: boolean; /** Straight on the backdrop, where it is as white as a card. */ sky?: boolean }) {
  const fg = on ? c.page : c.ink;
  return (
    <Tap accessibilityLabel={said} accessibilityRole={pick ? 'radio' : 'button'} accessibilityState={pick ? { selected: !!on, checked: !!on } : undefined} onPress={onPress} hitSlop={4} style={{ minHeight: tall.small, borderRadius: radius.full, paddingHorizontal: 16, paddingVertical: 8, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? c.ink : sky ? c.panel : c.soft }}>
      {icon ? <Icon name={icon} size={16} color={fg} /> : null}
      <T size="small" w="s" color={fg}>{label}</T>
    </Tap>
  );
}

/** A picture to press instead of a word. On the backdrop it stands on the white of a card. */
export function Round({ icon, label, onPress, disabled, size = tall.small, fill = c.soft, color = c.ink, state, floats }: { /** Over words that move under it. */ floats?: boolean; icon: IconName | ReactNode; label: string; onPress: () => void; disabled?: boolean; size?: number; fill?: string; color?: string; state?: PressableProps['accessibilityState'] }) {
  return (
    <Tap accessibilityLabel={label} accessibilityState={state} disabled={disabled} onPress={onPress} hitSlop={size < 44 ? 4 : undefined} style={{ width: size, height: size, borderRadius: radius.full, ...(floats ? lifted('over') : { backgroundColor: fill }), opacity: disabled ? 0.4 : 1, alignItems: 'center', justifyContent: 'center' }}>
      {typeof icon === 'string' ? <Icon name={icon as IconName} size={20} color={color} /> : icon}
    </Tap>
  );
}
