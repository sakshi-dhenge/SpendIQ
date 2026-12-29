import type { Guard } from './types.ts';

/** SpendGuard is native-only; on web this avoids bundling the sync pipeline at startup. */
export const canShow = (_p: Awaited<ReturnType<Guard['permissions']>>) => false;
export function startGuardSync() {}
