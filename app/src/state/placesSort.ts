import { namesToSort } from '../ai/outbound.ts';
import { coach } from '../services/coach.ts';

export async function loadPlaceSorter() {
  return { namesToSort, coach };
}
