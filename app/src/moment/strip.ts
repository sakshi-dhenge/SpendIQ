import { night } from '../ui/tokens.ts';

/** How many bars the card has. The same ones are the voice, then the days, then the goal, so each step grows out of the last. */
export const BARS = 36;

export type StripMode =
  | { m: 'none' }
  | { m: 'voice' }
  | { m: 'think' }
  /** `gone` is how many days are used up, and `slim` is the quieter size beside a decision. */
  | { m: 'days'; days: number; gone: number; low: boolean; slim: boolean }
  /** Shares of the goal: what it held, and what a skip adds. */
  | { m: 'goal'; base: number; add: number };

export type BarShape = { x: number; y: number; w: number; h: number; left: number; right: number; colour: string; delay: number; colourDelay: number };

const VOICE_H = 44;
const GOAL_H = 8;
export const dayHeight = (slim: boolean) => (slim ? 16 : 30);
/** Room for the weekday names under the blocks. */
export const LABEL_H = 20;

export const stripHeight = (s: StripMode) =>
  s.m === 'none' ? 0 : s.m === 'goal' ? GOAL_H : s.m === 'days' ? dayHeight(s.slim) + LABEL_H : VOICE_H;

/** Blocks to draw: a week, or as many days as the purchase uses, but never past the end of the month. */
export const blocks = (daysToGo: number, gone: number) => Math.min(daysToGo, Math.max(7, Math.ceil(gone) + 1), BARS);

const GONE = { low: '#3d2f1a', ok: night.line };
/** Neighbours overlap a little, or a hairline of black shows between them. */
const SEAM = 1;

/** Where bar `i` belongs. Pure, so it is worked out once per step and the animation only moves toward it. */
export function barShape(s: StripMode, i: number, width: number): BarShape {
  if (s.m === 'days') {
    const gap = s.days <= 7 ? 5 : s.days <= 12 ? 3 : 2;
    const block = (width - gap * (s.days - 1)) / s.days;
    const day = Math.floor((i * s.days) / BARS);
    const first = Math.ceil((day * BARS) / s.days);
    const n = Math.ceil(((day + 1) * BARS) / s.days) - first;
    const k = i - first;
    const h = dayHeight(s.slim);
    const r = Math.min(s.slim ? 6 : 8, block / 2);
    const used = day + (k + 0.5) / n < s.gone;
    return {
      x: day * (block + gap) + (k * block) / n, y: 0, w: block / n + (k < n - 1 ? SEAM : 0), h,
      left: k ? 0 : r, right: k < n - 1 ? 0 : r,
      colour: used ? (s.low ? GONE.low : GONE.ok) : s.low ? night.low : night.ink,
      delay: s.slim ? 0 : i * 5,
      // The days fill first, then the purchase takes its share, one bar after another.
      colourDelay: used && !s.slim ? 620 + i * 30 : i * 5,
    };
  }
  if (s.m === 'goal') {
    const at = (i + 0.5) / BARS;
    // A small skip still has to be seen, so it always takes at least one bar.
    const from = Math.min(BARS - 1, Math.floor(s.base * BARS));
    const fresh = s.add > 0 && (i === from || (at > s.base && at <= s.base + s.add));
    return {
      x: (i * width) / BARS, y: 0, w: width / BARS + (i < BARS - 1 ? SEAM : 0), h: GOAL_H,
      left: i ? 0 : GOAL_H / 2, right: i < BARS - 1 ? 0 : GOAL_H / 2,
      colour: fresh ? night.saved : at <= s.base ? '#2f7d58' : night.line,
      delay: 200 + i * 6, colourDelay: fresh ? 800 : 200 + i * 8,
    };
  }
  return { x: (i * (width - 3)) / (BARS - 1), y: VOICE_H / 2 - 2, w: 3, h: 4, left: 1.5, right: 1.5, colour: s.m === 'think' ? night.sub : night.ink, delay: 0, colourDelay: 0 };
}
