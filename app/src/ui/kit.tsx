import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Platform, Pressable, StyleSheet, Text, View, type PressableProps, type StyleProp, type TextProps, type TextStyle, type ViewStyle } from 'react-native';
import { useReducedMotion as useReducedAtLaunch } from 'react-native-reanimated';
import type { CategoryIcon } from '../core/types.ts';
import { rupees } from '../core/format.ts';
import { Icon, type IconName } from './Icon.tsx';
import { c, categoryColour, deva, font, radius } from './tokens.ts';

type Size = 'hero' | 'title' | 'h1' | 'big' | 'body' | 'small' | 'tiny';
const SIZES: Record<Size, TextStyle> = {
  hero: { fontSize: 44, lineHeight: 50, letterSpacing: -1.5 },
  title: { fontSize: 28, lineHeight: 34, letterSpacing: -0.8 },
  h1: { fontSize: 22, lineHeight: 28, letterSpacing: -0.45 },
  big: { fontSize: 18, lineHeight: 24, letterSpacing: -0.2 },
  body: { fontSize: 15, lineHeight: 21 },
  small: { fontSize: 13, lineHeight: 18 },
  tiny: { fontSize: 12, lineHeight: 16 },
};

const DEVANAGARI = /[\u0900-\u097F]/;
const flat = (n: ReactNode): string => (typeof n === 'string' || typeof n === 'number' ? String(n) : Array.isArray(n) ? n.map(flat).join('') : '');

export type TProps = TextProps & { size?: Size; w?: 'r' | 'm' | 's'; color?: string; style?: StyleProp<TextStyle> };
export function T({ size = 'body', w = 'r', color = c.ink, style, children, ...rest }: TProps) {
  const isDeva = DEVANAGARI.test(flat(children));
  const s = SIZES[size];
  const own = StyleSheet.flatten(style);
  return (
    <Text
      {...rest}
      style={[
        s,
        { fontFamily: isDeva ? deva[w] : font[w], color, fontVariant: ['tabular-nums'] },
        style,
        // Devanagari needs room above the headline and loses clarity with tight tracking, whatever size a screen picks.
        isDeva && { letterSpacing: 0, lineHeight: Math.max(own?.lineHeight ?? 0, Math.round((own?.fontSize ?? s.fontSize ?? 15) * 1.42)) },
      ]}>
      {children}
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

/** Rolls to a new amount, so a change is seen and not just stated. */
export function Amount({ value, ...rest }: Omit<TProps, 'children'> & { value: number }) {
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  const reduced = useReducedMotion();
  useEffect(() => {
    if (reduced || from.current === value) {
      from.current = value;
      setShown(value);
      return;
    }
    const start = from.current;
    const t0 = Date.now();
    let frame = 0;
    const tick = () => {
      const p = Math.min(1, (Date.now() - t0) / 520);
      const eased = 1 - (1 - p) ** 3;
      from.current = Math.round(start + (value - start) * eased);
      setShown(from.current);
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, reduced]);
  return (
    <T {...rest} accessibilityLabel={rupees(value)}>
      {rupees(shown)}
    </T>
  );
}

export function Tap({ style, children, ...rest }: PressableProps & { style?: StyleProp<ViewStyle>; children?: ReactNode }) {
  return (
    <Pressable
      accessibilityRole="button"
      {...rest}
      style={({ pressed }) => [
        style,
        pressed && { opacity: 0.72, transform: [{ scale: 0.985 }] },
        Platform.OS === 'web' ? ({ transitionDuration: '120ms', cursor: rest.disabled ? 'default' : 'pointer' } as ViewStyle) : null,
      ]}>
      {children}
    </Pressable>
  );
}

export const Card = ({ style, children }: { style?: StyleProp<ViewStyle>; children: ReactNode }) => (
  <View style={[{ backgroundColor: c.card, borderRadius: radius.card, overflow: 'hidden' }, style]}>{children}</View>
);

export function Badge({ icon, bg = c.page, fg = c.ink, weight }: { icon: IconName; bg?: string; fg?: string; weight?: number }) {
  return (
    <View style={{ width: 36, height: 36, borderRadius: radius.icon, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}>
      <Icon name={icon} size={18} color={fg} weight={weight} />
    </View>
  );
}

/** Drawn only. The row around it is the switch, so the whole row can be tapped and is read out once. */
export const Toggle = ({ on }: { on: boolean }) => (
  <View style={{ width: 46, height: 28, borderRadius: 14, padding: 3, backgroundColor: on ? c.ink : c.step, alignItems: on ? 'flex-end' : 'flex-start' }}><View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: c.card }} /></View>
);

export const CategoryBadge = ({ icon }: { icon: CategoryIcon }) => <Badge icon={icon} bg={categoryColour[icon].bg} fg={categoryColour[icon].fg} />;
export const SavedBadge = () => <Badge icon="check" bg={c.savedSoft} fg={c.saved} weight={2} />;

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
      style={{ minHeight: 54, borderRadius: radius.button, backgroundColor: kind === 'ink' ? c.ink : c.card, opacity: disabled ? 0.4 : 1, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 }}>
      {icon ? <Icon name={icon} size={18} color={fg} /> : null}
      <T w="s" color={fg} style={{ fontSize: 16 }}>{label}</T>
    </Tap>
  );
}
