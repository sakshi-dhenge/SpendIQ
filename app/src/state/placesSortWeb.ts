import { retryChunk } from '../core/retry.ts';
import type { PlaceSorter } from './placesSort.ts';

let cached: PlaceSorter | undefined;
/** Defers loading `ai/outbound` and `services/coach` on web until after first paint. */
export function loadPlaceSorter(): PlaceSorter | Promise<PlaceSorter> {
  if (cached) return cached;
  return new Promise<PlaceSorter>((resolve, reject) => {
    setTimeout(() => {
      void retryChunk(() => import('../screens/later.ts')).then(({ namesToSort, coach }) => {
        cached = { namesToSort, coach };
        resolve(cached);
      }, reject);
    }, 2500);
  });
}
