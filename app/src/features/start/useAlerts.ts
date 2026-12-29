import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { AppState } from 'react-native';
import { guard } from '../../guard';
import { canShow } from '../../guard/syncSlot';

/** Whether the budget appears over other apps now, and its switch. Undefined where the phone has no such switch, or before it has said. */
export function useAlerts() {
  const [on, setOn] = useState<boolean>();
  const look = useCallback(async () => {
    if (guard.platform !== 'android') return;
    const [allowed, wanted] = await Promise.all([guard.permissions().then(canShow), guard.isOn()]);
    setOn(allowed && wanted);
  }, []);
  useFocusEffect(useCallback(() => {
    void look();
    // The notification can pause it, and the phone's settings can forbid it, while this page waits behind them.
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') void look(); });
    return () => sub.remove();
  }, [look]));
  const toggle = async () => {
    if (on) await guard.stop();
    else if (canShow(await guard.permissions())) await guard.start('enable');
    else return router.push('/setup?step=6');
    await look();
  };
  return { on, toggle: () => void toggle().catch(look) };
}
