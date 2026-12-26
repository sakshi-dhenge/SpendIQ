import * as Haptics from 'expo-haptics';
import { useMemo, useState } from 'react';
import { Platform, View, type GestureResponderEvent } from 'react-native';
import Svg, { Circle, Line, Path } from 'react-native-svg';
import { shortDate } from '../core/format.ts';
import { useCopy } from '../i18n/useCopy.ts';
import { T } from '../ui/kit.tsx';
import { c } from '../ui/tokens.ts';

const H = 92;

/** Month so far against an even pace. Drag along it to read any day, including what lies ahead. */
export function Pace({ daily, limit, days, now, onRead }: { daily: number[]; limit: number; days: number; now: Date; onRead?: (r?: { day: number; left: number; ahead: boolean }) => void }) {
  const { lang, copy } = useCopy();
  const t = copy.pace;
  const today = now.getDate();
  const on = (d: number) => new Date(now.getFullYear(), now.getMonth(), d);
  const [w, setW] = useState(318);
  const [at, setAt] = useState<number | null>(null);
  const y = (n: number) => H - 4 - (Math.min(n, limit * 1.15) / limit) * (H - 10);
  const x = (d: number) => (d / days) * w;
  // Today is still open, so the line ends at the last finished day until something is spent today.
  const last = daily[today] === daily[today - 1] ? today - 1 : today;
  const pts = useMemo(() => daily.slice(0, last + 1).map((n, d) => `${x(d).toFixed(1)} ${y(n).toFixed(1)}`), [daily, last, w, limit, days]);
  const spent = daily[last] ?? 0;
  const day = at ?? last;
  const value = day <= last ? daily[day] : Math.round(spent + ((limit - spent) * (day - last)) / Math.max(1, days - last));
  const gap = Math.round((limit * day) / days) - value;
  const read = (d: number) => {
    if (d === at) return;
    if (Platform.OS !== 'web') void Haptics.selectionAsync();
    setAt(d);
    const v = d <= last ? daily[d] : Math.round(spent + ((limit - spent) * (d - last)) / Math.max(1, days - last));
    onRead?.({ day: d, left: limit - v, ahead: d > last });
  };
  const rest = () => {
    setAt(null);
    onRead?.();
  };
  const move = (e: GestureResponderEvent) => read(Math.max(1, Math.min(days, Math.round((e.nativeEvent.locationX / w) * days))));
  return (
    <View>
      <View
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={t.label(value, on(day), gap)}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(e) => read(Math.max(1, Math.min(days, day + (e.nativeEvent.actionName === 'increment' ? 1 : -1))))}
        onLayout={(e) => setW(e.nativeEvent.layout.width)}
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        onResponderTerminationRequest={() => false}
        onResponderGrant={move}
        onResponderMove={move}
        onResponderRelease={rest}
        onResponderTerminate={rest}
        style={{ height: H + 8, justifyContent: 'center' }}>
        <View pointerEvents="none">
          <Svg width={w} height={H} style={{ overflow: 'visible' }}>
            <Path d={`M0 ${y(0)} L${w} ${y(limit)}`} stroke={c.sub} strokeWidth={1.5} strokeDasharray="2 5" strokeLinecap="round" fill="none" />
            {pts.length > 1 ? <Path d={`M0 ${H - 4} L${pts.join(' L')} L${x(last)} ${H - 4} Z`} fill={c.ink} opacity={0.06} /> : null}
            {pts.length > 1 ? <Path d={`M${pts.join(' L')}`} fill="none" stroke={c.ink} strokeWidth={2.25} strokeLinejoin="round" strokeLinecap="round" /> : null}
            {at !== null ? <Line x1={x(day)} x2={x(day)} y1={0} y2={H - 4} stroke={c.step} strokeWidth={1.5} /> : null}
            <Circle cx={x(day)} cy={y(value)} r={at !== null ? 6.5 : 5} fill={day > last ? c.card : c.ink} stroke={day > last ? c.ink : c.card} strokeWidth={2.5} />
          </Svg>
        </View>
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 }}>
        <T size="tiny" color={c.sub}>{shortDate(on(at === null ? 1 : day), lang)}</T>
        <T size="tiny" color={at === null ? c.sub : c.ink} w={at === null ? 'r' : 's'}>
          {at === null ? t.gap(gap) : day > last ? t.ahead(value) : t.spent(value)}
        </T>
        <T size="tiny" color={c.sub}>{shortDate(on(days), lang)}</T>
      </View>
    </View>
  );
}
