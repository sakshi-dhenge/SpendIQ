import { rupees } from '../../core/format.ts';
import type { Kind } from '../../core/merchants.ts';
import type { whereCopy as Copy } from '../where.ts';

const ORDERS: Kind[] = ['food_app', 'quick', 'online'];
const pays = (kind: Kind, n: number) => `${n}টা ${ORDERS.includes(kind) ? 'অর্ডার' : kind === 'cab' ? 'রাইড' : 'পেমেন্ট'}`;

export const whereCopy: (typeof Copy)['en-IN'] = {
  title: 'টাকা কোথায় গেল',
  all: 'সব জায়গা দেখুন',
  rest: 'বাকি সব',
  none: 'এই মাসে এখনো কোনো খরচ হয়নি',
  spentIn: (month) => `${month} মাসে খরচ`,
  times: pays,
  most: (name, total, times) => `দোকান আর অ্যাপের মধ্যে সবচেয়ে বেশি গেছে ${name}-এ: ${times}-এ ${rupees(total)}।`,
  line: (name, total, times) => `${name} ${rupees(total)}, ${times}`,
  loose: { health: 'স্বাস্থ্য', fun: 'সিনেমা ও বিনোদন', bills: 'বিল', people: 'মানুষজন', cash: 'নগদ', local: 'অন্যান্য দোকান', unsorted: 'এখনো সাজানো হয়নি' },
  tag: {
    food_app: 'অ্যাপ', eating_out: 'বাইরে খাওয়া', quick: 'ডেলিভারি', grocery: 'দোকান', online: 'অনলাইন', store: 'দোকান', cab: 'রাইড', travel: 'যাতায়াত', fuel: 'জ্বালানি', health: '', fun: '', subscription: 'সাবস্ক্রিপশন',
    bills: 'বিল', loan: 'কিস্তি', insurance: 'প্রিমিয়াম', invest: 'বিনিয়োগ', person: '', cash: '', local: '',
  },
  outside: (n) => `এর মধ্যে ${rupees(n)} আপনার বাজেটের বাইরে।`,
  move: {
    to: (name) => `${name}-কে এখানে সরান`,
    none: 'কোনো বাজেট নয়',
    done: (name, to) => (to ? `${name} এখন ${to}-তে আছে, আর পরের বারও এখানেই যাবে।` : `${name} এখন আর কোনো বাজেটে ধরা হবে না।`),
    hint: 'কোনটা কী তা বলতে ট্যাপ করুন, আমি মনে রাখব।',
    ai: 'AI সাজিয়েছে',
  },
  sheet: {
    other: 'অন্যান্য',
    none: 'বাজেট নেই',
    invest: 'বিনিয়োগ',
    loan: 'লোন',
    insurance: 'বীমা',
    once: (to) => `এই পেমেন্টটা এখন ${to}-তে আছে।`,
    earlier: (n) => `আরও ${n}টা, এর আগের`,
    split: 'অন্যদের সাথে ভাগ',
    less: 'একজন কম',
    more: 'একজন বেশি',
  },
  apartTitle: 'আলাদা রাখা',
  apartNote: 'এই পেমেন্টগুলো খরচের হিসাবে ধরা হয় না।',
  apart: { goal: 'লক্ষ্যের জন্য দেওয়া', invest: 'বিনিয়োগ', loan: 'EMI আর লোন', insurance: 'বীমা', subscription: 'নিয়মিত পেমেন্ট' },
  paidFor: {
    invest: (when) => `${when} বিনিয়োগ করেছেন`,
    loan: (when) => `${when} EMI আর লোনে দিয়েছেন`,
    insurance: (when) => `${when} বীমার জন্য দিয়েছেন`,
  },
  included: 'খরচে ধরা হয়েছে',
  manage: 'আগামী পেমেন্ট দেখুন',
  back: (n) => `${rupees(n)} ফেরত এসেছে`,
  at: (place, when) => `${when} ${place}-এ খরচ`,
};
