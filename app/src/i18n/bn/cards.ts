import { rupees } from '../../core/format.ts';
import type { cardsCopy as Copy, cardWord as Word } from '../cards.ts';

export const cardWord: (typeof Word)['en-IN'] = 'কার্ড';

export const cardsCopy: (typeof Copy)['en-IN'] = {
  pay: (card, back) => `${card} দিয়ে দিন। প্রায় ${rupees(back)} ফেরত পাবেন।`,
  which: (bank) => `এটা কোন ${bank}?`,
  whichNote: 'তাহলে জানাতে পারব এতে কত ফেরত পাওয়া যায়।',
  other: 'অন্য একটা',
  another: (bank) => `অন্য ${bank}`,
  unknown: 'এতে কত ফেরত পাওয়া যায় তা আমার জানা নেই।',
  gives: 'কত ফেরত দেয়',
  where: { online: 'অনলাইন', shops: 'দোকানে', eat: 'খাবার ও বাজার', rest: 'বাকি সব' },
  upTo: (n) => `মাসে সর্বোচ্চ ${rupees(n)}`,
  from: (n) => `${rupees(n)} বা তার বেশি অর্ডারে`,
  none: 'আপনি যেখানে কেনাকাটা করেন সেখানে বাড়তি কিছু নেই।',
  source: (site, when, bank) => (bank ? `${site} থেকে, ${when}-এ দেখা।` : `${site} থেকে, ব্যাংকের সাইট নয়। ${when}-এ দেখা।`),
};
