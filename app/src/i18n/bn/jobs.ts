import { onDate } from '../../core/format.ts';
import type { jobsCopy as Copy } from '../jobs.ts';
import { categoryWords } from '../words.ts';

type Budget = 'groceries' | 'shopping';
const budget = (id: Budget) => categoryWords('bn-IN', { id, name: id === 'groceries' ? 'Groceries' : 'Shopping' });

export const jobsCopy: (typeof Copy)['en-IN'] = {
  cards: {
    listed: (d) => (d ? `${d} দিন ধরে আপনার তালিকায়` : 'আজ থেকে আপনার তালিকায়'),
    listedSample: (d) => `${d} দিন ধরে আপনার তালিকায়, নমুনা দাম`,
    was: (n, was, sample) => [n, was && `আগে ${was}`, sample && 'নমুনা দাম'].filter(Boolean).join(', '),
    fits: (x, _many, sure) => (sure ? `${x} এখন বাজেটে হবে` : `${x} এখন বাজেটে হতে পারে`),
    price: (n, was, plus) => `${n}${plus ? ', ডেলিভারি আলাদা' : ''}${was ? `, আগে ${was} ছিল` : ''}।`,
    left: (n, id) => `এই মাসে ${budget(id).for} আপনার কাছে ${n} আছে।`,
    bought: (x) => `${x} কি কিনে নিয়েছেন?`,
    boughtNote: 'কিনে নিলে দামে নজর রাখা বন্ধ করে দেব।',
    notYet: 'এখনো না',
    notAnyMore: 'আর লাগবে না',
    yes: 'হ্যাঁ, কিনেছি',
    open: (shop) => `${shop} খুলুন`,
    see: 'আমার তালিকা দেখুন',
  },
  page: {
    title: 'কেনাকাটার সাহায্যকারী',
    does: 'আপনার হয়ে দোকানের দাম মেলাই আর দামে নজর রাখি',
    none: 'তালিকায় এখনো কিছু নেই',
    start: { basket: 'যেসব দোকান দেখতে পারি, ডেলিভারি সহ', watch: 'রানিং জুতো 2,000-এর কমে এলে আমাকে জানাবেন', watchNote: 'আমি দেখতে থাকব, আর হলেই একবার জানাব' },
    at: (n, shop, plus, checked) => `${shop}-এ ${n}${plus ? ', ডেলিভারি আলাদা' : ''}, ${checked}`,
    checked: (h) => (h < 1 ? 'এইমাত্র' : h < 24 ? `${h} ঘণ্টা আগে` : `${Math.floor(h / 24)} দিন আগে`),
    unchecked: 'এখনো কোনো দাম পাওয়া যায়নি',
    waits: {
      limit: (n, inclusive) => (inclusive ? `${n} বা তার কম হলে জানাব` : `${n}-এর কম হলে জানাব`),
      date: (d) => `তখনও বাজেটে হলে ${onDate(d, 'bn-IN')} জানাব`,
      money: (id) => `দামটা ঠিক আছে, তবে এই মাসের ${budget(id).budgetOf}ে জায়গা হচ্ছে না`,
      nothing: 'এই মাসে হয়ে যাবে',
      perhaps: 'ডেলিভারি যোগ করার পরও হয়ে যেতে পারে',
    },
    seen: (checked) => `দেখা হয়েছে ${checked}`,
    stop: 'থামান',
    stopLabel: (x) => `${x}-এ নজর রাখা বন্ধ করুন`,
    stopped: (x) => `বন্ধ করা হয়েছে: ${x}`,
    undo: 'ফিরিয়ে আনুন',
    alone: 'আপনাকে না জিজ্ঞাসা করে',
    rules: [
      { title: 'দাম দেখা', note: 'আমি শুধু দাম পড়ি', may: 'হ্যাঁ' },
      { title: 'কার্ট ভরা', note: 'আমি দোকান খুলি, আপনি বাছবেন', may: 'কখনোই না' },
      { title: 'অর্ডার বা পেমেন্ট', note: 'এটা সবসময় আপনিই করেন', may: 'কখনোই না' },
    ],
    sample: 'এই তালিকা আর দামগুলো নমুনা মাসের জন্য তৈরি।',
  },
};
