import { showBannerSoon } from './banner.ts';
import type { Nudge } from './plan.ts';

/** The web demo never schedules anything. It shows a nudge inside the page instead. */
export function startNudges() {}
export function useNudgeTaps(_mounted: boolean) {}
export const nudgesAllowed = async () => true;
export const allowNudges = async () => true;
export const previewNudge = async (n: Nudge) => showBannerSoon(n);
