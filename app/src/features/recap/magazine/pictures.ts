/** `x`, `y` and `width` are its place on a page 390 wide, and `tall` its height for a width of 1. Its soft shadow is part of it. */
export type Picture = { source: number; x: number; y: number; width: number; tall: number };

export const PICTURES = {
  bag: { source: require('../../../../assets/recap/magazine/bag.webp'), x: -36, y: 78, width: 500, tall: 1.3 },
  cone: { source: require('../../../../assets/recap/magazine/cone.webp'), x: -26, y: 52, width: 524, tall: 1.1 },
  bowl: { source: require('../../../../assets/recap/magazine/bowl.webp'), x: -118, y: 62, width: 740, tall: 1 },
  tap: { source: require('../../../../assets/recap/magazine/tap.webp'), x: -12, y: 126, width: 430, tall: 1 },
  trophy: { source: require('../../../../assets/recap/magazine/trophy.webp'), x: 0, y: 128, width: 446, tall: 1.15 },
  coconut: { source: require('../../../../assets/recap/magazine/coco.webp'), x: -50, y: 58, width: 573, tall: 1.25 },
  rosette: { source: require('../../../../assets/recap/magazine/rosette.webp'), x: -3, y: 55, width: 440, tall: 1.25 },
} satisfies Record<string, Picture>;

/** It hangs from the tap and falls as far as the amount below. */
export const DROP = { source: require('../../../../assets/recap/magazine/drop.webp'), x: 281, y: 397, width: 103, tall: 1.4, falls: 150 };
