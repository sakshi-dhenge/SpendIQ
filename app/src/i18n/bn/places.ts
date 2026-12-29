import { rupees, weekdayName } from '../../core/format.ts';
import type { placesCopy as Copy } from '../places.ts';

export const placesCopy: (typeof Copy)['en-IN'] = {
  shop: {
    remove: (dish) => `একটা ${dish} সরান`,
    cart: (n, total) => `${n}টা আইটেম · ${rupees(total)}`,
    viewCart: 'কার্ট দেখুন',
    order: 'আপনার অর্ডার',
    bill: 'বিলের হিসেব',
    items: 'খাবারের দাম',
    delivery: 'ডেলিভারি ফি',
    platform: 'প্ল্যাটফর্ম ফি',
    gst: 'জিএসটি',
    toPay: 'মোট দেয়',
    pay: (n) => `${rupees(n)} দিন`,
    pretend: 'এটা ডেমো। Swiggy-র সাথে যুক্ত নয়, কোনো অর্ডার হবে না।',
    placed: 'ডেমো অর্ডার হয়েছে',
    after: (left) => `এর পরে ${rupees(Math.abs(left))} ${left < 0 ? 'বেশি' : 'বাকি'}`,
    inCart: (left, total) => `খাবারের জন্য এখন ${rupees(Math.abs(left))} ${left < 0 ? 'বেশি' : 'বাকি'} · কার্টে ${rupees(total)}`,
    done: 'হয়েছে',
    bank: {
      from: 'ব্যাংক মেসেজ, নমুনা',
      body: (n) => `UPI-তে Swiggy-কে ${rupees(n)} দেওয়া হয়েছে।`,
      added: 'SpendIQ এটা এ মাসের খরচে যোগ করেছে।',
      notAdded: 'এটা নমুনা পেমেন্ট, তাই আপনার নিজের হিসেবে কিছু বদলায়নি।',
    },
  },
  more: {
    month: 'মাসের হিসেব',
    how: 'আমি কীভাবে কাজ করি',
    tryOut: { title: 'চালিয়ে দেখুন', note: 'Swiggy ডেমো আর নমুনা অ্যালার্ট' },
    sample: { title: 'নমুনা মাস দেখুন', note: 'ঘুরে দেখার জন্য কাল্পনিক একজনের মাস' },
    putAside: 'আপনার হিসেব আলাদা রাখা হবে, মুছে যাবে না',
    putAsideNote: 'এটা এই ফোনে যেমন আছে তেমনই থাকবে। নমুনা মাসে যা-ই করুন, এতে কোনো বদল হবে না, আর এই স্ক্রিন থেকেই ফিরে আসতে পারবেন।',
    go: 'নমুনা মাস দেখুন',
    stay: 'এখন নয়',
    failed: 'আপনার হিসেব আলাদা রাখা যায়নি, তাই কিছু বদলায়নি।',
    visiting: 'এটা নমুনা মাস। আপনার নিজের হিসেব এই ফোনেই আছে, যেমন রেখেছিলেন তেমনই।',
    back: 'নিজের হিসেবে ফিরুন',
  },
  helper: {
    promise: 'আমি শুধু দাম মিলিয়ে দেখি। অর্ডার আর পেমেন্ট আপনার হাতেই।',
  },
  add: {
    tell: 'আমি কিছু কিনতে যাচ্ছি',
  },
  calendar: {
    costly: (day) => `সাধারণত ${weekdayName(day, 'bn-IN')} আপনার সবচেয়ে বেশি খরচ হয়।`,
    whyCostly: (day) => `${weekdayName(day, 'bn-IN')} আমার সবচেয়ে বেশি খরচ কেন হয়?`,
    costlier: 'বেশি খরচ',
    aside: 'আলাদা রাখা',
    charge: 'টাকা কাটবে',
    asideDay: (n) => `${rupees(n)} আলাদা রাখা আছে`,
    chargeDay: (n) => `প্রায় ${rupees(n)} কাটবে`,
  },
};
