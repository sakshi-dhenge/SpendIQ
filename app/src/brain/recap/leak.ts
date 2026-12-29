import type { Ledger } from '../now.ts';
import { byPlace, isShop, isTravel, spentIn, total, type When } from './look.ts';
import type { LeakPage } from './types.ts';

const UNDER = 200;
const LEAST = 5;
const PLACES = 3;

export function leak(l: Ledger, when: When): LeakPage | undefined {
  const rows = spentIn(l, when).filter((e) => e.s.amount < UNDER && !isTravel(e, l));
  if (rows.length < LEAST) return undefined;
  const places = byPlace(rows.filter(isShop))
    .sort((a, b) => b.length - a.length || total(b) - total(a)).slice(0, PLACES).map((x) => ({ name: x[0].name, count: x.length }));
  return { is: 'leak', under: UNDER, count: rows.length, spent: total(rows), places };
}
