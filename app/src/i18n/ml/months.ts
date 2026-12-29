import type { monthsCopy as Copy } from '../months.ts';
import { oneDecimal, rupees } from '../../core/format.ts';
import { at, than, turned } from './forms.ts';

const SAME = 100;

export const monthsCopy: (typeof Copy)['en-IN'] = {
  today: 'ഇന്നത്തേക്ക് തിരിച്ച്',
  each: 'ഓരോ മാസവും', soFar: 'ഇതുവരെ',
  than: (by, month) => (Math.abs(by) < SAME ? `ഏതാണ്ട് ${month} പോലെ തന്നെ` : `${than(month)} ${rupees(Math.abs(by))} ${by < 0 ? 'കുറവ്' : 'കൂടുതൽ'}`),
  from: (date) => `${turned(date)} മുതലുള്ളതേ അറിയൂ`,
  since: (date) => `${turned(date)} മുതൽ`,
  none: (month) => `${at(month)} ഒന്നും കണ്ടിട്ടില്ല`,
  budgets: 'നിങ്ങളുടെ ബജറ്റുകളിൽ',
  went: (month) => `${month} എങ്ങനെ പോയി`,
  stood: 'വേറിട്ടു നിന്നത്',
  budget: (w, by) => `${w.on} ${rupees(Math.abs(by))} ${by < 0 ? 'കുറവ്' : 'കൂടുതൽ'}`,
  budgetNote: (spent, before, month) => `${rupees(spent)}, ${at(month)} ${rupees(before)}`,
  largest: (date) => `ഏറ്റവും വലിയ പേയ്മെന്റ്, ${turned(date)}`,
  short: (n) => (n >= 100_000 ? `₹${oneDecimal(n / 100_000)}L` : rupees(n)),
};
