import { rupees } from '../../core/format.ts';
import type { didCopy as Copy } from '../did.ts';
import { alli } from './ends.ts';

export const didCopy: (typeof Copy)['en-IN'] = {
  undo: 'ಅನ್‌ಡೂ',
  done: 'ಆಯ್ತು',
  keeping: (name) => `${name} ಮುಂದುವರಿಯುತ್ತೆ`,
  cancelled: (name) => `${name} ಬಗ್ಗೆ ಇನ್ನು ನೆನಪಿಸಲ್ಲ`,
  later: 'ಮತ್ತೆ ಆಮೇಲೆ ಕೇಳ್ತೀನಿ',
  budgets: 'ಈಗ ಬಜೆಟ್‌ಗಳು ನಿಮ್ಮ ಖರ್ಚಿಗೆ ಸರಿಯಾಗಿವೆ',
  bought: (n, budget) => `${alli(budget)} ${rupees(n)} ಸೇರಿತು`,
  stays: (n, budget) => `${rupees(n)} ${alli(budget).replace(/ಲ್ಲಿ$/, 'ಲ್ಲೇ')} ಇದೆ`,
  again: 'ಸ್ಯಾಂಪಲ್ ತಿಂಗಳು ಮತ್ತೆ ಶುರುವಾಗುತ್ತೆ',
  wipes: 'ನೀವು ಮಾಡಿದ ಬದಲಾವಣೆಗಳು ಹೋಗುತ್ತವೆ.',
  restart: 'ಮತ್ತೆ ಶುರು',
};
