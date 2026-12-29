import { rupees } from '../../core/format.ts';
import type { pictureCopy as Copy, pictureHours as Hours } from '../pictures.ts';

export const pictureHours: (typeof Hours)['en-IN'] = {
  morning: 'সকালে',
  afternoon: 'দুপুরে',
  evening: 'সন্ধ্যায়',
  night: 'রাতে',
  no_time: 'সময় না থাকা পেমেন্টে',
};

const bnMost = (when: string, times: boolean) => `সবচেয়ে বেশি ${times ? 'পেমেন্ট' : 'খরচ'} ${when}`;

export const pictureCopy: (typeof Copy)['en-IN'] = {
  below: (month, since) => (since ? `${since} থেকে ${month}-এর চেয়ে কম` : `পুরো মাস ${month}-এর চেয়ে কম`),
  above: (month, since) => (since ? `${since} থেকে ${month}-এর চেয়ে বেশি` : `পুরো মাস ${month}-এর চেয়ে বেশি`),
  near: (month) => `${month}-এর কাছাকাছি`,
  ahead: (n, date) => `${date}-এর মধ্যে আরও প্রায় ${rupees(n)}`,
  about: (n) => `প্রায় ${rupees(n)}`,
  topDay: (_day, on, times) => bnMost(on, times),
  topWeekday: (day, times) => bnMost(`${day}-এ`, times),
  topHour: (part, times) => bnMost(pictureHours[part], times),
  topMonth: (month, times) => bnMost(`${month} মাসে`, times),
  already: (month) => `${month} এখনই সবচেয়ে বেশি`,
  usual: (n) => `সাধারণত ${rupees(n)}`,
  cut: 'জায়গার জন্য এই স্তম্ভটা ছোট করে দেখানো হয়েছে',
  most: (name, half) => `${half ? 'অর্ধেকের বেশি' : 'সবচেয়ে বেশি'}: ${name}`,
  reason: (name) => `সবচেয়ে বড় তফাত: ${name}`,
  times: (name, n) => `${name}: ${n} গুণ`,
  higher: (name) => `${name} বেশি`,
  alike: 'প্রায় একই',
  only: (name) => `শুধু ${name}`,
  leaves: (n, date) => `${date}-এর মধ্যে ${rupees(n)} কাটবে`,
  allLeaves: (date) => `পুরোটাই ${date}-এর মধ্যে কাটবে`,
  left: (p) => (p ? `${p}% বাকি আছে` : 'কিছুই বাকি নেই'),
  free: (p) => `এর ${p}% জমাতে পারবেন`,
  saved: (p) => `${p}% পূরণ হয়েছে`,
  goes: (from, to) => `${from}% থেকে ${to}%-এ`,
  over: (p) => `বাজেটের চেয়ে ${p}% বেশি`,
  plan: {
    now: 'এখন',
    after: 'এরপর',
    short: (n) => `${rupees(n)} কম`,
    room: 'বাজেটে টাকা আছে',
    all: 'যা বাকি আছে সবটাই লাগবে',
    over: 'বাজেটে যত বাকি তার চেয়ে বেশি',
    from: (from) => `${from.budgetOf} থেকে নেওয়া যাবে`,
  },
  stays: (p) => `আয়ের ${p}% হাতে থাকবে`,
  overPay: 'আয়ের চেয়ে বেশি',
};
