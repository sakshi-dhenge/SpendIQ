import { oneDecimal, rupees } from '../../core/format.ts';
import type { monthsCopy as Copy } from '../months.ts';

const SAME = 100;

export const monthsCopy: (typeof Copy)['en-IN'] = {
  today: 'আজকের দিনে ফিরুন',
  each: 'প্রতি মাস',
  soFar: 'এখন পর্যন্ত',
  than: (by, month) => (Math.abs(by) < SAME ? `প্রায় ${month}-এর সমান` : `${month}-এর চেয়ে ${rupees(Math.abs(by))} ${by < 0 ? 'কম' : 'বেশি'}`),
  from: (date) => `শুধু ${date} থেকে দেখা গেছে`,
  since: (date) => `${date} থেকে`,
  none: (month) => `${month} মাসে কিছু দেখা যায়নি`,
  budgets: 'আপনার বাজেটে',
  went: (month) => `${month} কেমন গেল`,
  stood: 'যা চোখে পড়েছে',
  budget: (w, by) => `${w.on} ${rupees(Math.abs(by))} ${by < 0 ? 'কম' : 'বেশি'}`,
  budgetNote: (spent, before, month) => `${rupees(spent)}, আর ${month} মাসে ${rupees(before)}`,
  largest: (date) => `সবচেয়ে বড় পেমেন্ট, ${date}`,
  short: (n) => (n >= 100_000 ? `₹${oneDecimal(n / 100_000)}L` : rupees(n)),
};
