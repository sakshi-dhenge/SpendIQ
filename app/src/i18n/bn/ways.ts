import { rupees } from '../../core/format.ts';
import type { waysCopy as Copy } from '../ways.ts';

export const waysCopy: (typeof Copy)['en-IN'] = {
  title: 'জমানোর উপায়',
  keep: 'প্রতি মাসে হাতে রাখতে পারবেন',
  sooner: (goal, days) => `এভাবে প্রতি মাসে ${goal}-এর তারিখ ${days} দিন করে এগোবে।`,
  then: 'তারপর',
  also: 'এগুলোও দেখার মতো',
  less: (of, n, week) => {
    const [when, many] = [week ? 'সপ্তাহে' : 'মাসে', n === 1 ? 'একটা' : 'দুটো'];
    return of === 'eating_out'
      ? `${when} ${n === 1 ? 'একবার' : 'দুবার'} কম বাইরে খাওয়া`
      : of === 'store'
        ? `${when} ${n === 1 ? 'একবার' : 'দুবার'} কম শপিং`
        : of === 'food_app'
          ? `${when} খাবারের ${many} অর্ডার কম`
          : `${when} ${many} ${of === 'cab' ? 'রাইড' : of === 'online' ? 'অনলাইন অর্ডার' : 'আউটিং'} কম`;
  },
  seen: (month, count, each) => `${month} মাসে ${count} বার, প্রতিবার প্রায় ${rupees(each)}`,
  seenFees: (month, count, all, fees) => `${month} মাসে ${count} বার, মোট ${rupees(all)}। প্রায় ${rupees(fees)} প্ল্যাটফর্ম ফি।`,
  card: (name, places, month, missed) => ({ title: `${places.length ? `${places.join(' আর ')}-এ` : 'অনলাইনে'} ${name} ব্যবহার করুন`, why: `${month} মাসে ${rupees(missed)} অন্যভাবে দিয়েছিলেন।` }),
  cabs: (month, count, each, fare) => ({ title: 'দুটো ক্যাবের বদলে মেট্রো', why: `${month} মাসে ${count} বার, প্রতিবার প্রায় ${rupees(each)}। মেট্রোয় প্রায় ${rupees(fare)}।` }),
  twice: (job, names, all, least) => ({ title: `একটাই ${{ music: 'মিউজিক', video: 'স্ট্রিমিং', storage: 'স্টোরেজ', ai: 'AI' }[job]} প্ল্যান রাখুন`, why: `${names}, মিলে মাসে ${rupees(all)}। ${least} ছেড়ে দিলে এতটা হাতে থাকবে।` }),
  plan: (name, when) => ({ title: `${name} বন্ধ করুন`, why: `রিনিউ হবে ${when}। শুধু যদি আর ব্যবহার না করেন।` }),
  lower: (w, n) => `${w.budget} ${rupees(n)} কমান`,
  lowered: (w, limit) => `${w.budget} এখন মাসে ${rupees(limit)}`,
  see: 'দেখুন',
  plans: 'দুটো প্ল্যান দেখুন',
  theCard: 'কার্ড দেখুন',
  later: 'এখন নয়',
  laterSaid: 'ঠিক আছে, এই মাসে নয়',
  none: { title: 'এখনো আলাদা কিছু চোখে পড়েনি', note: 'মাস যত এগোবে, আপনার অর্ডার, রাইড আর প্ল্যানগুলো দেখতে থাকব।' },
  now: (n) => `এছাড়াও আপনার ব্যাংকে ${rupees(n)} বাড়তি আছে, যা আজই সঞ্চয়ে যেতে পারে।`,
  home: (n) => `মাসে ${rupees(n)} হাতে রাখতে পারেন`,
  homeNote: (first, more) => (more ? `${first}, আরও ${more}টা` : first),
  go: 'উপায়গুলো দেখুন',
  choose: 'শুরু করতে একটা বাছুন',
  start: { title: 'জমানো শুরু করব কোনটা দিয়ে?', note: 'চাণক্যের সাথে কথা বলুন' },
};
