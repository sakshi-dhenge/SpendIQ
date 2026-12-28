import { placeFor } from '../../core/merchants.ts';
import type { Spend } from '../../core/types.ts';
import { easing, ids, tens, thisMonth, total } from './look.ts';
import type { Rule } from './types.ts';

const MANY = 8;
const FEWER = 2;
const isOrder = (s: Spend) => placeFor(s)?.kind === 'food_app';

/** Food came by app many times this month. Two fewer is a change nobody has to think hard about. */
export const orders: Rule = {
  kind: 'orders',
  look(l, now) {
    const rows = thisMonth(l, now).filter(isOrder);
    if (rows.length < MANY || easing(l, now, isOrder, rows.length)) return [];
    const each = tens(total(rows) / rows.length);
    const saves = each * FEWER;
    return [{ id: 'orders', kind: 'orders', about: 'food', facts: { count: rows.length, all: total(rows), each, fewer: FEWER, saves }, saves, proof: ids(rows), go: '/category/food' }];
  },
};
