import { oneDecimal, rupees } from '../../core/format.ts';
import type { monthsCopy as Copy } from '../months.ts';
import { alli, ginta, inda, na } from './ends.ts';

export const monthsCopy: (typeof Copy)['en-IN'] = {
  today: 'ಇವತ್ತಿಗೆ ವಾಪಸ್',
  each: 'ಒಂದೊಂದು ತಿಂಗಳು', soFar: 'ಇಲ್ಲಿಯವರೆಗೆ',
  than: (by, month) => (Math.abs(by) < 100 ? `ಹೆಚ್ಚುಕಡಿಮೆ ${na(month)}ಷ್ಟೇ` : `${ginta(month)} ${rupees(Math.abs(by))} ${by < 0 ? 'ಕಡಿಮೆ' : 'ಜಾಸ್ತಿ'}`),
  from: (date) => `${inda(date)} ಮಾತ್ರ ಕಂಡಿದ್ದು`,
  since: (date) => inda(date),
  none: (month) => `${alli(month)} ಏನೂ ಕಂಡಿಲ್ಲ`,
  budgets: 'ನಿಮ್ಮ ಬಜೆಟ್‌ಗಳಲ್ಲಿ',
  went: (month) => `${month} ಹೇಗಿತ್ತು`,
  stood: 'ಮುಖ್ಯ ವಿಷಯಗಳು',
  budget: (w, by) => `${w.on} ${rupees(Math.abs(by))} ${by < 0 ? 'ಕಡಿಮೆ' : 'ಜಾಸ್ತಿ'}`,
  budgetNote: (spent, before, month) => `${rupees(spent)}, ${alli(month)} ${rupees(before)}`,
  largest: (date) => `ದೊಡ್ಡ ಪೇಮೆಂಟ್, ${date}`,
  short: (n) => (n >= 100_000 ? `₹${oneDecimal(n / 100_000)}L` : rupees(n)),
};
