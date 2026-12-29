/** `x`, `y` and `width` are its place on a page 390 wide, and `tall` its height for a width of 1. Its soft shadow is part of it. */
export type Picture = { source: number; x: number; y: number; width: number; tall: number };

export const PICTURES = {
  headphones: { source: require('../../../../assets/recap/magazine/phones.webp'), x: -58, y: 20, width: 556, tall: 1.2 },
  bowl: { source: require('../../../../assets/recap/magazine/bowl.webp'), x: -118, y: 62, width: 740, tall: 1 },
  sunglasses: { source: require('../../../../assets/recap/magazine/shades.webp'), x: -42, y: 296, width: 560, tall: 1 },
  coconut: { source: require('../../../../assets/recap/magazine/coco.webp'), x: -50, y: 58, width: 573, tall: 1.25 },
} satisfies Record<string, Picture>;
