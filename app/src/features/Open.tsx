import { useCallback, useEffect, useReducer, useRef, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { Icon, type IconName } from '../ui/Icon.tsx';
import { T, Tap, useReducedMotion } from '../ui/kit.tsx';
import { Rolling } from '../ui/Rolling.tsx';
import { c } from '../ui/tokens.ts';

const EASE = Easing.out(Easing.cubic);
const OPENS = 300;
const SHUTS = 230;

/**
 * Makes room for what is inside, and takes the room back. The words themselves only fade and slide. A tap while it moves
 * turns it round from where it is. Once open it has no fixed height, so what is inside may still grow.
 */
export function Unfold({ open, appear, onShut, children }: { open: boolean; /** Opens as it arrives. */ appear?: boolean; onShut?: () => void; children: ReactNode }) {
  const still = useReducedMotion();
  const rises = !!appear && open && !still;
  const [phase, setPhase] = useState<'shut' | 'moving' | 'open'>(!open ? 'shut' : rises ? 'moving' : 'open');
  const p = useSharedValue(open && !rises ? 1 : 0);
  const full = useSharedValue(0);
  /** Where it is going. Nothing yet for one that still has to rise. */
  const heading = useRef(rises ? undefined : open);
  /** The height it had while open, held for the one frame before the closing starts. */
  const held = useRef(0);
  const shut = useRef(onShut);
  shut.current = onShut;
  const settle = useCallback((to: boolean) => {
    if (heading.current !== to) return;
    setPhase(to ? 'open' : 'shut');
    if (!to) { held.current = 0; shut.current?.(); }
  }, []);
  useEffect(() => {
    if (heading.current === open) return;
    heading.current = open;
    if (still) { p.value = open ? 1 : 0; settle(open); return; }
    setPhase('moving');
    p.value = withTiming(open ? 1 : 0, { duration: open ? OPENS : SHUTS, easing: EASE }, (done) => { if (done) scheduleOnRN(settle, open); });
  }, [open, still, p, settle]);
  const room = useAnimatedStyle(() => ({ height: full.value * p.value }));
  const words = useAnimatedStyle(() => ({ opacity: p.value, transform: [{ translateY: -8 * (1 - p.value) }] }));
  if (phase === 'shut') return null;
  const moving = phase === 'moving';
  return (
    <Animated.View style={moving ? [{ overflow: 'hidden', height: held.current }, room] : { height: 'auto' }}>
      <Animated.View
        onLayout={(e) => { held.current = e.nativeEvent.layout.height; full.value = held.current; }}
        style={moving ? [{ position: 'absolute', top: 0, left: 0, right: 0 }, words] : { opacity: 1, transform: [{ translateY: 0 }] }}>
        {children}
      </Animated.View>
    </Animated.View>
  );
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
export function OpenRow({ icon, title, note, right, open, onPress, first, label, hint, always, children }: {
  icon?: IconName | ReactNode; title: ReactNode; note?: ReactNode; right?: ReactNode; open: boolean;
  /** Left out, the row can't be opened and shows no arrow. */
  onPress?: () => void; first?: boolean; label?: string; hint?: string;
  /** Stays under the words, open or not. */
  always?: ReactNode; children?: ReactNode;
}) {
  const say = (x: ReactNode, big: boolean) => (typeof x === 'string' ? big ? <T w="m" style={{ letterSpacing: -0.15 }}>{x}</T> : <T size="small" color={c.sub}>{x}</T> : x);
  return (
    <View style={{ flexDirection: 'row', gap: 16 }}>
      {icon ? <View style={{ width: 24, height: 60, alignItems: 'center', justifyContent: 'center' }}>{typeof icon === 'string' ? <Icon name={icon as IconName} size={23} /> : icon}</View> : null}
      <View style={{ flex: 1, borderTopWidth: first ? 0 : StyleSheet.hairlineWidth, borderColor: c.edge }}>
        <Tap
          disabled={!onPress} onPress={onPress} accessibilityLabel={label} accessibilityHint={hint} accessibilityState={onPress ? { expanded: open } : undefined} aria-expanded={onPress ? open : undefined}
          hitSlop={icon ? { left: 40 } : undefined}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, paddingVertical: 13 }}>
          <View style={{ flex: 1, gap: 1 }}>{say(title, true)}{note ? say(note, false) : null}</View>
          {right}
          {onPress ? <Turn open={open} /> : null}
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
      {note ? <T size="small" color={c.sub} style={{ marginTop: 4 }}>{note}</T> : null}
    </View>
  );
}

/** Something to do that isn't the page's main thing: words alone, with room for a thumb. */
export const Quiet = ({ label, onPress, color = c.ink, said }: { label: string; onPress: () => void; color?: string; /** For a screen reader, when the words alone don't say what it acts on. */ said?: string }) => (
  <Tap accessibilityLabel={said} onPress={onPress} hitSlop={{ left: 8, right: 8 }} style={{ minHeight: 44, justifyContent: 'center' }}><T w="s" color={color} style={{ fontSize: 15, lineHeight: 20 }}>{label}</T></Tap>
);

/** Said once, at the foot of a page that shows made-up or simulated things. */
export const Whisper = ({ children }: { children: string }) => <T size="small" color={c.sub} style={{ marginTop: 20 }}>{children}</T>;
