import { useCallback, useEffect, useState } from 'react';
import { AppState, Platform } from 'react-native';
import { guard } from '../../guard';
import type { GuardPermission, PermissionState } from '../../guard/types.ts';

/** The permissions the budget at the top of the screen needs. */
const FOR_BUDGET: GuardPermission[] = ['usage', 'live', 'overlay', 'notifications'];

/** What the phone allows now. On the web it is a preview: asking turns a line on and off, and nothing really changes. */
export function usePermissions() {
  const [state, setState] = useState<Partial<Record<GuardPermission, PermissionState>>>({});
  const simulated = guard.platform === 'web';
  const refresh = useCallback(async () => {
    if (!simulated) setState(await guard.permissions());
  }, [simulated]);
  useEffect(() => {
    void refresh();
    // The user grants these on system pages, so check again each time they come back.
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') void refresh(); });
    return () => sub.remove();
  }, [refresh]);
  const ask = async (id: GuardPermission) => {
    if (simulated) return setState((s) => ({ ...s, [id]: s[id] === 'granted' ? 'denied' : 'granted' }));
    const now = await guard.request(id);
    // Allowing it here is a clear yes, so it also undoes an earlier Stop.
    if (now === 'granted' && FOR_BUDGET.includes(id)) await guard.start('enable').catch(() => {});
    await refresh();
  };
  // Phones that can draw the amount themselves don't need our own bubble.
  const native = !simulated && state.live !== 'unavailable';
  return { state, ask, simulated, native, shown: state[native ? 'live' : 'overlay'] === 'granted', onePlus: Platform.OS === 'android' && Platform.constants.Brand.toLowerCase() === 'oneplus' };
}
