import { rupees } from '../../core/format.ts';
import type { didCopy as Copy } from '../did.ts';

export const didCopy: (typeof Copy)['en-IN'] = {
  undo: 'ফিরিয়ে আনুন',
  done: 'হয়েছে',
  keeping: (name) => `${name} চালু থাকছে`,
  cancelled: (name) => `${name} নিয়ে আর মনে করাব না`,
  later: 'পরে আবার জিজ্ঞাসা করব',
  budgets: 'আপনার বাজেট এখন আপনার আসল খরচের মতো হয়েছে',
  bought: (n, budget) => `${budget}-এ ${rupees(n)} যোগ হয়েছে`,
  stays: (n, budget) => `${rupees(n)} ${budget}-এই থাকল`,
  again: 'নমুনা মাস আবার শুরু হয়েছে',
  wipes: 'এতে আপনি যা বদলেছেন তা সরে যাবে।',
  restart: 'আবার শুরু করুন',
};
