import type { ReactNode } from 'react';
import { View } from 'react-native';
import { Backdrop } from '../ui/Backdrop.tsx';
import { air, c } from '../ui/tokens.ts';
import { ToneContext } from '../ui/tone.ts';

/** The coach has the page to itself. `tab` when the page already stands on the backdrop of the four main ones. */
export function OnSky({ children, tab }: { children: ReactNode; tab?: boolean }) {
  return (
    <ToneContext value={air}>
      <View style={{ flex: 1, backgroundColor: tab ? 'transparent' : c.page, overflow: 'hidden' }}>
        {tab ? null : <Backdrop />}
        {children}
      </View>
    </ToneContext>
  );
}
