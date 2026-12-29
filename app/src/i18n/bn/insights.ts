import { rupees } from '../../core/format.ts';
import { date, feeFor, words, type feeWords as Fees, type insightCopy as Copy } from '../insights.ts';

const BN = 'bn-IN';

export const feeWords: (typeof Fees)['en-IN'] = {
  bounced: 'বাউন্স হওয়া পেমেন্টের জন্য',
  late: 'দেরিতে দেওয়ার জন্য',
  balance: 'কম ব্যালেন্সের জন্য',
  sms: 'SMS অ্যালার্টের জন্য',
  limit: 'লিমিট পেরোনোর জন্য',
  foreign: 'বিদেশি মুদ্রায় পেমেন্টের জন্য',
  interest: 'সুদ হিসেবে',
  cash: 'নগদ তোলার জন্য',
  card: 'কার্ড রাখার চার্জ',
};

export const insightCopy: (typeof Copy)['en-IN'] = {
  double: (f) => ({ title: `${f.place}-এ দুবার পেমেন্ট হলো কি?`, note: `${date(f.on, BN)}, ${f.minutes} মিনিটের তফাতে দুবার ${rupees(f.amount)}। একটা ভুল হলে ফেরত চাইতে পারেন।`, action: 'পেমেন্ট দেখুন' }),
  short: (f) => ({ title: `${date(f.by, BN)}-এর মধ্যে আরও ${rupees(f.need)} লাগবে`, note: `ততদিনে ${f.bank || 'আপনার ব্যাংক'} থেকে ${rupees(f.leaves)} কাটবে, আর এখন আছে ${rupees(f.has)}।`, action: 'কী কী কাটবে দেখুন' }),
  part_paid: (f) => ({ title: `কার্ড বিলের ${rupees(f.left)} বাকি আছে`, note: `${f.card}, শেষ তারিখ ${date(f.due, BN)}${f.late ? ' ছিল' : ''}। পরের বিল পর্যন্ত রাখলে প্রায় ${rupees(f.interest)} সুদ যোগ হবে।`, action: 'কার্ড দেখুন' }),
  fees: (f) => ({ title: `ব্যাংক চার্জে ${rupees(f.all)} গেছে`, note: `${f.count === 1 ? `${feeFor(f.name, BN)}, ${date(f.on, BN)}।` : `ইদানীং ${f.count}টা চার্জ। সবচেয়ে বড় ${rupees(f.most)}, ${feeFor(f.name, BN)}।`} ব্যাংককে এটা ফেরত দেওয়ার কথা বলতে পারেন।`, action: 'পেমেন্ট দেখুন' }),
  twice: (f) => ({ title: `একসাথে ${f.count}টা ${{ music: 'মিউজিক', video: 'স্ট্রিমিং', storage: 'স্টোরেজ', ai: 'AI' }[f.job]} প্ল্যান`, note: `${f.names}: মাসে ${rupees(f.all)}। ${f.least} বাদ দিলে এর মধ্যে ${rupees(f.saves)} হাতে থাকবে।`, action: 'নিয়মিত পেমেন্ট দেখুন' }),
  price_up: (f) => ({ title: `${f.name} ${rupees(f.more)} বেড়েছে`, note: `আগে ছিল ${rupees(f.was)}, এখন ${rupees(f.now)}। এক বছরে এটা ${rupees(f.year)} বেশি।`, action: 'নিয়মিত পেমেন্ট দেখুন' }),
  orders: (f) => ({ title: `এই মাসে খাবারের ${f.count}টা অর্ডার`, note: `মোট ${rupees(f.all)}, প্রতিবার প্রায় ${rupees(f.each)}। পরের মাসে দুটো কমালে প্রায় ${rupees(f.saves)} হাতে থাকবে।`, action: 'খাবারের খরচ দেখুন' }),
  visits: (f) => ({ title: `${f.app} ${f.opened} বার খুলেছেন, পেমেন্ট ${f.paid ? `${f.paid} বার` : 'একবারও না'}`, note: 'গত 7 দিনে, আমার দেখা পেমেন্টগুলো থেকে।', action: 'পেমেন্ট দেখুন' }),
  baskets: (f) => ({ title: `বাজারের ${f.count}টা ছোট ডেলিভারি`, note: `এই মাসে প্রতিবার প্রায় ${rupees(f.each)}। প্রতিটায় আলাদা ফি লাগতে পারে, একটা বড় অর্ডারে ফি লাগে একবারই।`, action: 'বাজার দেখুন' }),
  cabs: (f) => ({ title: `${f.count}টা ক্যাব রাইড, ${rupees(f.all)}`, note: `প্রতি রাইডে প্রায় ${rupees(f.each)}, আর আপনার মেট্রো যাতায়াত প্রায় ${rupees(f.fare)}। দুটো বদলালে ${rupees(f.keeps)} হাতে থাকবে।`, action: 'যাতায়াত দেখুন' }),
  big_one: (f) => ({ title: `একটা পেমেন্টেই ${words(BN, f).budget} পেরিয়েছে`, note: `${f.place}, ${rupees(f.amount)}। ${f.without ? `এটা না থাকলে ${rupees(f.without)} বাকি থাকত।` : 'এটা না থাকলে ঠিক বাজেটের মধ্যেই থাকতেন।'}`, action: 'বাজেট দেখুন' }),
  month: (f) => ({ title: `${words(BN, f).on} সাধারণের চেয়ে ${rupees(f.by)} ${f.way === 'less' ? 'কম' : 'বেশি'}`, note: `${f.spent ? `এখন পর্যন্ত ${rupees(f.spent)}` : 'এখনো কিছু নয়'}। গত দুই মাসে এই দিন পর্যন্ত প্রায় ${rupees(f.usual)} ছিল।`, action: 'বাজেট দেখুন' }),
  free: (f) => ({ title: `এখনই ${f.goal}-এ ${rupees(f.amount)} রাখতে পারেন`, note: `${f.all ? 'এর আর এতটাই বাকি।' : `এতে ${f.days} দিন আগে হয়ে যাবে।`}${f.of > f.amount ? ` জমানোর মতো মোট ${rupees(f.of)}-এর মধ্য থেকে।` : ''} আপনার কার্ড, নিয়মিত পেমেন্ট আর বাজেট আগেই আলাদা রাখা আছে।`, action: 'কীভাবে দেখুন' }),
  ahead: (f) => ({ title: `${f.goal} ${f.days} দিন এগিয়ে আছে`, note: `প্ল্যানের উপরেও আপনি ${rupees(f.extra)} জমিয়েছেন বা বাদ দিয়েছেন। এখন এটা ${date(f.by, BN)}-এর মধ্যে হয়ে যেতে পারে।`, action: 'লক্ষ্য দেখুন' }),
  refund: (f) => ({ title: `${f.place} থেকে ${rupees(f.amount)} ফেরত এসেছে`, note: f.budget ? `এটা আপনার ${words(BN, f).budgetOf}ে ফিরে এসেছে।` : 'এটা আর খরচে ধরা হচ্ছে না।', action: 'পেমেন্ট দেখুন' }),
};
