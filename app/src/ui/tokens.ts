import type { CategoryIcon } from '../core/types.ts';

export const c = {
  page: '#ffffff',
  /** A quiet surface on the white page, for the few things that need one. */
  card: '#f5f6f8',
  /** Every group of things sits on one of these, over the sky. */
  panel: 'rgba(255,255,255,0.8)',
  /** A quiet button or field, on the sky and on a card. */
  soft: 'rgba(20,22,28,0.06)',
  ink: '#14161c',
  sub: '#5a5e68',
  /** Quiet words straight on the sky, which is darker than a card. */
  onSky: '#20242d',
  line: '#e6e8ec',
  /** Hairlines and outlines, which are too thin for `line`. */
  edge: '#d6d9e0',
  /** Chevrons, and days that haven't come. */
  faint: '#8a8f99',
  track: '#e2e4e9',
  step: '#d3d6dd',
  saved: '#0a7548',
  savedSoft: '#e2f2ea',
  low: '#8f4d00',
  /** From a light day to a heavy one. All of them carry black words. */
  heat: ['#daf5e5', '#c8efd8', '#aee5c3', '#8fd9ac', '#68c78f'],
} as const;

/** The pill and its card. Pure black, so it merges with the camera cutout. */
export const night = {
  bg: '#000000',
  ink: '#f3f5f4',
  sub: '#a6aeaa',
  line: '#2a2f2c',
  button: '#242927',
  /** Something in a list that can be picked. */
  row: '#242927',
  ring: '#333936',
  saved: '#5fd99c',
  savedInk: '#06170e',
  low: '#f0b45c',
  idle: '#454c48',
  /** A budget in ticks: on black the money that is left is lit, like a charge. */
  spent: '#454c48',
  left: '#f3f5f4',
  /** On `ink`. */
  onInk: '#111413',
  /** Money or hours that are only there for comparison. */
  quiet: '#6d7571',
  /** Where a bar is still to come. */
  track: '#171a19',
  savedBefore: '#2f7d58',
  lowGone: '#3d2f1a',
} as const;

export type Tone = Record<keyof typeof night, string>;
/** The same coach inside the app, where it speaks from the sky. Solid where bars touch each other, or their seams would show. */
export const air: Tone = {
  bg: 'transparent',
  ink: c.ink,
  sub: '#242933',
  line: '#c6ccd6',
  /** Seen on the sky and also on the white it ends in. */
  button: 'rgba(20,22,28,0.06)',
  row: 'rgba(255,255,255,0.78)',
  ring: '#cfd3db',
  saved: c.saved,
  savedInk: '#ffffff',
  low: '#7a4000',
  idle: 'rgba(20,22,28,0.2)',
  /** As on Home, where dark ticks are money that has gone. */
  spent: 'rgba(20,22,28,0.8)',
  left: 'rgba(20,22,28,0.22)',
  onInk: '#ffffff',
  quiet: '#a3a8b2',
  track: 'rgba(20,22,28,0.07)',
  savedBefore: '#6fb193',
  lowGone: '#e3cdb4',
};

/** A category's tile: a light tint of its `partColour`, with the icon in a dark one. */
export const categoryColour: Record<CategoryIcon, { bg: string; fg: string }> = {
  food: { bg: '#fdebe0', fg: '#a9501a' },
  shopping: { bg: '#ebe8fc', fg: '#5443c2' },
  groceries: { bg: '#dcf3f1', fg: '#0d706b' },
  travel: { bg: '#fce7f0', fg: '#a8336a' },
  bills: { bg: '#e8ecf4', fg: '#3b4f7a' },
  other: { bg: '#e9ebef', fg: '#454a55' },
};

/** Parts of one whole: four colours that stay apart for colour-blind eyes too, and greys for what no budget covers. */
export const partColour: Record<string, string> = {
  food: '#f0935a', groceries: '#1fa9a3', shopping: '#8274e6', travel: '#e77aa8',
  bills: '#8494aa', people: '#a99f92', health: '#8a938f', fun: '#b3aa8a', cash: '#bcc4bf', local: '#c9cfcc', unsorted: '#dfe3e1',
};

export const radius = { card: 26, button: 16, icon: 12, night: 34 } as const;
export const font = { r: 'Figtree_400Regular', m: 'Figtree_500Medium', s: 'Figtree_600SemiBold' } as const;
export const deva = { r: 'AnekDevanagari_400Regular', m: 'AnekDevanagari_500Medium', s: 'AnekDevanagari_600SemiBold' } as const;
