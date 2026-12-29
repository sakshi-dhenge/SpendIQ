import type { BadgePage, DangerPage } from '../../../brain/recap/index.ts';
import { rupees, weekdayName } from '../../../core/format.ts';
import { itemWords } from '../../items.ts';
import type { recapStoryCopy as Copy } from '../../recap/story.ts';
import { biggest } from '../../recap/biggest.ts';
import { skipAmount } from '../../skips.ts';

const BN = 'bn-IN';
const SHORT = 16;
const FITS = 18;
const isShort = (x: string) => x.length <= SHORT;
const lines = (...x: (string | false | undefined)[]) => x.filter(Boolean).join('\n');
const part = (n: number) => `${Math.round(Math.min(1, n) * 100)}%`;
const HOURS_BN: Record<number, string> = { 12: 'দুপুর 12', 17: 'বিকেল 5', 20: 'রাত 8' };
const hoursBn = ({ from, to }: DangerPage) => (!from && to === 24 ? '' : !from ? `, ${HOURS_BN[to]}-এর আগে` : to === 24 ? `, ${HOURS_BN[from]}-এর পর` : `, ${HOURS_BN[from]} থেকে ${HOURS_BN[to]}`);

const badgeBn = ({ who, count: n, of }: BadgePage, { month, soFar }: { month: string; before: string; soFar: boolean }) => {
  switch (who) {
    case 'slayer': return { title: 'সাবস্ক্রিপশন জয়ী', line: `${month} মাসে ${n}টা প্ল্যান বন্ধ করেছেন।` };
    case 'midnight': return { title: 'মিডনাইট ফুডি', line: `খাবারের ${of}টার মধ্যে ${n}টা অর্ডার\nরাত 11টার পর এসেছে।` };
    case 'after8': return { title: 'আফটার-8 ফুডি', line: `খাবারের ${of}টার মধ্যে ${n}টা অর্ডার\nরাত 8টার পর এসেছে।` };
    case 'minimalist': return { title: 'হিসাবি মন', line: `${n === 1 ? 'আপনার বাজেট' : `সব ${n}টা বাজেট`} লিমিটে ছিল, আর খরচ ${soFar ? 'গত মাসে এই দিন পর্যন্ত যা ছিল তার চেয়ে' : 'আগের মাসের চেয়ে'} কম।` };
    case 'sayer': return { title: 'না বলতে পটু', line: `${month} মাসে ${n} বার না বলেছেন।` };
    case 'tracker': return { title: 'নিখুঁত হিসাব', line: `${month} মাসে ${n}টা পেমেন্ট, সব এক জায়গায়।` };
  }
};

export const recapStoryCopy: (typeof Copy)['en-IN'] = {
  headline(p, { month, before, soFar }) {
    const than = soFar ? `${p.till} ${before} পর্যন্ত খরচ` : `${before} মাসের খরচ`;
    return { name: soFar ? `${month}, এখন পর্যন্ত` : `আপনার ${month}`, title: rupees(p.total), line: lines(`${p.count}টা পেমেন্ট।`, p.before && (p.before.way === 'same' ? `প্রায় ${than}ের সমান।` : `${than}ের চেয়ে ${p.before.percent}% ${p.before.way === 'less' ? 'কম' : 'বেশি'}।`)) };
  },
  danger: (p) => ({ name: 'কখন সবচেয়ে বেশি খরচ হয়েছে', title: `${weekdayName(p.weekday, BN)}${hoursBn(p)}`, line: `এই সময়ে ${rupees(p.spent)} গেছে, খাবার আর শপিংয়ের ${p.percent}%।` }),
  loyal(p) {
    const times = p.food ? `${p.visits}টা অর্ডার` : `${p.visits} বার`;
    const line = `মোট ${rupees(p.spent)},\nপ্রতিবার প্রায় ${rupees(p.each)}।`;
    return { name: 'বারবার যেখানে', ...(isShort(p.shop) ? { title: `${p.shop}, ${times}`, line } : { title: `একটাই দোকান, ${times}`, line: `${p.shop}: ${line}` }) };
  },
  leak: (p) => ({ name: 'ছোট পেমেন্ট, সব মিলিয়ে', title: `ছোট পেমেন্টে ${rupees(p.spent)}`, line: `${rupees(p.under)}-এর কম ${p.count}টা পেমেন্ট।\nযাতায়াত এতে ধরা হয়নি।` }),
  veto(p) {
    const most = biggest(p);
    const fit = most && most.item.length <= FITS ? most : undefined;
    const plans = p.cancelled.length;
    return { name: 'যা বাদ দিয়েছেন', title: `${skipAmount(BN, p)} খরচ হয়নি`, line: lines(`${p.count} বার না বলেছেন।`, plans ? `${plans}টা প্ল্যান বন্ধ করেছেন।` : fit && `সবচেয়ে বড়টা: ${itemWords(BN, fit.item)}, ${skipAmount(BN, fit)}।`) };
  },
  goal(p) {
    const [was, now] = [part(p.was), part(p.now)];
    const moved = was === now ? now : `${was} থেকে ${now}`;
    const from = lines(p.added > 0 && `${rupees(p.added)} আপনি যোগ করেছেন${p.fromSkips > 0 ? ',' : '।'}`, p.fromSkips > 0 && `${rupees(p.fromSkips)} কেনাকাটা বাদ দেওয়ায়।`);
    return { name: 'আপনার লক্ষ্য', counted: `${rupees(p.target)}-এর মধ্যে ${rupees(p.saved)}`, ...(isShort(p.goal) ? { title: `${p.goal}: ${moved}`, line: from } : { title: `${moved} পর্যন্ত`, line: `${p.goal}।\n${from}` }) };
  },
  badge: (p, m) => ({ name: `${m.month} মাসের ব্যাজ`, ...badgeBn(p, m) }),
};
