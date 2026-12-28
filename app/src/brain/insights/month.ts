import { hasForeignSpend } from '../../core/accounts.ts';
import { categoryState, dayKey, type Payment } from '../../core/money.ts';
import { stateAt } from '../../core/pace.ts';
import { isUnsorted } from '../../core/where.ts';
import type { Rule } from './types.ts';
import { byThisDay, ids, thisMonth, total } from './look.ts';

/** Before this day one shop visit decides the difference. */
const FROM_DAY = 10;
const LEAST = 500;
const PART = 0.2;
/** What nobody has sorted may make up this much of a difference, and no more. */
const DOUBT = 0.25;

const unsorted = (rows: Payment[]) => total(rows.filter(isUnsorted));

/**
 * A budget well below or above the last two months, each up to this same day. Above is only said when it is also going fast
 * for its budget, because what fits the month is never questioned. Below is no good news while that budget is over.
 */
export const month: Rule = {
  kind: 'month',
  look(l, now) {
    if (now.getDate() < FROM_DAY) return [];
    const [one, two] = [byThisDay(l, now, 1), byThisDay(l, now, 2)];
    const rows = thisMonth(l, now);
    if (!one || !two || !rows.length) return [];
    // A price in dollars isn't in any of these sums, so they can't be held against each other.
    if ([0, 1, 2].some((back) => hasForeignSpend(l.told ?? [], new Date(now.getFullYear(), now.getMonth() - back, 1)))) return [];
    const days = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    const gone = Math.min(1, (now.getDate() - 1 + now.getHours() / 24 + now.getMinutes() / 1440) / days);
    const [mayAdd, mayHaveBeen] = [unsorted(rows), Math.round((unsorted(one) + unsorted(two)) / 2)];
    const found = l.categories.flatMap((c) => {
      const [mine, a, b] = [rows, one, two].map((x) => x.filter((s) => s.categoryId === c.id));
      const [spent, usual] = [total(mine), Math.round((total(a) + total(b)) / 2)];
      const st = categoryState(c, l.spends, now);
      const state = stateAt(st.limit > 0 ? st.spent / st.limit : 0, gone);
      const less = spent < Math.min(total(a), total(b)) && state !== 'over';
      const more = spent > Math.max(total(a), total(b)) && state !== 'on';
      const by = Math.abs(usual - spent);
      if (!(less || more) || !usual || by < Math.max(LEAST, usual * PART) || (less ? mayAdd : mayHaveBeen) > by * DOUBT) return [];
      return [{ id: `month:${less ? 'less' : 'more'}:${c.id}`, kind: 'month', about: c.id, facts: { way: less ? 'less' : 'more', by, spent, usual, budget: c.id, budgetName: c.name }, proof: ids(mine), on: dayKey(now), go: `/category/${c.id}` }];
    }).sort((a, b) => b.facts.by - a.facts.by);
    return ['more', 'less'].flatMap((way) => found.find((x) => x.facts.way === way) ?? []);
  },
};
