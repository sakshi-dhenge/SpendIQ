import type { Pack } from '../../../app/src/core/shopping.ts';
import type { Source } from './index.ts';

// Invented INR, in the same order as the shops below. Never a fallback for a failed live search.
const shops = ['Blinkit', 'Zepto', 'Instamart', 'BigBasket'];
const fees = [null, 20, 48, 35];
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

export const sample: Source = {
  origin: 'sample', shops,
  async search(shop) {
    const index = shops.indexOf(shop);
    const fee = fees[index];
    return groceries.map(([brand, name, amount, unit, mrp, prices]) => ({
      shop, origin: 'sample', brand, name, amount, unit, mrp: mrp * 100, price: prices[index] * 100,
      fees: fee === null ? null : fee * 100, link: null, seenAt: Date.now(),
    }));
  },
};
