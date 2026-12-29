import { lettersIn } from '../../../core/langs.ts';
import { headFor, headWidth } from '../../../ui/alphabets.ts';
import type { LookColours } from '../look.ts';

/** The page is a poster drawn at this width, and everything on it grows and shrinks together. */
export const DRAWN = 390;
/** What stays free on each side of a line that fills the page. */
const MARGIN = 24;
export const HEAD = 'RozhaOne';
/** From the top of a line of Rozha One to the letters' feet, and the whole line, in parts of its size. */
const FEET = 0.998;
const LINE = 1.42;
const TIGHT = -0.03;

/** How far each letter of Rozha One moves the next, in thousandths of its size. With these a headline fits without being measured. */
const ADVANCE: Record<string, number> = {
  ' ': 215, '!': 312, "'": 181, '’': 198, '(': 319, ')': 319, '&': 856, ',': 290, '-': 251, '.': 255, '/': 264, ':': 264, '?': 451, '₹': 443, '%': 630,
  0: 572, 1: 377, 2: 528, 3: 526, 4: 531, 5: 515, 6: 551, 7: 472, 8: 530, 9: 551,
  A: 643, B: 596, C: 560, D: 615, E: 545, F: 530, G: 608, H: 657, I: 330, J: 500, K: 640, L: 520, M: 784, N: 598, O: 622, P: 563, Q: 684, R: 633, S: 558, T: 569, U: 605, V: 626, W: 919, X: 625, Y: 616, Z: 529,
  a: 545, b: 558, c: 503, d: 588, e: 515, f: 432, g: 553, h: 645, i: 320, j: 332, k: 618, l: 320, m: 960, n: 645, o: 564, p: 578, q: 578, r: 483, s: 475, t: 361, u: 615, v: 536, w: 830, x: 576, y: 562, z: 502,
};
const DEVANAGARI = /[\u0900-\u097f]/;
/** Signs that sit over or under a letter take no room of their own. */
const ABOVE = /[\u0900-\u0902\u093c\u0941-\u0948\u094d]/;
const SIDE = /[\u0903\u093e-\u0940\u0949-\u094c]/;
/** Written in anything but English letters. */
export const isDeva = (s: string) => !!lettersIn(s);
const advance = (ch: string) => (ABOVE.test(ch) ? 0 : SIDE.test(ch) ? 300 : DEVANAGARI.test(ch) ? 640 : (ADVANCE[ch] ?? 640));

/** The width of a line at size 1. */
const wide = (s: string) => headFor(s) ? headWidth(s) : [...s].reduce((n, ch) => n + advance(ch) / 1000 + (isDeva(s) ? 0 : TIGHT), 0);
/** The signs over the later alphabets stand as high as a Latin capital a quarter larger, so a line of them is that much smaller. */
const RISES = 0.8;
/** The largest size, up to `max`, at which a line fits the width. */
export const fit = (s: string, max: number, width = DRAWN - 2 * MARGIN) => Math.min(headFor(s) ? max * RISES : max, Math.floor((width / wide(s)) * 2) / 2);
/** How much height a line of this size takes when lines stand close. The signs over Devanagari need more. */
export const leading = (s: string, size: number) => size * (headFor(s) ? 1.2 : isDeva(s) ? 1.12 : 0.84);
/** What a line with tails, such as "payment" or "चालू", needs under it besides. */
export const tails = (s: string, size: number) => (headFor(s) ? size * 0.2 : /[\u0941-\u0943]/.test(s) ? size * 0.26 : /[gjpqy,]/.test(s) ? size * 0.1 : 0);

/** A line of a headline, given where its feet stand. It keeps its natural height, because a phone cuts letters at the edge of their line. */
export const headline = (s: string, size: number, feet: number) => ({
  fontFamily: headFor(s)?.s ?? HEAD, fontSize: size, lineHeight: size * LINE, letterSpacing: isDeva(s) ? 0 : size * TIGHT, top: feet - size * FEET,
});
/** The small words in English are in the face the app uses for Devanagari, which is what the magazine was drawn with. */
export const SMALL = { r: 'AnekDevanagari_500Medium', s: 'AnekDevanagari_600SemiBold' } as const;
/** The later alphabets aren't in that face, so they have their own of the same family. */
export const smallIn = (s: string, w: keyof typeof SMALL) => ({ fontFamily: headFor(s)?.[w === 's' ? 's' : 'm'] ?? SMALL[w] });
export const reading = { fontSize: 18, lineHeight: 25, letterSpacing: 0 };
/** Small words printed on a thing shrink with it, but only so far. */
export const printed = (size: number, k: number) => ({ fontSize: Math.max(17, size * k), lineHeight: Math.max(17, size * k) * 1.3, letterSpacing: 0 });
export const line = { fontSize: 17, lineHeight: 22, letterSpacing: 0 };

export type Ground = LookColours & { dark?: boolean };
const RED: Ground = { page: '#c72d15', ink: '#fff5e4', track: 'rgba(255,245,228,0.32)', dark: true };
const GREEN: Ground = { page: '#0f3d33', ink: '#ffdf9e', track: 'rgba(255,223,158,0.3)', dark: true };
const SKY: Ground = { page: '#a9c9e6', ink: '#4a1509', track: 'rgba(74,21,9,0.26)' };
const PINK: Ground = { page: '#efa7a0', ink: '#5c0f22', track: 'rgba(92,15,34,0.26)' };
const GOLD: Ground = { page: '#f2a21c', ink: '#33180a', track: 'rgba(51,24,10,0.26)' };
const WINE: Ground = { page: '#5a1026', ink: '#ffdf9e', track: 'rgba(255,223,158,0.3)', dark: true };
const BLUE: Ground = { page: '#1d3fae', ink: '#fff5e4', track: 'rgba(255,245,228,0.32)', dark: true };
export const ground = { headline: RED, danger: SKY, loyal: GREEN, leak: PINK, veto: WINE, goal: GOLD, badge: BLUE } as const;
/** What is printed on paper: on the bag, and in the middle of the badge. */
export const PRINT = '#a11f0a';
/** The lamp on the paper: brightest up and to the left, and gone before the edges. */
export const LAMP = '#ffffff';
