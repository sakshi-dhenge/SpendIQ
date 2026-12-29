import type { Guard } from './types.ts';

/** SpendGuard is native-only; on web this avoids bundling the sync pipeline and AI modules at startup. */
export const canShow = (_p: Awaited<ReturnType<Guard['permissions']>>) => false;
export const guardSaved = async () => {};
export function startGuardSync() {}
