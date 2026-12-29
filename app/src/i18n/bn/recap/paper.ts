import { dayName, longDate, rupees, weekdayName } from '../../../core/format.ts';
import type { paperCopy as Copy } from '../../recap/paper.ts';

const BN = 'bn-IN';
const NOON = 12;
const whole = (words: string) => (words.length < 24 ? words.replaceAll(' ', '\u00a0') : words);
const BN_COUNTS = ['শূন্য', 'এক', 'দুই', 'তিন', 'চার', 'পাঁচ', 'ছয়', 'সাত', 'আট', 'নয়', 'দশ', 'এগারো', 'বারো'];
const bnN = (n: number) => BN_COUNTS[n] ?? String(n);
const bnHour = (h: number) => (h < NOON ? `সকাল ${h}` : h < 16 ? `দুপুর ${h === NOON ? h : h - NOON}` : h < 20 ? `সন্ধ্যা ${h - NOON}` : `রাত ${h - NOON}`);
const bnSpan = (from: number, to: number) => (from <= 0 ? (to >= 24 ? 'সারাদিন' : `${bnHour(to)}-এর আগে`) : to >= 24 ? `${bnHour(from)}-এর পর` : `${bnHour(from)} থেকে ${bnHour(to)}`);

export const paperCopy: (typeof Copy)['en-IN'] = {
  paper: (m) => m,
  sections: { danger: 'কখন সবচেয়ে বেশি খরচ হয়েছে', loyal: 'বারবার যেখানে', leak: 'ছোট পেমেন্ট, সব মিলিয়ে', veto: 'যা বাদ দিয়েছেন', goal: 'আপনার লক্ষ্য', badge: 'মাসের ব্যাজ' },
  edition: (soFar) => (soFar ? 'এখন পর্যন্ত' : 'পুরো মাস'),
  from: (d) => `1 থেকে ${longDate(d, BN)} ${d.getFullYear()}`,
  on: (d) => `${dayName(d, BN)}, ${longDate(d, BN)} ${d.getFullYear()}`,

  less: (n, x) => `${x.month} মাসে ${n}% কম খরচ`,
  more: (n, x) => `${x.month} মাসে ${n}% বেশি খরচ`,
  same: (x) => `${x.month} আর ${x.before} প্রায় সমান`,
  alone: (x) => `${x.month} মাসের মোট খরচ`,
  payments: (p, x) => `${x.soFar ? 'এখন পর্যন্ত খরচ' : 'পুরো মাসের খরচ'}, ${p.count}টা পেমেন্টে।`,
  then: (n, x) => `${x.before} মাসে ${x.soFar ? 'এই দিন পর্যন্ত ' : ''}ছিল ${rupees(n)}।`,
  regular: 'নিয়মিত পেমেন্টগুলো এতে ধরা হয়নি।',

  warning: 'আবহাওয়ার সতর্কতা',
  hours: (p) => `${weekdayName(p.weekday, BN)}, ${bnSpan(p.from, p.to)}`,
  share: (p) => `খাবার আর শপিংয়ের অংশ: ${rupees(p.of)}-এর মধ্যে ${rupees(p.spent)}।`,

  regularAt: (shop) => `${shop}-এর নিয়মিত গ্রাহক`,
  visits: (p) => `${bnN(p.visits)} ${p.food ? 'অর্ডার' : 'বার'}`,
  each: (n) => `প্রতিবার প্রায় ${rupees(n)}`,

  drops: (n) => `ফোঁটা ফোঁটা করে ${rupees(n)}`,
  small: (p) => `${bnN(p.count)}টা পেমেন্ট, প্রতিটা ${rupees(p.under)}-এর কম। যাতায়াত বাদ রাখা হয়েছে।`,
  often: (names) => `সবচেয়ে বেশিবার: ${names.map(whole).join(', ')}।`,

  noes: (n) => `${bnN(n)} বার না বলায় খরচ হয়নি`,
  largest: (item, n) => `সবচেয়ে বড়টা: ${item}, ${n}।`,
  stopped: (name, n) => `আপনি জানিয়েছেন ${name} বন্ধ করেছেন, ${rupees(n)}।`,

  packed: (goal, n, _isTrip) => `${goal}, ${n}% পূরণ`,
  of: (p) => `${rupees(p.target)}-এর মধ্যে ${rupees(p.saved)}`,
  sources: (p) => (p.fromPlan && p.fromSkips ? `${rupees(p.fromPlan)} প্ল্যান থেকে, ${whole(`${rupees(p.fromSkips)} কেনাকাটা বাদ দেওয়ায়।`)}` : p.fromSkips ? 'পুরোটাই কেনাকাটা বাদ দেওয়ায়।' : 'পুরোটাই আপনার প্ল্যান থেকে।'),
  began: (n, x) => `${x.month} শুরু হয়েছিল ${n}% দিয়ে`,

  winner: (x) => `${x.month} মাসের পুরস্কার`,
  who: { slayer: 'সাবস্ক্রিপশন জয়ী', midnight: 'মিডনাইট ফুডি', after8: 'আফটার-8 ফুডি', minimalist: 'হিসাবি মন', sayer: 'না বলতে পটু', tracker: 'নিখুঁত হিসাব' },
  why: {
    slayer: ({ count }) => `আপনি জানিয়েছেন ${bnN(count)}টা প্ল্যান বন্ধ করেছেন।`,
    midnight: ({ count, of }) => `${bnN(of!)}টা খাবারের অর্ডারের মধ্যে ${bnN(count)}টা রাত 11টার পর এসেছে।`,
    after8: ({ count, of }) => `${bnN(of!)}টা খাবারের অর্ডারের মধ্যে ${bnN(count)}টা রাত 8টার পর এসেছে।`,
    minimalist: ({ count }, x) => `${count === 1 ? 'বাজেটের ভেতরে' : `সব ${bnN(count)}টা বাজেট লিমিটের ভেতরে`}, আর ${x.before}-এর চেয়ে কম খরচ।`,
    sayer: ({ count }) => `আপনি ${bnN(count)} বার না বলেছেন।`,
    tracker: ({ count }) => `${count}টা পেমেন্ট, সব এক জায়গায়।`,
  },
  outOf: (n) => `${n}-এর মধ্যে`,
  end: '।',
};
