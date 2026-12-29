import { GAP, MOST, place, wide, type Box, type Mark, type Picture, type Placed, type PlacedMark } from '../../core/marks.ts';

const total = (ns: number[]) => ns.reduce((n, x) => n + x, 0);
const joined = (marks: Mark[]): Mark => ({ ids: marks.flatMap((m) => m.ids), size: total(marks.map((m) => m.size)) });
const inChunks = (marks: Mark[], each: number) => (each === 1 ? marks : Array.from({ length: Math.ceil(marks.length / each) }, (_, i) => joined(marks.slice(i * each, (i + 1) * each))));
const litOf = (p: Picture) => total(p.lanes.flatMap((l) => l.groups.map((g) => (g.tone === 'rest' ? 0 : g.marks.length))));
const marksOf = (p: Picture) => p.lanes.flatMap((l) => l.groups.flatMap((g) => g.marks));

/** The tallest mark is at least this many usual payments, and a very large one is at most this many marks wide: more in the soft colour of the rest, so that what is told about isn't pressed flat beside it. */
const USUAL = 8;
const WIDE = 4;
const WIDE_REST = 8;
/** With less room than this beside what is in colour, that has to share marks too. */
const BEHIND = 8;

/**
 * In a chat, a payment far larger than the usual one is drawn shorter than it is, with a gap that says so and its amount over
 * it. In the story nothing explains that gap, and the amount is already in the sentence. So such a payment stands as one
 * wider mark, and its area is still what it cost. What the sentence is about is drawn payment by payment, so that six look
 * like six. Only the rest shares marks when there are too many. With `shares`, all of them do.
 */
function uncut(picture: Picture, most: number, shares: boolean): Picture | undefined {
  const all = marksOf(picture);
  const back = all.length - litOf(picture);
  const sizes = all.map((m) => m.size).sort((a, b) => b - a);
  const largest = (rest: boolean) => Math.max(0, ...picture.lanes.flatMap((l) => l.groups.filter((g) => (g.tone === 'rest') === rest).flatMap((g) => g.marks.map((m) => m.size))));
  const along = picture.how === 'end_to_end';
  const free = shares ? most : most - litOf(picture);
  if (free < Math.min(back, 1)) return undefined;
  // First more payments share a mark, and once they are few, the marks get narrower for the same money.
  for (let tall = Math.max((sizes[sizes.length >> 1] ?? 0) * USUAL, largest(false) / WIDE, largest(true) / WIDE_REST); tall > 0 && tall < Infinity; tall *= 1.25) {
    for (let n = 1; n === 1 || (shares ? all.length : back) / n >= free / 2; n++) {
      const drawn: Picture = { ...picture, lanes: picture.lanes.map((l) => ({ ...l, groups: l.groups.map((g) => ({ ...g, marks: (shares || g.tone === 'rest' ? inChunks(g.marks, n) : g.marks).map((m) => { const across = along ? 1 : Math.ceil(m.size / tall); return across > 1 ? { ...m, across } : m; }) })) })) };
      if (total(marksOf(drawn).map((m) => m.across ?? 1)) <= most) return drawn;
    }
  }
  return undefined;
}

/** A very large payment of the rest is as many fine marks as it is wide, because one slab among them would lead the picture. */
function fine(m: PlacedMark): PlacedMark[] {
  const k = m.across ?? 1;
  if (k === 1 || m.tone !== 'rest') return [m];
  const pitch = Math.max((m.w + GAP) / k, m.w / (k - 0.32));
  const w = pitch - Math.min(GAP, pitch * 0.32);
  return Array.from({ length: k }, (_, i) => ({ ...m, size: m.size / k, across: 1, x: m.x + i * pitch, w }));
}

/** How tall each month's strip is, and what is between them. */
const STRIP = 64;
const STRIP_GAP = 28;
/** Between two names. */
const APART = 8;
/** Below this many marks a picture says too little, so it is not thinned further. */
const FEWEST = 12;

/**
 * A picture placed for the story, `top` below the start of its room. `place` gives a name the room of its own group and cuts
 * it short there, which is right in a chat where a row under it says the name again. Here the name under the blocks is the
 * only one, so each is written whole: it starts under its group, and moves aside only as far as its neighbours need. Every
 * picture stands on the line at the bottom of its room.
 */
export function lay(picture: Picture, box: Box, top = 0): Placed {
  // With too many marks for the width, `place` joins some of any group, or folds the last groups into one without a name, and
  // the sentence would name a part nobody can find. Fewer marks behind it keep every group where the sentence says it is.
  const named = picture.lanes.at(-1)!.groups.filter((g) => g.label && g.marks.length).length;
  let [drawn, at] = [picture, place(picture, box, true)];
  const back = marksOf(picture).length - litOf(picture);
  search: for (const shares of [false, true]) for (let most = MOST; !picture.low && most >= FEWEST; most -= 4) {
    if (!shares && litOf(picture) + Math.min(back, BEHIND) > MOST) break;
    const fits = uncut(picture, most, shares);
    if (!fits) break;
    drawn = fits;
    at = place(drawn, box, true);
    if (drawn.how !== 'beside' || (at.labels.length >= named && at.marks.length === marksOf(drawn).length)) break search;
  }
  const need = at.labels.map((l) => Math.ceil(wide(l.text, box.text)) + 2);
  const x = at.labels.map((l) => l.x);
  const free = drawn.how !== 'stacked';
  if (free && total(need) + APART * (need.length - 1) <= box.width) {
    for (let i = 1; i < x.length; i++) x[i] = Math.max(x[i], x[i - 1] + need[i - 1] + APART);
    for (let i = x.length - 1; i >= 0; i--) x[i] = Math.min(x[i], (i === x.length - 1 ? box.width : x[i + 1] - APART) - need[i]);
  }
  const labels = free ? at.labels.map((l, i) => ({ ...l, x: x[i], room: Math.max(l.room, Math.min(need[i], box.width - x[i])) })) : at.labels;
  const down = top + box.height - at.height;
  const marks = at.marks.flatMap(fine);
  // Two months are two strips held against each other. Filling the page, they were slabs that said nothing.
  if (drawn.how === 'end_to_end' && at.sides.length > 1) {
    const end = top + box.height;
    const tall = Math.min(STRIP, marks[0].h);
    const lane = (y: number) => at.sides.reduce((best, s, i) => (Math.abs(s.y - y) < Math.abs(at.sides[best].y - y) ? i : best), 0);
    const y = (i: number) => end - (at.sides.length - i) * tall - (at.sides.length - 1 - i) * STRIP_GAP;
    // Slivers are made thick enough to see, which had made a smaller month the longer strip. Each is as long as its money.
    const strips = at.sides.map((_, i) => marks.filter((m) => lane(m.y + m.h / 2) === i));
    const start = Math.min(...marks.map((m) => m.x));
    const [most, full] = [Math.max(...strips.map((ms) => total(ms.map((m) => m.size)))), Math.min(box.width - start, Math.max(...marks.map((m) => m.x + m.w)) - start)];
    const level = strips.flatMap((ms, i) => {
      const by = (full * total(ms.map((m) => m.size))) / most / Math.max(1, ...ms.map((m) => m.x + m.w - start));
      return ms.map((m) => ({ ...m, x: start + (m.x - start) * by, w: m.w * by, y: y(i), h: tall }));
    });
    return { ...at, labels, height: top + box.height, marks: level, sides: at.sides.map((s, i) => ({ ...s, y: y(i) + tall / 2 })) };
  }
  return { ...at, labels, height: top + box.height, marks: marks.map((m) => ({ ...m, y: m.y + down })), sides: at.sides.map((s) => ({ ...s, y: s.y + down })) };
}
