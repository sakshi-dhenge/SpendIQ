import type { Drawing, Line } from './Poster.tsx';
import { fit, isDeva, leading, tails } from './style.ts';

export type PictureName = 'headphones' | 'bowl' | 'sunglasses' | 'coconut';
/** `head` are the lines of the headline. Without a `picture` the page is type alone. */
export type Told = { head: string[]; picture?: PictureName };

const at = (text: string, max: number, feet: number, width?: number): Line => ({ text, size: fit(text, max, width), feet });

/** Where a type page starts on the drawn page, and the room it may take. */
const TOP = 88;
const ROOM = 560;
const LARGEST = 250;
/** From the top of the letters to their feet, in parts of the size. */
const RISE = 0.74;

/** Type alone: every line as wide as the page, one close under the other. */
function stacked(head: string[], from: number, room: number): Line[] {
  const sizes = head.map((x) => fit(x, LARGEST));
  const all = head.reduce((n, x, i) => n + leading(x, sizes[i]), 0);
  const less = Math.min(1, room / all);
  let [feet, under] = [from, 0];
  return head.map((text, i) => {
    const size = Math.floor(sizes[i] * less);
    feet += i ? leading(text, size) + under : size * RISE;
    under = tails(text, size);
    return { text, size, feet };
  });
}
const label = (head: string[]) => head.join(' ');

/** The name of the magazine is the month's, and lies behind whatever is on the cover. */
export function coverDrawing({ head, picture }: Told, month: string): Drawing {
  const name = at(month, 82, 148);
  // The signs over and under Devanagari need more room between two lines.
  const large = head.some(isDeva) ? 56 : 73;
  if (picture) return { label: `${month}. ${label(head)}`, from: 78, to: 716, behind: [name], front: [at(head[0], large, 642), at(head[1], large, 705)], picture };
  const front = stacked(head, 206, ROOM - 60);
  return { label: `${month}. ${label(head)}`, from: 78, to: front.at(-1)!.feet + front.at(-1)!.size * 0.3, behind: [name], front };
}

export function drawingOf({ head, picture }: Told): Drawing {
  const same = { label: label(head), picture };
  if (picture === 'bowl') return { ...same, from: 92, to: 694, behind: [at(head[0], 120, 187)], front: [at(head[1], 112, 663)] };
  if (picture === 'sunglasses') return { ...same, from: 96, to: 700, behind: isDeva(head[0]) ? head.map((x, i) => at(x, 112, 196 + 114 * i)) : head.map((x, i) => at(x, 146, 211 + 125 * i)) };
  if (picture === 'coconut') return { ...same, from: 88, to: 662, behind: [at(head[0], 226, 256)], front: [at(head[1], 60, 642)] };
  const lines = stacked(head, TOP, ROOM);
  return { ...same, from: TOP - 8, to: lines.at(-1)!.feet + lines.at(-1)!.size * 0.3, behind: lines };
}
