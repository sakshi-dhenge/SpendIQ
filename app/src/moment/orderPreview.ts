import { budgetState, dayTotals } from '../core/money.ts';
import type { Category, Spend } from '../core/types.ts';
import { placesCopy } from '../i18n/places.ts';
import { pillFor } from './pillData.ts';

/** Only the simulated shop supplies a price. The phone's real alerts still know only what has been paid. */
export function orderPreview(food: Category, spends: Spend[], at: Date, total: number) {
  const { month, today } = dayTotals(food, spends, at);
  const pill = pillFor(food, month, today);
  if (!total || !month.limit || today.plan) return { pill };
  const after = budgetState(month.limit, month.spent + total, at);
  const { fraction, over, tone, icon } = pillFor(food, after, today);
  const say = placesCopy['en-IN'].shop;
  return { pill, banner: { fraction, over, tone, icon, title: say.after(after.left), detail: say.inCart(month.left, total) } };
}
