import type { Card, Turn } from '../../ai/agent/types.ts';
import type { Ledger } from '../../core/ask.ts';
import { monthShort, rupees } from '../../core/format.ts';
import type { Names } from '../../core/marks.ts';
import { leading, monthsBack, sizeOf, type Drawn, type Money } from '../../core/screen.ts';
import { DAYS_SHORT } from '../../core/format.ts';
import type { Lang } from '../../core/types.ts';
import { planCopy, whenWords } from '../../i18n/plan.ts';
import { leadingText, partName, wordsFor } from '../../i18n/screen.ts';
import { shoppingCopy } from '../../i18n/shopping.ts';
import { talkCopy } from '../../i18n/talk.ts';
import { categoryWords } from '../../i18n/words.ts';

const monthOf = (of: Money, now: Date, lang: Lang, before = 0) => { const back = monthsBack(of, now); return back === undefined ? undefined : monthShort(new Date(now.getFullYear(), now.getMonth() - back - before, 1), lang); };

/** One side of a comparison in a word or two: whatever tells it from the other. */
export function sideName(d: Extract<Drawn, { as: 'versus' }>, which: 0 | 1, l: Pick<Ledger, 'categories'>, now: Date, lang: Lang): string {
  if (d.than === 'last_month') return monthOf(d.of, now, lang, which) ?? '';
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

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/**
 * What leads an answer: an amount, or a name when they asked which day or what time. `after` finishes it, and `fold` is what is
 * left of it once the next question has come.
 */
export type Lead = { amount?: number; text?: string; after: string; fold: [what: string, answer: string] };
export function leadOf(d: Drawn, l: Ledger, now: Date, lang: Lang): Lead {
  const say = talkCopy[lang];
  const { lead } = wordsFor(d, l, now, lang);
  const counts = 'show' in d && d.show === 'times';
  const whole = leadingText(d, lang);
  if (d.as === 'sum') return { ...(d.unit ? { text: whole } : { amount: leading(d) }), after: lead, fold: [capital(d.title), whole] };
  // "What do I buy most often?" is answered by a name too.
  const top = d.as === 'split' && (d.by === 'weekday' || d.by === 'hour' || d.by === 'day' || (counts && d.by === 'place')) ? d.parts[0] : undefined;
  if (d.as === 'split' && top && top.key !== 'no_time') {
    const name = partName(top, d.by, l, lang);
    const text = d.by === 'weekday' ? say.weekday(name) : name;
    return { text, after: say.most(counts ? String(sizeOf(top, d.show)) : rupees(top.amount), whole, lead), fold: [capital(lead), text] };
  }
  return { ...(counts ? { text: whole } : { amount: leading(d) }), after: lead, fold: [capital(lead), whole] };
}

/** The app's own time when a turn was asked, which is when its words are true. */
export const timeOf = (t: Pick<Turn, 'at'>) => new Date(t.at);
export const offersIn = (c: Extract<Card, { is: 'shops' }>) => [...(c.result.recommendation ? [c.result.recommendation] : []), ...c.result.others.filter((o) => !o.overLimit)];
const inRupees = (paise: number) => rupees(Math.round(paise / 100));

/** An answer in one line, for when it has moved up and for the list of chats: the number, and what finishes it. */
export type Gist = { big?: string; after?: string };
/** The first sentence is the answer by itself, and the others explain it. */
export const answerIn = (say: string): [first: string, more: string] => {
  const [, first = '', more = ''] = /^(.+?[.?!।](?=\s|$))\s*([\s\S]*)$/.exec(say) ?? [];
  return first ? [first, more] : [say, ''];
};
export function gistOf(turn: Turn, l: Ledger): Gist {
  if (turn.lead) return { after: answerIn(turn.say)[0] };
  for (const c of turn.cards) {
    if (c.is === 'look') {
      const lead = leadOf(c.drawn, l, timeOf(turn), turn.lang);
      return { big: lead.text ?? rupees(lead.amount ?? 0), after: lead.after };
    }
    if (c.is === 'answer') return c.a.after ? { big: c.a.headline, after: c.a.after } : { after: c.a.headline };
    if (c.is === 'shops') {
      const best = c.result.recommendation;
      const cost = best && (best.total ?? best.goods);
      if (best && cost !== null) return { big: inRupees(cost!), after: shoppingCopy[turn.lang].at(best.shop, best.total === null) };
    }
    if (c.is === 'done') return { after: c.undone ? `${talkCopy[turn.lang].undone}: ${c.line}` : c.line };
  }
  return {};
}
