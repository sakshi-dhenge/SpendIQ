import type { AheadPage, CoverPage, DecidePage, HabitPage, Page, Recap, StoryPage, UnboughtPage } from '../../../brain/recap/index.ts';
import { longDate, monthName, rupees } from '../../../core/format.ts';
import type { Lang } from '../../../core/types.ts';
import { itemWords } from '../../../i18n/items.ts';
import { magazineCopy } from '../../../i18n/recap/magazine.ts';
import { beachIn, isHeadphones, isSunglasses } from './match.ts';

export type PictureName = 'headphones' | 'bowl' | 'sunglasses' | 'coconut';
/** `head` are the lines of the headline and `lines` the sentences under it. Without a `picture` the page is type alone. */
export type Told = { head: string[]; lines: string[]; picture?: PictureName; /** On the cover: what else is inside. */ points?: string[]; /** On the cover: how many payments, and what they came to. */ all?: string[] };

const FAR = 300 * 86_400_000;
const POINTS = 2;
/** In their words, or in their language when it is a common thing. */
const named = (lang: Lang, item: string | undefined) => item && itemWords(lang, item);
const months = (r: Recap, lang: Lang) => ({ now: monthName(r.at, lang), before: monthName(new Date(r.at.getFullYear(), r.at.getMonth() - 1, 1), lang), soFar: r.soFar });
const dateOf = (d: Date, r: Recap, lang: Lang) => longDate(d, lang) + (+d - +r.at > FAR ? ` ${d.getFullYear()}` : '');
const beach = (goal: string, lang: Lang) => { const x = beachIn(goal); return x === 'Goa' && lang !== 'en-IN' ? 'गोवा' : x; };

/** A long name of two words or more stands on two lines, so that it can be larger. */
export function twoLines(name: string, longest = 13): string[] {
  if (name.length <= longest || !name.includes(' ')) return [name];
  const words = name.split(' ');
  const cuts = words.slice(1).map((_, i) => [words.slice(0, i + 1).join(' '), words.slice(i + 1).join(' ')]);
  return cuts.reduce((a, b) => (Math.max(...b.map((x) => x.length)) < Math.max(...a.map((x) => x.length)) ? b : a));
}

/** What the cover doesn't say: this month against the last one without its largest payment. */
function storyOf(p: StoryPage, r: Recap, lang: Lang): Told {
  const say = magazineCopy[lang];
  return { head: [rupees(p.without.more), say.more], lines: [say.without({ ...p.big, item: named(lang, p.big.item) }, months(r, lang))] };
}

const isLate = (p: HabitPage) => p.of === 'orders' && (p.late ?? 0) * 2 > p.count;
function habitOf(p: HabitPage, r: Recap, lang: Lang): Told {
  const say = magazineCopy[lang];
  if (p.of === 'cabs') return { head: [String(p.count), ...say.cabs], lines: [say.sum(p.spent), say.metro(p.metro.count, p.metro.spent)] };
  return { picture: 'bowl', head: isLate(p) ? say.dinner : say.food, lines: [say.orders(p.count, months(r, lang)), p.late && isLate(p) ? say.late(p.late) : say.sum(p.spent)] };
}

function unboughtOf(p: UnboughtPage, lang: Lang): Told {
  const [say, x] = [magazineCopy[lang], p.largest];
  const quiet = p.quiet.length > 0;
  return {
    ...(isSunglasses(x.item) && { picture: 'sunglasses' as const }), head: say.saidNo,
    lines: [say.refused(named(lang, x.item), x.amount, x.on, quiet), ...(!quiet && p.count > 1 ? [say.oneOf(p.count)] : [])],
  };
}

export function decideOf({ charge, opened }: DecidePage, lang: Lang, standing: 'open' | 'kept' | 'cancelled' = 'open'): Told {
  const say = magazineCopy[lang];
  return {
    head: standing === 'kept' ? say.keeping : standing === 'cancelled' ? say.stopped : say.keep,
    lines: standing === 'cancelled' ? [charge.merchant] : [say.renews(charge.merchant, charge.amount, charge.inDays, charge.on), ...(opened && standing === 'open' ? [say.opened(opened)] : [])],
  };
}

function aheadOf({ end, fewer, ways }: AheadPage, r: Recap, lang: Lang): Told {
  const say = magazineCopy[lang];
  const then = fewer && ways ? [say.fewer(fewer.count, fewer.keeps)] : [];
  if (end.how === 'left') return { head: [rupees(end.left), ...say.left], lines: [say.inBudgets(monthName(r.at, lang)), ...then] };
  const [on, place] = [dateOf(end.on, r, lang), beach(end.goal, lang)];
  const when = end.how === 'early' ? say.early(end.days) : say.onTrack;
  const lines = [end.how === 'early' ? say.arrives(on, end.skips) : say.likely(on), ...then];
  return place ? { picture: 'coconut', head: [place, when.join(' ')], lines } : { head: [...twoLines(end.goal), ...when], lines };
}

/** What else is inside, for the cover. */
function pointsOf(r: Recap, lead: Page, lang: Lang): string[] {
  const { points } = magazineCopy[lang];
  const say = (p: Page): string[] => {
    if (p.is === lead.is) return [];
    if (p.is === 'habit') return [p.of === 'cabs' ? points.cabs : isLate(p) ? points.dinner : points.food];
    if (p.is === 'unbought') return [points.left(isSunglasses(p.largest.item) ? named(lang, p.largest.item) : undefined)];
    if (p.is === 'ahead' && p.end.how === 'early') return [points.ahead(beach(p.end.goal, lang) ?? p.end.goal, p.end.days)];
    return [];
  };
  return r.pages.flatMap(say).slice(0, POINTS);
}

function leadOf(p: Page, r: Recap, lang: Lang): Told {
  const [say, m] = [magazineCopy[lang], months(r, lang)];
  switch (p.is) {
    case 'story':
      if (isHeadphones(p.big.item)) return { picture: 'headphones', head: say.blame, lines: [say.blamed(p.big.amount, p.less, m)] };
      return { head: [...say.onePayment, rupees(p.big.amount)], lines: [say.paidOnce({ ...p.big, item: named(lang, p.big.item) }, p.less, m)] };
    case 'habit': return { head: [String(p.count), ...(p.of === 'cabs' ? say.cabs : say.foodOrders)], lines: [say.cameTo(p.spent, p.of === 'cabs')] };
    case 'unbought': return { head: [String(p.count), ...say.passedOn(p.count)], lines: [say.passedLine(m)] };
    case 'decide': return decideOf(p, lang);
    case 'ahead': return { ...aheadOf(p, r, lang), picture: undefined };
    case 'cover': return leadOf(p.lead, r, lang);
  }
}
const coverOf = (p: CoverPage, r: Recap, lang: Lang): Told => ({ ...leadOf(p.lead, r, lang), points: pointsOf(r, p.lead, lang), all: magazineCopy[lang].all(p.count, p.total) });

export function tell(p: Page, r: Recap, lang: Lang): Told {
  switch (p.is) {
    case 'cover': return coverOf(p, r, lang);
    case 'story': return storyOf(p, r, lang);
    case 'habit': return habitOf(p, r, lang);
    case 'unbought': return unboughtOf(p, lang);
    case 'decide': return decideOf(p, lang);
    case 'ahead': return aheadOf(p, r, lang);
  }
}

/** The page aloud: the headline as one sentence, then what stands under it. */
export function aloud({ head, lines, all }: Told, lang: Lang): string {
  const ended = (s: string) => (/[.?!।]$/.test(s) ? s : `${s}${lang === 'hi-IN' ? '।' : '.'}`);
  return [ended(head.join(' ')), ...(all ? [ended(all.join(' '))] : []), ...lines].join(' ');
}
