import type { Page } from '../../../brain/recap/index.ts';

/** `blue` is the city at another hour, and `home` is the house of `night` with nobody at the door. */
export type SceneName = 'city' | 'blue' | 'night' | 'home' | 'shop' | 'bay';

const BEACH = /\b(goa|beach(es)?|seaside|gokarna|varkala|kovalam|pondicherry|puducherry|andamans?|lakshadweep|alibau?g|tarkarli|kashid|diu|maldives|bali|phuket)\b|गोवा|गोव्या|समुद्र|बीच/i;

export const isBeach = (goal: string) => BEACH.test(goal);

/** Most of the orders came in the dark. */
export const isLate = (p: Page) => p.is === 'habit' && p.of === 'orders' && p.late !== undefined && p.late * 2 >= p.count;

/** The scene for a page. One that would show something untrue about this person gives way to the city. */
export function sceneOf(p: Page): SceneName {
  switch (p.is) {
    case 'cover': return 'city';
    case 'story': return 'blue';
    case 'habit': return isLate(p) ? 'night' : 'city';
    case 'unbought': return 'shop';
    case 'decide': return 'home';
    case 'ahead': return p.end.how !== 'left' && isBeach(p.end.goal) ? 'bay' : 'city';
  }
}
