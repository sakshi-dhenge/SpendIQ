import type { CategoryIcon } from '../core/types.ts';

const light = {
  page: '#ffffff',
  /** The painted sky at its top, middle and bottom. The top one also comes in behind the clock. */
  sky: ['#98aecf', '#efd0d0', '#ffffff'],
  /** Behind the words of a chat. */
  chat: '#faf7f4',
  /** Every group of things sits on one of these, over the backdrop. */
  panel: 'rgba(255,255,255,0.8)',
  /** The same card in a chat, where the ground is one calm colour: solid, with a thin rim and a soft shade under it. */
  card: '#ffffff',
  rim: 'rgba(28,38,68,0.14)',
  cast: 'rgba(36,48,84,0.07)',
  /** Between the rows of such a card. */
  line: '#e9ebf0',
  /** The one accent of a chat, the blue of the sky: their own words, and the days on which something leaves. */
  mine: '#d5e2f8',
  /** The reason under an answer, a step quieter than the answer and than the amounts in it. */
  told: '#3a3f4b',
  /** A quiet button or field, on the backdrop and on a card. */
  soft: 'rgba(20,22,28,0.06)',
  /** Around the microphone while someone speaks. */
  halo: 'rgba(20,22,28,0.12)',
  ink: '#14161c',
  sub: '#5a5e68',
  /** Quiet words straight on the backdrop, which is darker than a card. */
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
  /** More has gone than there was: a budget that is over, or a month that is short. The same red as the alert's. */
  over: '#c0281f',
  /** The part of the savings the plan brings by itself, beside the green of what they skipped. */
  plan: '#9bcfb6',
  /** The page behind a sheet. */
  dim: 'rgba(18,24,44,0.3)',
  /** Under the few things that float: what was just done, and the thumb of a choice. */
  shade: 'rgba(18,24,44,0.16)',
  /** From a light day to a heavy one. All of them carry black words. */
  heat: ['#daf5e5', '#c8efd8', '#aee5c3', '#8fd9ac', '#68c78f'],
  /** The bar of a month whose budget is low: beside others, and as the one on show. Then of one that is over. */
  lowBar: ['#f8e2bd', '#e9b057'],
  overBar: ['#f9d3cf', '#e0675d'],
};
type Colours = typeof light;

/** Chosen for a dark page, not turned round from the light one. Each word on it reads at 4.5 or more (`look.test.ts`). */
const dark: Colours = {
  page: '#111216',
  sky: ['#1b254b', '#35253f', '#111216'],
  chat: '#15151b',
  panel: 'rgba(28,29,35,0.84)',
  card: '#1f2027',
  rim: 'rgba(244,241,236,0.16)',
  cast: 'rgba(0,0,0,0.28)',
  line: '#2f3038',
  mine: '#29334f',
  told: '#cbc8c6',
  soft: 'rgba(244,241,236,0.09)',
  halo: 'rgba(244,241,236,0.16)',
  ink: '#f4f1ec',
  sub: '#aba9ad',
  onSky: '#ece8e4',
  edge: '#2d2e35',
  faint: '#7d7b83',
  track: '#2e2f36',
  step: '#4a4b54',
  saved: '#6fd6a3',
  savedSoft: '#17322a',
  low: '#f2b35c',
  fast: '#f2a33c',
  over: '#ff7b70',
  plan: '#2f6b52',
  dim: 'rgba(0,0,0,0.55)',
  shade: 'rgba(0,0,0,0.5)',
  heat: ['#17302a', '#1c4035', '#225041', '#28624f', '#2f755d'],
  lowBar: ['#4a3617', '#e9a544'],
  overBar: ['#4a2420', '#e8695f'],
};

export type Look = 'light' | 'dark';
/** The colours of the page as it is now. `wear` changes them, and the whole app is drawn again after it (`app/_layout.tsx`). Read them while drawing, never at the top of a file. */
export const c: Colours = { ...light };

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
  /** The bank's message, as the phone's Messages app shows it. */
  text: { light: { paper: '#ffffff', ink: '#1b1c20', sub: '#5f636b', blue: '#2f6fe4' }, dark: { paper: '#2a2b31', ink: '#f3f3f5', sub: '#b4b6be', blue: '#3d7bea' } },
  veil: 'rgba(8,10,9,0.5)', lens: '#0b0d0f', lensRim: '#12161a' } as const;

export type Tone = Record<keyof typeof night, string>;
/** The same coach inside the app, where it speaks from the backdrop. Solid where bars touch each other, or their seams would show. */
const airLight: Tone = {
  bg: 'transparent',
  ink: c.ink,
  sub: '#242933',
  line: '#c6ccd6',
  /** Seen on the backdrop and also on the white it ends in. */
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
const airDark: Tone = {
  bg: 'transparent',
  ink: dark.ink,
  sub: '#d5d1ce',
  line: '#3a3b43',
  button: 'rgba(244,241,236,0.12)',
  row: 'rgba(40,41,48,0.8)',
  ring: '#4a4b54',
  rim: 'transparent',
  saved: dark.saved,
  savedInk: '#0c1f17',
  low: dark.low,
  over: '#ff8a6b',
  idle: 'rgba(244,241,236,0.24)',
  spent: 'rgba(244,241,236,0.86)',
  left: 'rgba(244,241,236,0.24)',
  onInk: '#111216',
  quiet: '#7d7b83',
  track: 'rgba(244,241,236,0.1)',
  savedBefore: '#2f6b52',
  lowGone: '#4a3617',
};
export const air: Tone = { ...airLight };

/** A category's tile: a light tint of its `partColour`, with the icon in a dark one. */
type Tiles = Record<CategoryIcon, { bg: string; fg: string }>;
const tilesLight: Tiles = {
  food: { bg: '#fdebe0', fg: '#a9501a' },
  shopping: { bg: '#ebe8fc', fg: '#5443c2' },
  groceries: { bg: '#dcf3f1', fg: '#0d706b' },
  travel: { bg: '#fce7f0', fg: '#a8336a' },
  bills: { bg: '#e8ecf4', fg: '#3b4f7a' },
  other: { bg: '#e0e3e9', fg: '#454a55' },
};
const tilesDark: Tiles = {
  food: { bg: '#36241a', fg: '#f6a876' },
  shopping: { bg: '#29263f', fg: '#b8afff' },
  groceries: { bg: '#163231', fg: '#6fd5cf' },
  travel: { bg: '#38212d', fg: '#f6a3c3' },
  bills: { bg: '#252b38', fg: '#adc0e6' },
  other: { bg: '#2b2c33', fg: '#c2c1c6' },
};
export const categoryColour: Tiles = { ...tilesLight };

export function wear(look: Look) {
  const on = look === 'dark';
  Object.assign(c, on ? dark : light);
  Object.assign(air, on ? airDark : airLight);
  Object.assign(categoryColour, on ? tilesDark : tilesLight);
}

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
export const cardMark = { gold: '#f1dfb4', goldDeep: '#c9a968', goldLine: 'rgba(90,66,20,0.35)', sheen: 'rgba(255,255,255,0.09)', name: '#ffffff', words: 'rgba(255,255,255,0.88)', off: 'rgba(20,22,28,0.24)' } as const;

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
/** Where words start on every page, on a card or straight on the backdrop. */
export const TEXT = EDGE + PAD;

/** Round ends are for things to press. A soft corner holds things. */
/** The app's icon, the same in both looks. */
export const logo = { tile: '#000000', track: '#3a403d', budget: '#5fd99c', line: '#ffffff' } as const;
/** A code for a camera is black on white in both looks. */
export const printed = { paper: '#ffffff', line: '#000000' } as const;
export const radius = { full: 999, card: 24, sheet: 32, inner: 16, mark: 8, night: 34 } as const;
/** An outline: chosen, typed in, or still to come. */
export const RING = 1.5;
/** A finger needs 44, so a small button reaches 4 further than it is drawn. */
export const tall = { button: 52, small: 40, row: 56, picture: 40 } as const;

export const font = { r: 'Figtree_400Regular', m: 'Figtree_500Medium', s: 'Figtree_600SemiBold' } as const;
export const deva = { r: 'AnekDevanagari_400Regular', m: 'AnekDevanagari_500Medium', s: 'AnekDevanagari_600SemiBold' } as const;
