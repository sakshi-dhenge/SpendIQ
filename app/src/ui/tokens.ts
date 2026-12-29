import type { CategoryIcon } from '../core/types.ts';

export const c = {
  page: '#ffffff',
  /** Every group of things sits on one of these, over the sky. */
  panel: 'rgba(255,255,255,0.8)',
  /** A quiet button or field, on the sky and on a card. */
  soft: 'rgba(20,22,28,0.06)',
  /** Around the microphone while someone speaks. */
  halo: 'rgba(20,22,28,0.12)',
  ink: '#14161c',
  sub: '#5a5e68',
  /** Quiet words straight on the sky, which is darker than a card. */
  onSky: '#20242d',
  /** The one hairline. */
  edge: '#d6d9e0',
  /** Arrows and dotted lines, never words: they would be too light to read. */
  faint: '#8a8f99',
  track: '#e2e4e9',
  step: '#d3d6dd',
  saved: '#0a7548',
  savedSoft: '#e2f2ea',
  low: '#8f4d00',
  /** Amber for bars, which are lighter than words. */
  fast: '#a85d00',
  /** Green and amber for the ticks of a month, which stand on the sky and have to be read at night. */
  skySaved: '#075c38',
  skyFast: '#7a4000',
  /** The part of the savings the plan brings by itself, beside the green of what they skipped. */
  plan: '#9bcfb6',
  /** The page behind a sheet. */
  dim: 'rgba(18,24,44,0.3)',
  /** Under the few things that float: what was just done, and the thumb of a choice. */
  shade: 'rgba(18,24,44,0.16)',
  /** From a light day to a heavy one. All of them carry black words. */
  heat: ['#daf5e5', '#c8efd8', '#aee5c3', '#8fd9ac', '#68c78f'],
  /** The bar of a month whose budget is low or over: beside others, and as the one on show. */
  lowBar: ['#f8e2bd', '#e9b057'],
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
  /** The edge of the card, over an app that may be black too. */
  rim: 'rgba(255,255,255,0.1)',
  saved: '#5fd99c',
  savedInk: '#06170e',
  low: '#f0b45c',
  /** Over budget. Only over other apps, where one colour has to say it all. */
  over: '#ff6257',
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
/** What is around the black card and never inside it: the app behind it, dimmed, and the camera hole. */
export const outside = {
  /** Our banner over another app, as `LiveBudget.kt` draws it. `past` is the end of the bar beyond the budget. */
  banner: { bg: '#ffffff', ink: '#1b1f1d', sub: '#5b635f', ok: '#1f9d61', low: '#c77a00', over: '#e5484d', past: '#a3222a' },
  veil: 'rgba(8,10,9,0.5)', lens: '#0b0d0f', lensRim: '#12161a' } as const;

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
  rim: 'transparent',
  saved: c.saved,
  savedInk: '#ffffff',
  low: '#7a4000',
  over: '#a32a1f',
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
  other: { bg: '#e0e3e9', fg: '#454a55' },
};

/**
 * A bank's own colour, deep enough for white words, from one corner of its card to the other. A bank that isn't here gets
 * `other`. It says which account this is and nothing about money.
 */
export const bankColour: Record<string, readonly [string, string]> = {
  HDFC: ['#1c3b6e', '#2f619f'], ICICI: ['#8a2f12', '#b9501f'], Axis: ['#6f1239', '#a02b5c'], SBI: ['#1b5a86', '#2a7ba6'], 'SBI Card': ['#29506f', '#3a7890'],
  Kotak: ['#8c1b20', '#b8383b'], 'IDFC First': ['#8d1b3d', '#b23a55'], 'Bank of Baroda': ['#99380f', '#bf551c'], BOBCARD: ['#99380f', '#bf551c'], PNB: ['#7a1a37', '#a33e4f'],
  Canara: ['#135f8c', '#2280a6'], 'Union Bank': ['#7b1f45', '#8a4a86'], IndusInd: ['#6b2a26', '#96483b'], 'Yes Bank': ['#174a8f', '#2f6fb4'], Federal: ['#15477c', '#2c6d9c'],
  AU: ['#5b2c74', '#83509c'], RBL: ['#20396f', '#7a3e6b'], Amex: ['#1f5c74', '#35809a'], HSBC: ['#87201d', '#ab3f36'], OneCard: ['#3d4d5c', '#5d7181'], other: ['#1f5f57', '#37807a'],
};
/** The contact on a card, light to dark, and the soft shapes over its colour. */
export const cardMark = { gold: '#f1dfb4', goldDeep: '#c9a968', goldLine: 'rgba(90,66,20,0.35)', sheen: 'rgba(255,255,255,0.09)', words: 'rgba(255,255,255,0.88)', off: 'rgba(20,22,28,0.24)' } as const;

/** Parts of one whole: four colours that stay apart for colour-blind eyes too, and greys for what no budget covers. */
export const partColour: Record<string, string> = {
  food: '#f0935a', groceries: '#1fa9a3', shopping: '#8274e6', travel: '#e77aa8',
  bills: '#8494aa', people: '#a99f92', health: '#8a938f', fun: '#b3aa8a', cash: '#bcc4bf', local: '#c9cfcc', unsorted: '#dfe3e1',
};

/**
 * Every gap, margin and padding is one of 2, 4, 8, 12, 16, 24, 32 and 48 (`design.test.ts` fails otherwise). 4 holds two
 * parts of one thing together, 8 a label to its card, 12 keeps two things apart, 24 two groups.
 */
/** From the side of the screen to a card. */
export const EDGE = 12;
/** From the side of a card to what it holds. */
export const PAD = 16;
/** Where words start on every page, on a card or straight on the sky. */
export const TEXT = EDGE + PAD;

/** Round ends are for things to press. A soft corner holds things. */
export const radius = { full: 999, card: 24, sheet: 32, inner: 16, mark: 8, night: 34 } as const;
/** An outline: chosen, typed in, or still to come. */
export const RING = 1.5;
/** A finger needs 44, so a small button reaches 4 further than it is drawn. */
export const tall = { button: 52, small: 40, row: 56, picture: 40 } as const;

export const font = { r: 'Figtree_400Regular', m: 'Figtree_500Medium', s: 'Figtree_600SemiBold' } as const;
export const deva = { r: 'AnekDevanagari_400Regular', m: 'AnekDevanagari_500Medium', s: 'AnekDevanagari_600SemiBold' } as const;
