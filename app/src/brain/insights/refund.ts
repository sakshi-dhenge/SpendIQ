import { dayKey, inMonth } from '../../core/money.ts';
import { DAY, nameOf, named } from './look.ts';
import type { Rule } from './types.ts';

const DAYS = 7;
const LEAST = 100;

/** Money that came back in the last days. */
export const refund: Rule = {
  kind: 'refund',
  look(l, now) {
    return l.spends.filter((s) => s.refunded).flatMap((s) => {
      // The id of a refund is the moment it came and how much it was.
      const [at, amount] = s.refunded?.ids.at(-1)?.split('-').map(Number) ?? [];
      if (!(amount >= LEAST) || !named(s) || at > +now || +now - at > DAYS * DAY) return [];
      const c = inMonth(s.at, now) && !s.shared ? l.categories.find((k) => k.id === s.categoryId) : undefined;
      const on = dayKey(new Date(at));
      return [{ id: `refund:${s.id}`, kind: 'refund', ...(c && { about: c.id }), facts: { amount, place: nameOf(s), budget: c?.id ?? '', budgetName: c?.name ?? '' }, proof: [s.id], on, go: `/payment?id=${encodeURIComponent(s.id)}` }];
    });
  },
};
