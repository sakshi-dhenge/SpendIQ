import { rupees } from '../../core/format.ts';
import type { homeCopy as Copy } from '../home.ts';

const listed = (names: string[], and: string) => (names.length > 1 ? `${names.slice(0, -1).join(', ')} ${and} ${names.at(-1)}` : names[0]);

export const homeCopy: (typeof Copy)['en-IN'] = {
  parts: { morning: 'সকাল', day: 'দুপুর', evening: 'সন্ধ্যা', night: 'রাত' },
  low: (w) => `${listed(w.map((x) => x.inline), 'আর')} বাবদ অল্প টাকা বাকি`,
  todo: 'করার আছে',
  know: 'জেনে রাখুন',
  calm: { title: 'আজ কিছু করার নেই', note: 'কিছু হলে আমি জানাব।' },
  more: (n) => `আরও ${n}টা দেখুন`,
  less: 'কম দেখুন',
  known: {
    renews: (name) => `${name} রিনিউ হবে`,
    every: { week: 'প্রতি সপ্তাহে', month: 'প্রতি মাসে', quarter: 'প্রতি তিন মাসে', year: 'বছরে একবার' },
    goal: (saved, early) => `${early > 0 ? `${early} দিন আগে` : 'ঠিক পথেই আছে'}, ${rupees(saved)} জমেছে`,
    goalWaits: 'এ মাসে টাকা বাঁচলে তখন জমাতে পারেন',
    skipped: (n, days) => `${n}টা জিনিস বাদ দেওয়ায় ${days} দিন আগে`,
  },
  pill: { debit: 'বন্ধ করতে যান', how: 'কীভাবে থামাবেন', learn: 'যোগ করুন', reached: 'বেছে নিন', move: (n) => `${rupees(n)} সরান`, put: (n) => `${rupees(n)} দিন`, yes: 'একই' },
  guess: { title: 'প্রথম বাজেটগুলো ছিল আন্দাজ', note: 'সাধারণত যা খরচ হয়, সেটাই রাখুন', action: 'রাখুন' },
  starting: (more) => `আপাতত আন্দাজ করে বাজেটগুলোয় টাকা ভাগ করেছি। ${more ? `আরও ${rupees(more)} এখনো কোনো বাজেটে নেই। ` : ''}বদলাতে যেকোনোটায় ট্যাপ করুন।`,
  leftFor: (what) => `${what} বাকি`,
  budgets: 'এই মাসে কোন বাজেটে কত বাকি',
  budgetLeft: (n) => `এই মাসে ${rupees(n)} বাকি`,
  budgetOver: (n) => `এই মাসে ${rupees(n)} বেশি`,
  goalPlan: (saved, target) => `${rupees(target)}-এর মধ্যে ${rupees(saved)}, শুধু হিসেবে`,
  goalDone: 'পুরোটাই জমেছে',
  hintSay: '31 তারিখ বন্ধুদের সঙ্গে ডিনার, 1200',
  thenShops: 'এবার দাম মিলিয়ে দেখুন',
  start: { title: 'প্রতি মাসে কত টাকা আসে?', text: 'তাহলে পুরো মাস ধরে কতটা বাকি আছে তা দেখাতে পারব।', action: 'স্যালারি যোগ করুন' },
  first: { title: 'আজ কত খরচ হলো?', text: 'একবারে বলে দিন, যেমন “চা 20, অটো 80 আর লাঞ্চ 150”।', action: 'বলুন', pay: 'যোগ করুন' },
};
