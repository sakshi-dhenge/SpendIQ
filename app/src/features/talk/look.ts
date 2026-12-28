import type { Card, Turn } from '../../ai/agent/types.ts';
import type { Ledger } from '../../core/ask.ts';
import { DAYS_SHORT, monthShort } from '../../core/format.ts';
import type { Names } from '../../core/marks.ts';
import { monthsBack, type Drawn, type Money } from '../../core/screen.ts';
import type { Lang } from '../../core/types.ts';
import { planCopy, whenWords } from '../../i18n/plan.ts';
import { partName, wordsFor } from '../../i18n/screen.ts';
import { shoppingCopy } from '../../i18n/shopping.ts';
import { talkCopy } from '../../i18n/talk.ts';
import { categoryWords } from '../../i18n/words.ts';

const monthOf = (of: Money, now: Date, lang: Lang, before = 0) => { const back = monthsBack(of, now); return back === undefined ? undefined : monthShort(new Date(now.getFullYear(), now.getMonth() - back - before, 1), lang); };

/** One side of a comparison in a word or two: whatever tells it from the other. */
export function sideName(d: Extract<Drawn, { as: 'versus' }>, which: 0 | 1, l: Pick<Ledger, 'categories'>, now: Date, lang: Lang): string {
  if (d.than === 'last_month') {
    const month = monthOf(d.of, now, lang, which) ?? '';
    // Both sides stop at the same day while the month isn't over, so the names say so.
    return monthsBack(d.of, now) === 0 && d.till < 31 ? `1–${d.till} ${month}` : month;
  }
  const [mine, other] = [d.slices[which].of, d.slices[1 - which].of];
  const differs = (k: keyof Money) => JSON.stringify(mine[k]) !== JSON.stringify(other[k]);
  const budget = l.categories.find((c) => c.id === mine.budget);
  if (mine.names && differs('names')) return mine.names.join(planCopy[lang].and);
  if (budget && differs('budget')) return categoryWords(lang, budget).name;
  if (mine.days && differs('days')) return talkCopy[lang].days[mine.days];
  if (mine.time && differs('time')) return partName({ key: mine.time, name: '', amount: 0, count: 0, ids: [] }, 'hour', l, lang);
  if (differs('period') || differs('span')) return monthOf(mine, now, lang) ?? whenWords(mine.period, mine.span, lang);
  return wordsFor({ as: 'total', of: mine, amount: 0, count: 0 }, { ...l, spends: [], skips: [], goal: { name: '', target: 0, startedOn: '', planDays: 0, picture: '' } } as Ledger, now, lang).lead;
}

/** Names under the blocks are short: "Fri", and the day of the month. */
export const namesIn = (l: Pick<Ledger, 'categories'>, now: Date, lang: Lang): Names => ({
  part: (p, by) => (by === 'weekday' ? DAYS_SHORT[lang][Number(p.key)] : by === 'day' ? String(Number(p.key.slice(8))) : p.key === 'no_time' ? talkCopy[lang].noTime : partName(p, by, l, lang)),
  side: (d, which) => sideName(d, which, l, now, lang),
});

/** The app's own time when a turn was asked, which is when its words are true. */
export const timeOf = (t: Pick<Turn, 'at'>) => new Date(t.at);
export const offersIn = (c: Extract<Card, { is: 'shops' }>) => [...(c.result.recommendation ? [c.result.recommendation] : []), ...c.result.others.filter((o) => !o.overLimit)];
