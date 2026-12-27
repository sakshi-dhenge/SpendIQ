import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { air, c } from '../ui/tokens.ts';
import { ToneContext } from '../ui/tone.ts';
import { Sky } from './Sky.tsx';
import { useSky } from './sky.ts';

/** A whole page of sky, for the times the coach has the page to itself. */
export function OnSky({ children }: { children: ReactNode }) {
  const { part } = useSky();
  return (
    <ToneContext value={air}>
      <View style={{ flex: 1, backgroundColor: c.page, overflow: 'hidden' }}>
        <View pointerEvents="none" style={StyleSheet.absoluteFill}><Sky part={part} /></View>
        {children}
      </View>
    </ToneContext>
  );
}
