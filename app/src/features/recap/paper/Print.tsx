import { createContext, useContext, useEffect, useId, useState, type ReactNode } from 'react';
import { Image, Text, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { ClipPath, Defs, G, Path } from 'react-native-svg';
import type { Lang } from '../../../core/types.ts';
import { insideOf, paperCopy } from '../../../i18n/recap/paper.ts';
import type { Recap } from '../../../brain/recap/index.ts';
import { Tap } from '../../../ui/kit.tsx';
import { dots } from './dots.ts';
import { CLOSER, fitted, isDeva, mastWidth } from './fit.ts';
import { BUTTON, FONTS, INK, PAPER, PICTURES, RED, set, sheetOf, type Sheet } from './style.ts';
import { FIGURES } from './type.ts';

const Here = createContext<Sheet & { here: boolean; still: boolean }>({ side: 24, room: 342, cq: 3.9, tight: false, here: true, still: false });
export const useSheet = () => useContext(Here);
const SLIDE = Easing.bezier(0.2, 0.9, 0.3, 1);

/** 0 until the page is in front, and then 1. */
function useArrival(ms: number) {
  const { here, still } = useSheet();
  const p = useSharedValue(still ? 1 : 0);
  useEffect(() => { if (still) p.value = 1; else if (here) p.value = withTiming(1, { duration: ms, easing: SLIDE }); }, [here, still]);
  return p;
}

type Say = { children: string; size?: number; line?: number; color?: string; center?: boolean; lines?: number; style?: StyleProp<TextStyle> };
/** The signs of Devanagari stand above and below its letters, so it needs taller lines than Latin does. */
function Letters({ font, deva, children, size, line, tall, color = INK, center, lines, style, grows }: Say & { font: string; deva: string; size: number; line: number; tall: number; grows?: boolean }) {
  const own = isDeva(children);
  return (
    <Text numberOfLines={lines} maxFontSizeMultiplier={grows ? 1.2 : 1} style={[set(own ? deva : font, size, own ? Math.max(line, tall) : line), { color, textAlign: center ? 'center' : 'left' }, style]}>{children.replace(/(\d) (?=\p{L})/gu, '$1\u00a0')}</Text>
  );
}
export const useBody = () => { const { cq, tight } = useSheet(); return tight ? 18 : Math.max(18, Math.min(21, cq * 5.13)); };
export function Words({ size, line, ...rest }: Say) {
  const [body, { tight }] = [useBody(), useSheet()];
  return <Letters font={FONTS.text} deva={FONTS.textDeva} size={size ?? body} line={line ?? (tight ? 1.28 : 1.36)} tall={1.42} grows {...rest} />;
}
/** The second line under a headline. Devanagari has no slanted letters here. */
export function Deck({ size, line = 1.24, ...rest }: Say) {
  const { cq, tight } = useSheet();
  return <Letters font={FONTS.italic} deva={FONTS.textDeva} size={size ?? (tight ? 20 : Math.max(20, Math.min(24, cq * 5.8)))} line={line} tall={1.4} grows {...rest} />;
}
/** A few bold words of a fixed size: labels, names and prices. */
export const Kick = ({ size = 21, line = 1.2, ...rest }: Say) => <Letters font={FONTS.head} deva={FONTS.headDeva} size={size} line={line} tall={1.36} grows {...rest} />;

/** A headline never leaves its lines: it is broken evenly and made smaller when the words are long. `size` is in hundredths of the page. */
export function Head({ children, size = 13.2, short = 11.6, line = 0.96, lines = 3, color = INK, center, room, style }: Omit<Say, 'lines'> & { short?: number; lines?: number; room?: number }) {
  const { cq, tight, room: all } = useSheet();
  const own = isDeva(children);
  const fit = fitted(children, room ?? all, cq * (tight ? short : size) * (own ? 0.86 : 1), lines);
  const under = own ? 0 : Math.ceil(fit.size * 0.1);
  return (
    <Text accessibilityRole="header" maxFontSizeMultiplier={1} style={[set(own ? FONTS.headDeva : FONTS.head, fit.size, own ? 1.24 : line, own ? 0 : -fit.size * CLOSER), { color, textAlign: center ? 'center' : 'left', paddingBottom: under, marginBottom: -under }, style]}>{fit.text}</Text>
  );
}

export function Rule({ style }: { style?: StyleProp<ViewStyle> }) {
  const p = useArrival(450);
  const drawn = useAnimatedStyle(() => ({ transform: [{ scaleX: p.value }] }));
  return (
    <Animated.View style={[{ height: 9, justifyContent: 'space-between', transformOrigin: [0, 0, 0] }, drawn, style]}>
      <View style={{ height: 5, backgroundColor: INK }} />
      <Line />
    </Animated.View>
  );
}
export const Line = ({ thick = 1.5, style }: { thick?: number; style?: StyleProp<ViewStyle> }) => <View style={[{ height: thick, backgroundColor: INK }, style]} />;

export function Mast({ children }: { children: string }) {
  const { room } = useSheet();
  const own = isDeva(children);
  const size = Math.min(room * 0.24, (room * (own ? 0.9 : 0.99)) / mastWidth(children));
  return <Text accessibilityRole="header" maxFontSizeMultiplier={1} numberOfLines={1} style={[set(FONTS.mast, size, own ? 1.3 : 1.04), { color: RED, textAlign: 'center' }]}>{children}</Text>;
}

type SheetProps = { width: number; height: number; here: boolean; still: boolean; recap: Recap; lang: Lang };
/** One page of the paper. With `section` it has the small name of the paper above it, and without one it is the front page. */
export function Leaf({ width, height, here, still, recap, lang, section, children }: SheetProps & { section?: string; children: ReactNode }) {
  const sheet = sheetOf(width, height);
  return (
    <Here.Provider value={{ ...sheet, here, still }}>
      <View style={{ flex: 1, paddingHorizontal: sheet.side, paddingBottom: 8, backgroundColor: PAPER }}>
        {section ? (
          <>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', height: 32 }}>
              <Letters font={FONTS.mast} deva={FONTS.mast} size={21} line={1.42} tall={1.42} color={RED}>{paperCopy[lang].paper(insideOf(recap, lang).month)}</Letters>
              <Letters font={FONTS.text} deva={FONTS.textDeva} size={18} line={1.6} tall={1.6} lines={1}>{section}</Letters>
            </View>
            <Rule style={{ marginBottom: sheet.tight ? 8 : 12 }} />
          </>
        ) : null}
        {children}
      </View>
    </Here.Provider>
  );
}

/** The largest room of this shape that the words leave, in the middle. `children` get its width. */
export function Fit({ shape, style, children }: { shape: number; style?: StyleProp<ViewStyle>; children: (width: number) => ReactNode }) {
  const [box, setBox] = useState<{ width: number; height: number }>();
  const wide = box ? Math.min(box.width, box.height * shape) : 0;
  return (
    <View style={[{ flex: 1, minHeight: 56, alignItems: 'center', justifyContent: 'center' }, style]} onLayout={(e) => setBox(e.nativeEvent.layout)}>
      {wide > 20 ? <View style={{ width: wide, height: wide / shape }}>{children(wide)}</View> : null}
    </View>
  );
}
export const Shot = ({ name, wide, faint }: { name: keyof typeof PICTURES; wide: number; faint?: boolean }) => (
  <Image source={PICTURES[name].source} fadeDuration={0} accessible={false} style={{ width: wide, height: wide / PICTURES[name].shape, opacity: faint ? 0.2 : 1 }} />
);
/** A picture, and what is printed over it at the same size. */
export const Picture = ({ name, style, children }: { name: keyof typeof PICTURES; style?: StyleProp<ViewStyle>; children?: (width: number) => ReactNode }) => (
  <Fit shape={PICTURES[name].shape} style={style}>{(w) => <Land><Shot name={name} wide={w} />{children?.(w)}</Land>}</Fit>
);
export function Land({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const p = useArrival(500);
  const landed = useAnimatedStyle(() => ({ opacity: Math.min(1, p.value * 1.4), transform: [{ translateY: (1 - p.value) * 18 }, { rotate: `${(1 - p.value) * 1.6}deg` }] }));
  return <Animated.View style={[landed, style]}>{children}</Animated.View>;
}
const CAP = 720;
/** Outlines of the digits side by side, and how wide they are, 1000 to the size. */
export function outline(words: string) {
  let x = 0;
  const marks = [...words].flatMap((ch) => { const f = FIGURES[ch]; if (!f) return []; const at = x; x += f.w - 14; return [{ at, d: f.d }]; });
  return { marks, wide: x };
}
/** A number printed on something in a picture. `at` is a transform to its middle, where it takes `width` by `height` at most. */
export function Engraved({ children, at, width, height }: { children: string; at: string; width: number; height: number }) {
  const { marks, wide } = outline(children);
  const k = Math.min(width / wide, height / CAP);
  return <G transform={at}><G transform={`scale(${k}) translate(${-wide / 2} ${CAP / 2})`} fill={RED}>{marks.map((m, i) => <Path key={i} d={m.d} transform={`translate(${m.at} 0)`} />)}</G></G>;
}
/** A price as large as its room, printed twice: dots first, and red a little off them. */
export function Figure({ children, most = 1.3, style }: { children: string; most?: number; style?: StyleProp<ViewStyle> }) {
  const [box, setBox] = useState<{ width: number; height: number }>();
  const id = useId().replace(/\W/g, '');
  const { marks, wide } = outline(children);
  const OFF = 9;
  let drawing = null;
  if (box && box.height > 30) {
    const wideAs = (box.width - OFF) / wide;
    // A comma hangs below the digits.
    const deep = /,/.test(children) ? 1.24 : 1.04;
    let up = Math.min(most, (box.height - OFF - 4) / (CAP * wideAs * deep));
    const k = up < 1 ? wideAs * up : wideAs;
    up = Math.max(1, up);
    const tall = CAP * k * up;
    const [x, y] = [(box.width - OFF - wide * k) / 2, (box.height - OFF - tall * deep) / 2 + tall];
    const all = marks.map((m, i) => <Path key={i} d={m.d} transform={`translate(${m.at} 0)`} />);
    drawing = (
      <Svg width={box.width} height={box.height}>
        <Defs><ClipPath id={id}><Path d={marks.map((m) => moved(m.d, x + OFF + m.at * k, y + OFF, k, k * up)).join('')} /></ClipPath></Defs>
        <Path clipPath={`url(#${id})`} d={dots({ x: x + OFF, y: y + OFF - tall - 4, w: wide * k, h: tall * deep + 8 }, 3.55)} stroke={INK} strokeWidth={3.3} strokeLinecap="round" fill="none" />
        <G fill={RED} transform={`translate(${x} ${y}) scale(${k} ${k * up})`}>{all}</G>
      </Svg>
    );
  }
  return <Land style={[{ flex: 1, minHeight: 64 }, style]}><View accessible accessibilityLabel={children} style={{ flex: 1 }} onLayout={(e) => setBox(e.nativeEvent.layout)}>{drawing}</View></Land>;
}
/** The outline at its place, written out, because a clip ignores the transforms of what is inside it on some phones. */
function moved(d: string, x: number, y: number, kx: number, ky: number) {
  let turn = 0;
  const f = (n: number) => String(Math.round(n * 10) / 10);
  return d.replace(/([MLHVQCZ])([^MLHVQCZ]*)/g, (_, op: string, rest: string) => {
    if (op === 'Z') return 'Z';
    const ns = (rest.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
    if (op === 'H') return `H${f(x + ns[0] * kx)}`;
    if (op === 'V') return `V${f(y + ns[0] * ky)}`;
    turn = 0;
    return op + ns.map((n) => (turn++ % 2 ? f(y + n * ky) : f(x + n * kx))).join(' ');
  });
}

/** Two things in one place, the second over the first once `on`. The room fits the taller one. */
export function Swap({ on, first, second, style }: { on: boolean; first: ReactNode; second: ReactNode; style?: StyleProp<ViewStyle> }) {
  const { still } = useSheet();
  const p = useSharedValue(on ? 1 : 0);
  useEffect(() => { p.value = still ? Number(on) : withTiming(Number(on), { duration: 250 }); }, [on, still]);
  const [a, b] = [useAnimatedStyle(() => ({ opacity: 1 - p.value })), useAnimatedStyle(() => ({ opacity: p.value }))];
  const hidden = (is: boolean) => ({ accessibilityElementsHidden: is, 'aria-hidden': is, importantForAccessibility: is ? 'no-hide-descendants' : 'auto', pointerEvents: is ? 'none' : 'auto' }) as const;
  return (
    <View style={[{ flexDirection: 'row' }, style]}>
      <Animated.View {...hidden(on)} style={[{ width: '100%' }, a]}>{first}</Animated.View>
      <Animated.View {...hidden(!on)} style={[{ width: '100%', marginLeft: '-100%' }, b]}>{second}</Animated.View>
    </View>
  );
}

export function Press({ label, onPress, dark, style }: { label: string; onPress: () => void; dark?: boolean; style?: StyleProp<ViewStyle> }) {
  const { tight } = useSheet();
  const high = tight ? 48 : 54;
  return (
    <Tap onPress={onPress} style={[{ minHeight: high, borderRadius: high / 2, paddingHorizontal: 12, paddingVertical: 4, alignItems: 'center', justifyContent: 'center', boxShadow: `inset 0 0 0 1.5px ${INK}`, backgroundColor: dark ? INK : undefined }, style]}>
      <Text maxFontSizeMultiplier={1.2} style={[BUTTON, { paddingTop: 2, color: dark ? PAPER : INK, textAlign: 'center' }]}>{label}</Text>
    </Tap>
  );
}
export const Pair = ({ children }: { children: ReactNode }) => <View style={{ flexDirection: 'row', gap: 8 }}>{children}</View>;
