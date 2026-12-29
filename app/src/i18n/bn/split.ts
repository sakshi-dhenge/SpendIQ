import { exactly, rupees } from '../../core/format.ts';
import type { splitCopy as Copy } from '../split.ts';

const of = (total: number, what?: string, on?: string) => (what ? `${[what, on].filter(Boolean).join(', ')}: ${exactly(total)}` : `মোট ${exactly(total)}`);

export const splitCopy: (typeof Copy)['en-IN'] = {
  each: 'প্রতিজন',
  of,
  says: (n, total, people, what, on) => `প্রত্যেকের ভাগে পড়ে **${exactly(n)}**: ${of(total, what, on)}, ${people} জনে সমান ভাগ।`,
  yours: 'আপনার',
  others: (n, all) => `${n === 1 ? 'বন্ধুর' : `বাকি ${n} জনের`} থেকে ${exactly(all)}`,
  count: 'শুধু আমার ভাগ ধরুন',
  back: (n, w) => `${rupees(n)} ফিরে যাবে ${w.budgetOf}ে`,
  counted: (n, w) => `${rupees(n)} আবার ${w.budgetOf}ে ফিরেছে`,
  send: 'তাদের কাছে চান',
  text: (n, what, on) => `নমস্কার, ${on ? `${on}-এর ` : ''}${what ? `${what}-এ ` : ''}আপনার ভাগে পড়েছে ${exactly(n)}।`,
};
