import { rupees } from '../../core/format.ts';
import type { plainFactCopy as Copy } from '../plainFacts.ts';

export const plainFactCopy: (typeof Copy)['en-IN'] = {
  rent: {
    after: 'প্রতি মাসে যায়, সম্ভবত আপনার ভাড়া',
    next: (date) => `পরেরটা ${date}-এর দিকে।`,
    share: (percent) => `এটা আপনার আয়ের ${percent}%।`,
    none: 'ভাড়ার কোনো পেমেন্ট এখনো দেখিনি।',
    noneText: 'দুবার দেওয়া হলে এখানে দেখাবে।',
  },
  pay: {
    after: 'আপনার মাসের আয়',
    leaves: (n) => `সাধারণ মাসে এর থেকে ${rupees(n)} থাকে।`,
    short: (n) => `সাধারণ মাসে এর চেয়ে ${rupees(n)} বেশি লাগে।`,
    none: 'আপনার আয় এখনো জানি না।',
    noneText: '“আপনার সম্পর্কে যা জানি” পাতায় যোগ করলে আমি আপনার মাসের প্ল্যান করতে পারব।',
  },
  lasts: {
    yes: 'হ্যাঁ, স্যালারি আসা পর্যন্ত চলে যাবে।',
    yesMonth: 'হ্যাঁ, মাসটা চলে যাবে।',
    no: (n) => `পুরোটা হবে না: ${rupees(n)} কম পড়ছে।`,
    due: (n, date) => `${date}-এর আগে ${rupees(n)}-এর বিল আর নিয়মিত পেমেন্ট কাটবে।`,
    nothing: (date) => `${date}-এর আগে কোনো বিল নেই।`,
    stays: (n) => `যে টাকার কাজ ঠিক করা আছে তা বাদে ${rupees(n)} জমাতে পারবেন।`,
    extra: (n) => `কার্ড, নিয়মিত পেমেন্ট আর বাজেটের পর ${rupees(n)} জমাতে পারবেন।`,
    cut: 'বাজেটের চেয়ে কম খরচ করুন, আর আগে বিলগুলো মেটান।',
  },
  over: {
    none: 'আপনার কোনো বাজেটই সীমা পেরোয়নি।',
    after: 'এই মাসে বাজেটের বেশি',
    left: (name, n) => `${name}: ${rupees(n)} বাকি`,
    by: (name, n) => `${name}: ${rupees(n)} বেশি`,
  },
  onCard: {
    after: 'এই মাসে আপনার খরচের এতটা কার্ডে গেছে',
    none: 'এই মাসে কার্ডে কোনো খরচ হয়নি।',
    made: (n, rows) => `${n}টা পেমেন্ট: ${rows}।`,
  },
  newEmi: {
    after: 'প্রতি মাসে EMI-তেযাবে',
    aYear: (n) => `এক বছর ধরে মাসে, সুদ ছাড়া মোট ${rupees(n)}`,
    others: (n) => `অন্য EMI-তেমাসে ${rupees(n)} আগেই যায়।`,
    already: (n) => `এর মধ্যে ${rupees(n)} আগেই যায়।`,
    fits: (left) => `এর পরও সাধারণ মাসে ${rupees(left)} হাতে থাকবে।`,
    short: (n) => `সাধারণ মাসে যতটা হাতে থাকে, এটা তার চেয়ে ${rupees(n)} বেশি।`,
  },
  aDay: {
    after: 'এই মাসে দিনে গড়ে',
    before: 'গত মাসে দিনে গড়ে',
    from: (spent, days, n) => `${days} দিনে ${rupees(spent)}, ${n}টা পেমেন্টে। খরচ রোজ বদলায়। পুরো মাস দেখলে ভালো বোঝা যায়।`,
  },
  cushion: {
    range: (low, high) => `${rupees(low)} থেকে ${rupees(high)}`,
    after: 'আপনার জন্য ভালো ইমার্জেন্সি ফান্ড',
    from: (month) => `এটা আপনার তিন থেকে ছয় মাসের স্বাভাবিক খরচের সমান, বিল আর EMI ধরে মাসে প্রায় ${rupees(month)}। ব্যাংক বা FD-তে রাখুন, যাতে দরকার হলেই তুলতে পারেন।`,
  },
  arrived: {
    title: 'আপনার স্যালারি কবে আসে তার হিসাব রাখি না।',
    text: (n) => `আমার জানা মতে এটা মাসে ${rupees(n)}।`,
  },
  due: {
    after: (date) => `${date}-এর মধ্যে দিতে হবে`,
    none: (date) => `${date}-এর মধ্যে কোনো নিয়মিত বিল নেই।`,
    card: 'কার্ডের বিল',
    cardNext: (n, date) => `কার্ডের বিল ${rupees(n)}, দিতে হবে ${date}।`,
  },
  remindCard: (date) => `${date}-এর মধ্যে কার্ডের বিল দিন`,
  remindBill: (name, date) => `${name}, দিতে হবে ${date}`,
  topBill: {
    card: 'কার্ডের বিল',
    after: (name) => `${name}-এর জন্য, সামনে সবচেয়ে বড় বিল`,
    on: (date) => `দিতে হবে ${date}।`,
    then: (name, n) => `এরপর আসছে ${name}, ${rupees(n)}।`,
  },
  year: 'এক বছরের সাবস্ক্রিপশন',
  charged: {
    after: (n) => `এই মাসে কেটেছে, ${n}টা সাবস্ক্রিপশন`,
    none: 'এই মাসে কোনো সাবস্ক্রিপশনের টাকা কাটেনি।',
    line: (name, n, date) => `${name}, ${rupees(n)}, ${date}`,
    next: (name, n, date) => `এখনও কাটবে: ${name}, ${rupees(n)}, ${date}-এর দিকে।`,
  },
  nextOne: {
    after: (name) => `প্রতিবার ${name}-এ যায়`,
    next: (date) => `পরেরটা ${date}-এর দিকে।`,
    all: (n) => `${n}টা নিয়মিত পেমেন্টে`,
    line: (name, n, date) => `${name}, ${rupees(n)}, পরেরটা ${date}-এর দিকে`,
  },
  ifLimit: {
    left: (w) => `${w.for} বাকি থাকত`,
    over: (w) => `বেশি: ${w.on} খরচ আগেই এই অঙ্ক ছাড়িয়েছে`,
    spent: (n) => `এখন পর্যন্ত ${rupees(n)} খরচ হয়েছে।`,
    stays: (n) => `আপনি বদলাতে না বলা পর্যন্ত বাজেট ${rupees(n)}-ই থাকবে।`,
  },
  skipped: {
    after: (w) => `এই মাসে ${w.on} বাদ দিয়ে খরচ হয়নি`,
    none: (w) => `এর কোনোটা ${w.on} ছিল না।`,
    line: (item, n) => `${item}, ${n}`,
  },
};
