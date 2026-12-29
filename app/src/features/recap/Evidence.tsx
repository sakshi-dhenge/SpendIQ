import type { ReactNode } from 'react';
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import type { Display } from '../../i18n/recap/features.ts';

/** Rows for a comparison or ranked list. A cumulative line has a reference at half the final amount. */
export function Evidence({ data, ink, label, height }: { data: Display; ink: string; label: (s: string, amount: boolean) => ReactNode; height: number }) {
  const { running, rows } = data;
  if (running) {
    const path = running.map((v, i) => `L${(i + 1) * 300 / running.length},${96 - 92 * v / running.at(-1)!}`).join(' ');
    return (
      <Svg width="100%" height={height} viewBox="0 0 300 100" preserveAspectRatio="none" aria-hidden>
        <Path d="M0,50 H300" stroke={ink} opacity={0.45} strokeWidth={1.5} />
        <Path d={`M0,96 ${path}`} fill="none" stroke={ink} strokeWidth={4} strokeLinejoin="round" />
      </Svg>
    );
  }
  if (!rows) return null;
  return <View style={{ gap: 4 }}>{rows.map(([name, amount]) => (
    <View key={name} style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 }}>
      <View style={{ flexShrink: 1 }}>{label(name, false)}</View>{label(amount, true)}
    </View>
  ))}</View>;
}
