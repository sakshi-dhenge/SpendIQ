import type { Ledger } from '../now.ts';
import { byPlace, isShop, isTravel, spentIn, total, type When } from './look.ts';
import type { LoyalPage } from './types.ts';

const LEAST = 3;

export function loyal(l: Ledger, when: When): LoyalPage | undefined {
  const rows = spentIn(l, when).filter((e) => isShop(e) && !isTravel(e, l));
  const most = byPlace(rows).filter((g) => g.length >= LEAST).sort((a, b) => total(b) - total(a))[0];
  if (!most) return undefined;
  return { is: 'loyal', shop: most[0].name, food: most[0].kind === 'food_app', visits: most.length, spent: total(most), each: Math.round(total(most) / most.length) };
}
