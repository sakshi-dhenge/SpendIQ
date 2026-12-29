import { lettersIn } from '../../../core/langs.ts';
import { headFor, headWidth } from '../../../ui/alphabets.ts';
import { HEAD, MAST } from './type.ts';

/** Written in anything but English letters. */
export const isDeva = (words: string) => !!lettersIn(words);
const OTHER: Record<string, number> = { '₹': 58, '’': 28, '“': 48, '”': 48, 'é': 52 };
const at = (font: typeof HEAD, ch: string) => {
  const n = ch.codePointAt(0)!;
  return (n >= 0x900 ? font.deva[n - 0x900] : font.latin[n - 32] ?? HEAD.latin[n - 32]) ?? OTHER[ch] ?? 60;
};
/** How wide the words are at size 1. Letters that join are narrower than their sum, so Devanagari is never cut. */
export const widthOf = (words: string, font = HEAD) => headFor(words) ? headWidth(words) : [...words].reduce((sum, ch) => sum + at(font, ch), 0) / 100;
/** The letters of a headline stand this much closer, in parts of its size. */
export const CLOSER = 0.014;
const headline = (words: string, closer: number) => widthOf(words) - words.length * closer;
export const mastWidth = (words: string) => widthOf(words, MAST);

/** The words in `n` lines as even as they can be. */
function broken(words: string[], n: number, closer: number): string[] {
  if (n <= 1 || words.length <= 1) return [words.join(' ')];
  let best: string[] | undefined;
  let least = Infinity;
  for (let i = 1; i <= words.length - n + 1; i++) {
    const lines = [words.slice(0, i).join(' '), ...broken(words.slice(i), n - 1, closer)];
    const wide = lines.map((x) => headline(x, closer));
    // A short word alone on the first line reads as a mistake, and at the end it doesn't.
    const cost = Math.max(...wide) + Math.max(0, wide[1] - wide[0]) * 0.3;
    if (cost <= least) [best, least] = [lines, cost];
  }
  return best ?? [words.join(' ')];
}

/** Slightly smaller letters are better than one more line. */
const NEAR = 0.86;
/** A headline at `size`, or as much smaller as it takes to stay within `lines` lines of `room`. */
export function fitted(words: string, room: number, size: number, lines: number): { text: string; size: number } {
  const all = words.split(' ');
  const closer = isDeva(words) ? 0 : CLOSER;
  let last = { text: words, size };
  for (let n = 1; n <= Math.min(lines, all.length); n++) {
    const text = broken(all, n, closer);
    const fits = (room * 0.985) / Math.max(...text.map((x) => headline(x, closer)));
    last = { text: text.join('\n'), size: Math.min(size, Math.floor(fits * 2) / 2) };
    if (fits >= size * NEAR) return last;
  }
  return last;
}
