import type { ImageSourcePropType } from 'react-native';

export type Picture = { source: ImageSourcePropType; x: number; y: number; width: number; height: number };
const at = (source: ImageSourcePropType, x: number, y: number, width: number, height: number): Picture => ({ source, x, y, width, height });

/** The layers of the scenes, cut to what is on them, and where each belongs. */
export const PICTURES = {
  'badge-after8': at(require('../../../../assets/recap/story/badge-after8.webp'), 162.8, 505.5, 114.4, 111.5),
  'badge-midnight': at(require('../../../../assets/recap/story/badge-midnight.webp'), 167.2, 501.1, 99.7, 107.6),
  'badge-minimalist': at(require('../../../../assets/recap/story/badge-minimalist.webp'), 171.1, 511.4, 96.8, 103.6),
  'badge-sayer': at(require('../../../../assets/recap/story/badge-sayer.webp'), 191.2, 511.4, 81.6, 109.5),
  'badge-slayer': at(require('../../../../assets/recap/story/badge-slayer.webp'), 168.7, 504, 105.1, 115.4),
  'badge-tracker': at(require('../../../../assets/recap/story/badge-tracker.webp'), 183.3, 513.3, 97.3, 95.3),
  'bay-back': at(require('../../../../assets/recap/story/bay-back.webp'), 0, 0, 440, 940.1),
  'bay-palm': at(require('../../../../assets/recap/story/bay-palm.webp'), 0, 274.8, 440, 665.4),
  'bay-surf': at(require('../../../../assets/recap/story/bay-surf.webp'), 0, 502.6, 249.3, 340.3),
  'city-back': at(require('../../../../assets/recap/story/city-back.webp'), 0, 0, 440, 940.1),
  'city-mid': at(require('../../../../assets/recap/story/city-mid.webp'), 0, 520.7, 440, 419.5),
  'city-near': at(require('../../../../assets/recap/story/city-near.webp'), 0, 545.1, 440, 395),
  'city-star': at(require('../../../../assets/recap/story/city-star.webp'), 246.4, 149.6, 193.6, 318.3),
  'dusk-back': at(require('../../../../assets/recap/story/dusk-back.webp'), 0, 0, 440, 940.1),
  'dusk-near': at(require('../../../../assets/recap/story/dusk-near.webp'), 0, 608.2, 440, 332),
  'goal-boat': at(require('../../../../assets/recap/story/goal-boat.webp'), 100.8, 132, 194.5, 169.6),
  'goal-train': at(require('../../../../assets/recap/story/goal-train.webp'), 95.1, 195.2, 218.6, 106.5),
  'night-back': at(require('../../../../assets/recap/story/night-back.webp'), 0, 0, 440, 940.1),
  'night-beam': at(require('../../../../assets/recap/story/night-beam.webp'), 0, 652.7, 100.7, 71.4),
  'night-near': at(require('../../../../assets/recap/story/night-near.webp'), 0, 790.5, 440, 149.6),
  'night-scooter': at(require('../../../../assets/recap/story/night-scooter.webp'), 0, 619.4, 267.9, 267.4),
  'night-step': at(require('../../../../assets/recap/story/night-step.webp'), 264, 700.1, 110, 58.7),
  'night-tail': at(require('../../../../assets/recap/story/night-tail.webp'), 214.6, 698.1, 96.3, 156.9),
  'roof-back': at(require('../../../../assets/recap/story/roof-back.webp'), 0, 0, 440, 940.1),
  'roof-medal': at(require('../../../../assets/recap/story/roof-medal.webp'), 115.9, 337.3, 217.1, 342.7),
  'shop-back': at(require('../../../../assets/recap/story/shop-back.webp'), 0, 0, 440, 940.1),
  'shop-bag': at(require('../../../../assets/recap/story/shop-bag.webp'), 174.5, 617.5, 106.1, 126.6),
  'shop-cup': at(require('../../../../assets/recap/story/shop-cup.webp'), 110, 540.7, 210.2, 203.4),
  'shop-worn': at(require('../../../../assets/recap/story/shop-worn.webp'), 110, 540.7, 210.2, 203.4),
  'street-back': at(require('../../../../assets/recap/story/street-back.webp'), 0, 0, 440, 940.1),
  'street-near': at(require('../../../../assets/recap/story/street-near.webp'), 0, 608.2, 440, 332),
  'tap-back': at(require('../../../../assets/recap/story/tap-back.webp'), 0, 0, 440, 940.1),
  'tap-bucket': at(require('../../../../assets/recap/story/tap-bucket.webp'), 76.8, 673.2, 347.6, 187.2),
  'tap-coin': at(require('../../../../assets/recap/story/tap-coin.webp'), 198, 524.6, 29.8, 51.8),
  'tap-tap': at(require('../../../../assets/recap/story/tap-tap.webp'), 187.2, 374, 252.8, 176),
} as const;
export type PictureName = keyof typeof PICTURES;
