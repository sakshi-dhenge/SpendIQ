import { isGrocery, type Source } from './shopRun.ts';
import type { Pack } from './shopping.ts';

// Invented INR, in the same order as the shops below. Never a fallback for a failed live search.
const GROCERS = ['Blinkit', 'Zepto', 'Instamart', 'BigBasket'];
const GROCER_FEES = [null, 20, 48, 35];
const groceries: [string, string, number, Pack['unit'], number, number[]][] = [
  ['Amul', 'Taaza Toned Milk', 1000, 'ml', 60, [58, 59, 58, 60]],
  ['Amul', 'Taaza Toned Milk', 500, 'ml', 31, [30, 31, 30, 31]],
  ['Farm Fresh', 'White Eggs', 6, 'pc', 64, [53, 54, 51, 56]],
  ['Farm Fresh', 'White Eggs', 12, 'pc', 120, [104, 101, 102, 106]],
  ['Britannia', 'Whole Wheat Bread', 400, 'g', 50, [40, 42, 39, 45]],
  ['Aashirvaad', 'Whole Wheat Atta', 1000, 'g', 68, [63, 65, 60, 62]],
  ['India Gate', 'Basmati Rice', 1000, 'g', 155, [132, 136, 130, 128]],
  ['Tata', 'Toor Dal', 1000, 'g', 190, [164, 172, 166, 160]],
  ['Amul', 'Paneer', 200, 'g', 96, [94, 90, 92, 93]],
  ['Amul', 'Curd', 400, 'g', 48, [46, 48, 45, 43]],
  ['Amul', 'Salted Butter', 100, 'g', 64, [60, 62, 61, 64]],
  ['Tata', 'Salt', 1000, 'g', 30, [28, 29, 27, 28]],
  ['Tata', 'Tea Gold', 250, 'g', 160, [145, 154, 148, 142]],
  ['Fresh Basket', 'Onions', 1000, 'g', 55, [39, 42, 45, 38]],
  ['Fresh Basket', 'Tomatoes', 500, 'g', 32, [25, 29, 24, 22]],
  ['Fresh Basket', 'Potatoes', 1000, 'g', 48, [36, 34, 32, 40]],
  ['Fresh Basket', 'Bananas', 6, 'pc', 58, [45, 43, 44, 40]],
];

const STORES = ['Decathlon', 'Amazon', 'Flipkart'];
const STORE_FEES = [0, 0, 60];
const SIZES = [6, 7, 8, 9, 10, 11, 12];
/** A null price means the shop doesn't sell it. */
const things: [string, string, number, (number | null)[]][] = [
  ...SIZES.map((n): [string, string, number, number[]] => ['Decathlon', `Black Running Shoes size ${n}`, 1999, [1599, 1749, 1698]]),
  ['Boat', 'Wireless Headphones', 1999, [null, 1499, 1549]],
  ['Boat', 'Wireless Earbuds', 1499, [null, 1099, 1149]],
  ['Wildcraft', 'Laptop Backpack', 1899, [1299, 1449, 1399]],
];
const pause = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** `slow` makes the shops answer one after another, as real ones do. */
export const sampleSources = (slow = false): Source[] => [
  {
    origin: 'sample', shops: GROCERS, sells: isGrocery,
    async search(shop) {
      const at = GROCERS.indexOf(shop);
      if (slow) await pause([1500, 700, 1100, 1900][at]);
      const fee = GROCER_FEES[at];
      return groceries.map(([brand, name, amount, unit, mrp, prices]) => ({
        shop, origin: 'sample', brand, name, amount, unit, mrp: mrp * 100, price: prices[at] * 100,
        fees: fee === null ? null : fee * 100, link: null, seenAt: Date.now(),
      }));
    },
  },
  {
    origin: 'sample', shops: STORES, sells: (product) => things.some(([, name]) => name.toLowerCase().split(' ').includes(product)),
    async search(shop) {
      const at = STORES.indexOf(shop);
      if (slow) await pause([800, 1300, 1800][at]);
      return things.flatMap(([brand, name, mrp, prices]) => {
        const price = prices[at];
        return price === null ? [] : [{ shop, origin: 'sample' as const, brand, name, amount: 1, unit: 'pc' as const, mrp: mrp * 100, price: price * 100, fees: STORE_FEES[at] * 100, link: null, seenAt: Date.now() }];
      });
    },
  },
];
