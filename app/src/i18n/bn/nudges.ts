import { rupees } from '../../core/format.ts';
import type { nudgeWords as Copy } from '../nudges.ts';
import { shoppingCopy } from './shopping.ts';

export const nudgeWords: (typeof Copy)['en-IN'] = {
  plan: (amount, what) => ({ title: `আজ ${what} ${rupees(amount)} আলাদা রেখেছিলেন`, body: 'এটা আপনার বাজেটে আগেই ধরা আছে।' }),
  watch: (items, prices, sample) => ({ title: `আজকের জন্য রেখেছিলেন: ${shoppingCopy.list(items)}`, body: prices.length ? `${sample ? 'নমুনা দাম। ' : ''}শেষ দেখা দাম: ${shoppingCopy.list(prices)}।` : 'এখন কি দেখব?' }),
  wish: (item, amount) => ({ title: `${item} এখনো কি কিনতে চান?`, body: `24 ঘণ্টা অপেক্ষা করেছেন। বাদ দিলে ${rupees(amount)} খরচ হবে না।` }),
  reached: (cat, amount) => ({ title: `${cat.name} ${rupees(amount)} ছুঁয়েছে`, body: 'আপনি জানাতে বলেছিলেন। কোথায় গেল দেখবেন?' }),
  month: (month, goal) => ({ title: `${month} শেষ হয়েছে`, body: `কিছু বাকি থাকলে এক ট্যাপেই ${goal}-এর জন্য ভার্চুয়াল ওয়ালেটে রাখতে পারেন।` }),
  debit: (merchant, amount) => ({ title: `কাল ${merchant}-এর ${rupees(amount)} কাটবে`, body: 'এখনো ব্যবহার করেন? UPI বা কার্ড অ্যাপে বন্ধ করার সময় এখনো আছে।' }),
  over: (cat, by, from) => ({ title: `${cat.budget} ছাড়িয়েছে ${rupees(by)}`, body: `শেষ দেখার সময় ${from.budgetOf}ে টাকা বাকি ছিল। হ্যাঁ বললে সরিয়ে দেব।` }),
  tight: (cat, left) => ({ title: `${cat.budget} প্রায় শেষ`, body: `শেষ দেখার সময় ${rupees(left)} বাকি ছিল। পরেরটার আগে আমাকে জিজ্ঞাসা করুন।` }),
  used: (cat) => ({ title: `এই মাসে ${cat.budget} শেষ হয়ে গেছে`, body: 'পরেরটার আগে জিজ্ঞাসা করলে কোন বাজেটে টাকা আছে দেখব।' }),
  channel: 'দরকারি নোটিফিকেশন',
  settings: {
    title: 'দরকারি নোটিফিকেশন',
    on: 'আপনি যা বলেছেন, আর মাঝেমধ্যে দরকারি কিছু',
    off: 'বন্ধ আছে। আমি চুপ থাকব।',
    blocked: 'আপনার ফোন এগুলো আটকে রেখেছে। চালু করতে ট্যাপ করুন।',
    show: 'নমুনা দেখুন',
    showNote: 'প্রায় 5 সেকেন্ডে আসবে',
    coming: 'আসছে',
    nothing: 'আজ বলার মতো কিছু নেই, তাই চুপই থাকব',
    close: 'সরান',
  },
};
