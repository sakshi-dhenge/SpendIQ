import { rupees } from '../../core/format.ts';
import type { askedCopy as Copy } from '../asked.ts';

export const askedCopy: (typeof Copy)['en-IN'] = {
  goal: {
    target: (name) => `${name}-এর পুরো লক্ষ্য`,
    saved: (name) => `${name}-এর জন্য এখন পর্যন্ত জমেছে`,
    when: (name) => `${name}-এর পুরো টাকা জমবে`,
    pace: (name, date) => `মাসে জমালে ${date}-এর মধ্যে ${name} হয়ে যাবে`,
    toGo: (n) => `আরও ${rupees(n)} জমাতে হবে।`,
    has: (n) => `এখন পর্যন্ত ${rupees(n)} জমেছে।`,
    by: (n, date) => `মাসে ${rupees(n)} জমালে ${date}-এর মধ্যে হয়ে যাবে।`,
    days: (days, n) => `মানে এখন থেকে ${days} দিন, মাসে ${rupees(n)} হিসাবে।`,
  },
  keep: {
    from: (n, w) => `${w.budgetOf} থেকে ${rupees(n)} রাখা যাবে।`,
    fromText: (left, till, stays, w) => (stays ? `ওখানে ${till} ${rupees(left)} বাকি আছে, তাই ${w.for} ${rupees(stays)} থাকবে।` : `ওখানে ${till} এতটুকুই বাকি আছে।`),
    few: (n) => `একের বেশি বাজেট মিলিয়ে ${rupees(n)} রাখা যাবে।`,
    line: (name, n, left) => `${name}: বাকি ${rupees(left)}-এর মধ্যে ${rupees(n)}`,
    most: (n) => `এই মাসে বাজেটগুলো থেকে সর্বোচ্চ ${rupees(n)} রাখা যাবে।`,
    mostText: (short) => `আপনি যতটা রাখতে চান তার চেয়ে ${rupees(short)} কম।`,
    not: (w) => `শুধু ${w.budgetOf} থেকে হবে না।`,
    notText: (left, short, w) => `${w.for} ${rupees(left)} বাকি আছে, যতটা চান তার চেয়ে ${rupees(short)} কম।`,
    rest: (w, left) => `বাকিটা আসতে পারে ${w.budgetOf} থেকে, যেখানে ${rupees(left)} বাকি আছে।`,
  },
  due: {
    after: (card) => `${card}-এর বিল মেটানোর শেষ দিন`,
    text: (n, least) => `${rupees(n)} দিতে হবে।${least ? ` মিনিমাম ${rupees(least)}।` : ''}`,
  },
  minimum: {
    after: (card) => `আপনার ${card}-এর বিলে এরপরও বাকি থাকবে`,
    text: (least, on) => `মিনিমাম ${rupees(least)}, ${on}-এর মধ্যে। শুধু এটা দিলে বাকি টাকায় সুদ যোগ হবে। কত সুদ তা ব্যাংকের মেসেজে নেই।`,
  },
  paidWith: {
    card: (card) => `আপনি ${card} ব্যবহার করেছিলেন।`,
    bank: (bank) => `এটা আপনার ${bank} অ্যাকাউন্ট থেকে গেছে।`,
    unknown: 'কোনটা থেকে গেছে তা ব্যাংকের মেসেজে লেখা ছিল না।',
    row: (name, n, on) => `${name}, ${rupees(n)}, ${on}।`,
    line: (from, n) => `${from}: ${rupees(n)}`,
  },
  topOne: (name, n, on) => `সবচেয়ে বড় ছিল **${rupees(n)}**: ${name}, ${on}।`,
  thisOne: (name, n, on) => `${on}, ${name}-এ **${rupees(n)}**।`,
  skipped: {
    line: (what, n) => `${what} বাদ দিয়েছেন, ${rupees(n)} খরচ হয়নি`,
    note: (all, left) => `খরচে কিছু ধরা হয়নি। ${left ? `${left} ` : ''}এই মাসে বাদ দিয়ে ${all} খরচ করেননি।`,
  },
  back: 'বাকিদের থেকে পাবেন',
  inYear: 'এক বছরে হাতে থাকবে',
  sum: 'মোট হলো',
  under: (what, w) => `${what} আছে ${w.budgetOf}ে। বদলাতে চাইলে বলুন “শপিংয়ে সরিয়ে দিন”।`,
  noBudget: (what) => `${what} আপনার কোনো বাজেটে নেই, তাই বাজেট থেকে কিছু কাটেনি। তবে মাসের মোট খরচে ধরা আছে। বদলাতে চাইলে বলুন “শপিংয়ে সরিয়ে দিন”।`,
};
