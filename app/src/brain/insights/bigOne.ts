import { categoryState, dayKey } from '../../core/money.ts';
import { ids, nameOf, named, thisMonth, total } from './look.ts';
import type { Rule } from './types.ts';

/** With fewer, the budget is that payment. */
const LEAST = 3;

/** One payment alone took a budget over, so the rest of the month was fine. */
export const bigOne: Rule = {
  kind: 'big_one',
  look(l, now) {
    const month = thisMonth(l, now);
    return l.categories.flatMap((c) => {
      const { left } = categoryState(c, l.spends, now);
      const rows = month.filter((s) => s.categoryId === c.id);
      if (left >= 0 || rows.length < LEAST) return [];
      const top = rows.reduce((a, b) => (b.amount > a.amount ? b : a));
      const without = left + top.amount;
      if (without < 0 || top.amount * 2 < total(rows) || !named(top)) return [];
      const on = dayKey(new Date(top.at));
      return [{ id: `big_one:${c.id}`, kind: 'big_one', about: c.id, facts: { budget: c.id, budgetName: c.name, place: nameOf(top), amount: top.amount, without, on }, proof: ids([top]), on, go: `/category/${c.id}` }];
    });
  },
};
