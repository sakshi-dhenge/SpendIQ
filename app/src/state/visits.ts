import { create } from 'zustand';
import type { App } from '../core/apps.ts';
import type { Visit } from '../core/types.ts';

type Visits = {
  /** When they opened the apps they left on. */
  seen: Visit[];
  /** When a banner was shown over one of them. */
  nudges: Visit[];
  /** Banners of the pretend shop, which belong to the sample month and are forgotten with the page. */
  pretend: Visit[];
  /** The shops' apps on this phone, read again each time and never saved. Not set where the phone can't say. */
  apps?: App[];
};
/** The phone's own service keeps the first two, and `guard/visits.ts` reads them. `guard/apps.ts` reads the last. */
export const useVisits = create<Visits>()(() => ({ seen: [], nudges: [], pretend: [] }));
