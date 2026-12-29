import { oneDecimal, rupees } from '../../core/format.ts';
import type { monthsCopy as Copy } from '../months.ts';

const SAME = 100;

export const monthsCopy: (typeof Copy)['en-IN'] = {
  today: 'ਅੱਜ ਤੇ ਵਾਪਸ',
  each: 'ਹਰ ਮਹੀਨਾ',
  soFar: 'ਹੁਣ ਤੱਕ',
  than: (by, month) => (Math.abs(by) < SAME ? `ਲਗਭਗ ${month} ਜਿੰਨਾ ਹੀ` : `${month} ਨਾਲੋਂ ${rupees(Math.abs(by))} ${by < 0 ? 'ਘੱਟ' : 'ਵੱਧ'}`),
  from: (date) => `ਸਿਰਫ਼ ${date} ਤੋਂ ਦਿਖਦਾ ਹੈ`,
  since: (date) => `${date} ਤੋਂ`,
  none: (month) => `${month} ਵਿੱਚ ਕੁਝ ਨਹੀਂ ਦਿਖਿਆ`,
  budgets: 'ਤੁਹਾਡੇ ਬਜਟਾਂ ਵਿੱਚ',
  went: (month) => `${month} ਕਿਵੇਂ ਰਿਹਾ`,
  stood: 'ਕੀ ਖ਼ਾਸ ਰਿਹਾ',
  budget: (w, by) => `${w.on} ${rupees(Math.abs(by))} ${by < 0 ? 'ਘੱਟ' : 'ਵੱਧ'}`,
  budgetNote: (spent, before, month) => `${rupees(spent)}, ਅਤੇ ${month} ਵਿੱਚ ${rupees(before)}`,
  largest: (date) => `ਸਭ ਤੋਂ ਵੱਡਾ ਪੇਮੈਂਟ, ${date}`,
  short: (n) => (n >= 100_000 ? `₹${oneDecimal(n / 100_000)}L` : rupees(n)),
};
