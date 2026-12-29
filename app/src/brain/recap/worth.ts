import { bookOf, isSpent, monthOf } from '../../core/book.ts';
import { noticedFrom } from '../../core/aboutNotice.ts';
import { matching } from '../../core/things.ts';
import { boughtOf, type When } from './look.ts';
import type { RecapLedger, WorthPage } from './types.ts';

const EARLIER = 2;
const sameWord = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

/**
 * The latest food or shopping with a name. One they also bought in earlier months goes first, because its prices have a story.
 * It is chosen without looking at their answer, so that opening the recap again never brings a second question.
 */
export function worth(l: RecapLedger, { at }: When): WorthPage | undefined {
  const asks = new Set(l.categories.filter((c) => c.icon === 'food' || c.icon === 'shopping').map((c) => c.id));
  const named = (bookOf(l.spends).months.get(monthOf(at)) ?? [])
    .filter((e) => isSpent(e) && e.ts <= +at && !!e.s.item?.trim() && asks.has(e.s.categoryId))
    .sort((a, b) => b.ts - a.ts);
  const start = new Date(at.getFullYear(), at.getMonth(), 1);
  const older = l.spends.filter((s) => new Date(s.at) < start && s.amount > 0 && s.source !== 'plan');
  const priced = named.map((e) => {
    const earlier = matching(e.s.item!, older).filter((s) => s.item).map((s) => ({ amount: s.amount, on: new Date(s.at) })).sort((a, b) => +a.on - +b.on);
    return { e, earlier: new Set(earlier.map((x) => monthOf(x.on))).size >= EARLIER ? earlier : [] };
  });
  const pick = priced.find((x) => x.earlier.length) ?? priced[0];
  if (!pick) return undefined;
  const item = pick.e.s.item!.trim();
  const said = noticedFrom({ spends: [], skips: [], categories: [], verdicts: l.verdicts ?? [] }, at)
    .flatMap((n) => {
      if (n.key !== 'worth' || !n.outOf || l.removed?.includes(`worth:${n.subject}`) || sameWord(n.subject, item)) return [];
      const agree = n.events ?? 0;
      return [{ subject: n.subject, yes: n.value === 'yes' ? agree : n.outOf - agree, of: n.outOf }];
    })
    .sort((a, b) => b.yes / b.of - a.yes / a.of);
  return { is: 'worth', bought: { ...boughtOf(pick.e.s), item }, earlier: pick.earlier, said };
}

/** What they answered about this purchase. An answer from before it was about another one. */
export function answerTo(page: WorthPage, verdicts: RecapLedger['verdicts'] = []): boolean | undefined {
  return verdicts.findLast((v) => sameWord(v.subject, page.bought.item) && new Date(v.at) >= page.bought.on)?.worth;
}
