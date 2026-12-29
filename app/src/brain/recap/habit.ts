import { bookOf } from '../../core/book.ts';
import { placeFor } from '../../core/merchants.ts';
import { matching } from '../../core/things.ts';
import type { Ledger } from '../now.ts';
import type { Spend } from '../../core/types.ts';
import { cabs } from '../insights/cabs.ts';
import { byThisDay, thisMonth, total } from '../insights/look.ts';
import type { When } from './look.ts';
import type { CabsPage, HabitPage, OrdersPage } from './types.ts';

const MANY = 8;
export const LATE_FROM = 20;
const isOrder = (s: Spend) => placeFor(s)?.kind === 'food_app';
/** A dinner after midnight belongs to the evening before. */
const isLate = (s: Spend) => { const h = new Date(s.at).getHours(); return h >= LATE_FROM || h < 5; };

function orders(l: Ledger, { at }: When): OrdersPage | undefined {
  const rows = thisMonth(l, at).filter(isOrder);
  if (rows.length < MANY) return undefined;
  const { byId } = bookOf(l.spends);
  const timed = rows.every((s) => byId.get(s.id)?.part !== 'no_time');
  const before = byThisDay(l, at, 1)?.filter(isOrder);
  return {
    is: 'habit', of: 'orders', count: rows.length, spent: total(rows), till: at.getDate(),
    ...(timed && { late: rows.filter(isLate).length }), ...(before && { before: { count: before.length, spent: total(before) } }),
  };
}

function rides(l: Ledger, { at }: When): CabsPage | undefined {
  const [x] = cabs.look(l, at);
  if (!x) return undefined;
  const metro = matching('metro', thisMonth(l, at));
  const n = (key: string) => Number(x.facts[key]);
  return { is: 'habit', of: 'cabs', count: n('count'), spent: n('all'), each: n('each'), metro: { count: metro.length, spent: total(metro), each: n('fare') }, swaps: n('swaps'), keeps: n('keeps') };
}

export const habit = (l: Ledger, when: When): HabitPage | undefined => orders(l, when) ?? rides(l, when);
