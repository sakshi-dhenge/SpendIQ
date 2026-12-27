import { useCallback, useEffect, useReducer, useRef, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { Icon, type IconName } from '../ui/Icon.tsx';
import { feedback, T, Tap, useReducedMotion } from '../ui/kit.tsx';
import { EASE, OPENS, useReveal } from '../ui/reveal.ts';
import { Rolling } from '../ui/Rolling.tsx';
import { c } from '../ui/tokens.ts';

const SHUTS = 230;

/**
 * Makes room for what is inside, and takes the room back. The words themselves only fade and slide. A tap while it moves
 * turns it round from where it is. Once it has moved, its height keeps following what is inside: a phone holds on to the
 * last animated height, so handing it back to 'auto' would leave a row that grows stuck under the next one.
 */
export function Unfold({ open, appear, onShut, children }: { open: boolean; /** Opens as it arrives. */ appear?: boolean; onShut?: () => void; children: ReactNode }) {
  const still = useReducedMotion();
  const rises = !!appear && open && !still;
  const [here, setHere] = useState(open);
  /** Open from the start and never touched, so nothing has to be measured. */
  const [plain, setPlain] = useState(open && !rises);
  const p = useSharedValue(open && !rises ? 1 : 0);
  const full = useSharedValue(0);
  /** Where it is going. Nothing yet for one that still has to rise. */
  const heading = useRef(rises ? undefined : open);
  /** The height it had while open, held for the one frame before the closing starts. */
  const held = useRef(0);
  const shut = useRef(onShut);
  shut.current = onShut;
  const { box, show } = useReveal();
  /** Just opened by a tap, and not yet brought into view. */
  const fresh = useRef(false);
  const settle = useCallback((to: boolean) => {
    if (heading.current !== to) return;
    if (!to) { setHere(false); held.current = 0; shut.current?.(); }
  }, []);
  useEffect(() => {
    if (heading.current === open) return;
    fresh.current = open && heading.current === false;
    heading.current = open;
    setPlain(false);
    if (open) setHere(true);
    if (still) { p.value = open ? 1 : 0; settle(open); return; }
    p.value = withTiming(open ? 1 : 0, { duration: open ? OPENS : SHUTS, easing: EASE }, (done) => { if (done) scheduleOnRN(settle, open); });
  }, [open, still, p, settle]);
  const room = useAnimatedStyle(() => ({ height: full.value * p.value }));
  const words = useAnimatedStyle(() => ({ opacity: p.value, transform: [{ translateY: -8 * (1 - p.value) }] }));
  if (!here) return null;
  return (
    <Animated.View ref={box} style={plain ? null : [{ overflow: 'hidden', height: held.current }, room]}>
      <Animated.View
        onLayout={(e) => {
          held.current = e.nativeEvent.layout.height;
          full.value = held.current;
          if (fresh.current) { fresh.current = false; show(held.current); }
        }}
        style={plain ? null : [{ position: 'absolute', top: 0, left: 0, right: 0 }, words]}>
        {children}
      </Animated.View>
    </Animated.View>
  );
}

/**
 * Changes what it holds without a jump: the new words come in from the side they lie on, and the card's own edge glides to
 * its new height, so what is below only ever slides. `way` is 1 when the new thing comes later, and -1 when earlier.
 */
export function Glide({ at, way, children }: { at: string | number; way: 1 | -1; children: ReactNode }) {
  const still = useReducedMotion();
  const [first] = useState(at);
  /** Until something changes, the height is left to the words. */
  const [plain, setPlain] = useState(true);
  if (plain && at !== first) setPlain(false);
  const height = useSharedValue(0);
  const held = useRef(0);
  const room = useAnimatedStyle(() => ({ height: height.value }));
  return (
    <Animated.View style={plain ? null : [{ overflow: 'hidden', height: held.current }, room]}>
      <View
        onLayout={(e) => {
          const to = e.nativeEvent.layout.height;
          height.value = plain || still ? to : withTiming(to, { duration: 340, easing: EASE });
          held.current = to;
        }}
        style={plain ? null : { position: 'absolute', top: 0, left: 0, right: 0 }}>
        <Beside key={at} from={plain || still ? 0 : 20 * way}>{children}</Beside>
      </View>
    </Animated.View>
  );
}
function Beside({ from, children }: { from: number; children: ReactNode }) {
  const p = useSharedValue(from ? 0 : 1);
  useEffect(() => { p.value = withTiming(1, { duration: 300, easing: EASE }); }, [p]);
  const style = useAnimatedStyle(() => ({ opacity: p.value, transform: [{ translateX: from * (1 - p.value) }] }), [from]);
  return <Animated.View style={style}>{children}</Animated.View>;
}

type Line = { key: string; node: ReactNode };
/** A list whose rows come and go. One that is taken out closes its gap before it leaves, and one that is new opens its own. */
export function Listed({ items }: { items: Line[] }) {
  const last = useRef<(Line & { gone?: boolean })[]>(items);
  const [, again] = useReducer((n: number) => n + 1, 0);
  const here = new Set(items.map((x) => x.key));
  const before = new Set(last.current.map((x) => x.key));
  const all: (Line & { gone?: boolean; fresh?: boolean })[] = items.map((x) => ({ ...x, fresh: !before.has(x.key) }));
  // One that has left keeps its place, after the nearest row above it that is still here.
  last.current.forEach((old, i) => {
    if (here.has(old.key)) return;
    const above = last.current.slice(0, i).reverse().find((x) => all.some((y) => y.key === x.key));
    all.splice(above ? all.findIndex((y) => y.key === above.key) + 1 : 0, 0, { ...old, gone: true });
  });
  last.current = all;
  const left = (key: string) => {
    last.current = last.current.filter((x) => x.key !== key || !x.gone);
    again();
  };
  return <>{all.map((x) => <Unfold key={x.key} open={!x.gone} appear={x.fresh} onShut={() => left(x.key)}>{x.node}</Unfold>)}</>;
}

/** The small arrow of a row that opens. It turns over as the row does. */
export function Turn({ open }: { open: boolean }) {
  const still = useReducedMotion();
  const p = useSharedValue(open ? 1 : 0);
  useEffect(() => { p.value = still ? Number(open) : withTiming(Number(open), { duration: 220, easing: EASE }); }, [open, still, p]);
  const style = useAnimatedStyle(() => ({ transform: [{ rotate: `${90 - 180 * p.value}deg` }] }));
  return <Animated.View style={style}><Icon name="next" size={16} color={c.faint} /></Animated.View>;
}

/** A row of the page that opens to what can be done about it. It keeps the measures of `Row`, and what opens sits under its words. */
export function OpenRow({ icon, title, note, right, open, onPress, first, label, hint, always, tucked, children }: {
  icon?: IconName | ReactNode; title: ReactNode; note?: ReactNode; right?: ReactNode; open: boolean;
  /** Left out, the row can't be opened and shows no arrow. */
  onPress?: () => void; first?: boolean; label?: string; hint?: string;
  /** Stays under the words, open or not. */
  always?: ReactNode;
  /** The note draws the arrow, so the amount stays in line with those of rows that don't open. */
  tucked?: boolean; children?: ReactNode;
}) {
  const say = (x: ReactNode, big: boolean) => (typeof x === 'string' ? big ? <T w="m" style={{ letterSpacing: -0.15 }}>{x}</T> : <T size="small" color={c.sub}>{x}</T> : x);
  return (
    <View style={{ flexDirection: 'row', gap: 16 }}>
      {icon ? <View style={{ minWidth: 24, height: 60, alignItems: 'center', justifyContent: 'center' }}>{typeof icon === 'string' ? <Icon name={icon as IconName} size={23} /> : icon}</View> : null}
      <View style={{ flex: 1, borderTopWidth: first ? 0 : StyleSheet.hairlineWidth, borderColor: c.edge }}>
        <Tap
          disabled={!onPress} onPress={onPress} accessibilityLabel={label} accessibilityHint={hint} accessibilityState={onPress ? { expanded: open } : undefined} aria-expanded={onPress ? open : undefined}
          hitSlop={icon ? { left: 52 } : undefined}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, paddingVertical: 13 }}>
          <View style={{ flex: 1, gap: 1 }}>{say(title, true)}{note ? say(note, false) : null}</View>
          {right}
          {onPress && !tucked ? <Turn open={open} /> : null}
        </Tap>
        {always}
        <Unfold open={open}>{children}</Unfold>
      </View>
    </View>
  );
}

/** A page's one big amount, with what it is underneath. A longer amount is set smaller, never cut. */
export function Total({ value, label, color, quick, note }: { value: number; label: string; color?: string; /** Follows a finger. */ quick?: boolean; note?: string }) {
  const [width, setWidth] = useState(0);
  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ paddingTop: 4 }}>
      <View style={{ height: 54, marginLeft: -2 }}>{width ? <Rolling value={value} size={48} width={width} color={color} quick={quick} /> : null}</View>
      <T w="m" style={{ fontSize: 17, lineHeight: 23, letterSpacing: -0.1 }}>{label}</T>
      {note ? <T size="small" color={c.onSky} style={{ marginTop: 4 }}>{note}</T> : null}
    </View>
  );
}

/** Something to do that isn't the page's main thing: words alone, with room for a thumb. */
export const Quiet = ({ label, onPress, color = c.ink, said }: { label: string; onPress: () => void; color?: string; /** For a screen reader, when the words alone don't say what it acts on. */ said?: string }) => (
  <Tap accessibilityLabel={said} onPress={onPress} hitSlop={{ left: 8, right: 8 }} style={{ minHeight: 44, justifyContent: 'center' }}><T w="s" color={color} style={{ fontSize: 15, lineHeight: 20 }}>{label}</T></Tap>
);

/** Said once, at the foot of a page that shows made-up or simulated things. */
export const Whisper = ({ children }: { children: string }) => <T size="small" color={c.onSky} style={{ marginTop: 8, paddingHorizontal: 8 }}>{children}</T>;

/** Chosen or not, for a row that can be ticked. */
export const Tick = ({ on }: { on: boolean }) => (
  <Animated.View style={{ width: 24, height: 24, borderRadius: 12, borderWidth: 1.5, borderColor: on ? c.ink : c.step, backgroundColor: on ? c.ink : c.page, alignItems: 'center', justifyContent: 'center', transitionProperty: ['backgroundColor', 'borderColor'], transitionDuration: 160 }}>
    <Animated.View style={{ opacity: on ? 1 : 0, transform: [{ scale: on ? 1 : 0.6 }], transitionProperty: ['opacity', 'transform'], transitionDuration: 180, transitionTimingFunction: 'ease-out' }}><Icon name="check" size={14} color="#fff" weight={2.4} /></Animated.View>
  </Animated.View>
);

const INSET = 3;

/** One of a few, all in view. The white thumb slides to the one that is chosen. */
export function Segments<V extends string | number>({ options, value, onPick }: { options: [V, string][]; value: V; onPick: (v: V) => void }) {
  const still = useReducedMotion();
  const [width, setWidth] = useState(0);
  const found = options.findIndex(([v]) => v === value);
  const at = Math.max(0, found);
  const x = useSharedValue(at);
  useEffect(() => { x.value = still ? at : withSpring(at, { damping: 26, stiffness: 320, mass: 0.8 }); }, [at, still, x]);
  const each = (width - INSET * 2) / options.length;
  const thumb = useAnimatedStyle(() => ({ transform: [{ translateX: x.value * each }] }), [each]);
  return (
    <View accessibilityRole="radiogroup" onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ height: 50, borderRadius: 17, backgroundColor: c.soft, padding: INSET, flexDirection: 'row' }}>
      {width && found >= 0 ? <Animated.View style={[{ position: 'absolute', top: INSET, left: INSET, width: each, height: 44, borderRadius: 14, backgroundColor: c.page, boxShadow: '0 1px 3px rgba(20,22,28,.12), 0 0 0 0.5px rgba(20,22,28,.05)' }, thumb]} /> : null}
      {options.map(([v, name]) => {
        const on = v === value;
        return (
          <Tap key={v} accessibilityRole="radio" accessibilityState={{ selected: on }} onPress={() => { if (!on) feedback('tick'); onPick(v); }} style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
            <T w={on ? 's' : 'm'} color={on ? c.ink : c.sub} style={{ fontSize: 15, lineHeight: 20 }}>{name}</T>
          </Tap>
        );
      })}
    </View>
  );
}
