import { range, type Ledger } from './ask.ts';
import { rupees } from './format.ts';
import { dayKey } from './money.ts';
import { DAY_PARTS, draw, REST, sizeOf, type By, type Drawn, type Money, type Mover, type Part } from './screen.ts';
import { blocksIn } from './sum.ts';

/**
 * An answer as blocks, each one a payment and as big as it cost. `pictureOf` is the only place that knows about questions:
 * it turns any answer into lanes, groups and marks. `place` knows only those, and finds each its room. So a new kind of
 * question needs a grouping, and never a new drawing.
 */

/** One payment, or several when there are too many to show. `size` is rupees, or 1 when counting. A share of an amount has no payments of its own. */
export type Mark = { ids: string[]; size: number; /** Beside others, how many blocks wide it stands, so that a very large payment is still one mark and no taller than the rest. */ across?: number };
/** `answer` is in colour, `near` is a lighter shade of it for the next one, and `rest` is white. */
export type Tone = 'answer' | 'near' | 'rest';
export type Group = { key: string; label: string; tone: Tone; marks: Mark[] };
/** One for each thing that is compared, and otherwise only one. `soft` is fainter: the one it is held against. */
export type Lane = { key: string; label?: string; soft?: boolean; groups: Group[] };
export type Picture = {
  lanes: Lane[];
  /** Groups beside each other on one line, a column for each, or one after another in a strip for each lane. */
  how: 'beside' | 'stacked' | 'end_to_end';
  /** Equal blocks, whose height says nothing. */
  low?: true;
  /** The name for groups there is no room for, which become one. A cycle such as weekdays has none, and keeps them all. */
  rest?: string;
};

/** The room there is, and the size of the words under it. */
export type Box = { width: number; height: number; text: number };
export type PlacedMark = Mark & {
  x: number; y: number; w: number; h: number; tone: Tone; soft?: true;
  /** Longer than fits beside the others. It is drawn with a gap this way, and its amount is written there. */
  cut?: 'up' | 'along';
  /** Cut, with the room above it to say how much it was. */
  written?: true;
};
/** A name, from `x` and `room` wide. `mid` centres it there. */
export type Label = { key: string; text: string; x: number; room: number; strong: boolean; mid?: true };
export type Placed = { /** What it needs of the height, without the names. */ height: number; marks: PlacedMark[]; labels: Label[]; /** In front of the lanes, by the middle of each. */ sides: { text: string; y: number; strong: boolean }[] };

/** The most blocks there ever are. Above this many payments, each stands for several. */
export const MOST = 56;
/** The payments of a list that get a row of their own, and are in colour. */
export const LISTED = 4;

/** Between two marks at most, and between two groups at least. */
export const GAP = 4;
const APART = 24;
const MOST_APART = 48;
/** A thinner block can't be seen. */
const LEAST = 3;
/** Between two blocks of a column or a strip, which touch in meaning. */
const SEAM = 2;
const WIDEST = 16;
/** A block and its gap that are easy to see and to tap. */
const SOLID = 10;
const COLUMN = 40;
const LOW = 44;
/** How large the amount over a cut mark is written. */
const WRITTEN = 12;
/** From a mark to the words beside it. */
export const TO_LABEL = 8;

const sum = (ns: number[]) => ns.reduce((n, x) => n + x, 0);
/** About how wide a name is, a little on the safe side. Only the signs of Devanagari that stand beside a letter take room. */
export const wide = (text: string, size: number) => 1.06 * sum([...text].map((ch) => (/\p{Mn}/u.test(ch) ? 0 : /\p{Mc}/u.test(ch) ? 0.32 : /[\u0900-\u097f]/.test(ch) ? 0.68 : /[ilj.,'’ ]/.test(ch) ? 0.28 : /[mwMW]/.test(ch) ? 0.86 : 0.57))) * size;

const joined = (marks: Mark[]): Mark => ({ ids: marks.flatMap((m) => m.ids), size: sum(marks.map((m) => m.size)) });
const inChunks = (marks: Mark[], each: number) => (each === 1 ? marks : Array.from({ length: Math.ceil(marks.length / each) }, (_, i) => joined(marks.slice(i * each, (i + 1) * each))));
const countOf = (lanes: Lane[]) => sum(lanes.flatMap((l) => l.groups.map((g) => g.marks.length)));
/** Each pair of neighbours as one group, under the name of the first. */
const paired = (groups: Group[]): Group[] => groups.flatMap((g, i) => { const b = groups[i + 1]; return i % 2 ? [] : [b ? { ...g, tone: b.tone === 'answer' ? b.tone : g.tone, marks: [...g.marks, ...b.marks] } : g]; });
/** The same groups with every mark standing for equally many, so that no more than `MOST` are left. */
function merged(lanes: Lane[]): Lane[] {
  // Even one mark for each group can be too many.
  if (sum(lanes.map((l) => l.groups.filter((g) => g.marks.length).length)) > MOST) return merged(lanes.map((l) => ({ ...l, groups: paired(l.groups) })));
  for (let each = 1; ; each++) {
    const next = lanes.map((l) => ({ ...l, groups: l.groups.map((g) => ({ ...g, marks: inChunks(g.marks, each) })) }));
    if (countOf(next) <= MOST) return next;
  }
}
/** The last groups as one, so that `keep` are left. */
const folded = (groups: Group[], keep: number, rest: string): Group[] => (groups.length <= keep ? groups
  : [...groups.slice(0, keep - 1), { key: REST, label: rest, tone: 'rest', marks: groups.slice(keep - 1).flatMap((g) => g.marks).sort((a, b) => b.size - a.size) }]);

/**
 * One very large payment would press all the others flat. So nothing is drawn longer than eight usual ones, unless more than
 * a tenth of them are, and whatever is cut there shows it.
 */
function limitOf(marks: Mark[]): number {
  const sorted = marks.map((m) => m.size).sort((a, b) => b - a);
  const usual = sorted[Math.floor(sorted.length / 2)] ?? 0;
  return Math.max(usual * 8, sorted[Math.min(sorted.length - 1, Math.ceil(sorted.length / 10))] ?? 0);
}
const acrossOf = (marks: Mark[]) => sum(marks.map((m) => m.across ?? 1));
/** Joins the last marks until each is thick enough to see. */
function thick(marks: Mark[], perUnit: number): Mark[] {
  const out = [...marks];
  while (out.length > 1 && out[out.length - 1].size * perUnit < LEAST + SEAM) out.push(joined(out.splice(-2)));
  return out;
}

/** What each gets of a line that may be too short: the longest give way first. */
function shared(wants: number[], line: number): number[] {
  let most = Math.max(0, ...wants);
  while (most > 1 && sum(wants.map((n) => Math.min(n, most))) > line) most -= 1;
  return wants.map((n) => Math.min(n, most));
}

/** Two amounts written side by side would run into each other, so the larger of them is the one that stays. */
function readable(marks: PlacedMark[]): PlacedMark[] {
  const kept: PlacedMark[] = [];
  const room = (m: PlacedMark) => wide(rupees(m.size), WRITTEN) + TO_LABEL;
  for (const m of marks.filter((x) => x.written).sort((a, b) => b.size - a.size)) if (!kept.some((k) => Math.abs(k.y - m.y) < WRITTEN * 2 && Math.abs(k.x - m.x) < Math.max(room(k), room(m)))) kept.push(m);
  return marks.map((m) => { if (!m.written || kept.includes(m)) return m; const { written: _, ...rest } = m; return rest; });
}
/** Finds room for any picture. It knows sizes, names and spacing, and nothing about what was asked. */
export function place(picture: Picture, box: Box, /** Nothing is cut, because the sizes were made to fit. */ whole = false): Placed {
  const placed = placeAll(picture, box, whole);
  return { ...placed, marks: readable(placed.marks) };
}
function placeAll(picture: Picture, { height: most, ...room }: Box, whole: boolean): Placed {
  const box = { ...room, height: picture.low ? Math.min(LOW, most) : most };
  const lanes = merged(picture.lanes);
  const all = lanes.flatMap((l) => l.groups.flatMap((g) => g.marks));
  if (!all.length) return { height: 0, marks: [], labels: [], sides: [] };
  const limit = whole ? Infinity : limitOf(all);
  const shown = (m: Mark) => Math.min(m.size, limit) / (m.across ?? 1);
  const line = Math.ceil(box.text * 1.4);
  const written = all.some((m) => m.size > limit) ? line : 0;
  const named = lanes.some((l) => l.label);
  /** Names of the lanes share one column, so every lane starts on the same line. */
  const from = named ? Math.min(box.width / 4, Math.max(...lanes.map((l) => wide(l.label ?? '', box.text))) + 12) : 0;
  const width = box.width - from;
  const between = lanes.length > 1 ? 16 : 0;
  const tall = (box.height - between * (lanes.length - 1)) / lanes.length;
  const top = (i: number) => i * (tall + between);
  const sides = lanes.flatMap((l, i) => (l.label ? [{ text: l.label, y: top(i) + written + (tall - written) / 2, strong: !l.soft }] : []));
  const about = (l: Lane, g: Group, m: Mark) => ({ ...m, tone: g.tone, ...(l.soft && { soft: true as const }) });

  if (picture.how === 'end_to_end') {
    const perUnit = width / Math.max(...lanes.map((l) => sum(l.groups.flatMap((g) => g.marks.map(shown)))));
    const starts = new Map<string, { g: Group; x: number }>();
    const marks = lanes.flatMap((l, i) => {
      let x = from;
      return l.groups.flatMap((g) => {
        if (g.marks.length && !starts.has(g.key)) starts.set(g.key, { g, x });
        // What it is about stands payment by payment, as long as that doesn't make its strip a good deal longer than it is.
        const each = g.tone !== 'rest' && g.marks.length * (LEAST + SEAM) <= width / 4;
        return (each ? g.marks : thick(g.marks, perUnit)).map((m): PlacedMark => {
          const long = Math.max(LEAST + SEAM, shown(m) * perUnit);
          const at = { ...about(l, g, m), x, y: top(i) + written, w: long - SEAM, h: tall - written, ...(m.size > limit && { cut: 'along' as const, written: true as const }) };
          x += long;
          return at;
        });
      });
    });
    // Slivers are made thick enough to see, which can push a strip past its end by a little.
    const over = Math.max(...marks.map((m) => m.x + m.w)) - box.width;
    const squeeze = over > 0 ? width / (width + over) : 1;
    // Names stand under the first lane that has their group. One that would run into the next is left out.
    let free = -Infinity;
    const labels = [...starts.values()].sort((a, b) => a.x - b.x || Number(b.g.tone === 'answer') - Number(a.g.tone === 'answer')).flatMap(({ g, x }, i, order): Label[] => {
      const next = order[i + 1];
      const need = wide(g.label, box.text);
      // The last name starts further left when it would run off the edge.
      const at = Math.max(Math.min(from + (x - from) * squeeze, next ? Infinity : box.width - need - 2), free);
      const room = box.width - at;
      if (!g.label || room < Math.min(need, box.text * 4)) return [];
      free = at + Math.min(need, room) + APART;
      return [{ key: g.key, text: g.label, x: at, room: next ? Math.min(room, need + 4) : room, strong: g.tone === 'answer' }];
    });
    return { marks: marks.map((m) => ({ ...m, x: from + (m.x - from) * squeeze, w: Math.max(LEAST - 1, m.w * squeeze) })), labels, sides, height: box.height };
  }

  if (picture.how === 'stacked') {
    const keys = [...new Map(lanes.flatMap((l) => l.groups.map((g) => [g.key, g] as const))).values()];
    const high = tall - written;
    const perUnit = high / Math.max(...lanes.flatMap((l) => l.groups.map((g) => sum(g.marks.map(shown)))));
    const w = Math.min(COLUMN, (width / keys.length) * 0.72);
    const x = (i: number) => from + (keys.length > 1 ? (i * (width - w)) / (keys.length - 1) : 0);
    const marks = lanes.flatMap((l, i) => l.groups.flatMap((g) => {
      // What is cut stands on top, where there is room to write its amount.
      const joint = thick(g.marks, perUnit);
      const parts = [...joint.filter((m) => m.size <= limit), ...joint.filter((m) => m.size > limit)];
      const long = parts.map((m) => Math.max(LEAST + SEAM, shown(m) * perUnit));
      // Many slivers in the tallest column must still end below its top.
      const fit = Math.min(1, high / (sum(long) || 1));
      let y = top(i) + tall;
      return parts.map((m, n): PlacedMark => {
        y -= long[n] * fit;
        return { ...about(l, g, m), x: x(keys.findIndex((k) => k.key === g.key)), y: y + SEAM * fit, w, h: (long[n] - SEAM) * fit, ...(m.size > limit && { cut: 'up' as const, ...(n === parts.length - 1 && { written: true as const }) }) };
      });
    }));
    const pitch = keys.length > 1 ? (width - w) / (keys.length - 1) : width;
    const need = Math.max(...keys.map((k) => wide(k.label, box.text))) + TO_LABEL;
    // Of a few columns every name is written. Of many, every so many, and always the answer.
    const step = keys.length <= 7 ? 1 : [1, 5, 10, 15].find((n) => n * pitch >= need) ?? keys.length;
    const strong = keys.findIndex((k) => k.tone === 'answer');
    const chosen = keys.flatMap((k, i) => (k.label && (i === strong || !(i % step || (step > 1 && strong >= 0 && Math.abs(i - strong) * pitch < need))) ? [{ k, middle: x(i) + w / 2 }] : []));
    const rooms = shared(chosen.map(({ k }) => wide(k.label, box.text) + 2), width - TO_LABEL * (chosen.length - 1));
    // Each stands under the middle of its column, unless the edge or the one before it is in the way.
    const starts: number[] = [];
    chosen.forEach(({ middle }, i) => starts.push(Math.max(middle - rooms[i] / 2, i ? starts[i - 1] + rooms[i - 1] + TO_LABEL : from)));
    for (let i = chosen.length - 1; i >= 0; i--) starts[i] = Math.min(starts[i], (i === chosen.length - 1 ? box.width : starts[i + 1] - TO_LABEL) - rooms[i]);
    const labels = chosen.map(({ k }, i): Label => ({ key: k.key, text: k.label, x: starts[i], room: rooms[i], strong: k.tone === 'answer', mid: true }));
    return { marks, labels, sides, height: box.height };
  }

  /** As wide as the blocks can be with room for the names, or nothing when they would be too thin. */
  const pitchFor = (groups: Group[], whole = false) => {
    const least = groups.map((g) => Math.min(wide(g.label, box.text), whole ? width : box.text * 4));
    for (let pitch = WIDEST + GAP; pitch >= LEAST + 1.5; pitch -= 0.25) if (sum(groups.map((g, i) => Math.max(acrossOf(g.marks) * pitch, least[i]))) + APART * (groups.length - 1) <= width) return pitch;
    return undefined;
  };
  const rows = lanes.map((l) => {
    let [groups, each] = [l.groups.filter((g) => g.marks.length), 1];
    const wanted = groups;
    // Three groups with whole names and solid blocks say more than four that are squeezed.
    while (groups.length > 3 && picture.rest && (pitchFor(groups, true) ?? 0) < SOLID) groups = folded(wanted, groups.length - 1, picture.rest);
    while (pitchFor(groups) === undefined) {
      if (groups.length > 2) groups = folded(wanted, groups.length - 1, picture.rest ?? '');
      else if (each < 99) { each++; groups = groups.map((g) => ({ ...g, marks: inChunks(g.marks, each) })); }
      else break;
    }
    return { l, groups };
  });
  const sizes = rows.flatMap((r) => r.groups.flatMap((g) => g.marks.map(shown)));
  const high = Math.max(...sizes);
  // When all are the same size, height says nothing, so they stand low.
  const height = lanes.length === 1 && sizes.every((n) => n === high) ? Math.min(box.height, LOW) : box.height;
  const long = lanes.length === 1 ? height : tall;
  const pitch = Math.min(...rows.map((r) => pitchFor(r.groups) ?? LEAST));
  const gap = Math.min(GAP, pitch * 0.32);
  const labels: Label[] = [];
  const marks = rows.flatMap(({ l, groups }, i) => {
    const solid = groups.map((g) => acrossOf(g.marks) * pitch - gap);
    const wants = groups.map((g, n) => Math.max(0, wide(g.label, box.text) - solid[n]));
    // What is free goes to the names that need it, and then between the groups.
    const free = Math.max(0, width - sum(solid) - APART * (groups.length - 1));
    const share = Math.min(1, free / (sum(wants) || 1));
    const rooms = solid.map((s, n) => s + wants[n] * share);
    const apart = groups.length > 1 ? Math.max(APART, Math.min(MOST_APART, (width - sum(rooms)) / (groups.length - 1))) : 0;
    let x = from;
    return groups.flatMap((g, n) => {
      const at = x;
      let blocks = 0;
      x += rooms[n] + apart;
      if (g.label && i === rows.length - 1) labels.push({ key: g.key, text: g.label, x: at, room: rooms[n] + (n === groups.length - 1 ? box.width - at - rooms[n] : apart - TO_LABEL), strong: g.tone === 'answer' });
      return g.marks.map((m): PlacedMark => {
        const from = at + blocks * pitch;
        blocks += m.across ?? 1;
        const h = Math.max(LEAST, (shown(m) / high) * (long - written));
        return { ...about(l, g, m), x: from, y: top(i) + long - h, w: (m.across ?? 1) * pitch - gap, h, ...(m.size > limit && { cut: 'up' as const, written: true as const }) };
      });
    });
  });
  return { marks, labels, sides, height };
}

/** All of the first lane as one group, in the order of `ids`. The payments stand like this before they first regroup. */
export function together({ lanes: [first] }: Picture, ids: string[]): Picture {
  const at = new Map(ids.map((id, i) => [id, i]));
  const marks = first.groups.flatMap((g) => g.marks).sort((a, b) => (at.get(a.ids[0]) ?? 0) - (at.get(b.ids[0]) ?? 0));
  return { how: 'beside', lanes: [{ key: 'all', groups: [{ key: 'all', label: '', tone: 'answer', marks }] }] };
}

/**
 * Which block each mark takes. `was` holds the payments each block had last, so a payment keeps its block from one picture to
 * the next. Marks that are new take the free ones, from left to right.
 */
export function seat(marks: PlacedMark[], was: readonly (readonly string[])[]): number[] {
  const owner = new Map(was.flatMap((ids, slot) => ids.map((id) => [id, slot] as const)));
  const taken = new Set<number>();
  const seats = marks.map((m) => {
    const slot = m.ids.map((id) => owner.get(id)).find((n) => n !== undefined && !taken.has(n));
    if (slot !== undefined) taken.add(slot);
    return slot;
  });
  const free = Array.from({ length: MOST }, (_, i) => i).filter((i) => !taken.has(i));
  const late = marks.map((_, i) => i).filter((i) => seats[i] === undefined).sort((a, b) => marks[a].x - marks[b].x || marks[b].y - marks[a].y);
  late.forEach((i, n) => { seats[i] = free[Math.floor((n * free.length) / late.length)]; });
  return seats as number[];
}

/* From here on, it is about questions. */

/** The name of a part or a reason under the picture, and of each side of a comparison in front of it. */
export type Names = { part: (p: Part | Mover, by: By | 'reason') => string; side: (d: Versus, which: 0 | 1) => string };
type Versus = Extract<Drawn, { as: 'versus' }>;
type Split = Extract<Drawn, { as: 'split' }>;
const MOST_PARTS = 4;

/** Every payment a question is about, the earliest first. */
export function paymentsOf(of: Money, l: Ledger, now: Date): string[] {
  const d = draw({ as: 'list', of, order: 'latest' }, l, now);
  return d?.as === 'list' ? [...d.ids].reverse() : [];
}

/** The parts that get a row: four at most, and the last holds everything else. Of days and hours, only the largest. */
export function partsOf(d: Split): Part[] {
  if (d.by !== 'place' && d.by !== 'budget') return d.parts.filter((p) => p.key !== REST && p.key !== 'no_time').slice(0, 3);
  if (d.parts.length <= MOST_PARTS) return d.parts;
  const tail = d.parts.slice(MOST_PARTS - 1);
  return [...d.parts.slice(0, MOST_PARTS - 1), { key: REST, name: '', amount: sum(tail.map((p) => p.amount)), count: sum(tail.map((p) => p.count)), ids: tail.flatMap((p) => p.ids) }];
}
/** The same for what changed, the reason first: the largest change that goes the way the total went. */
export function moversOf(d: Versus): Mover[] {
  const known = d.movers.filter((m) => m.key !== REST);
  const more = (m: Mover) => (d.show === 'times' ? m.nowCount - m.beforeCount : m.now - m.before);
  const [a, b] = d.slices.map((x) => sizeOf(x, d.show));
  const main = known.find((m) => more(m) * (a - b) > 0) ?? known[0];
  if (!main) return d.movers;
  const all = [main, ...known.filter((m) => m !== main), ...d.movers.filter((m) => m.key === REST)];
  if (all.length <= MOST_PARTS) return all;
  const tail = all.slice(MOST_PARTS - 1);
  const add = (key: 'now' | 'before' | 'nowCount' | 'beforeCount') => sum(tail.map((m) => m[key]));
  const own = (ago: 0 | 1) => tail.flatMap((m) => (ago ? m.ids.slice(m.nowCount) : m.ids.slice(0, m.nowCount)));
  return [...all.slice(0, MOST_PARTS - 1), { key: REST, name: '', now: add('now'), before: add('before'), nowCount: add('nowCount'), beforeCount: add('beforeCount'), ids: [...own(0), ...own(1)] }];
}

/** Which picture shows an answer. Undefined when there is nothing to draw. */
export function pictureOf(d: Drawn, l: Ledger, now: Date, names: Names): Picture | undefined {
  const paid = new Map(l.spends.map((s) => [s.id, s]));
  const amount = (id: string) => paid.get(id)?.amount ?? 0;
  const time = (id: string) => Date.parse(paid.get(id)?.at ?? '');
  const counts = 'show' in d && d.show === 'times';
  const group = (key: string, label: string, tone: Tone, ids: string[], order: 'largest' | 'earliest' | 'given' = 'largest'): Group => {
    const here = ids.filter((id) => amount(id) > 0);
    if (order !== 'given') here.sort((a, b) => (order === 'largest' ? amount(b) - amount(a) : time(a) - time(b)));
    return { key, label, tone, marks: here.map((id) => ({ ids: [id], size: counts ? 1 : amount(id) })) };
  };
  const some = (p: Picture) => (p.lanes.some((x) => x.groups.some((g) => g.marks.length)) ? p : undefined);
  const line = (groups: Group[], rest?: string) => some({ how: 'beside', lanes: [{ key: 'all', groups }], ...(rest && { rest }) });
  const REST_PART: Part = { key: REST, name: '', amount: 0, count: 0, ids: [] };

  if (d.as === 'list') return line([group('listed', '', 'answer', d.ids.slice(0, LISTED), 'given'), group(REST, '', 'rest', d.ids.slice(LISTED), 'given')]);
  if (d.as === 'sum') {
    const blocks = blocksIn(d.sum);
    const equal = (n: number): Mark[] => Array.from({ length: n }, () => ({ ids: [], size: 1 }));
    if (blocks) return { how: 'end_to_end', low: true, lanes: [{ key: 'all', groups: [{ key: 'share', label: '', tone: 'answer', marks: equal(blocks.lit) }, { key: REST, label: '', tone: 'rest', marks: equal(blocks.all - blocks.lit) }] }] };
    return line([group('all', '', 'answer', d.ids, 'earliest')]);
  }
  if (d.as === 'repeats') return line(d.list.map((r, i) => group(r.key, r.name, i === 0 ? 'answer' : i === 1 && d.list.length > 2 ? 'near' : 'rest', r.ids)), names.part(REST_PART, 'place'));
  if (d.as === 'odd') return line([group('odd', '', 'answer', d.found.flatMap((x) => x.ids), 'given')]);
  if (d.as === 'total') return line([group('all', '', 'answer', paymentsOf(d.of, l, now), 'earliest')]);
  if (d.as === 'forecast') return line([group('all', '', 'answer', d.ids, 'earliest')]);
  if (d.as === 'versus') {
    // Two months that can't be held against each other are no comparison, so only what they asked about is drawn.
    if (!d.whole) return line([group('all', '', 'answer', d.slices[0].ids, 'earliest')]);
    const [main, ...others] = moversOf(d);
    const next = others.length === 1 ? others[0] : { ...REST_PART };
    return some({ how: 'end_to_end', lanes: d.slices.map((x, i) => {
      const lane = { key: String(i), label: names.side(d, i as 0 | 1) };
      // Two different things have no reason between them: one is in colour, and the other beside it.
      if (!main) return { ...lane, groups: [group(lane.key, '', i ? 'rest' : 'answer', x.ids)] };
      const own = new Set(x.ids);
      const of = (all: Mover[]) => all.flatMap((m) => m.ids).filter((id) => own.has(id));
      return { ...lane, ...(i && { soft: true }), groups: [group(main.key, names.part(main, 'reason'), 'answer', of([main])), group(next.key, names.part(next, 'reason'), 'rest', of(others))] };
    }) });
  }
  if (d.as === 'split' && (d.by === 'place' || d.by === 'budget')) {
    const parts = partsOf(d);
    return line(parts.map((p, i) => group(p.key, names.part(p, d.by), i === 0 ? 'answer' : i === 1 && parts.length > 2 ? 'near' : 'rest', p.ids)), names.part(REST_PART, d.by));
  }
  // A cycle or a calendar: every step has its place, with or without payments.
  const by = d.as === 'months' ? 'month' : d.by;
  const ids = d.as === 'months' ? [] : d.parts.flatMap((p) => p.ids);
  const steps: { key: string; ids: string[] }[] = [];
  if (d.as === 'months') steps.push(...d.months);
  else if (d.by === 'month') steps.push(...d.parts.filter((p) => p.key !== REST).sort((a, b) => (a.key < b.key ? -1 : 1)));
  else if (d.by === 'hour') for (const key of DAY_PARTS) { const own = d.parts.find((p) => p.key === key)?.ids ?? []; if (own.length || key !== 'no_time') steps.push({ key, ids: own }); }
  else if (d.by === 'weekday') for (const n of [1, 2, 3, 4, 5, 6, 0]) steps.push({ key: String(n), ids: ids.filter((id) => new Date(time(id)).getDay() === n) });
  else if (d.by === 'day') {
    const [from, to] = range(d.of.period, d.of.span, now);
    const days = Math.round((to.getTime() - from.getTime()) / 86_400_000);
    // Longer than a month, one column stands for several days.
    const each = Math.ceil(days / 31);
    for (let n = 0; n < days; n += each) {
      const [a, b] = [n, n + each].map((x) => new Date(from.getFullYear(), from.getMonth(), from.getDate() + x));
      steps.push({ key: dayKey(a), ids: ids.filter((id) => { const t = time(id); return t >= a.getTime() && t < b.getTime(); }) });
    }
  }
  const total = steps.map((s) => (s.key === 'no_time' ? 0 : sum(s.ids.map((id) => (counts ? 1 : amount(id))))));
  const most = total.indexOf(Math.max(...total));
  return some({ how: 'stacked', lanes: [{ key: 'all', groups: steps.map((s, i) => group(s.key, names.part({ ...REST_PART, key: s.key }, by), i === most ? 'answer' : 'rest', s.ids)) }] });
}

/** The budget that everything in colour belongs to, if it is one. */
export function budgetOf(d: Drawn, picture: Picture, l: Ledger): string | undefined {
  const known = (id?: string) => l.categories.find((c) => c.id === id)?.id;
  if (d.of.budget) return known(d.of.budget);
  const lit = picture.lanes.flatMap((x) => x.groups.filter((g) => g.tone === 'answer'));
  if (d.as === 'split' && d.by === 'budget') return known(lit[0]?.key);
  const ids = new Set(d.as === 'sum' ? d.ids : lit.flatMap((g) => g.marks.flatMap((m) => m.ids)));
  const budgets = new Set(l.spends.filter((s) => ids.has(s.id)).map((s) => s.categoryId));
  return budgets.size === 1 ? known([...budgets][0]) : undefined;
}
