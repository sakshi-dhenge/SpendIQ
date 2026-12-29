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
import { Amount, Chip, COLUMN, T, Tap, useReducedMotion, Wide } from '../../ui/kit.tsx';
import { Row } from '../../ui/Row.tsx';
import { c, PAD } from '../../ui/tokens.ts';
import { Turn, Unfold } from '../../ui/Unfold.tsx';
import { LEAST, layersOf } from './layers.ts';

const MOVES = 700;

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

/** A size that glides to where it belongs. The first one is simply there. */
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

/** One layer of the bank. Taller letters make it taller, so its height is only the least it takes. */
function Layer({ to, fill, children }: { to: number; fill?: string; children: ReactNode }) {
  const at = useGlide(to);
  const style = useAnimatedStyle(() => ({ minHeight: at.value }));
  return <Animated.View style={[{ backgroundColor: fill, justifyContent: 'center', paddingHorizontal: PAD }, style]}>{children}</Animated.View>;
}
const LINE = { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: LEAST } as const;

/**
 * The card is the bank, cut from top to bottom: what bills and budgets need, what is free, and what the virtual wallet
 * holds. Each layer is as tall as its share, so when money is put aside, the line between the last two moves.
 */
export function Bank({ parts: p, promised, wallets, always, lang, onOut }: { parts: ReturnType<typeof partsOf>; promised: number; wallets: Kept[]; always: boolean; lang: Lang; onOut: (id: string) => void }) {
  const say = goalBankCopy[lang];
  const { holds, takeOut } = goalCopy[lang];
  const [open, setOpen] = useState(false);
  const [free, wallet] = useMoving(p.free, p.wallet);
  const [bills, room, kept] = layersOf([p.rest, p.free, p.wallet]);
  const inside = wallets.filter((w) => w.promised > 0);
  const short = promised > p.wallet;
  return (
    <Wide>
      <Layer to={bills} fill={c.soft}>
        <Tap onPress={() => router.push('/holds' as Href)} style={LINE}>
          <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 4 }}><T color={c.sub} style={{ flexShrink: 1 }}>{say.rest(always)}</T><Icon name="next" size={16} color={c.faint} /></View>
          <T size="big" w="s" style={COLUMN}>{rupees(p.rest)}</T>
        </Tap>
      </Layer>
      <Layer to={room}>
        <View accessible accessibilityLabel={`${say.free}, ${rupees(p.free)}${p.short ? `, ${holds.short(p.short)}` : ''}`} style={LINE}>
          <View style={{ flex: 1 }}><T w="m">{say.free}</T>{p.short ? <T size="small" color={c.over}>{holds.short(p.short)}</T> : null}</View>
          <T size="title" w="s" style={COLUMN}>{rupees(free)}</T>
        </View>
      </Layer>
      <Layer to={kept} fill={c.savedSoft}>
        <Tap accessibilityLabel={`${say.wallet}, ${rupees(p.wallet)}${short ? ` ${holds.of(promised)}` : ''}`} accessibilityState={{ expanded: open }} aria-expanded={open} onPress={() => setOpen(!open)} style={LINE}>
          <Icon name="wallet" size={20} color={c.saved} />
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}><T w="m" color={c.saved} style={{ flexShrink: 1 }}>{say.wallet}</T><Turn open={open} /></View>
            {short ? <T size="small" color={c.sub}>{holds.of(promised)}</T> : null}
          </View>
          <T size="h1" w="s" color={c.saved} style={COLUMN}>{rupees(wallet)}</T>
        </Tap>
        <Unfold open={open}>
          <View style={{ paddingBottom: 12 }}>
            <T size="small" color={c.sub}>{say.stays}</T>
            {inside.map((w, i) => <Row key={w.id} first={!i} title={w.name} right={<View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><Amount value={w.has} w="s" style={COLUMN} />{w.has && w.has === w.promised ? <Chip label={takeOut} said={`${takeOut}, ${w.name}`} onPress={() => onOut(w.id)} /> : null}</View>} />)}
          </View>
        </Unfold>
      </Layer>
    </Wide>
  );
}
