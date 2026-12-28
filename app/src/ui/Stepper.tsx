import type { ReactNode } from 'react';
import { View } from 'react-native';
import { feedback, Round } from './kit.tsx';
import { c, radius } from './tokens.ts';

/** Minus or plus, drawn, so it sits in the exact middle of its circle. */
export function Step({ plus, label, off, fill, onPress }: { plus?: boolean; label: string; off?: boolean; fill?: string; onPress: () => void }) {
  const bar = { position: 'absolute', width: 14, height: 2, borderRadius: radius.full, backgroundColor: c.ink } as const;
  return <Round label={label} disabled={off} fill={fill} onPress={() => { feedback('tick'); onPress(); }} icon={<><View style={bar} />{plus ? <View style={[bar, { transform: [{ rotate: '90deg' }] }]} /> : null}</>} />;
}

/** Something that goes up and down in steps, with what it is now in between. */
export const Stepper = ({ less, more, children, width = 84 }: { less: { label: string; off?: boolean; onPress: () => void }; more: { label: string; off?: boolean; onPress: () => void }; children: ReactNode; width?: number }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
    <Step {...less} />
    <View style={{ minWidth: width, alignItems: 'center' }}>{children}</View>
    <Step plus {...more} />
  </View>
);
