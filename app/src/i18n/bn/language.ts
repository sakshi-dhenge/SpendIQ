import type { languageCopy as Copy } from '../language.ts';

export const languageCopy: (typeof Copy)['en-IN'] = {
  title: 'ভাষা',
  all: 'সব ভাষা',
  failed: (name) => `${name} লোড হয়নি। ইন্টারনেট দেখে আবার ট্যাপ করুন।`,
  typed: 'AI বন্ধ থাকলে আমি শুধু ইংরেজি, হিন্দি আর মারাঠিতে লেখা প্রশ্ন পড়তে পারি। তার বদলে নিচের যেকোনোটায় ট্যাপ করুন।',
};
