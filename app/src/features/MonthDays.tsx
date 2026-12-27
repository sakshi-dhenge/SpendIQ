import { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import type { MonthDay } from '../core/month.ts';
import { feedback, T, useDayDrag, useReducedMotion } from '../ui/kit.tsx';
import { c } from '../ui/tokens.ts';

const HIGH = 108;
const LOW = 3;
const DOT = 5;
const ease = Easing.out(Easing.cubic);
const PAST = '#b3bbb7';
/** Still empty, waiting to be filled. */
const AHEAD = '#ffffff';
const EDGE = '#c5ccc8';
const PLANNED = '#5b635f';

/** Grows from the ground when it first appears, and to its new height when the money changes. */
function Bar({ height, colour, delay, still, faded, edge }: { height: number; colour: string; delay: number; still: boolean; faded: boolean; edge?: boolean }) {
  const h = useSharedValue(still ? height : LOW);
  const o = useSharedValue(1);
  useEffect(() => { h.value = still ? height : withDelay(delay, withTiming(height, { duration: 420, easing: ease })); }, [height, still, delay, h]);
  useEffect(() => { o.value = still ? (faded ? 0.4 : 1) : withTiming(faded ? 0.4 : 1, { duration: 120 }); }, [faded, still, o]);
  // Only the transform moves, so 31 bars never ask for a new layout.
  const style = useAnimatedStyle(() => ({ opacity: o.value, transform: [{ translateY: HIGH - h.value }] }));
  return <View style={{ height: HIGH, overflow: 'hidden', borderRadius: 3 }}><Animated.View style={[{ height: HIGH, borderRadius: 3, backgroundColor: colour, borderWidth: edge ? 1 : 0, borderColor: EDGE }, style]} /></View>;
}

/** The month as its days: grey is spent, black is today, and white is what each coming day has. A planned day is dark and stands taller. Drag to read one. */
export function MonthDays({ days, label, onRead }: { days: MonthDay[]; label: string; onRead: (day?: MonthDay) => void }) {
  const still = useReducedMotion();
  const [width, setWidth] = useState(0);
  const [at, setAt] = useState<number>();
  const top = useMemo(() => Math.max(1, ...days.map((d) => Math.max(d.spent, d.has))), [days]);
  const tall = (n: number) => (n > 0 ? Math.max(6, Math.round((n / top) * HIGH)) : LOW);
  const today = days.find((d) => d.when === 'today')?.day ?? days.length;
  const read = (day: number, before: number) => {
    if (before >= 0 && before !== day) feedback('tick');
    setAt(day);
    onRead(days[day - 1]);
  };
  const end = () => { setAt(undefined); onRead(); };
  const drag = useDayDrag(width, days.length, 1, read, end);
  const step = (by: number) => {
    const day = Math.min(days.length, Math.max(1, (at ?? today) + by));
    read(day, -1);
  };
  const gap = 3;
  const marks = [1, today, days.length].filter((d, i, all) => all.indexOf(d) === i && (d === today || Math.abs(d - today) > 2));
  return (
    <View>
      <GestureDetector gesture={drag} touchAction="pan-y">
        <View
          accessible accessibilityRole="adjustable" accessibilityLabel={label}
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
          onAccessibilityAction={(e) => step(e.nativeEvent.actionName === 'increment' ? 1 : -1)}
          onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
          style={{ flexDirection: 'row', gap, paddingTop: 10 }}>
          {days.map((d) => {
            const faded = at !== undefined && at !== d.day;
            const delay = d.day * 9;
            return (
              <View key={d.day} pointerEvents="none" style={{ flex: 1 }}>
                <View style={{ height: DOT + 3, alignItems: 'center' }}>{d.kept ? <View style={{ width: DOT, height: DOT, borderRadius: DOT / 2, backgroundColor: c.saved, opacity: faded ? 0.4 : 1 }} /> : null}</View>
                {d.when === 'today' ? (
                  <View>
                    <Bar height={tall(Math.max(d.has, d.spent))} colour={c.ink} delay={delay} still={still} faded={faded} />
                    {d.spent ? <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0 }}><Bar height={tall(d.spent)} colour={PAST} delay={delay + 120} still={still} faded={faded} /></View> : null}
                  </View>
                ) : <Bar height={tall(d.when === 'past' ? d.spent : d.has)} colour={d.unknown ? 'transparent' : d.when === 'past' ? PAST : d.planned.length ? PLANNED : AHEAD} edge={d.unknown || (d.when === 'ahead' && !d.planned.length)} delay={delay} still={still} faded={faded} />}
              </View>
            );
          })}
        </View>
      </GestureDetector>
      <View style={{ height: 20, marginTop: 6 }}>
        {width ? marks.map((d) => {
          const x = ((d - 0.5) / days.length) * width;
          return <T key={d} size="tiny" w={d === today ? 's' : 'r'} color={d === today ? c.ink : c.sub} style={{ position: 'absolute', width: 40, textAlign: 'center', left: Math.min(width - 32, Math.max(-14, x - 20)) }}>{d}</T>;
        }) : null}
      </View>
    </View>
  );
}
