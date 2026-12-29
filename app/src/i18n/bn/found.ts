import type { askCopy as Asks, foundCopy as Copy, foundKinds as Kinds, foundLines as Lines, foundTimes as Times } from '../found.ts';

export const foundCopy: (typeof Copy)['en-IN'] = {
  noticed: 'চাণক্য লক্ষ করেছে',
  options: 'বিকল্প',
  dismiss: 'কাজের নয়',
  quiet: 'এই বিষয়টা আর তুলব না',
  payments: 'এই পেমেন্টগুলো',
};

export const askCopy: (typeof Asks)['en-IN'] = {
  where: (c) => `এই মাসে ${c.on} টাকা কোথায় গেল?`, less: (c) => `${c.on} খরচ কীভাবে কমাব?`, versus: (c) => `গত মাসের তুলনায় ${c.on} কত খরচ হয়েছে?`,
  shop: (name) => `এই মাসে ${name}-এ কত খরচ হয়েছে?`, bill: 'আমার কার্ডের বিল কবে দিতে হবে?', plans: 'আমার কোন কোন সাবস্ক্রিপশন চালু আছে?',
};

export const foundKinds: (typeof Kinds)['en-IN'] = {
  food_app: 'ফুড ডেলিভারি',
  eating_out: 'বাইরে খাওয়া',
  quick: 'দ্রুত বাজার ডেলিভারি',
  grocery: 'মুদি দোকান',
  cab: 'ক্যাব',
  travel: 'যাতায়াত',
  fuel: 'জ্বালানি',
  online: 'অনলাইন শপিং',
  store: 'দোকানে শপিং',
  fun: 'বিনোদন',
};

export const foundTimes: (typeof Times)['en-IN'] = {
  morning: 'সকালে',
  afternoon: 'দুপুরে',
  evening: 'সন্ধ্যায়',
  night: 'রাতে',
  weekends: 'শনি-রবিবারে',
  weekdays: 'সোম থেকে শুক্রবারে',
};

const byBn = (f: { today: boolean; through: number }) => (f.today ? 'এই মাসে এখন পর্যন্ত' : `${f.through} তারিখ পর্যন্ত`);

export const foundLines: (typeof Lines)['en-IN'] = {
  on: (x) => x,
  shift: (f) =>
    f.toDoor && f.perPayment
      ? { title: 'বাজারের ডেলিভারি বেড়েছে, দোকানের বিল কমেছে', note: `${byBn(f)} ${f.count} বার, গত মাসে ততদিনে ${f.lastCount} বার। দোকানের গড় বিল ${f.was} থেকে কমে ${f.other} হয়েছে।` }
      : f.perPayment
        ? { title: `${f.a}-এ বেশিবার, ${f.b}-এ ছোট অঙ্ক`, note: `${byBn(f)} ${f.count} বার পেমেন্ট হয়েছে, গত মাসে একই তারিখ পর্যন্ত ${f.lastCount} বার। ${f.b}-এ গড় পেমেন্ট ${f.was} থেকে কমে ${f.other} হয়েছে।` }
        : { title: `${f.a}-এ বেশি, ${f.b}-এ কম`, note: `${f.through} তারিখ পর্যন্ত গত মাসের তুলনায় ${f.a}-এ খরচ ${f.last} থেকে বেড়ে ${f.total} হয়েছে, আর ${f.b}-এ ${f.was} থেকে কমে ${f.other}।` },
  creep: (f) => ({ title: `${f.a} · প্রতিবার গড়ে ${f.more} বেশি`, note: `${byBn(f)} ${f.count}টা পেমেন্টের গড় ${f.average}। গত মাসে একই তারিখ পর্যন্ত ছিল ${f.before}।` }),
  more_for_less: (f) => ({ title: `${f.a}-এ পেমেন্ট বেড়েছে, খরচ কমেছে`, note: `${byBn(f)} ${f.count} বার মিলে ${f.total} গেছে। গত মাসে একই তারিখ পর্যন্ত ${f.lastCount} বারে ${f.last} গিয়েছিল।` }),
  win: (f) => ({ title: `${f.a}-এ খরচ কমই রেখেছেন`, note: `প্রতি মাসের প্রথম ${f.through} দিনে খরচ হয়েছে ${f.old} মাসে ${f.earlier}, ${f.prev} মাসে ${f.last} আর ${f.m} মাসে ${f.total}।` }),
  cluster: (f) => ({ title: `${f.a}-এ সবচেয়ে বেশি খরচ ${f.time}`, note: `${byBn(f)} ${f.all ? `পুরো ${f.total}` : `${f.total}-এর মধ্যে ${f.part}`} গেছে ${f.time}।` }),
};
