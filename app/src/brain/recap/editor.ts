import type { Lang } from '../../core/types.ts';
import { caption } from '../../i18n/recap/features.ts';
import { lineHolds } from '../story.ts';
import type { Inside, Recap } from './types.ts';
import type { Offer, Picked, RecapAsk } from './wire.ts';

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

/** A strong observation first, different kinds of evidence, then what they passed up and their goal. */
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
  for (const p of all) if (chosen.length < 5 && !chosen.includes(p)) chosen.push(p);
  const end = (p: Inside) => p.is === 'goal' ? 2 : p.is === 'veto' ? 1 : 0;
  return chosen.sort((a, b) => end(a) - end(b));
}

export const offerFor = (r: Recap, lang: Lang): Offer[] => candidates(r).map(p => ({
  id: idOf(p), weight: Math.min(100, Math.round(weight(p))), ...caption(p, r.at, lang),
}));

// A number keeps its unit and its place, even if a second number happens to be in the sentence.
const figures = (s: string) => (s.match(/₹?\d[\d,]*(?:\.\d+)?%?/g) ?? []).map(x => x.replaceAll(',', '')).join('|');
const wrong = /[−+]|-\s*[₹\d]|\p{Extended_Pictographic}|\b(saved|save|must|should|need|spent too|waste|only you|great|deserve|missed)\b|बचाए|बचत|बचाया|तुम |तू |चाहिए|हवे|पाहिजे|[?@!<>\n]/iu;
const tokens = (s: string): string[] => s.toLowerCase().match(/[\p{L}\p{M}]+/gu) ?? [];
const connectors = tokens('the a an of on for to in that this at and your were was is came total went with across you paid payments आपका आपके आपकी आपने के का की में और पर यह से ने लिए हुए कुल तुम्ही तुमचा तुमचे तुमच्या ही या आणि मध्ये ते च्या ची चा एकूण झाले काळात आता');
const synonyms: Record<string, string> = {
  goal: 'progress target मंज़िल प्रगती वाटचाल', repeat: 'repeat recurring repeats repeated दोहराई पुन्हा',
  gap: 'gap orders order break अंतर विराम ऑर्डरमधली उसंत', baskets: 'groceries totals delivery shopping किराना किराणा',
  journeys: 'rides cabs trips सफ़र प्रवास', weekend: 'weekends weekday weekdays shop totals',
  busy: 'busiest day date places', clock: 'night morning hours', orders: 'apps restaurants bills',
  three: 'largest payments मोठ्या पेमेंट्सचा वाटा', halfway: 'half spending', loyal: 'regular visits', leak: 'smaller amounts पेमेंट्स',
  danger: 'peak time spending',
};
function checked(fact: Offer, got: unknown, lang: Lang, title = false): string | undefined {
  const own = title ? fact.title : fact.line;
  if (typeof got !== 'string' || got.length > (title ? 24 : 110) || wrong.test(got) || got === own) return;
  if (!lineHolds(own, got, lang, [], title ? 1 : 4) || figures(own) !== figures(got)) return;
  const words = tokens(own);
  if (title) words.push(...tokens(synonyms[fact.id] ?? ''));
  if (title && fact.id === 'veto' && !/not spent|नहीं|नाही/i.test(got)) return;
  const said = tokens(got);
  if (!said.length || said.some(w => !words.includes(w) && !connectors.includes(w))) return;
  if (!title && words.some(w => !connectors.includes(w) && !said.includes(w))) return;
  if (title && !said.some(w => words.includes(w) && !connectors.includes(w))) return;
  return got.trim();
}

/** Never accept a page the phone did not offer. A bad line costs just that line. */
export function readPicks(ask: RecapAsk, reply: unknown): Picked[] {
  const pages = (reply as { pages?: unknown } | null)?.pages;
  if (!Array.isArray(pages) || pages.length > 8) return [];
  const picks: Picked[] = [];
  for (const page of pages) {
    const fact = ask.facts.find(f => f.id === page?.id);
    if (!fact || picks.some(p => p.id === fact.id)) continue;
    picks.push({ id: fact.id, title: checked(fact, page.title, ask.lang, true), line: checked(fact, page.line, ask.lang) });
  }
  return picks.length >= 5 ? picks : [];
}

export function edition(r: Recap, picks: Picked[] = []): Recap {
  const all = candidates(r);
  const edited = picks.flatMap(({ id, ...edit }) => {
    const p = all.find(x => idOf(x) === id);
    if (!p) return [];
    return [edit.title || edit.line ? { ...p, edit: { ...(edit.title && { title: edit.title }), ...(edit.line && { line: edit.line }) } } : p];
  });
  return { ...r, pages: [r.pages[0], ...(edited.length >= 5 ? edited : local(all)), r.pages.at(-1)!] };
}
