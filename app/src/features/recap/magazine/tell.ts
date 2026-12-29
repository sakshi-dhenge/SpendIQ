import type { BadgePage, GoalPage, LeakPage, Page, Recap, VetoPage } from '../../../brain/recap/index.ts';
import { monthName, rupees, weekdayName } from '../../../core/format.ts';
import type { Lang } from '../../../core/types.ts';
import { itemWords } from '../../../i18n/items.ts';
import { display } from '../../../i18n/recap/features.ts';
import { magazineCopy } from '../../../i18n/recap/magazine.ts';
import { skipAmount, withTail } from '../../../i18n/skips.ts';
import { beachIn } from './match.ts';

export type PictureName = 'bag' | 'cone' | 'bowl' | 'tap' | 'trophy' | 'coconut' | 'rosette';
/** `name` is what the page is called, small above everything. `head` are the lines of the headline, `print` is a large and a small line on the thing itself, and `lines` are the sentences below, the first of them the strongest. Without a `picture` the page is type alone. */
export type Told = { name?: string; head: string[]; print?: [string, string]; lines: string[]; picture?: PictureName; /** The picture is of something they paid for or save for, so it has to say that it isn't theirs. */ ofTheirs?: true };

/** A long name of two words or more stands on two lines, so that it can be larger. */
export function twoLines(name: string, longest = 13): string[] {
  if (name.length <= longest || !name.includes(' ')) return [name];
  const words = name.split(' ');
  const cuts = words.slice(1).map((_, i) => [words.slice(0, i + 1).join(' '), words.slice(i + 1).join(' ')]);
  return cuts.reduce((a, b) => (Math.max(...b.map((x) => x.length)) < Math.max(...a.map((x) => x.length)) ? b : a));
}

function leakOf(p: LeakPage, lang: Lang): Told {
  const say = magazineCopy[lang];
  return { picture: 'tap', name: say.leak, head: [say.drip, rupees(p.spent)], lines: [say.small(p.count, p.under), p.places.length ? say.places(p.places.map((x) => x.name)) : say.noTravel] };
}

function vetoOf(p: VetoPage, lang: Lang): Told {
  const say = magazineCopy[lang];
  const largest = p.skips.filter((s) => s.item).sort((a, b) => b.amount - a.amount)[0];
  const more = p.cancelled.length ? [say.cancelled(p.cancelled.map((x) => x.name))] : largest && p.skips.length > 1 ? [say.largest(itemWords(lang, largest.item!), skipAmount(lang, largest))] : [];
  return { picture: 'trophy', name: say.veto, head: [rupees(p.amount), withTail(lang, p.how, say.unspent)], lines: [say.saidNo(p.count), ...more] };
}

/** Never 100 before it is all there. */
export const percentOf = (part: number) => (part >= 1 ? 100 : Math.min(99, Math.round(part * 100)));
function goalOf(p: GoalPage, lang: Lang): Told {
  const say = magazineCopy[lang];
  const found = beachIn(p.goal);
  const place = found === 'Goa' && lang !== 'en-IN' ? 'गोवा' : found;
  const lines = [say.saved(p.saved, p.target), say.from(p.fromPlan, p.fromSkips)];
  const there = say.there(percentOf(p.now));
  return place ? { picture: 'coconut', ofTheirs: true, name: say.goal, head: [place, there], lines } : { name: say.goal, head: [...twoLines(p.goal), there], lines };
}

function badgeOf(p: BadgePage, r: Recap, lang: Lang): Told {
  const say = magazineCopy[lang];
  const { name, mark, why } = say.who(p.who, p.count, p.of ?? p.count);
  return { picture: 'rosette', name: say.badge(monthName(r.at, lang)), head: name, print: [String(p.count), mark], lines: [why] };
}

export function tell(p: Page, r: Recap, lang: Lang): Told {
  const own = original(p, r, lang);
  if (p.is === 'feature' || !('edit' in p) || !p.edit) return own;
  return { ...own, name: p.edit.title ?? own.name, lines: p.edit.line ? [p.edit.line, ...own.lines.slice(1)] : own.lines };
}

function original(p: Page, r: Recap, lang: Lang): Told {
  const say = magazineCopy[lang];
  switch (p.is) {
    case 'feature': {
      const d = display(p, r.at, lang);
      return { head: [...twoLines(d.title), d.hero], lines: [d.line] };
    }
    case 'headline': {
      const months = { now: monthName(r.at, lang), before: monthName(new Date(r.at.getFullYear(), r.at.getMonth() - 1, 1), lang), ...(r.soFar && { till: p.till }) };
      return { picture: 'bag', head: [months.now], print: [rupees(p.total), say.payments(p.count)], lines: [say.versus(p.before, months)] };
    }
    case 'danger': return { picture: 'cone', name: say.danger, head: [say.weekday(weekdayName(p.weekday, lang)), say.hours(p.from, p.to)], lines: [say.part(p.percent), say.partOf(p.spent, p.of)] };
    case 'loyal': {
      const [visits, lines] = [say.visits(p.visits, p.food), [say.each(p.spent, p.each)]];
      return p.food ? { picture: 'bowl', ofTheirs: true, name: say.loyal, head: [p.shop, visits], lines } : { name: say.loyal, head: [...twoLines(p.shop), visits], lines };
    }
    case 'leak': return leakOf(p, lang);
    case 'veto': return vetoOf(p, lang);
    case 'goal': return goalOf(p, lang);
    case 'badge': return badgeOf(p, r, lang);
  }
}

/** The page aloud: its name, the headline, what stands on the thing, and the sentences below. */
export function aloud({ name, head, print, lines }: Told, lang: Lang): string {
  const ended = (s: string) => (/[.?!।]$/.test(s) ? s : `${s}${lang === 'hi-IN' ? '।' : '.'}`);
  // What stands on the badge is said again in the sentence below it.
  const on = print && !name ? [print.join(', ')] : [];
  return [...(name ? [name] : []), head.join(', '), ...on, ...lines].map(ended).join(' ');
}
