import type { Page, Recap } from '../../../brain/recap/index.ts';

/** `dusk` is the `street` once its lamps are on. */
export type SceneName = 'city' | 'street' | 'dusk' | 'door' | 'tap' | 'shop' | 'bay' | 'roof';

const BEACH = /\b(goa|beach(es)?|seaside|gokarna|varkala|kovalam|pondicherry|puducherry|andamans?|lakshadweep|alibau?g|tarkarli|kashid|diu|maldives|bali|phuket)\b|गोवा|गोव्या|समुद्र|बीच/i;

export const isBeach = (goal: string) => BEACH.test(goal);

/** What stands behind a shop that brings nothing to the door: the first of these that no page beside it has. */
function aroundShop(r: Recap): SceneName {
  const has = (is: Page['is']) => r.pages.some((p) => p.is === is);
  return has('leak') || !has('veto') ? 'shop' : has('danger') ? 'city' : 'street';
}

/** The scene for a page. It never shows something untrue about this person, and never the one before it again. */
export function sceneOf(p: Page, r: Recap): SceneName {
  switch (p.is) {
    case 'feature': {
      const i = r.pages.indexOf(p);
      const prev = r.pages[i - 1], next = r.pages[i + 1];
      const avoid = [prev && sceneOf(prev, r), next && next.is !== 'feature' && sceneOf(next, r)];
      const first = p.fact.id === 'clock' ? 'dusk' : p.fact.id === 'gap' ? 'door' : 'street';
      return ([first, 'dusk', 'street', 'city'] as SceneName[]).find(s => !avoid.includes(s))!;
    }
    case 'headline': return 'city';
    case 'danger': return p.from < 17 ? 'street' : 'dusk';
    case 'loyal': return p.food ? 'door' : aroundShop(r);
    case 'leak': return 'tap';
    case 'veto': return 'shop';
    case 'goal': return isBeach(p.goal) ? 'bay' : 'city';
    case 'badge': return 'roof';
  }
}

/** Every scene is drawn on this many units, wider and taller than the 390 by 844 that a phone shows. */
export const ART = { width: 440, height: 940, side: 25, end: 892 } as const;
/** Down to here a scene is quiet sky, and words can lie on it. */
const SKY: Record<SceneName, number> = { city: 391, street: 392, dusk: 392, door: 322, tap: 324, shop: 333, bay: 368, roof: 334 };
const DROP = 40;

/** Where a scene lies on a screen: the size of its unit, its top, the foot of its sky, and how far it can move down for longer words. */
export function placed(scene: SceneName, width: number, height: number): { k: number; top: number; sky: number; drop: number } {
  const k = Math.max(width / (ART.width - 2 * ART.side), height / (ART.end - 12));
  const top = height - ART.end * k;
  return { k, top, sky: top + SKY[scene] * k, drop: Math.max(0, Math.min(DROP, -top)) };
}
