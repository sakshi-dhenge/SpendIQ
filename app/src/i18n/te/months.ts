import { oneDecimal, rupees } from '../../core/format.ts';
import type { monthsCopy as Copy } from '../months.ts';
import { te } from './ends.ts';

export const monthsCopy: (typeof Copy)['en-IN'] = {
  today: 'ఈరోజుకి తిరిగి',
  each: 'ఒక్కో నెల', soFar: 'ఇప్పటిదాకా',
  than: (by, month) => (Math.abs(by) < 100 ? `దాదాపు ${month} లాగే` : `${month} కంటే ${rupees(Math.abs(by))} ${by < 0 ? 'తక్కువ' : 'ఎక్కువ'}`),
  from: (date) => `${date} నుంచే కనిపించింది`,
  since: (date) => `${date} నుంచి`,
  none: (month) => `${te(month, 'లో')} ఏమీ కనిపించలేదు`,
  budgets: 'మీ బడ్జెట్లలో',
  went: (month) => `${month} ఎలా గడిచింది`,
  stood: 'ముఖ్యమైనవి',
  budget: (w, by) => `${w.on} ${rupees(Math.abs(by))} ${by < 0 ? 'తక్కువ' : 'ఎక్కువ'}`,
  budgetNote: (spent, before, month) => `${rupees(spent)}, ${te(month, 'లో')} ${rupees(before)}`,
  largest: (date) => `పెద్ద పేమెంట్, ${date}`,
  short: (n) => (n >= 100_000 ? `₹${oneDecimal(n / 100_000)}L` : rupees(n)),
};
