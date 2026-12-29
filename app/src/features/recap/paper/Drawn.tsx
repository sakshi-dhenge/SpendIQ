import { View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { INK, PAPER, WHITE } from './style.ts';
import { Kick, Line, useSheet } from './Print.tsx';

export const Sun = () => (
  <Svg width={44} height={44} viewBox="0 0 44 44">
    <Circle cx={22} cy={22} r={8.5} fill={INK} />
    <Path stroke={INK} strokeWidth={2.5} strokeLinecap="round" d="M22 3v5M22 36v5M3 22h5M36 22h5M8.6 8.6l3.5 3.5M31.9 31.9l3.5 3.5M35.4 8.6l-3.5 3.5M12.1 31.9l-3.5 3.5" />
  </Svg>
);
export const Cloud = () => (
  <Svg width={44} height={44} viewBox="0 0 44 44">
    <Path stroke={INK} strokeWidth={2.5} strokeLinecap="round" d="M27 4v4M11.5 10.500l2.800 2.800M42 18h-4M39 7.500l-3 3" />
    <Path fill={INK} d="M12 37a8 8 0 0 1-.6-16A11 11 0 0 1 32 19.500a9 9 0 0 1 1 17.500z" />
  </Svg>
);

function Bag({ size, full }: { size: number; full: boolean }) {
  return (
    <Svg width={size} height={size * 1.25} viewBox="0 0 40 50">
      <Path d="M14 9C14 1 26 1 26 9" fill="none" stroke={INK} strokeWidth={2.2} />
      <Path d="M3 9H37L39 49H1Z" fill={full ? INK : WHITE} stroke={INK} strokeWidth={2} strokeLinejoin="round" />
      <Path d="M3 9l3 6 3-6 3 6 3-6 3 6 3-6 3 6 3-6 3 6 3-6 2 6 2-6" fill="none" stroke={full ? PAPER : INK} strokeWidth={1.5} strokeLinejoin="round" />
    </Svg>
  );
}
const ACROSS = 7;
/** One bag is one order. Past seven they take a second line, and past fourteen they get smaller. */
export function Bags({ rows }: { rows: { label: string; n: number; full: boolean }[] }) {
  const { room, cq, tight } = useSheet();
  const across = Math.max(ACROSS, Math.ceil(Math.max(...rows.map((r) => r.n)) / 2));
  const gap = (cq * 1.6 * ACROSS) / across;
  const size = Math.floor((room - gap * (across - 1)) / across) * (tight ? 0.86 : 1);
  return (
    <View>
      {rows.map((r) => (
        <View key={r.label}>
          <Line />
          <View style={{ paddingTop: tight ? 4 : 8, paddingBottom: tight ? 8 : 12, gap: tight ? 4 : 8 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Kick>{r.label}</Kick><Kick>{String(r.n)}</Kick></View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: gap, rowGap: 4 }}>{Array.from({ length: r.n }, (_, i) => <Bag key={i} size={size} full={r.full} />)}</View>
          </View>
        </View>
      ))}
      <Line thick={5} />
    </View>
  );
}
