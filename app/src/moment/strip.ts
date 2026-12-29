import type { Tone } from '../ui/tokens.ts';

/** How many bars the card has. The same ones are the voice, then the budget, then the goal, so each step grows out of the last. */
export const BARS = 36;

export type StripMode =
  | { m: 'none' }
  | { m: 'voice' }
  | { m: 'think' }
  /**
   * Shares of a budget for the month: what it has now, and what this purchase would take of that. `slim` is the quieter size
   * beside a decision. `lit` colours the share itself: what is left, or once over, what lies past the budget.
   */
  | { m: 'left'; left: number; take: number; slim: boolean; lit?: 'saved' | 'low' | 'over' }
  /** A stretch of time, such as the one until a goal. */
  | { m: 'time' }
  /** Shares of the goal: what it held, and what a skip adds. */
  | { m: 'goal'; base: number; add: number }
  /** The month's money in parts, one after another. */
  | { m: 'split'; parts: { v: number; colour: keyof Tone }[] }
  /** Rupees per half hour from 6 am to midnight, with those from bar `lit` on standing out. */
  | { m: 'hours'; h: number[]; lit: number };

export type BarShape = { x: number; y: number; w: number; h: number; left: number; right: number; /** Its job. Black and the backdrop each have a colour for it. */ colour: keyof Tone; delay: number; colourDelay: number };

const VOICE_H = 44;
const GOAL_H = 8;
const SPLIT_H = 12;
const HOURS_H = 64;
const leftHeight = (slim: boolean) => (slim ? 8 : 12);
export const TIME_H = 8;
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

/** Between two parts of a bar, and how round its two ends are: as in Chanakya's answers. */
const PART_GAP = 2;
const END = 4;
/** The least a part takes, so a small purchase is still seen. */
const LEAST = 6;

type Part = { v: number; bars: number; colour: keyof Tone };
/** One solid bar in parts, never a row of sticks. Each part is as wide as its amount, and its bars stand close enough to be one. */
function solid(all: Part[], i: number, width: number, h: number) {
  const parts = all.filter((p) => p.bars > 0);
  const total = parts.reduce((n, p) => n + p.v, 0) || 1;
  const room = width - PART_GAP * (parts.length - 1);
  const wide = parts.map((p) => Math.max(LEAST, (p.v / total) * room));
  wide[wide.indexOf(Math.max(...wide))] += room - wide.reduce((a, b) => a + b, 0);
  let part = 0;
  let first = 0;
  while (i >= first + parts[part].bars) first += parts[part++].bars;
  const w = wide[part] / parts[part].bars;
  const x = wide.slice(0, part).reduce((a, b) => a + b, 0) + PART_GAP * part + (i - first) * w;
  return { x, y: 0, w: w + (i - first < parts[part].bars - 1 ? SEAM : 0), h, left: i ? 0 : END, right: i < BARS - 1 ? 0 : END, colour: parts[part].colour };
}

/** How many of the bars each part of a split gets: at least one each, and all of them together. */
export function barsPerPart(parts: { v: number }[]): number[] {
  const total = parts.reduce((n, p) => n + p.v, 0);
  const n = parts.map((p) => Math.max(1, Math.round((p.v / total) * BARS)));
  n[n.indexOf(Math.max(...n))] += BARS - n.reduce((a, b) => a + b, 0);
  return n;
}

/** Where bar `i` belongs. Pure, so it is worked out once per step and the animation only moves toward it. */
export function barShape(s: StripMode, i: number, width: number): BarShape {
  if (s.m === 'time') return { ...solid([{ v: 1, bars: BARS, colour: 'ink' }], i, width, TIME_H), delay: i * 5, colourDelay: i * 5 };
  if (s.m === 'left') {
    const { from, stays } = leftBars(s);
    const taken = i >= from && i < stays;
    const take = Math.min(s.take, s.left);
    const parts: Part[] = [
      { v: 1 - s.left, bars: from, colour: 'spent' }, { v: take, bars: stays - from, colour: 'low' }, { v: s.left - take, bars: BARS - stays, colour: s.lit ?? 'left' },
    ];
    return {
      ...solid(parts, i, width, leftHeight(s.slim)),
      delay: s.slim ? 0 : i * 5,
      // What is left shows first, then the purchase takes its part of it.
      colourDelay: taken && !s.slim ? 520 + (i - from) * 30 : i * 5,
    };
  }
  if (s.m === 'split') {
    const bars = barsPerPart(s.parts);
    return { ...solid(s.parts.map((p, k) => ({ ...p, bars: bars[k] })), i, width, SPLIT_H), delay: i * 5, colourDelay: i * 5 };
  }
  if (s.m === 'hours') {
    // Two half hours make one column, wide enough to be a column.
    const hour = Math.floor(i / 2);
    const sum = (k: number) => (s.h[2 * k] ?? 0) + (s.h[2 * k + 1] ?? 0);
    const top = Math.max(...Array.from({ length: BARS / 2 }, (_, k) => sum(k)), 1);
    const h = sum(hour) ? Math.max(8, (sum(hour) / top) * HOURS_H) : 4;
    const w = (width - 4 * (BARS / 2 - 1)) / (BARS / 2);
    const second = i % 2;
    return {
      x: hour * (w + 4) + (second * w) / 2, y: HOURS_H - h, w: w / 2 + (second ? 0 : SEAM), h, left: second ? 0 : 3, right: second ? 3 : 0,
      colour: !sum(hour) ? 'ring' : 2 * hour >= s.lit ? 'ink' : 'quiet', delay: i * 8, colourDelay: i * 8,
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
      colour: fresh ? 'saved' : at <= s.base ? 'savedBefore' : 'line',
      delay: 200 + i * 6, colourDelay: fresh ? 800 : 200 + i * 8,
    };
  }
  return { x: (i * (width - 3)) / (BARS - 1), y: VOICE_H / 2 - 2, w: 3, h: 4, left: 1.5, right: 1.5, colour: s.m === 'think' ? 'sub' : 'ink', delay: 0, colourDelay: 0 };
}
