import { makeMutable } from 'react-native-reanimated';
import { dayPart, type DayPart } from '../brain/now.ts';
import { useNow } from '../state/store.ts';

/** Each part of the day: its picture, its clouds, and the two colours that a suggestion borrows from it. */
export const SKIES: Record<DayPart, { sky: number; clouds: number; top: string; tint: string; soft: string }> = {
  morning: { sky: require('../../assets/sky/morning.webp'), clouds: require('../../assets/sky/morning-clouds.webp'), top: '#bbd2ea', tint: '#fbdfc4', soft: '#fdf6f0' },
  day: { sky: require('../../assets/sky/day.webp'), clouds: require('../../assets/sky/day-clouds.webp'), top: '#92c1ee', tint: '#cbe2f7', soft: '#f2f7fc' },
  evening: { sky: require('../../assets/sky/evening.webp'), clouds: require('../../assets/sky/evening-clouds.webp'), top: '#9aadcf', tint: '#ffcfae', soft: '#fff5ee' },
  night: { sky: require('../../assets/sky/night.webp'), clouds: require('../../assets/sky/night-clouds.webp'), top: '#7688a6', tint: '#d0d9e7', soft: '#f3f5f9' },
};

/** How far the opening has come through the day, from dawn at 0 to now at 1. Home plays it, on the sky it shares with the other main pages. */
export const dayPassed = makeMutable(0);

export const useSky = () => {
  const part = dayPart(useNow());
  return { part, ...SKIES[part] };
};
