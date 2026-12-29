import type { widgetCopy as Copy } from '../widget.ts';

export const widgetCopy: (typeof Copy)['en-IN'] = {
  start: 'শুরু করতে ট্যাপ করুন',
  ask: 'SpendIQ-কে জিজ্ঞাসা করুন',
  pin: { title: 'হোম স্ক্রিনে রাখুন', note: 'SpendIQ না খুলেই দেখুন কত বাকি আছে।' },
  over: 'এই মাসে বেশি',
  plan: (item) => `আজ ${item}-এর জন্য`,
  counted: 'বাজেটে আগেই ধরা আছে',
  kept: (n) => `${n} খরচ করেননি`,
  saved: 'খরচ হয়নি',
  stays: 'এখনো আপনার বাজেটেই আছে',
  sooner: (goal, days) => (days ? `যোগ হয়েছে, ${goal} ${days} দিন এগোল` : `${goal}-এর জন্য ওয়ালেটে আছে`),
};
