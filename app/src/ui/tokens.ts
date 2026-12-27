import type { CategoryIcon } from '../core/types.ts';

export const c = {
  page: '#f3f4f3',
  card: '#ffffff',
  ink: '#111413',
  sub: '#5b635f',
  line: '#e5e8e6',
  track: '#e6e9e7',
  step: '#d5dad7',
  saved: '#0a7548',
  savedSoft: '#e2f2ea',
  low: '#8f4d00',
  /** Nothing spent, then five shades of one colour. All of them carry black words. */
  heat: ['#f4f5f4', '#e9f8ef', '#d0f2dd', '#b2e8c7', '#8fd9ac', '#68c78f'],
} as const;

/** The pill and its card. Pure black, so it merges with the camera cutout. */
export const night = {
  bg: '#000000',
  ink: '#f3f5f4',
  sub: '#a6aeaa',
  line: '#2a2f2c',
  button: '#242927',
  ring: '#333936',
  saved: '#5fd99c',
  savedInk: '#06170e',
  low: '#f0b45c',
  idle: '#454c48',
} as const;

export const categoryColour: Record<CategoryIcon, { bg: string; fg: string }> = {
  food: { bg: '#fbeadc', fg: '#8f4511' },
  shopping: { bg: '#eae8fb', fg: '#4a40b0' },
  groceries: { bg: '#dff0f5', fg: '#0d5f7a' },
  travel: { bg: '#f9e5ed', fg: '#952c5e' },
  bills: { bg: '#e8ecf4', fg: '#3b4f7a' },
  other: { bg: '#eceeed', fg: '#3c4441' },
};

/** Parts of one whole: four colours that stay apart for colour-blind eyes too, and greys for what no budget covers. */
export const partColour: Record<string, string> = {
  food: '#f0935a', groceries: '#1fa9a3', shopping: '#8274e6', travel: '#e77aa8',
  bills: '#8494aa', people: '#a99f92', health: '#8a938f', fun: '#b3aa8a', cash: '#bcc4bf', local: '#c9cfcc', unsorted: '#dfe3e1',
};

export const radius = { card: 18, button: 14, icon: 10, night: 34 } as const;
export const font = { r: 'Inter_400Regular', m: 'Inter_500Medium', s: 'Inter_600SemiBold' } as const;
export const deva = { r: 'NotoSansDevanagari_400Regular', m: 'NotoSansDevanagari_500Medium', s: 'NotoSansDevanagari_600SemiBold' } as const;
