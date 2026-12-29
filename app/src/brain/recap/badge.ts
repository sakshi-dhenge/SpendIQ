import { categoryState } from '../../core/money.ts';
import type { Ledger } from '../now.ts';
import { spentIn, type When } from './look.ts';
import type { BadgePage, HeadlinePage, VetoPage } from './types.ts';

const LATE_FROM = 20;
const MIDNIGHT_FROM = 23;
/** A dinner after midnight belongs to the evening before. */
const NIGHT_ENDS = 5;
const ORDERS = 4;
const SKIPS = 4;

export function badge(l: Ledger, when: When, { count, total, before }: HeadlinePage, no: VetoPage | undefined): BadgePage {
  if (no?.cancelled.length) return { is: 'badge', who: 'slayer', count: no.cancelled.length };
  const orders = spentIn(l, when).filter((e) => e.kind === 'food_app');
  const after = (from: number) => orders.filter((e) => { const h = new Date(e.ts).getHours(); return e.part !== 'no_time' && (h >= from || h < NIGHT_ENDS); }).length;
  for (const [who, from] of [['midnight', MIDNIGHT_FROM], ['after8', LATE_FROM]] as const) {
    const late = after(from);
    if (late >= ORDERS && late * 2 >= orders.length) return { is: 'badge', who, count: late, of: orders.length };
  }
  // Limits are only known for the month that is going on.
  const within = !when.back && !!l.categories.length && l.categories.every((c) => categoryState(c, l.spends, when.now).tone !== 'over');
  if (within && before && total < before.total) return { is: 'badge', who: 'minimalist', count: l.categories.length };
  if (no && no.skips.length >= SKIPS) return { is: 'badge', who: 'sayer', count: no.skips.length };
  return { is: 'badge', who: 'tracker', count };
}
