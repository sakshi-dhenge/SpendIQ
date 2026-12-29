import type { Part } from '../../brain/story.ts';
import { bookOf, groupOf } from '../../core/book.ts';
import type { PlacedMark } from '../../core/marks.ts';
import type { Category, Spend } from '../../core/types.ts';
import { c, categoryColour, partColour } from '../../ui/tokens.ts';

/** Red, green, blue and how solid it is. */
export type Paint = [number, number, number, number];
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const mixed = (from: string, to: string, by: number, alpha = 1): Paint => { const [a, b] = [rgb(from), rgb(to)]; return [0, 1, 2].map((i) => Math.round(a[i] + (b[i] - a[i]) * by)).concat(alpha) as Paint; };

const solid = (colour: string, alpha = 1) => mixed(colour, colour, 0, alpha);

/**
 * How the marks of one part are coloured. A budget keeps its own colour through the whole story, between the light one of its
 * part of a bar and the dark one of its icon, so it holds on every page. What no budget covers is a grey, and money that would
 * be kept is the green of everything saved.
 */
export function paintFor(part: Part, { spends, categories }: { spends: Spend[]; categories: Category[] }): (m: PlacedMark, /** Among everything too small for a name. */ rest?: boolean) => Paint {
  // `REST` is a payment the sentence isn't about: a soft ink, which reads on the backdrop and on the page it ends in.
  const [INK, SAVED, REST] = [solid(c.ink), solid(c.saved), solid(c.ink, 0.34)];
  const { byId } = bookOf(spends);
  const own = (id: string): Paint => {
    const e = byId.get(id);
    const key = e ? groupOf(e, categories) : 'unsorted';
    const icon = categories.find((k) => k.id === key)?.icon;
    if (icon && partColour[icon]) return mixed(categoryColour[icon].fg, partColour[icon], 0.3);
    return mixed(partColour[icon ?? key] ?? partColour.local, c.ink, 0.35);
  };
  const hasBudget = (id: string) => { const e = byId.get(id); return !!e && categories.some((k) => k.id === groupOf(e, categories) && partColour[k.icon]); };
  return (m, rest) => {
    const colour = m.ids.length ? own(m.ids[0]) : INK;
    const soft = (p: Paint): Paint => (m.soft ? [p[0], p[1], p[2], p[3] * 0.6] : p);
    // This month against the last: with no one reason, all of this month stands in ink.
    if (part.is === 'changed' && !part.picture.lanes.some((l) => l.groups.some((g) => g.tone === 'answer' && g.marks.length))) return m.soft ? REST : INK;
    if (part.is === 'where' ? rest : m.tone === 'rest') return soft(REST);
    if (part.is === 'all') return INK;
    if (part.is === 'next') return m.tone === 'answer' ? SAVED : colour;
    // The grey of money no budget covers is too near the grey of everything else, so what the sentence is about stands in ink.
    if (part.is !== 'where' && m.tone === 'answer' && !(m.ids.length && hasBudget(m.ids[0]))) return soft(INK);
    return soft(colour);
  };
}
