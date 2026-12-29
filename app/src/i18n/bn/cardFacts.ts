import { rupees } from '../../core/format.ts';
import type { cardFactCopy as Copy } from '../cardFacts.ts';

export const cardFactCopy: (typeof Copy)['en-IN'] = {
  name: (bank) => `${bank} কার্ড`,
  owed: {
    after: (card) => `আপনার ${card}-এ বকেয়া আছে`,
    none: (card) => `আপনার ${card}-এ কিছু বকেয়া নেই।`,
    paid: (n) => `এর শেষ বিল, ${rupees(n)}, মেটানো হয়ে গেছে।`,
    due: (n, on) => `এর মধ্যে ${rupees(n)} দিতে হবে ${on}-এর মধ্যে।`,
  },
  minimum: {
    after: (card) => `আপনার ${card}-এ অন্তত এতটা দিতে হবে`,
    bill: (n, on) => `পুরো বিল ${rupees(n)}, দিতে হবে ${on}-এর মধ্যে। পুরোটা দিলে কোনো সুদ লাগবে না।`,
    unknown: 'ব্যাংকের মেসেজে মিনিমাম অঙ্ক লেখা ছিল না।',
    none: 'কোনো কার্ডের বিল বাকি নেই।',
  },
  limit: {
    after: (card) => `আপনার ${card}-এ এখনো ব্যবহার করা যাবে`,
    said: (on) => `ব্যাংক এটা জানিয়েছিল ${on}।`,
    unknown: (card) => `আপনার ${card}-এ কত লিমিট বাকি আছে তা ব্যাংক জানায়নি।`,
    line: (card, n) => `${card}: ${rupees(n)}`,
  },
  since: {
    after: (card) => `শেষ বিলের পর আপনার ${card}-এ খরচ`,
    none: (card) => `শেষ বিলের পর আপনার ${card}-এ কিছু কেনা হয়নি।`,
  },
  afterBill: {
    after: 'কার্ডের বিল মেটানোর পর ব্যাংকে থাকবে',
    bill: (n, on) => `বিল ${rupees(n)}, দিতে হবে ${on}-এর মধ্যে।`,
  },
  afterCard: {
    after: 'পুরো কার্ডের টাকা মেটানোর পর ব্যাংকে থাকবে',
    bill: (n, on) => `${on}-এর মধ্যে কার্ডের মাত্র ${rupees(n)} দিলেই চলবে।`,
    card: 'পুরো কার্ড',
  },
};
