import type { ReactNode } from 'react';
import { View } from 'react-native';
import { air, c } from '../ui/tokens.ts';
import { ToneContext } from '../ui/tone.ts';
import { Sky } from './Sky.tsx';
import { useSky } from './sky.ts';

/** The coach has the page to itself. `tab` when the page already stands on the sky of the four main ones. */
export function OnSky({ children, tab }: { children: ReactNode; tab?: boolean }) {
  const { part } = useSky();
  return (
    <ToneContext value={air}>
      <View style={{ flex: 1, backgroundColor: tab ? 'transparent' : c.page, overflow: 'hidden' }}>
        {tab ? null : <Sky part={part} />}
        {children}
      </View>
    </ToneContext>
  );
}
