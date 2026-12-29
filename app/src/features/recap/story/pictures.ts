import type { ImageSourcePropType } from 'react-native';

/** Every scene is drawn on this many units, wider and taller than the 390 by 844 that a phone shows. */
export const ART = { width: 440, height: 940, side: 25, end: 892 } as const;

export type Picture = { source: ImageSourcePropType; x: number; y: number; width: number; height: number };
const at = (source: ImageSourcePropType, x: number, y: number, width: number, height: number): Picture => ({ source, x, y, width, height });

/** The layers of the scenes, cut to what is on them, and where each belongs. */
export const PICTURES = {
  'bay-back': at(require('../../../../assets/recap/story/bay-back.webp'), 0, 0, 440, 940.1),
  'bay-boat': at(require('../../../../assets/recap/story/bay-boat.webp'), 141.8, 670.8, 298.2, 133),
  'bay-palm': at(require('../../../../assets/recap/story/bay-palm.webp'), 0, 274.8, 440, 665.4),
  'bay-surf': at(require('../../../../assets/recap/story/bay-surf.webp'), 0, 502.6, 249.3, 340.3),
  'blue-back': at(require('../../../../assets/recap/story/blue-back.webp'), 0, 0, 440, 940.1),
  'blue-mid': at(require('../../../../assets/recap/story/blue-mid.webp'), 0, 520.7, 440, 419.5),
  'blue-near': at(require('../../../../assets/recap/story/blue-near.webp'), 0, 545.1, 440, 395),
  'city-back': at(require('../../../../assets/recap/story/city-back.webp'), 0, 0, 440, 940.1),
  'city-mid': at(require('../../../../assets/recap/story/city-mid.webp'), 0, 520.7, 440, 419.5),
  'city-near': at(require('../../../../assets/recap/story/city-near.webp'), 0, 545.1, 440, 395),
  'city-star': at(require('../../../../assets/recap/story/city-star.webp'), 246.4, 149.6, 193.6, 318.3),
  'night-back': at(require('../../../../assets/recap/story/night-back.webp'), 0, 0, 440, 940.1),
  'night-beam': at(require('../../../../assets/recap/story/night-beam.webp'), 0, 652.7, 100.7, 71.4),
  'night-near': at(require('../../../../assets/recap/story/night-near.webp'), 0, 790.5, 440, 149.6),
  'night-scooter': at(require('../../../../assets/recap/story/night-scooter.webp'), 0, 619.4, 267.9, 267.4),
  'night-step': at(require('../../../../assets/recap/story/night-step.webp'), 264, 700.1, 110, 58.7),
  'night-tail': at(require('../../../../assets/recap/story/night-tail.webp'), 214.6, 698.1, 96.3, 156.9),
  'shop-back': at(require('../../../../assets/recap/story/shop-back.webp'), 0, 0, 440, 940.1),
  'shop-bag': at(require('../../../../assets/recap/story/shop-bag.webp'), 174.5, 617.5, 106.1, 126.6),
  'shop-glasses': at(require('../../../../assets/recap/story/shop-glasses.webp'), 108, 644.4, 237.6, 99.7),
  'shop-light': at(require('../../../../assets/recap/story/shop-light.webp'), 137.4, 772.4, 244.9, 69.9),
} as const;
export type PictureName = keyof typeof PICTURES;
