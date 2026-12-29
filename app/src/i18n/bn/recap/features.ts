import type { featureCopy as Copy } from '../../recap/features.ts';

export const featureCopy: (typeof Copy)['en-IN'] = {
  label: 'সংখ্যায়',
  clock: { a: 'দুপুরের আগে', b: 'রাত 9টার পর', more: { a: (by) => `রাত 9টার পরের খরচের চেয়ে ${by} বেশি।`, b: (by) => `দুপুরের আগের খরচের চেয়ে ${by} বেশি।` } },
  baskets: { a: 'দ্রুত ডেলিভারি', b: 'মুদি দোকান', more: { a: (by) => `মুদি দোকানের চেয়ে ${by} বেশি।`, b: (by) => `দ্রুত ডেলিভারি অ্যাপের চেয়ে ${by} বেশি।` } },
  orders: { a: 'ফুড অ্যাপ', b: 'রেস্তোরাঁ', more: { a: (by) => `রেস্তোরাঁর চেয়ে ${by} বেশি।`, b: (by) => `ফুড অ্যাপের চেয়ে ${by} বেশি।` } },
  weekend: { a: 'শনি-রবিবার', b: 'বাকি দিন', more: { a: (by) => `বাকি সব দিনের মোট খরচের চেয়ে ${by} বেশি।`, b: (by) => `সব শনি-রবিবারের মোট খরচের চেয়ে ${by} বেশি।` } },
  busy: { title: 'সবচেয়ে ব্যস্ত দিন', line: (count, places) => `এক দিনে ${places}টা জায়গায় ${count}টা পেমেন্ট।` },
  gap: { title: 'সবচেয়ে লম্বা বিরতি', days: (n) => `${n} দিন`, line: (from, to) => `${from} থেকে ${to} পর্যন্ত ফুড অ্যাপে কোনো পেমেন্ট হয়নি।` },
  journeys: { title: 'ক্যাবের মোট খরচ', line: (count, each) => `${count}টা পেমেন্ট, প্রতিবার প্রায় ${each}।` },
  repeat: { title: 'একই জায়গা, একই অঙ্ক', line: (amount, times) => `একই জায়গায় ${amount}, ${times} বার।`, named: (place, amount, times) => `${place}-এ ${amount}, ${times} বার।` },
  three: { title: 'সবচেয়ে বড় তিনটে পেমেন্ট', line: 'দোকানে খরচের এতটা অংশ ছিল শুধু এই পেমেন্টগুলোয়।' },
  halfway: { title: 'এই দিনের মধ্যে অর্ধেক খরচ', line: (days, rest) => `দোকানের অর্ধেক খরচ হয়েছে ${days} দিনে, বাকি অর্ধেক ${rest} দিনে।` },
};
