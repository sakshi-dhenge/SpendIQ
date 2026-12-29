import { router, type Href } from 'expo-router';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { rupees } from '../../core/format.ts';
import type { Kept, partsOf } from '../../core/moneyNow.ts';
import type { Lang } from '../../core/types.ts';
import { goalCopy } from '../../i18n/goal.ts';
import { goalBankCopy } from '../../i18n/goalBank.ts';
import { Icon } from '../../ui/Icon.tsx';
import { Amount, Chip, COLUMN, T, Tap, useReducedMotion } from '../../ui/kit.tsx';
import { Row } from '../../ui/Row.tsx';
import { c, radius, RING } from '../../ui/tokens.ts';
import { Turn, Unfold } from '../../ui/Unfold.tsx';
import { hidden } from '../talk/draw.tsx';

const MOVES = 700;
const GAP = 8, SIDE = 12;

/** Two amounts on their way to new ones, together, so that what leaves one is in the other at every moment. */
export function useMoving(a: number, b: number): [number, number] {
  const still = useReducedMotion();
  const [at, setAt] = useState<[number, number]>([a, b]);
  const now = useRef(at);
  now.current = at;
  useEffect(() => {
    const [x, y] = now.current;
    if (x === a && y === b) return;
    if (still) { setAt([a, b]); return; }
    let frame = 0;
    const began = Date.now();
    const step = () => {
      const k = Math.min(1, (Date.now() - began) / MOVES);
      const z = 1 - (1 - k) ** 3;
      const first = Math.round(x + (a - x) * z);
      setAt([first, Math.round(x + y + (a + b - x - y) * z) - first]);
      if (k < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [a, b, still]);
  return at;
}

/** A width that glides to where it belongs. The first one is simply there. */
function useGlide(to: number) {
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
/** A slim bar that grows as money goes in. */
export function Fill({ part }: { part: number }) {
  const at = useGlide(Math.min(1, Math.max(part ? 0.03 : 0.0001, part)));
  const style = useAnimatedStyle(() => ({ width: `${at.value * 100}%` as const }));
  return <View style={{ height: 4, borderRadius: 4 / 2, backgroundColor: c.track, overflow: 'hidden' }}><Animated.View style={[{ height: 4, borderRadius: 4 / 2, backgroundColor: c.saved }, style]} /></View>;
}

type Words = { name: string; amount: number; green?: boolean; note?: ReactNode; end?: ReactNode };
const Box = ({ name, amount, green, note, end }: Words) => (
  <View style={{ flex: 1, gap: 8, padding: SIDE }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
      {green ? <Icon name="wallet" size={16} color={c.saved} /> : null}
      <T size="small" w="m" color={green ? c.saved : c.sub} numberOfLines={1} style={{ flexShrink: 1 }}>{name}</T>
    </View>
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}><T size="h1" w="s" color={green ? c.saved : undefined} numberOfLines={1} style={[COLUMN, { flexShrink: 1 }]}>{rupees(amount)}</T>{end}</View>
      {note}
    </View>
  </View>
);
/** The same box, never seen, as wide as its words want to be. A guess would be wrong in some language or letter size. */
const Wants = ({ say, ...box }: Words & { say: (width: number) => void }) => (
  <View {...hidden} pointerEvents="none" onLayout={(e) => say(Math.ceil(e.nativeEvent.layout.width))} style={{ position: 'absolute', left: 0, top: 0, opacity: 0 }}><Box {...box} /></View>
);

/** What is free beside what the wallet holds, as wide as they are large. When money is put aside, the line between them moves. */
export function Bank({ parts: p, promised, wallets, always, lang, onOut }: { parts: ReturnType<typeof partsOf>; promised: number; wallets: Kept[]; always: boolean; lang: Lang; onOut: (id: string) => void }) {
  const say = goalBankCopy[lang];
  const { holds, takeOut } = goalCopy[lang];
  const [room, setRoom] = useState(0);
  const [open, setOpen] = useState(false);
  const [free, wallet] = useMoving(p.free, p.wallet);
  const [lf, setLf] = useState(0);
  const [lw, setLw] = useState(0);
  const both = room - GAP;
  // Never narrower than its words, whatever the money says.
  const width = room && lf && lw ? Math.round(Math.max(lf, Math.min(both - lw, both * (p.free + p.wallet ? p.free / (p.free + p.wallet) : 0.5)))) : 0;
  const at = useGlide(width);
  const style = useAnimatedStyle(() => ({ width: at.value }));
  const inside = wallets.filter((w) => w.promised > 0);
  const short = promised > p.wallet;
  const freeBox: Words = { name: say.free, amount: free, note: p.short ? <T size="small" color={c.over} numberOfLines={1}>{holds.short(p.short)}</T> : undefined };
  const walletBox: Words = { name: say.wallet, amount: wallet, green: true, note: short ? <T size="small" color={c.sub} numberOfLines={1}>{holds.of(promised)}</T> : undefined, end: inside.length ? <Turn open={open} /> : undefined };
  const box = { minHeight: 88, borderRadius: radius.inner, overflow: 'hidden' } as const;
  return (
    <View style={{ gap: GAP }}>
      <View onLayout={(e) => setRoom(Math.round(e.nativeEvent.layout.width))} style={{ minHeight: 88, flexDirection: 'row', gap: GAP }}>
        <Wants {...freeBox} amount={p.free} say={setLf} />
        {/* The line round it takes room too. */}
        <Wants {...walletBox} amount={p.wallet} say={(n) => setLw(n + RING * 2)} />
        {width ? (
          <>
            <Animated.View accessible accessibilityLabel={`${say.free}, ${rupees(p.free)}${p.short ? `, ${holds.short(p.short)}` : ''}`} style={[box, { backgroundColor: c.soft }, style]}>
              <View {...hidden} style={{ flex: 1 }}><Box {...freeBox} /></View>
            </Animated.View>
            <Tap accessibilityLabel={`${say.wallet}, ${rupees(p.wallet)}${short ? ` ${holds.of(promised)}` : ''}`} disabled={!inside.length} accessibilityState={{ expanded: open }} aria-expanded={inside.length ? open : undefined} onPress={() => setOpen(!open)}
              style={[box, { flex: 1, backgroundColor: p.wallet ? c.savedSoft : 'transparent', borderWidth: RING, borderColor: p.wallet ? c.saved : c.faint, borderStyle: p.wallet ? 'solid' : 'dashed' }]}>
              <Box {...walletBox} />
            </Tap>
          </>
        ) : null}
      </View>
      <Unfold open={open && inside.length > 0}>
        <View>{inside.map((w, i) => <Row key={w.id} first={!i} title={w.name} right={<View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><Amount value={w.has} w="s" style={COLUMN} />{w.has && w.has === w.promised ? <Chip label={takeOut} said={`${takeOut}, ${w.name}`} onPress={() => onOut(w.id)} /> : null}</View>} />)}</View>
      </Unfold>
      <Tap onPress={() => router.push('/holds' as Href)} style={{ minHeight: 44, borderRadius: radius.inner, backgroundColor: c.soft, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: SIDE }}>
        <T size="small" w="m" color={c.sub} style={{ flex: 1 }}>{say.rest(always)}</T>
        <T size="small" w="s" style={COLUMN}>{rupees(p.rest)}</T>
        <Icon name="next" size={16} color={c.faint} />
      </Tap>
    </View>
  );
}
