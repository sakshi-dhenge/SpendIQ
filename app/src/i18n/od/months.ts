import { oneDecimal, rupees } from '../../core/format.ts';
import type { monthsCopy as Copy } from '../months.ts';

const SAME = 100;

export const monthsCopy: (typeof Copy)['en-IN'] = {
  today: 'ଆଜିକୁ ଫେରନ୍ତୁ',
  each: 'ପ୍ରତି ମାସ',
  soFar: 'ଏଯାଏଁ',
  than: (by, month) => (Math.abs(by) < SAME ? `ପ୍ରାୟ ${month} ସହ ସମାନ` : `${month}-ଠାରୁ ${rupees(Math.abs(by))} ${by < 0 ? 'କମ୍' : 'ଅଧିକ'}`),
  from: (date) => `କେବଳ ${date}-ରୁ ଦେଖାଯାଇଛି`,
  since: (date) => `${date}-ରୁ`,
  none: (month) => `${month} ମାସରେ କିଛି ଦେଖାଯାଇନାହିଁ`,
  budgets: 'ଆପଣଙ୍କ ବଜେଟରେ',
  went: (month) => `${month} କିପରି ଗଲା`,
  stood: 'ଯାହା ଖାସ୍ ଥିଲା',
  budget: (w, by) => `${w.on} ${rupees(Math.abs(by))} ${by < 0 ? 'କମ୍' : 'ଅଧିକ'}`,
  budgetNote: (spent, before, month) => `${rupees(spent)}, ଆଉ ${month} ମାସରେ ${rupees(before)}`,
  largest: (date) => `ସବୁଠୁ ବଡ଼ ପେମେଣ୍ଟ୍, ${date}`,
  short: (n) => (n >= 100_000 ? `₹${oneDecimal(n / 100_000)}L` : rupees(n)),
};
