import { MOST, place, wide, type Box, type Mark, type Picture, type Placed } from '../../core/marks.ts';

const total = (ns: number[]) => ns.reduce((n, x) => n + x, 0);
const joined = (marks: Mark[]): Mark => ({ ids: marks.flatMap((m) => m.ids), size: total(marks.map((m) => m.size)) });
const inChunks = (marks: Mark[], each: number) => (each === 1 ? marks : Array.from({ length: Math.ceil(marks.length / each) }, (_, i) => joined(marks.slice(i * each, (i + 1) * each))));
const sizesOf = (p: Picture) => p.lanes.flatMap((l) => l.groups.flatMap((g) => g.marks.map((m) => m.size)));

/**
 * In a chat, a payment far larger than the usual one is drawn shorter than it is, with a gap that says so and its amount over
 * it. In the story nothing explains that gap, and the amount is already in the sentence. So such a payment stands as several
 * full marks side by side, each no taller than `place` draws whole: eight usual ones. Nothing is cut, and the eye can count.
 */
function uncut(picture: Picture, most = MOST): Picture {
  const each = (p: Picture, of: (marks: Mark[]) => Mark[]): Picture => ({ ...p, lanes: p.lanes.map((l) => ({ ...l, groups: l.groups.map((g) => ({ ...g, marks: of(g.marks) })) })) });
  // As `place` does, several payments share a mark when there are too many, and then fewer of them are far above the usual.
  for (let n = 1; n < 60; n++) {
    const merged = each(picture, (marks) => inChunks(marks, n));
    const sizes = sizesOf(merged).sort((a, b) => b - a);
    const tall = (sizes[Math.floor(sizes.length / 2)] ?? 0) * 8;
    if (!tall) return picture;
    const split = each(merged, (marks) => marks.flatMap((m) => { const k = Math.ceil(m.size / tall); return k > 1 ? Array.from({ length: k }, () => ({ ids: m.ids, size: m.size / k })) : [m]; }));
    if (sizesOf(split).length <= most) return split;
  }
  return picture;
}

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
  // With too many marks for the width, `place` folds the last groups into one without a name, and the sentence would name
  // a part nobody can find. Fewer marks, each for more payments, keep every group where the sentence says it is.
  const named = picture.lanes.at(-1)!.groups.filter((g) => g.label && g.marks.length).length;
  let [drawn, at] = [picture, place(picture, box)];
  for (let most = MOST; !picture.low && most >= FEWEST; most -= 4) {
    drawn = uncut(picture, most);
    at = place(drawn, box);
    if (drawn.how !== 'beside' || at.labels.length >= named) break;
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
  return { ...at, labels, height: top + box.height, marks: at.marks.map((m) => ({ ...m, y: m.y + down })), sides: at.sides.map((s) => ({ ...s, y: s.y + down })) };
}
