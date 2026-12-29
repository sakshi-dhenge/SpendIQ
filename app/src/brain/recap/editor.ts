import { rupees } from '../../core/format.ts';
import { display } from '../../i18n/recap/features.ts';
import type { Inside, Recap } from './types.ts';
import type { Offer, RecapAsk } from './wire.ts';

const FEWEST = 5;

const idOf = (p: Inside) => p.is === 'feature' ? p.fact.id : p.is;
function weight(p: Inside): number {
  switch (p.is) {
    case 'danger': return 40 + p.percent;
    case 'loyal': return 43 + 4 * p.visits;
    case 'leak': return 36 + 2 * p.count;
    case 'veto': return 65 + 4 * p.count;
    case 'goal': return 60 + (p.now - p.was) * 100;
    case 'feature': return p.fact.weight;
  }
}

export function candidates(r: Recap): Inside[] {
  const original = r.pages.filter((p): p is Inside => p.is !== 'headline' && p.is !== 'badge' && p.is !== 'feature');
  return [...original, ...(r.extras ?? []).map((fact): Inside => ({ is: 'feature', fact }))]
    .sort((a, b) => weight(b) - weight(a));
}

/** What they passed up and their goal close a month, whoever chose the pages. */
const end = (p: Inside) => p.is === 'goal' ? 2 : p.is === 'veto' ? 1 : 0;
const closing = (pages: Inside[]) => [...pages].sort((a, b) => end(a) - end(b));

/** A strong observation first, then different kinds of evidence. */
function local(all: Inside[]): Inside[] {
  const chosen: Inside[] = [];
  const formats = new Set<string>();
  for (const p of all) {
    const id = idOf(p);
    const shape = ['clock', 'weekend', 'baskets', 'orders'].includes(id) ? 'pair' : id;
    if (formats.has(shape)) continue;
    formats.add(shape);
    chosen.push(p);
    if (chosen.length === 6) break;
  }
  for (const p of all) if (chosen.length < FEWEST && !chosen.includes(p)) chosen.push(p);
  return chosen;
}

/** What the editor reads of a page: fixed English words and figures, never the name of a shop, a goal or a skipped thing. */
function asOffered(p: Inside, at: Date): Omit<Offer, 'id' | 'weight'> {
  switch (p.is) {
    case 'feature': {
      const fact = p.fact.id === 'repeat' ? { ...p.fact, place: undefined } : p.fact;
      const { hero, title, line, rows } = display({ is: 'feature', fact }, at, 'en-IN');
      return { title, line, focus: fact.id === 'three' ? hero : [hero, ...(rows ?? []).map((r) => r.join(' '))].join(' · ') };
    }
    case 'danger': return { title: 'Peak hours', focus: `${p.percent}%`, line: `${rupees(p.spent)} of ${rupees(p.of)} on food and shopping went in these hours.` };
    case 'loyal': return { title: 'One shop, again and again', focus: String(p.visits), line: `${rupees(p.spent)} in all, about ${rupees(p.each)} each time.` };
    case 'leak': return { title: 'Small payments', focus: rupees(p.spent), line: `${p.count} payments under ${rupees(p.under)}, excluding travel.` };
    case 'veto': return { title: 'What they said no to', focus: String(p.count), line: 'So many times this month, and the money was not spent.' };
    case 'goal': return { title: 'Their goal', focus: rupees(p.target), line: `${rupees(p.saved)} of ${rupees(p.target)} is there now.` };
  }
}
export const offerFor = (r: Recap): Offer[] => candidates(r).map(p => ({ id: idOf(p), weight: Math.min(100, Math.round(weight(p))), ...asOffered(p, r.at) }));

/** The pages it chose, among those the phone offered. Too few tell no month. */
export function readPicks(ask: RecapAsk, reply: unknown): string[] {
  const pages = (reply as { pages?: unknown } | null)?.pages;
  if (!Array.isArray(pages) || pages.length > 8) return [];
  const picks = [...new Set(pages)].filter((id): id is string => ask.facts.some((f) => f.id === id));
  return picks.length >= FEWEST ? picks : [];
}

export function edition(r: Recap, picks: string[] = []): Recap {
  const all = candidates(r);
  const chosen = picks.flatMap((id) => all.find((p) => idOf(p) === id) ?? []);
  return { ...r, pages: [r.pages[0], ...closing(chosen.length >= FEWEST ? chosen : local(all)), r.pages.at(-1)!] };
}
