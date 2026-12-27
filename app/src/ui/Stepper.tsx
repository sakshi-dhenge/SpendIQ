import type { ReactNode } from 'react';
import { View } from 'react-native';
import { feedback, Tap } from './kit.tsx';
import { c } from './tokens.ts';

/** Minus or plus, drawn, so it sits in the exact middle of its circle. */
function Step({ plus, label, off, onPress }: { plus?: boolean; label: string; off?: boolean; onPress: () => void }) {
  const bar = { position: 'absolute', width: 14, height: 1.75, borderRadius: 1, backgroundColor: c.ink } as const;
  return (
    <Tap accessibilityLabel={label} disabled={off} onPress={() => { feedback('tick'); onPress(); }} hitSlop={4} style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: c.soft, opacity: off ? 0.4 : 1, alignItems: 'center', justifyContent: 'center' }}>
      <View style={bar} />
      {plus ? <View style={[bar, { transform: [{ rotate: '90deg' }] }]} /> : null}
    </Tap>
  );
}

/** Something that goes up and down in steps, with what it is now in between. */
export const Stepper = ({ less, more, children, width = 84 }: { less: { label: string; off?: boolean; onPress: () => void }; more: { label: string; off?: boolean; onPress: () => void }; children: ReactNode; width?: number }) => (
  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
    <Step {...less} />
    <View style={{ minWidth: width, alignItems: 'center' }}>{children}</View>
    <Step plus {...more} />
  </View>
);
