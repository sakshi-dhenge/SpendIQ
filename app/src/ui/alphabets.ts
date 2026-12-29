import { letterWidth, lettersIn, type Lang } from '../core/langs.ts';
import { deva } from './tokens.ts';

/**
 * One family writes all nine alphabets: Anek, beside Figtree for English. Its letters differ in height, so each has the numbers
 * that make a line of it look like a line of Figtree. All are in parts of the size. `line` is how tall a line is, `above` and
 * `below` make room for signs that stand out of it, because a text is cut at its own edge, and `down` moves letters that hang
 * from a line at their top to the middle. `ascent`, `descent` and the outlines in the font files gave these numbers.
 */
export type Letters = { r: string; m: string; s: string; size: number; line: number; above: number; below: number; down: number; /** Added between words where the font's own space is much narrower than Figtree's. */ between?: number };
const anek = (name: string, size: number, line: number, above = 0, below = 0, down = 0): Letters => ({ r: `Anek${name}_400Regular`, m: `Anek${name}_500Medium`, s: `Anek${name}_600SemiBold`, size, line, above, below, down });

const DEVANAGARI: Letters = { ...deva, size: 1.05, line: 1.45, above: 0.12, below: 0, down: 0.1 };
export const LETTERS: Record<Exclude<Lang, 'en-IN'>, Letters> = {
  'hi-IN': DEVANAGARI, 'mr-IN': DEVANAGARI,
  'bn-IN': { ...anek('Bangla', 1.05, 1.45, 0.04), between: 0.07 },
  'pa-IN': anek('Gurmukhi', 1.05, 1.45, 0.12, 0, 0.1),
  'gu-IN': { ...anek('Gujarati', 1.05, 1.45, 0.08, 0, 0.02), between: 0.04 },
  'od-IN': { ...anek('Odia', 1, 1.5, 0.16, 0.16, 0.12), between: 0.04 },
  'ta-IN': anek('Tamil', 1, 1.45),
  'te-IN': anek('Telugu', 1, 1.5, 0.14, 0.18, 0.12),
  'kn-IN': anek('Kannada', 1, 1.45, 0.04, 0.04, 0.1),
  'ml-IN': anek('Malayalam', 1, 1.45),
};
/** What a text needs, by the letters in it. Undefined for English. */
export const lettersFor = (text: string): Letters | undefined => { const lang = lettersIn(text); return lang && lang !== 'en-IN' ? LETTERS[lang] : undefined; };

/** The eight later alphabets in a headline. Their own family stands in for a look's headline font, which only has English and Devanagari. */
export function headFor(text: string): Letters | undefined { const lang = lettersIn(text); return lang && lang !== 'hi-IN' && lang !== 'en-IN' ? LETTERS[lang] : undefined; }
/** How wide a line of it is at a size of 1, in the heaviest of the three weights. */
export const headWidth = (text: string) => [...text].reduce((n, ch) => n + (lettersIn(ch) ? letterWidth(ch) * 1.04 : /[A-Z₹]/.test(ch) ? 0.66 : ch === ' ' ? 0.26 : 0.56), 0);
