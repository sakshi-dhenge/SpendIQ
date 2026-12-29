import { rupees } from '../../core/format.ts';
import type { packUnits as Units, productNames as Names, shoppingCopy as Copy } from '../shopping.ts';

export const productNames: (typeof Names)['en-IN'] = {
  milk: 'দুধ', eggs: 'ডিম', bread: 'পাউরুটি', atta: 'আটা', rice: 'চাল', dal: 'ডাল', paneer: 'পনির', curd: 'দই', butter: 'মাখন', oil: 'তেল', sugar: 'চিনি', tea: 'চাপাতা',
  coffee: 'কফি', salt: 'নুন', onions: 'পেঁয়াজ', potatoes: 'আলু', tomatoes: 'টমেটো', bananas: 'কলা', apples: 'আপেল', poha: 'চিঁড়ে', soap: 'সাবান', detergent: 'ডিটারজেন্ট',
  biscuits: 'বিস্কুট', pizza: 'পিৎজা', shoes: 'জুতো', headphones: 'হেডফোন', earbuds: 'ইয়ারবাড', phone: 'ফোন', shirt: 'শার্ট', backpack: 'ব্যাকপ্যাক', running: 'রানিং',
};

export const packUnits: (typeof Units)['en-IN'] = {
  g: ['গ্রাম', 'কেজি'],
  ml: ['মিলি', 'লিটার'],
  pc: ['', ''],
};

const list = (xs: string[]) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} আর ${xs.at(-1)}` : xs[0] ?? '');

export const shoppingCopy: (typeof Copy)['en-IN'] = {
  idea: 'দুধ, ডিম আর পাউরুটি কোথায় সবচেয়ে সস্তা?',
  list,
  size: (s) => `সাইজ ${s}`,
  sample: 'নমুনা দাম',
  live: 'এখনকার দাম',
  choices: (n, from) => (n === 1 ? `একটা পেয়েছি, ${rupees(from)}।` : `${n}টা বিকল্প আছে, শুরু ${rupees(from)} থেকে।`),
  leftAt: (price, left, w) => `${rupees(price)} হলে ${w.for} ${rupees(left)} বাকি থাকবে।`,
  checking: (n) => (n ? `${n}টা দোকানে দাম দেখছি` : 'দোকানগুলোতে দাম দেখছি'),
  delivered: (shop, n) => `${shop}-এ ${rupees(n)}, ডেলিভারি সহ।`,
  at: (shop, noFees) => `${shop}-এ, ${noFees ? 'ফি আলাদা' : 'ডেলিভারি সহ'}`,
  beforeFees: (shop, n) => `${shop}-এ ${rupees(n)}, ফি আলাদা।`,
  row: {
    waiting: 'দেখছি',
    ready: 'দাম পাওয়া গেছে',
    fees: (n) => `এর মধ্যে ${rupees(n)} ফি`,
    free: 'ফ্রি ডেলিভারি',
    noFees: 'ফি দেখানো হয়নি',
    missing: (items) => `${items} নেই`,
    failed: 'দেখা যায়নি',
    other: (size) => `শুধু ${size}`,
  },
  dearerByFees: (shop) => `ফি ধরলে ${shop}-এ আর সস্তা পড়ে না।`,
  unknownFees: (shop) => `${shop} ফি দেখায় না, তাই ওখানে আরও কমও হতে পারে।`,
  leaves: (n, w) => `এরপর ${w.for} ${rupees(n)} বাকি থাকবে।`,
  over: (n, w) => `${w.for} যা বাকি আছে, এটা তার চেয়ে ${rupees(n)} বেশি।`,
  notNow: 'এখন নয়',
  open: (shop) => `${shop} খুলুন`,
  opened: (shop) => `${shop} খোলা হয়েছে।`,
  openedNote: 'ওখানে খুঁজতে প্রতিটায় ট্যাপ করুন। যাচাই আর পেমেন্ট তাদের অ্যাপেই হবে।',
  now: { title: 'এটা কি এখনই দরকার?', body: (left, w, date) => `${date} পর্যন্ত ${w.for} ${rupees(left)} আছে।`, wait: 'অপেক্ষা করা যাবে', need: 'এখনই দরকার' },
  later: { title: (month) => `${month} মাসে কিনলে সুবিধা হবে।`, body: 'দামে নজর রাখব, আর মাসের বাজেটে হলে একবার জানাব।', no: 'না, থাক', watch: 'নজর রাখুন' },
  watching: { title: (item) => `${item}-এর দামে নজর রাখছি।`, under: (n) => `${rupees(n)}-এর কমে`, body: 'বাজেটে হলেই একবার জানাব। ততক্ষণ কিছু করতে হবে না।', see: 'আমার তালিকা দেখুন' },
  noneUnder: (n) => `এখনো ${rupees(n)}-এর কমে কিছু নেই।`,
  lowest: (shop, n) => `সবচেয়ে কম ${rupees(n)}, ${shop}-এ।`,
  notFound: (item) => `${item} খুঁজে পাইনি।`,
  notHere: 'ওখানে নেই',
  notFoundNote: 'যে দোকানগুলো দেখতে পারি, তার কোনোটাতেই এখন নেই।',
  cannot: (item) => `${item}-এর দাম এখনো দেখতে পারি না।`,
  cannotNote: 'এখন শুধু বাজারের দাম মেলাতে পারি।',
  unclear: 'কী খুঁজব?',
  unclearNote: 'এভাবে বলুন: “দুধ, ডিম আর পাউরুটি” বা “3,000-এর কমে রানিং জুতো”।',
  failed: 'দোকানগুলোর সাথে যোগাযোগ করা যায়নি।',
  failedNote: 'কিছুক্ষণ পর আবার চেষ্টা করুন।',
  again: 'আবার চেষ্টা করুন',
  done: 'হয়েছে',
};
