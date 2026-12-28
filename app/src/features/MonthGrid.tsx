import { memo, useEffect, useRef, useState } from 'react';
import { Platform, View } from 'react-native';
import { GestureDetector, usePanGesture, type PanGestureConfig } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, ZoomIn } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { DAYS_SHORT } from '../core/format.ts';
import type { Day } from '../core/days.ts';
import { bubbleOf, heatOf } from '../core/heat.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { Dot, T, Tap } from '../ui/kit.tsx';
import { c, radius, RING } from '../ui/tokens.ts';

/** The week starts on Monday here. */
const WEEK = [1, 2, 3, 4, 5, 6, 0];
/** The widest a day's bubble gets, the least the ring closes to, and the height of a week. */
const BUBBLE = 38;
const LEAST = 34;
export const TALL = 48;
const SPRING = { damping: 19, stiffness: 260, mass: 0.75 };
const middle = { position: 'absolute', alignItems: 'center', justifyContent: 'center' } as const;

type Mark = { size: number; heat: number; state: 'past' | 'today' | 'later' | 'unknown'; skipped: boolean; aside: boolean; coming: boolean };
const markOf = (d: number, day: Day, usual: number, today: number, from: number): Mark => {
  const state = d < from ? 'unknown' : d === today ? 'today' : d > today ? 'later' : 'past';
  const heat = state === 'later' || state === 'unknown' ? 0 : heatOf(day.paid, usual);
  return { state, heat, size: heat ? Math.round(BUBBLE * bubbleOf(day.paid, usual)) : 0, skipped: day.kept.length > 0, aside: day.aside > 0, coming: d >= today && day.coming > 0 };
};

/**
 * The days of a month as bubbles. Tap one, or slide a finger over them: a ring goes from day to day and closes around each.
 * Only the day that is left and the day that is reached are drawn again, so it keeps up with the finger.
 */
export function MonthGrid({ days, first, usual, today, from, on, onPick, name, still }: {
  days: Day[]; /** The weekday of the 1st, with Monday at 0. */ first: number; usual: number;
  /** The date it is, or past the end for a month that is over. */ today: number;
  /** The first day anything is known about. */ from: number;
  on: number; onPick: (day: number) => void; /** For a screen reader. */ name: (day: number) => string; still: boolean;
}) {
  const { lang } = useCopy();
  const [width, setWidth] = useState(0);
  const cell = width / 7;
  const last = days.length - 1;
  const rows = Math.ceil((first + last) / 7);
  const mark = markOf(on, days[on], usual, today, from);
  const pick = useRef(onPick);
  pick.current = onPick;
  /** A browser still calls the end of a slide a click on the day it started from. */
  const sliding = useRef(false);
  const [tap] = useState(() => (d: number) => { if (!sliding.current) pick.current(d); });
  const [over] = useState(() => (d: number) => { sliding.current = true; pick.current(d); });
  const [end] = useState(() => () => { setTimeout(() => { sliding.current = false; }, 60); });

  const under = useSharedValue(on);
  useEffect(() => { under.value = on; }, [on, under]);
  const reach = (e: { x: number; y: number }) => {
    'worklet';
    const col = Math.max(0, Math.min(6, Math.floor(e.x / cell)));
    const d = Math.max(0, Math.min(rows - 1, Math.floor(e.y / TALL))) * 7 + col - first + 1;
    if (d < 1 || d > last || d === under.value) return;
    under.value = d;
    scheduleOnRN(over, d);
  };
  const config: PanGestureConfig & { touchAction?: 'pan-y' } = {
    touchAction: Platform.OS === 'web' ? 'pan-y' : undefined,
    enabled: width > 0,
    activeOffsetX: [-9, 9],
    failOffsetY: [-9, 9],
    onActivate: reach,
    onUpdate: reach,
    onDeactivate: () => { 'worklet'; scheduleOnRN(end); },
  };
  const slide = usePanGesture(config);
  return (
    <View>
      <View style={{ flexDirection: 'row' }}>{WEEK.map((d) => <T key={d} size="tiny" color={c.sub} style={{ flex: 1, textAlign: 'center' }}>{DAYS_SHORT[lang][d]}</T>)}</View>
      <GestureDetector gesture={slide} touchAction="pan-y">
        <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ height: rows * TALL, marginTop: 4 }}>
          {width ? days.slice(1).map((_, i) => {
            const d = i + 1;
            return <Cell key={d} d={d} x={((first + i) % 7) * cell} y={Math.floor((first + i) / 7) * TALL} width={cell} {...markOf(d, days[d], usual, today, from)} on={d === on} name={name(d)} still={still} onPick={tap} />;
          }) : null}
          {width ? <Ring x={((first + on - 1) % 7 + 0.5) * cell} y={(Math.floor((first + on - 1) / 7) + 0.5) * TALL} size={Math.max(LEAST, mark.size + 9)} still={still} /> : null}
        </View>
      </GestureDetector>
    </View>
  );
}

type CellProps = Mark & { d: number; x: number; y: number; width: number; on: boolean; name: string; still: boolean; onPick: (d: number) => void };
const Cell = memo(function Cell({ d, x, y, width, size, heat, state, skipped, aside, coming, on, name, still, onPick }: CellProps) {
  const known = state === 'past' || state === 'today';
  return (
    <Tap onPress={() => { if (!on) onPick(d); }} accessibilityState={{ selected: on }} accessibilityLabel={name} style={{ position: 'absolute', left: x, top: y, width, height: TALL, alignItems: 'center', justifyContent: 'center' }}>
      {size ? <Animated.View entering={still ? undefined : ZoomIn.duration(300).delay(40 + d * 8)} style={[middle, { width: size, height: size, borderRadius: radius.full, backgroundColor: c.heat[heat - 1] }]} /> : null}
      {aside ? <Dot size={LEAST} ring="dashed" color={c.faint} style={{ position: 'absolute' }} /> : null}
      <T size="small" w={known ? 's' : 'm'} color={known ? c.ink : c.sub}>{d}</T>
      {/* The ring is the day on show, wherever that is. Today keeps its own line under the number. */}
      {state === 'today' ? <View style={{ position: 'absolute', top: TALL / 2 + 9, width: 12, height: 2, borderRadius: radius.full, backgroundColor: c.ink }} /> : null}
      <Animated.View style={{ position: 'absolute', top: TALL / 2 + Math.max(size, 22) / 2 + 1.5, flexDirection: 'row', gap: 2, opacity: on ? 0 : 1, transitionProperty: 'opacity', transitionDuration: 140 }}>
        {skipped ? <Dot size={6} color={c.saved} /> : null}
        {coming ? <Dot size={6} ring="solid" /> : null}
      </Animated.View>
    </Tap>
  );
});

/** Goes to the day that is open and closes around its bubble. */
function Ring({ x, y, size, still }: { x: number; y: number; size: number; still: boolean }) {
  const at = useSharedValue({ x, y, size });
  useEffect(() => { at.value = still ? { x, y, size } : withSpring({ x, y, size }, SPRING); }, [x, y, size, still, at]);
  const style = useAnimatedStyle(() => {
    const s = at.value.size;
    return { width: s, height: s, borderRadius: s / 2, transform: [{ translateX: at.value.x - s / 2 }, { translateY: at.value.y - s / 2 }] };
  });
  return <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, top: 0, borderWidth: RING, borderColor: c.ink }, style]} />;
}
