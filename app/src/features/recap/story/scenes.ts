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

/** Every scene is drawn on this many units, wider and taller than the 390 by 844 that a phone shows. */
export const ART = { width: 440, height: 940, side: 25, end: 892 } as const;
/** Down to here a scene is quiet sky, and words can lie on it. */
const SKY: Record<SceneName, number> = { city: 391, blue: 430, night: 322, home: 322, shop: 333, bay: 368 };
const DROP = 40;

/** Where a scene lies on a screen: the size of its unit, its top, the foot of its sky, and how far it can move down for longer words. */
export function placed(scene: SceneName, width: number, height: number): { k: number; top: number; sky: number; drop: number } {
  const k = Math.max(width / (ART.width - 2 * ART.side), height / (ART.end - 12));
  const top = height - ART.end * k;
  return { k, top, sky: top + SKY[scene] * k, drop: Math.max(0, Math.min(DROP, -top)) };
}
