import { rupees } from '../../../core/format.ts';
import type { magazineCopy as Copy } from '../../recap/magazine.ts';

const list = (of: string[], and: string) => (of.length > 1 ? `${of.slice(0, -1).join(', ')} ${and} ${of.at(-1)}` : of.join(''));
const hourBn = (h: number) => `${h < 12 ? 'সকাল' : h < 16 ? 'দুপুর' : h < 20 ? 'সন্ধ্যা' : 'রাত'} ${h % 12 || 12}`;

export const magazineCopy: (typeof Copy)['en-IN'] = {
  credit: 'নমুনা ছবি',
  payments: (n) => `${n}টা পেমেন্ট`,
  versus: (b, m) => {
    const than = m.till ? `${m.till} ${m.before} পর্যন্ত খরচ` : m.before;
    const said = !b ? undefined : b.way === 'same' ? `প্রায় ${than}-এর সমান` : `${than}-এর চেয়ে ${b.percent}% ${b.way === 'less' ? 'কম' : 'বেশি'}`;
    if (m.till) return said ? `এখন পর্যন্ত, ${said}।` : `${m.till} ${m.now} পর্যন্ত।`;
    return said ? `${said}।` : 'এটাই পুরো মাসের হিসাব।';
  },
  danger: 'কখন সবচেয়ে বেশি খরচ হয়েছে',
  weekday: (day) => day,
  hours: (from, to) => (to === 24 ? (from ? `${hourBn(from)}-এর পর` : 'সারাদিন') : from ? `${hourBn(from)} থেকে ${hourBn(to)}` : `${hourBn(to)}-এর আগে`),
  part: (percent) => `আপনার খাবার আর শপিংয়ের ${percent}% টাকা এই সময়েই গেছে।`,
  partOf: (spent, of) => `${rupees(of)}-এর মধ্যে ${rupees(spent)}।`,
  loyal: 'বারবার যেখানে',
  visits: (n, food) => (food ? `${n}টা অর্ডার` : `${n} বার`),
  each: (spent, each) => `মোট ${rupees(spent)}, প্রতিবার প্রায় ${rupees(each)}।`,
  leak: 'ছোট পেমেন্ট, সব মিলিয়ে',
  drip: 'ফোঁটা ফোঁটা',
  small: (n, under) => `${n}টা পেমেন্ট, প্রতিটা ${rupees(under)}-এর কম।`,
  places: (names) => `সবচেয়ে বেশিবার ${list(names, 'আর')}। যাতায়াত বাদ রাখা হয়েছে।`,
  noTravel: 'যাতায়াত বাদ রাখা হয়েছে।',
  veto: 'যা বাদ দিয়েছেন',
  unspent: 'খরচ হয়নি',
  saidNo: (n) => `আপনি ${n} বার না বলেছেন।`,
  largest: (item, amount) => `সবচেয়ে বড়টা ছিল ${item}, ${amount}।`,
  cancelled: (names) => `আপনি ${list(names, 'আর')} বন্ধ করেছেন।`,
  goal: 'আপনার লক্ষ্য',
  goa: 'গোয়া',
  there: (percent) => `${percent}% পূরণ`,
  saved: (saved, target) => `${rupees(target)}-এর মধ্যে ${rupees(saved)}।`,
  from: (plan, skips) => `${[plan ? `${rupees(plan)} আপনার প্ল্যান থেকে` : '', skips ? `${rupees(skips)} না বলায়` : ''].filter(Boolean).join(', ')}।`,
  badge: (month) => `${month} মাসের আপনার ব্যাজ`,
  who: (who, n, of) => ({
    slayer: { name: ['সাবস্ক্রিপশন', 'জয়ী'], mark: 'বন্ধ', why: `আপনি ${n}টা প্ল্যান বন্ধ করেছেন।` },
    midnight: { name: ['মিডনাইট', 'ফুডি'], mark: `/ ${of}`, why: `${of}টা খাবারের অর্ডারের মধ্যে ${n}টা রাত 11টার পর এসেছে।` },
    after8: { name: ['আফটার-8', 'ফুডি'], mark: `/ ${of}`, why: `${of}টা খাবারের অর্ডারের মধ্যে ${n}টা রাত 8টার পর এসেছে।` },
    minimalist: { name: ['হিসাবি', 'মন'], mark: 'বাজেট', why: 'প্রতিটা বাজেট লিমিটের মধ্যে, আর গত মাসের চেয়ে কম খরচ।' },
    sayer: { name: ['না বলতে', 'পটু'], mark: 'বার না', why: `আপনি ${n} বার না বলেছেন।` },
    tracker: { name: ['নিখুঁত', 'হিসাব'], mark: 'পেমেন্ট', why: `${n}টা পেমেন্ট, সব এক জায়গায়।` },
  })[who],
};
