import { useColorScheme } from 'react-native';
import { useStore } from '../state/store.ts';
import type { Look } from './tokens.ts';

/** Light or dark: what they chose, or as the phone is. */
export const useLook = (): Look => {
  const phone = useColorScheme();
  return useStore((s) => s.profile.look) ?? (phone === 'dark' ? 'dark' : 'light');
};
