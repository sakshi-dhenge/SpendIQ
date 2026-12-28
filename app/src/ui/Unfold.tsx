import { useCallback, useEffect, useReducer, useRef, useState, type ReactNode } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { Icon } from './Icon.tsx';
import { useReducedMotion } from './kit.tsx';
import { EASE, OPENS, useReveal } from './reveal.ts';
import { c } from './tokens.ts';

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
/** Comes in from the side it lies on. Give it a new `key` for each thing it holds. */
export function Beside({ from, children }: { from: number; children: ReactNode }) {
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

/** The arrow of a row that opens. It turns over as the row does. */
export function Turn({ open }: { open: boolean }) {
  const still = useReducedMotion();
  const p = useSharedValue(open ? 1 : 0);
  useEffect(() => { p.value = still ? Number(open) : withTiming(Number(open), { duration: 220, easing: EASE }); }, [open, still, p]);
  const style = useAnimatedStyle(() => ({ transform: [{ rotate: `${90 - 180 * p.value}deg` }] }));
  return <Animated.View style={style}><Icon name="next" size={16} color={c.faint} /></Animated.View>;
}
