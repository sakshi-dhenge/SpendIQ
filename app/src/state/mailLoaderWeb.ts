import { retryChunk } from '../core/retry.ts';

/** On web, keep the email reader inside `later.ts` so Metro does not hoist `bankMessages` into `__common`. */
export const loadMailRuntime = () => retryChunk(() => import('../screens/later.ts')).then((m) => m.mailRuntime);
