import { rupees } from '../../core/format.ts';
import type { storyCopy as Copy } from '../story.ts';

export const storyCopy: (typeof Copy)['en-IN'] = {
  row: (month) => `আপনার ${month}, 30 সেকেন্ডে`,
  rowNote: 'চাণক্য শোনাবে, আপনার নিজের পেমেন্ট নিয়ে',
  nudge: (month) => ({ title: `আপনার ${month}, 30 সেকেন্ডে`, body: 'চাণক্য পড়ে শোনাবে, আপনার নিজের পেমেন্ট নিয়ে।' }),
  all: (month, count, amount, soFar) => (soFar ? `${month} মাসে এখন পর্যন্ত ${count}টা পেমেন্টে খরচ হয়েছে ${rupees(amount)}।` : `${month} মাসে ${count}টা পেমেন্টে খরচ হয়েছে ${rupees(amount)}।`),
  where: (first, amount, then, most, monthly) => `${most ? '' : 'যেগুলো চিনতে পেরেছি তার মধ্যে '}সবচেয়ে বেশি গেছে ${first}-এ: ${rupees(amount)}।${then.length ? ` এরপর ${then.join(' আর ')}।` : ''}${monthly ? ` প্রতি মাসে যাওয়া ${rupees(monthly)} এর বাইরে।` : ''}`,
  changed: (by, more, before, sameDay) => (sameDay ? `${before} মাসে এই দিন পর্যন্ত যা হয়েছিল, তার চেয়ে ${rupees(by)} ${more ? 'বেশি' : 'কম'}।` : `${before}-এর চেয়ে ${rupees(by)} ${more ? 'বেশি' : 'কম'}।`),
  reason: (name, by, more, _sameDay) => `শুধু ${name}-এই ${rupees(by)} ${more ? 'বেশি' : 'কম'} গেছে।`,
  reasonGone: (name, by, month) => `এর মধ্যে ${rupees(by)} ছিল ${name}-এর, যেখানে ${month ? `${month} মাসে` : 'এবার'} যাননি।`,
  reasonNew: (name, by, before) => `এর মধ্যে ${rupees(by)} হলো ${name}-এর, যা ${before} মাসে ছিল না।`,
  monthly: 'প্রতি মাসে',
  short: { people: 'মানুষজন', bills: 'বিল', health: 'স্বাস্থ্য', fun: 'বিনোদন', cash: 'নগদ', local: 'পাশের দোকান' },
  wentBack: (name, count, amount) => `${name}-এ ${count} বার গেছেন, মোট ${rupees(amount)}।`,
  next: (month, what, keeps) => `${month} মাসের জন্য একটা কথা: ${what}। এতে মাসে ${rupees(keeps)} হাতে থাকবে।`,
  nextGoal: (month, what, keeps, goal, days) => `${month} মাসের জন্য একটা কথা: ${what}। এতে মাসে ${rupees(keeps)} হাতে থাকবে, আর ${goal} ${days} দিন কাছে আসবে।`,
  stop: '।',
  kept: 'থাকবে',
  days: (till, month) => `1–${till} ${month}`,
  ask: 'চাণক্যকে জিজ্ঞাসা করুন',
  plan: (month) => ({ label: `${month}-এর প্ল্যান`, ask: `আমার জন্য ${month} মাসের প্ল্যান বানিয়ে দিন` }),
  question: (what) => `পরের মাসে এটা কীভাবে শুরু করব: ${what}?`,
  close: 'বন্ধ করুন',
  sound: (on) => (on ? 'আওয়াজ বন্ধ করুন' : 'আওয়াজ চালু করুন'),
  part: (n, of) => `${of}-এর মধ্যে অংশ ${n}`,
  hint: 'পরের অংশের জন্য ডান দিকে আর আগেরটার জন্য বাঁ দিকে ট্যাপ করুন। থামাতে চেপে ধরে রাখুন।',
};
