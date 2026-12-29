import { create } from 'zustand';
import type { Visit } from '../core/types.ts';

/** When they opened the apps they chose. The phone's own service keeps the list, and `guard/visits.ts` reads it. */
export const useVisits = create<{ seen: Visit[] }>()(() => ({ seen: [] }));
