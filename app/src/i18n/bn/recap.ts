import type { recapCopy as Copy } from '../recap.ts';

export const recapCopy: (typeof Copy)['en-IN'] = {
  of: (n, all) => `${all}-এর মধ্যে ${n}`,
  paused: 'থামানো আছে',
  pause: 'থামান',
  play: 'চালান',
  listen: 'শুনুন',
  stop: 'থামান',
  next: 'পরে',
  back: 'আগের পাতা',
  close: 'বন্ধ করুন',
  ways: 'খরচ কমানোর উপায় দেখুন',
  row: (month, soFar) => (soFar ? `আপনার ${month}, এখন পর্যন্ত` : `আপনার ${month}`),
  rowNote: 'যা চোখে পড়ার মতো ছিল, এক পাতা করে',
  nudge: (month) => ({ title: `আপনার ${month}`, body: 'আপনার নিজের পেমেন্টে যা চোখে পড়ার মতো ছিল, এক পাতা করে।' }),
};
