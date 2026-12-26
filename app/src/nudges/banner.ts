import { create } from 'zustand';
import type { Nudge } from './plan.ts';

export const PREVIEW_SECONDS = 5;

/** A nudge shown inside the app: always on web, and on a phone that refuses notifications. */
export const useBanner = create<{ nudge?: Nudge }>(() => ({}));

let timer: ReturnType<typeof setTimeout> | undefined;
export function showBannerSoon(nudge: Nudge) {
  clearTimeout(timer);
  timer = setTimeout(() => useBanner.setState({ nudge }), PREVIEW_SECONDS * 1000);
}
