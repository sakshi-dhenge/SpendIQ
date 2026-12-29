import { HEAD, MAST } from './type.ts';

const DEVA = /[\u0900-\u097F]/;
export const isDeva = (words: string) => DEVA.test(words);
const OTHER: Record<string, number> = { '₹': 58, '’': 28, '“': 48, '”': 48, 'é': 52 };
const at = (font: typeof HEAD, ch: string, deva: boolean) => {
  const n = ch.codePointAt(0)!;
  return font[deva ? 'deva' : 'latin'][n - (n >= 0x900 ? 0x900 : 32)] ?? HEAD.latin[n - 32] ?? OTHER[ch] ?? 60;
};
/** How wide the words are at size 1. Letters that join are narrower than their sum, so Devanagari is never cut. */
export const widthOf = (words: string, font = HEAD) => [...words].reduce((sum, ch) => sum + at(font, ch, isDeva(words)), 0) / 100;
export const mastWidth = (words: string) => widthOf(words, MAST);

/** The words in `n` lines with the longest as short as it can be. */
function broken(words: string[], n: number): string[] {
  if (n <= 1 || words.length <= 1) return [words.join(' ')];
  let best: string[] | undefined;
  let least = Infinity;
  for (let i = 1; i <= words.length - n + 1; i++) {
    const lines = [words.slice(0, i).join(' '), ...broken(words.slice(i), n - 1)];
    const most = Math.max(...lines.map((x) => widthOf(x)));
    // Two breaks as good as each other: a full first line reads better than a lone word.
    if (most <= least) [best, least] = [lines, most];
  }
  return best ?? [words.join(' ')];
}

/** A headline at `size`, or as much smaller as it takes to stay within `lines` lines of `room`. */
export function fitted(words: string, room: number, size: number, lines: number): { text: string; size: number } {
  const all = words.split(' ');
  let last = { text: words, size };
  for (let n = 1; n <= Math.min(lines, all.length); n++) {
    const text = broken(all, n);
    const fits = (room * 0.985) / Math.max(...text.map((x) => widthOf(x)));
    last = { text: text.join('\n'), size: Math.min(size, Math.floor(fits * 2) / 2) };
    if (fits >= size) return last;
  }
  return last;
}
