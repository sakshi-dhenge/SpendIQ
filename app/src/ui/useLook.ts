import { useColorScheme } from 'react-native';
import { useStore } from '../state/store.ts';
import type { Look } from './tokens.ts';

/** Light, unless they chose dark or "as the phone". */
export const useLook = (): Look => {
  const phone = useColorScheme();
  const chosen = useStore((s) => s.profile.look) ?? 'light';
  return chosen === 'auto' ? (phone === 'dark' ? 'dark' : 'light') : chosen;
};
