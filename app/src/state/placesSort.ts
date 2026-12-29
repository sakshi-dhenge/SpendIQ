import { namesToSort } from '../ai/outbound.ts';
import { coach } from '../services/coach.ts';

export type PlaceSorter = { namesToSort: typeof namesToSort; coach: typeof coach };
export function loadPlaceSorter(): PlaceSorter | Promise<PlaceSorter> {
  return { namesToSort, coach };
}
