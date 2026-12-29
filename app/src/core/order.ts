import type { Spend, Told } from './types.ts';

/** Invented menu and prices, in whole rupees. SpendIQ never sees the cart: like the real phone, it learns of an order from the bank's message. */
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
/** What each restaurant cooks, its best-known dish first. */
export const KITCHENS: readonly (readonly Dish[])[] = [['biryani', 'brownie', 'coconut'], ['dosa', 'brownie', 'coconut']];
/** A cart belongs to one restaurant, by its place in `KITCHENS`. */
export type Basket = { from: number; dishes: Cart };
/** One dish more or less. A dish from the other restaurant starts a new cart. */
export function changed(basket: Basket, from: number, dish: Dish, by: number): Basket {
  const dishes = basket.from === from ? basket.dishes : {};
  return { from, dishes: { ...dishes, [dish]: Math.max(0, (dishes[dish] ?? 0) + by) } };
}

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

let orders = 0;
/** The payment as the bank tells it. Its number tells two orders of the same amount apart: without it the second was taken for a copy of the first. */
export function orderPayment(amount: number, at: Date, bank?: string): Spend {
  const ref = `${String(Date.now()).slice(-9)}${String(++orders % 1000).padStart(3, '0')}`;
  return { id: `swiggy-${ref}`, ref, at: at.toISOString(), merchant: SHOP, amount, categoryId: 'food', source: 'sms', how: 'upi', ...(bank && { account: bank }) };
}

/** The bank whose balance spoke last, which is the one they pay from. */
export const bankOf = (told: Told[] = []) => told.filter((x) => x.kind === 'balance').sort((a, b) => b.at.localeCompare(a.at))[0]?.account;
const SENDERS: Record<string, string> = { 'IDFC First': 'IDFCFB', SBI: 'SBIUPI', Axis: 'AXISBK', Canara: 'CANBNK' };
/** The bank's text, in the words such texts have, in English in every language of the app. */
export function bankText(bank: string | undefined, amount: number, at: Date) {
  const two = (n: number) => String(n).padStart(2, '0');
  const on = `${two(at.getDate())}-${two(at.getMonth() + 1)}-${two(at.getFullYear() % 100)}`;
  return { from: `JD-${(bank && SENDERS[bank]) ?? 'MYBANK'}-S`, body: `Rs.${amount.toLocaleString('en-IN')}.00 debited from A/c XX4821 to Swiggy by UPI on ${on}.${bank ? ` -${bank}${/bank/i.test(bank) ? '' : ' Bank'}` : ''}` };
}
