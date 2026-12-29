import type { Tone } from '../ui/tokens.ts';

/** How many bars the card has. The same ones are the voice, then the budget, then the goal, so each step grows out of the last. */
export const BARS = 36;

export type StripMode =
  | { m: 'none' }
  | { m: 'voice' }
  | { m: 'think' }
  /** Shares of a budget for the month: what it has now, and what this purchase would take of that. `slim` is the quieter size beside a decision. */
  | { m: 'left'; left: number; take: number; slim: boolean; over?: boolean }
  /** A stretch of time, such as the one until a goal. */
  | { m: 'time' }
  /** Shares of the goal: what it held, and what a skip adds. */
  | { m: 'goal'; base: number; add: number }
  /** The month's money in parts, one after another. */
  | { m: 'split'; parts: { v: number; colour: keyof Tone }[] }
  /** Rupees per half hour from 6 am to midnight, with those from bar `lit` on standing out. */
  | { m: 'hours'; h: number[]; lit: number };

export type BarShape = { x: number; y: number; w: number; h: number; left: number; right: number; /** Its job. Black and the sky each have a colour for it. */ colour: keyof Tone; delay: number; colourDelay: number };

const VOICE_H = 44;
const GOAL_H = 8;
const SPLIT_H = 28;
const HOURS_H = 64;
const leftHeight = (slim: boolean) => (slim ? 12 : 20);
export const TIME_H = 22;
/** Room for the words under the bars. */
export const LABEL_H = 20;

export const stripHeight = (s: StripMode) =>
  s.m === 'none' ? 0 : s.m === 'goal' ? GOAL_H : s.m === 'split' ? SPLIT_H + LABEL_H : s.m === 'hours' ? HOURS_H + LABEL_H : s.m === 'time' ? TIME_H + LABEL_H : s.m === 'left' ? leftHeight(s.slim) : VOICE_H;

/** The first bar this purchase would take, and the first one that stays. What is spent keeps its bars whatever the purchase is. */
export function leftBars({ left, take }: { left: number; take: number }) {
  const count = (share: number) => (share > 0 ? Math.min(BARS, Math.max(1, Math.round(share * BARS))) : 0);
  const lit = Math.max(count(left), take > 0 ? 1 : 0);
  const taken = Math.min(count(take), left > take && lit > 1 ? lit - 1 : lit);
  return { from: BARS - lit, stays: BARS - lit + taken };
}

/** Neighbours overlap a little, or a hairline of black shows between them. */
const SEAM = 1;

/** How many of the bars each part of a split gets: at least one each, and all of them together. */
export function barsPerPart(parts: { v: number }[]): number[] {
  const total = parts.reduce((n, p) => n + p.v, 0);
  const n = parts.map((p) => Math.max(1, Math.round((p.v / total) * BARS)));
  n[n.indexOf(Math.max(...n))] += BARS - n.reduce((a, b) => a + b, 0);
  return n;
}

/** Where bar `i` belongs. Pure, so it is worked out once per step and the animation only moves toward it. */
export function barShape(s: StripMode, i: number, width: number): BarShape {
  const tick = { x: (i * (width - 3)) / (BARS - 1), y: 0, w: 3, left: 1.5, right: 1.5 };
  if (s.m === 'time') return { ...tick, h: TIME_H, colour: 'ink', delay: i * 5, colourDelay: i * 5 };
  if (s.m === 'left') {
    const { from, stays } = leftBars(s);
    const taken = i >= from && i < stays;
    // As wide and as far apart as the voice, so speaking turns into this by height alone.
    return {
      ...tick, h: leftHeight(s.slim),
      colour: i < from ? 'spent' : taken ? (s.over ? 'over' : 'low') : 'left',
      delay: s.slim ? 0 : i * 5,
      // What is left shows first, then the purchase takes its part of it, one tick after another.
      colourDelay: taken && !s.slim ? 520 + (i - from) * 30 : i * 5,
    };
  }
  if (s.m === 'split') {
    const bars = barsPerPart(s.parts);
    let part = 0;
    for (let first = bars[0]; i >= first; first += bars[part]) part++;
    return { ...tick, h: SPLIT_H, colour: s.parts[part].colour, delay: i * 5, colourDelay: i * 5 };
  }
  if (s.m === 'hours') {
    const top = Math.max(...s.h, 1);
    const h = s.h[i] ? Math.max(8, (s.h[i] / top) * HOURS_H) : 3;
    return { x: (i * (width - 6)) / (BARS - 1), y: HOURS_H - h, w: 6, h, left: 2.5, right: 2.5, colour: !s.h[i] ? 'ring' : i >= s.lit ? 'ink' : 'quiet', delay: i * 8, colourDelay: i * 8 };
  }
  if (s.m === 'goal') {
    const at = (i + 0.5) / BARS;
    // A small skip still has to be seen, so it always takes at least one bar.
    const from = Math.min(BARS - 1, Math.floor(s.base * BARS));
    const fresh = s.add > 0 && (i === from || (at > s.base && at <= s.base + s.add));
    return {
      x: (i * width) / BARS, y: 0, w: width / BARS + (i < BARS - 1 ? SEAM : 0), h: GOAL_H,
      left: i ? 0 : GOAL_H / 2, right: i < BARS - 1 ? 0 : GOAL_H / 2,
      colour: fresh ? 'saved' : at <= s.base ? 'savedBefore' : 'line',
      delay: 200 + i * 6, colourDelay: fresh ? 800 : 200 + i * 8,
    };
  }
  return { ...tick, y: VOICE_H / 2 - 2, h: 4, colour: s.m === 'think' ? 'sub' : 'ink', delay: 0, colourDelay: 0 };
}
