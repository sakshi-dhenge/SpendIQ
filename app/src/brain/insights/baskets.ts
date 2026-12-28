import { placeFor } from '../../core/merchants.ts';
import { paidOf } from '../../core/share.ts';
import type { Spend } from '../../core/types.ts';
import { easing, ids, tens, thisMonth } from './look.ts';
import type { Rule } from './types.ts';

const MANY = 6;
const SMALL = 400;
const isSmall = (s: Spend) => placeFor(s)?.kind === 'quick' && paidOf(s) <= SMALL;

/** Many small deliveries from the quick grocery apps. What the fees came to isn't in a payment, so no saving is claimed. */
export const baskets: Rule = {
  kind: 'baskets',
  look(l, now) {
    const rows = thisMonth(l, now).filter(isSmall);
    if (rows.length < MANY || easing(l, now, isSmall, rows.length)) return [];
    const all = rows.reduce((n, s) => n + paidOf(s), 0);
    return [{ id: 'baskets', kind: 'baskets', about: 'groceries', facts: { count: rows.length, all, each: tens(all / rows.length) }, proof: ids(rows), go: '/category/groceries' }];
  },
};
