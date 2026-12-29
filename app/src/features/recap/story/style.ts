import type { TextStyle } from 'react-native';
import type { LookColours } from '../look.ts';
import type { SceneName } from './scenes.ts';

export const HEADLINE = 'AnekDevanagari_700Bold';
/** From the side of the screen to the words. */
export const SIDE = 24;

const bars = (page: string): LookColours => ({ page, ink: '#fff0d2', track: 'rgba(255,240,210,0.32)', dark: true });
/** The ground of a scene is its own darkest colour. The words on a pale button are written in it too. */
export const GROUND: Record<SceneName, LookColours> = {
  city: bars('#172c44'), street: bars('#113544'), dusk: bars('#0d1836'), door: bars('#0c1530'), tap: bars('#0e2f3e'), shop: bars('#122a3c'), bay: bars('#12374e'), roof: bars('#0c1530'),
};
export const EDGE_OF_BUTTON = '#e9b98f';
/** The name of a page, over its headline, and the full part of the goal's bar. */
export const GOLD = '#f7c37a';

export const READING: TextStyle = { fontSize: 19, lineHeight: 26, letterSpacing: 0 };
export const NAME: TextStyle = { fontSize: 18, lineHeight: 24, letterSpacing: 0 };
export const COUNTED: TextStyle = { fontSize: 24, lineHeight: 32, letterSpacing: -0.3 };
/** The width of a line to read, and the space between the parts of a page's words. */
export const MEASURE = 292;
export const GAP = 12;

const DEVANAGARI = /[\u0900-\u097F]/;
const SIZES = [88, 76, 64, 52, 46, 40, 35, 30, 26];
/** A headline gets no smaller than this to leave a picture alone, only to fit the width. */
const LEAST = 35;
/** Letters of this font are about half as wide as they are tall. */
const WIDE = 0.51;
const longest = (lines: string[]) => Math.max(...lines.map((x) => x.length));

/** About how tall some lines to read will be. */
export const readingHeight = (text: string, { fontSize = 19, lineHeight = 26 }: TextStyle = READING) =>
  text.split('\n').reduce((sum, x) => sum + Math.ceil((x.length * fontSize * 0.5) / MEASURE), 0) * (DEVANAGARI.test(text) ? Math.round(fontSize * 1.45) : lineHeight);

/** The most even two lines, a little rather after a comma or a colon. */
function halves(words: string[]): string[] {
  const cuts = words.slice(1).map((_, i) => [words.slice(0, i + 1).join(' '), words.slice(i + 1).join(' ')]);
  const cost = (x: string[]) => longest(x) - (/[,:]$/.test(x[0]) ? 3 : 0);
  return cuts.sort((a, b) => cost(a) - cost(b))[0] ?? words;
}

/** A headline in at most two lines, at the largest size that fits the width and, if it can, the height. */
export function headline(text: string, { width, height, largest }: { width: number; height: number; largest: number }): { lines: string; style: TextStyle & { marginTop: number } } {
  const deva = DEVANAGARI.test(text);
  const lineOf = (size: number) => Math.round(size * (deva ? 1.26 : 1.02));
  const ways = [[text], halves(text.split(' '))];
  const all = SIZES.filter((x) => x <= largest).flatMap((size) => ways.map((lines) => ({ size, lines })));
  const { size, lines } = all.find((x) => longest(x.lines) * x.size * WIDE <= width && (x.size <= LEAST || x.lines.length * lineOf(x.size) <= height)) ?? all.at(-1)!;
  // The signs above Devanagari letters rise over the line, and a text is cut at its own edge.
  const above = deva ? Math.ceil(size * 0.16) : 0;
  return { lines: lines.join('\n'), style: { fontFamily: HEADLINE, fontSize: size, lineHeight: lineOf(size), letterSpacing: deva ? 0 : -size * 0.012, paddingTop: above, marginTop: -above } };
}
