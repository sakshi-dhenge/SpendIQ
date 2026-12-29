import type { monthsCopy as Copy } from '../months.ts';
import { oneDecimal, rupees } from '../../core/format.ts';

const SAME = 100;

export const monthsCopy: (typeof Copy)['en-IN'] = {
  today: 'இன்றைக்குத் திரும்ப',
  each: 'ஒவ்வொரு மாதமும்', soFar: 'இதுவரை',
  than: (by, month) => (Math.abs(by) < SAME ? `கிட்டத்தட்ட ${month} மாதம் போலவே` : `${month} மாதத்தை விட ${rupees(Math.abs(by))} ${by < 0 ? 'குறைவு' : 'அதிகம்'}`),
  from: (date) => `${date} முதல் மட்டுமே தெரியும்`,
  since: (date) => `${date} முதல்`,
  none: (month) => `${month} மாதம் எதுவும் தெரியவில்லை`,
  budgets: 'உங்கள் பட்ஜெட்களில்',
  went: (month) => `${month} எப்படிப் போனது`,
  stood: 'தனித்துத் தெரிந்தவை',
  budget: (w, by) => `${w.on} ${rupees(Math.abs(by))} ${by < 0 ? 'குறைவு' : 'அதிகம்'}`,
  budgetNote: (spent, before, month) => `${rupees(spent)}, ${month} மாதம் ${rupees(before)}`,
  largest: (date) => `மிகப் பெரிய பேமெண்ட், ${date}`,
  short: (n) => (n >= 100_000 ? `₹${oneDecimal(n / 100_000)}L` : rupees(n)),
};
