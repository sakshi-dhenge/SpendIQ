import { fit, isDeva, leading, tails } from './style.ts';
import type { PictureName, Told } from './tell.ts';

/** One line of a headline: its size, and where its feet stand on the drawn page. */
export type Line = { text: string; size: number; feet: number };
/** A large and a small line on the thing itself, in the middle of a box `width` wide that starts at `x`, and turned as the thing is. */
export type Print = { x: number; width: number; turn: number; large: Line; small: Line };
/** From `from` to `to` is what the drawing needs of the drawn page. `behind` lies under the picture, and `front` over it. */
export type Drawing = { from: number; to: number; behind: Line[]; front?: Line[]; print?: Print; picture?: PictureName; label: string };

const at = (text: string, max: number, feet: number, width?: number): Line => ({ text, size: fit(text, max, width), feet });
/** The signs over and under Devanagari need more room. */
const by = (text: string, latin: number, deva: number) => (isDeva(text) ? deva : latin);

/** Where a type page starts on the drawn page, and the room it may take. */
const TOP = 88;
const ROOM = 560;
const LARGEST = 250;
/** From the top of the letters to their feet, in parts of the size. */
const RISE = 0.74;

/** Type alone: every line as wide as the page, one close under the other. */
function stacked(head: string[]): Line[] {
  const sizes = head.map((x) => fit(x, LARGEST));
  const less = Math.min(1, ROOM / head.reduce((n, x, i) => n + leading(x, sizes[i]), 0));
  let [feet, under] = [TOP, 0];
  return head.map((text, i) => {
    const size = Math.floor(sizes[i] * less);
    feet += i ? leading(text, size) + under : size * RISE;
    under = tails(text, size);
    return { text, size, feet };
  });
}

function printed([large, small]: [string, string], x: number, width: number, turn: number, max: number, feet: number, under: number): Print {
  return { x, width, turn, large: at(large, max, feet, width), small: { text: small, size: under, feet: feet + under * 1.45 } };
}

/** What stands behind and over each picture. */
export function drawingOf({ head, print, picture }: Told): Drawing {
  const same = { label: head.join(' '), picture };
  const [a, b] = head;
  switch (picture) {
    case 'bag': return { ...same, from: 78, to: 672, behind: [at(a, 82, 148)], print: printed(print!, 58, 274, 4, 92, 470, 24) };
    case 'cone': return { ...same, from: 96, to: 650, behind: [at(a, 92, 170)], front: [at(b, by(b, 74, 60), 634)] };
    case 'bowl': return { ...same, from: 92, to: 694, behind: [at(a, 120, 187)], front: [at(b, 112, 663)] };
    case 'tap': return { ...same, from: 92, to: 698, behind: [at(a, by(a, 90, 96), 164)], front: [at(b, 140, 678)] };
    case 'trophy': return { ...same, from: 84, to: 654, behind: [at(a, 140, 184)], front: [at(b, by(b, 88, 84), 638)] };
    case 'coconut': return { ...same, from: 88, to: 650, behind: [at(a, 226, 256)], front: [at(b, by(b, 84, 70), 634)] };
    case 'rosette': return { ...same, from: 96, to: 640, behind: [], front: [at(a, by(a, 76, 60), by(a, 548, 534)), at(b, by(b, 96, 72), by(b, 626, 610))], print: printed(print!, 137, 126, 5, 76, 256, 20) };
    default: {
      const lines = stacked(head);
      return { ...same, from: TOP - 8, to: lines.at(-1)!.feet + lines.at(-1)!.size * 0.3, behind: lines };
    }
  }
}
