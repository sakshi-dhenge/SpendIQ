import { retryChunk } from '../core/retry.ts';

let ready = false;
/** Defers loading `ai/outbound` and `services/coach` on web until after first paint. */
export async function loadPlaceSorter() {
  if (!ready) {
    await new Promise((r) => setTimeout(r, 2500));
    ready = true;
  }
  const { namesToSort, coach } = await retryChunk(() => import('../screens/later.ts'));
  return { namesToSort, coach };
}
