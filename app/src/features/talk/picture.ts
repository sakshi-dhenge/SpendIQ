import type { Ledger } from '../../core/ask.ts';
import { paymentsOf, pictureOf, place, together, type Box, type Picture } from '../../core/marks.ts';
import type { Drawn } from '../../core/screen.ts';
import type { CategoryIcon, Lang } from '../../core/types.ts';
import { c, categoryColour, partColour } from '../../ui/tokens.ts';
import { budgetOf } from '../../core/marks.ts';
import { namesIn } from './look.ts';

/** A budget's own colour, between the light one of its part of a bar and the dark one of its icon, so it holds on every sky. */
const colourOf = (icon: CategoryIcon) => {
  const [light, dark] = [partColour[icon] ?? partColour.local, categoryColour[icon].fg].map((x) => [1, 3, 5].map((i) => parseInt(x.slice(i, i + 2), 16)));
  return `#${dark.map((d, i) => Math.round(d + (light[i] - d) * 0.3).toString(16).padStart(2, '0')).join('')}`;
};

/** The payments of an answer with their colour, or nothing when it has none to draw. `start` has them side by side, before they gather. */
export function paintingOf(d: Drawn, l: Ledger, now: Date, lang: Lang): { picture: Picture; colour: string; start: () => Picture } | undefined {
  const picture = pictureOf(d, l, now, namesIn(l, now, lang));
  if (!picture) return undefined;
  const icon = l.categories.find((x) => x.id === budgetOf(d, picture, l))?.icon;
  return { picture, colour: icon ? colourOf(icon) : c.ink, start: () => together(picture, paymentsOf(d.of, l, now)) };
}
/** The same picture as a low strip: no names, and nothing written on it. */
export const thinned = (p: Picture, box: Omit<Box, 'text'>) => place({ ...p, lanes: p.lanes.map(({ label: _, ...l }) => ({ ...l, groups: l.groups.map((g) => ({ ...g, label: '' })) })) }, { ...box, text: 0 });
