import type { StoryPage } from '../../../brain/recap/index.ts';
import { dots } from './dots.ts';

const n1 = (n: number) => Math.round(n * 10) / 10;
const TOP = 34;
/** A payment many times the rest would press both lines flat. Its rise is then cut, with a mark, at this many times the rest. */
const MOST = 2.2;
export const FOOT = 26;
type Rect = { x: number; y: number; w: number; h: number };

/**
 * Two months as stairs, one step a day. Last month's line comes in two pieces, before and from the day of the big payment,
 * so that taking the payment out only has to move the second piece down by `drop`.
 */
export function chartOf({ till, before, big, lines }: StoryPage, w: number, h: number, lowLabel: number) {
  const base = h - FOOT;
  const X = (day: number) => n1(2 + ((day - 1) / Math.max(1, till - 1)) * (w - 4));
  const rest = Math.max(lines.now[till - 1], lines.without[till - 1]);
  const all = Math.min(before, rest * MOST);
  const isCut = all < before;
  const Y = (v: number) => n1(base - (v / all) * (base - TOP));
  const drop = isCut ? base - TOP - ((lines.without[till - 1] / all) * (base - TOP)) : (big.amount / all) * (base - TOP);
  const steps = (of: number[], first: number, up = 0) => of.map((v, i) => `${i ? `H${X(first + i)}` : ''}V${n1(Y(v) - up)}`).join('');
  const day = Math.min(big.on.getDate(), till);
  const floor = day > 1 ? lines.before[day - 2] : 0;
  const start = Y(floor);

  // The lower of the two names stands in the dots, under both lines and clear of them.
  const from = lines.now.findIndex((_, i) => X(i + 1) >= w - lowLabel - 8);
  const under = Math.max(...[...lines.now.slice(from), ...lines.without.slice(from)].map(Y));
  const low: Rect = { x: w - lowLabel, y: Math.min(base - 30, Math.max(under + 10, Y(all * 0.36))), w: lowLabel, h: 26 };
  const dayAt = (x: number) => Math.min(till, Math.max(1, Math.floor(((x - 2) / (w - 4)) * (till - 1)) + 1));
  const inLow = (x: number, y: number) => x > low.x - 5 && y > low.y - 1 && y < low.y + low.h + 1;

  return {
    base, low, x: X(day), top: n1(Y(lines.without[day - 1]) - drop), start, drop, isCut,
    /** How high last month's line has come by `x`. */
    height: (x: number) => n1(Y(lines.without[Math.max(day, dayAt(x)) - 1]) - drop),
    now: `M${X(1)} ${base}${steps(lines.now, 1)}`,
    first: day > 1 ? `M${X(1)} ${base}${steps(lines.before.slice(0, day - 1), 1)}H${X(day)}` : '',
    second: `M${X(day)} ${start}${steps(lines.without.slice(day - 1), day, drop)}`,
    dots: dots({ x: 4, y: TOP, w: w - 6, h: base - TOP - 3 }, 2.83, (x, y) => y > Y(lines.now[dayAt(x) - 1]) + 4 && !inLow(x, y)),
  };
}
