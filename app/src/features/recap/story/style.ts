import type { TextStyle } from 'react-native';
import type { LookColours } from '../look.ts';
import type { SceneName } from './scenes.ts';

export const HEADLINE = 'AnekDevanagari_700Bold';
/** From the side of the screen to the words. */
export const SIDE = 24;

const bars = (page: string): LookColours => ({ page, ink: '#fff0d2', track: 'rgba(255,240,210,0.32)', dark: true });
/** The ground of a scene is its own darkest colour. The words on a pale button are written in it too. */
export const GROUND: Record<SceneName, LookColours> = {
  city: bars('#172c44'), blue: bars('#0f1c3c'), night: bars('#0c1530'), home: bars('#0c1530'), shop: bars('#122a3c'), bay: bars('#12374e'),
};
export const EDGE_OF_BUTTON = '#e9b98f';

const SIZES = [52, 46, 40, 35, 30, 26];
/** Letters of this font are about half as wide as they are tall. */
const WIDE = 0.51;
const lineOf = (words: string[], from: number, to: number) => words.slice(from, to).join(' ');

/** A headline in at most two lines of about the same length, at the largest size that allows it. */
export function headline(text: string, width: number, largest: number): { lines: string; style: TextStyle } {
  const words = text.split(' ');
  const cuts = words.slice(1).map((_, i) => [lineOf(words, 0, i + 1), lineOf(words, i + 1, words.length)]);
  const [best] = cuts.sort((a, b) => Math.max(a[0].length, a[1].length) - Math.max(b[0].length, b[1].length));
  const longest = (lines: string[]) => Math.max(...lines.map((x) => x.length));
  const fits = (lines: string[]) => [largest, ...SIZES.filter((x) => x < largest)].find((size) => longest(lines) * size * WIDE <= width);
  const two = best ?? [text];
  const size = fits(two) ?? SIZES.at(-1)!;
  const lines = fits([text]) === size ? [text] : two;
  return { lines: lines.join('\n'), style: { fontFamily: HEADLINE, fontSize: size, lineHeight: Math.round(size * 1.02), letterSpacing: -size * 0.012 } };
}
export const READING: TextStyle = { fontSize: 19, lineHeight: 26, letterSpacing: 0 };
export const COUNTED: TextStyle = { fontSize: 25, lineHeight: 32, letterSpacing: -0.3 };
