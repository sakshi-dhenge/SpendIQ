import type { Spend } from './types.ts';

/** Invented menu and prices, in whole rupees. Only this screen knows a cart before payment. */
export const SHOP = 'Swiggy';
export const MENU = [
  { id: 'biryani', price: 440 },
  { id: 'dosa', price: 180 },
  { id: 'brownie', price: 120 },
  { id: 'coconut', price: 80 },
] as const;
export type Dish = (typeof MENU)[number]['id'];
export type Cart = Partial<Record<Dish, number>>;
export const starter: Cart = { biryani: 1 };

export function billFor(cart: Cart) {
  let count = 0, items = 0;
  for (const { id, price } of MENU) {
    const quantity = cart[id] ?? 0;
    count += quantity;
    items += price * quantity;
  }
  const delivery = count ? 28 : 0;
  const platform = count ? 10 : 0;
  const gst = Math.round(items * 0.05);
  return { count, items, delivery, platform, gst, total: items + delivery + platform + gst };
}

export function orderPayment(amount: number, at: Date): Spend {
  return { id: `swiggy-${Date.now().toString(36)}`, at: at.toISOString(), merchant: SHOP, amount, categoryId: 'food', source: 'sms' };
}
