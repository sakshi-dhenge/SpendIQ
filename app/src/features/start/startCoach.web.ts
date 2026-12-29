import { retryChunk } from '../../core/retry.ts';

const BOOT = Date.now();
let live: boolean | undefined;
let loading: Promise<boolean> | undefined;

export const loadStartCoach = () => retryChunk(() => import('../../screens/later.ts')).then((m) => {
  live = m.coach.mode === 'live';
  return m.coach;
});

/** On web, resolves whether a live coach server is configured once the deferred chunk loads. */
export const hasLiveCoach = () => live === true;

export function warmStartCoach(onReady: (ok: boolean) => void) {
  if (live !== undefined) { onReady(live); return; }
  const start = () => {
    loading ??= loadStartCoach().then((c) => c.mode === 'live').catch(() => false);
    void loading.then(onReady);
  };
  const wait = Math.max(0, 1400 - (Date.now() - BOOT));
  if (wait) setTimeout(start, wait);
  else start();
}
