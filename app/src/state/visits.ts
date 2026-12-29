import { create } from 'zustand';
import type { Visit } from '../core/types.ts';

type Visits = {
  /** When they opened the apps they chose. */
  seen: Visit[];
  /** When a banner was shown over one of them. */
  nudges: Visit[];
  /** Banners of the pretend shop, which belong to the sample month and are forgotten with the page. */
  pretend: Visit[];
};
/** The phone's own service keeps the lists, and `guard/visits.ts` reads them. */
export const useVisits = create<Visits>()(() => ({ seen: [], nudges: [], pretend: [] }));
