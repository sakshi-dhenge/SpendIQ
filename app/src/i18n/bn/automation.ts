import type { automationCopy as Copy } from '../automation.ts';

export const automationCopy: (typeof Copy)['en-IN'] = {
  title: 'শপিং অ্যাপ খুললেই দেখাক',
  note: 'iPhone-এ এটা শুধু আপনিই সেট করতে পারবেন। মাত্র কয়েক মিনিট, একবারই।',
  start: {
    ios27: 'Shortcuts-এ + ট্যাপ করুন, তারপর “Automation” আর “App” বাছুন। শর্টকাটের বিবরণ চাইলে আগে “Edit”-এ ট্যাপ করুন।',
    earlier: 'Shortcuts-এ “Automation” খুলে + ট্যাপ করুন আর “App” বাছুন।',
  },
  pick: {
    ios27: '“When App is Opened”-এ “App” ট্যাপ করে একটা অ্যাপ বাছুন। আরও যোগ করতে পাশের + ট্যাপ করুন।',
    earlier: 'আপনার অ্যাপগুলো বাছুন, তারপর “Is Opened” আর “Run Immediately”। এরপর “Next” আর “Create New Shortcut”-এ ট্যাপ করুন।',
  },
  show: '“Show my budget” যোগ করে ওই অ্যাপগুলোর বাজেট বাছুন। প্রতিটা লাইনের জন্য একটা বানান:',
  hide: {
    ios27: 'শেষে সব অ্যাপের জন্য আরেকটা: “Closed” আর “Hide my budget”, যাতে বেরিয়ে এলেই সরে যায়।',
    earlier: 'শেষে সব অ্যাপের জন্য আরেকটা: “Is Closed” আর “Hide my budget”, যাতে বেরিয়ে এলেই সরে যায়।',
  },
  open: 'Shortcuts খুলুন',
  tryIt: 'এরপর হোম স্ক্রিনে গিয়ে দেখুন। কয়েক মিনিট পর টাকার অঙ্কটা নিজে থেকেই সরে যায়।',
};
