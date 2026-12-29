import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { AppState } from 'react-native';
import { guard } from '../guard';
import { pauseCopy } from '../i18n/pause.ts';
import { useStore } from '../state/store.ts';

/** The switch for a pause as a shop opens. On Android it needs leave to draw over other apps. An iPhone can't do it. */
export function usePause() {
  const { pause, setPause, profile } = useStore();
  const t = pauseCopy[profile.lang];
  const [allowed, setAllowed] = useState(true);
  const look = useCallback(() => {
    if (guard.platform === 'android') void guard.permissions().then((p) => setAllowed(p.overlay === 'granted'));
  }, []);
  useFocusEffect(useCallback(() => {
    look();
    // The phone's settings can change it while this page waits behind them.
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') look(); });
    return () => sub.remove();
  }, [look]));
  if (guard.platform === 'ios') return undefined;
  const on = pause && allowed;
  const toggle = async () => {
    if (on) return setPause(false);
    setPause(true);
    if (guard.platform === 'android') setAllowed((await guard.request('overlay')) === 'granted');
  };
  return { on, title: t.title, note: pause && !allowed ? t.blocked : t.note, toggle: () => void toggle().catch(look), show: t.show };
}
