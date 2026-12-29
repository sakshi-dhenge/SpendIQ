import { rupees } from '../../core/format.ts';
import type { homeCopy as Copy } from '../home.ts';
import { alli, days, listed } from './ends.ts';

export const homeCopy: (typeof Copy)['en-IN'] = {
  parts: { morning: 'ಬೆಳಿಗ್ಗೆ', day: 'ಮಧ್ಯಾಹ್ನ', evening: 'ಸಂಜೆ', night: 'ರಾತ್ರಿ' },
  low: (w) => `${listed(w.map((x) => x.for))} ಸ್ವಲ್ಪವೇ ಉಳಿದಿದೆ`,
  todo: 'ಮಾಡಬೇಕಾದ್ದು', know: 'ತಿಳಿದಿರಲಿ',
  calm: { title: 'ಇವತ್ತು ಏನೂ ಮಾಡಬೇಕಿಲ್ಲ', note: 'ಏನಾದರೂ ಇದ್ದರೆ ನಾನು ಹೇಳ್ತೀನಿ.' },
  more: (n) => `ಇನ್ನೂ ${n} ನೋಡಿ`, less: 'ಕಡಿಮೆ ತೋರಿಸಿ',
  known: {
    renews: (name) => `${name} ರಿನ್ಯೂ ಆಗುತ್ತೆ`, every: { week: 'ಪ್ರತಿ ವಾರ', month: 'ಪ್ರತಿ ತಿಂಗಳು', quarter: 'ಮೂರು ತಿಂಗಳಿಗೊಮ್ಮೆ', year: 'ವರ್ಷಕ್ಕೊಮ್ಮೆ' },
    goal: (saved, early) => `${early > 0 ? `${days(early)} ಮೊದಲೇ` : 'ಸರಿಯಾಗಿ ಸಾಗ್ತಿದೆ'}, ${rupees(saved)} ಸೇವ್ ಆಗಿದೆ`,
    goalWaits: 'ಈ ತಿಂಗಳು ದುಡ್ಡು ಉಳಿಯೋವರೆಗೆ ಕಾಯಬಹುದು',
    skipped: (n, d) => `${n} ಖರ್ಚು ಸ್ಕಿಪ್ ಮಾಡಿದ್ದಕ್ಕೆ ${days(d)} ಮೊದಲೇ`,
  },
  pill: { debit: 'ಕ್ಯಾನ್ಸಲ್ ಮಾಡೋಣ', how: 'ನಿಲ್ಲಿಸೋದು ಹೇಗೆ', learn: 'ಸೇರಿಸಿ', reached: 'ಆರಿಸಿ', move: (n) => `${rupees(n)} ಹಾಕಿ`, put: (n) => `${rupees(n)} ಹಾಕಿ`, yes: 'ಒಂದೇ' },
  guess: { title: 'ಮೊದಲ ಬಜೆಟ್‌ಗಳು ನನ್ನ ಅಂದಾಜು ಅಷ್ಟೇ', note: 'ನೀವು ಸಾಮಾನ್ಯವಾಗಿ ಖರ್ಚು ಮಾಡೋಷ್ಟು ಇಡಿ', action: 'ಇಡಿ' },
  starting: (more) => `ಇದು ನನ್ನ ಮೊದಲ ಅಂದಾಜು. ಇದನ್ನು ಈ ಬಜೆಟ್‌ಗಳಿಗೆ ಹಂಚಿದ್ದೀನಿ. ${more ? `ಇನ್ನೂ ${rupees(more)} ಯಾವ ಬಜೆಟ್‌ನಲ್ಲೂ ಇಲ್ಲ. ` : ''}ಬದಲಾಯಿಸೋಕೆ ಒಂದನ್ನು ಟ್ಯಾಪ್ ಮಾಡಿ.`,
  leftFor: (what) => `${what} ಉಳಿದಿದೆ`,
  budgets: 'ಈ ತಿಂಗಳು ಪ್ರತಿ ಬಜೆಟ್‌ನಲ್ಲಿ ಎಷ್ಟು ಉಳಿದಿದೆ',
  budgetLeft: (n) => `ಈ ತಿಂಗಳು ${rupees(n)} ಉಳಿದಿದೆ`,
  budgetOver: (n) => `ಈ ತಿಂಗಳು ${rupees(n)} ಜಾಸ್ತಿ`,
  goalPlan: (saved, target) => `${alli(rupees(target))} ${rupees(saved)}, ಲೆಕ್ಕದಲ್ಲಿ ಮಾತ್ರ`,
  goalDone: 'ಪೂರ್ತಿ ಸೇವ್ ಆಯ್ತು',
  hintSay: '31ಕ್ಕೆ ಫ್ರೆಂಡ್ಸ್ ಜೊತೆ ಡಿನ್ನರ್, 1200',
  thenShops: 'ಈಗ ಬೆಲೆ ಹೋಲಿಸಿ',
  start: { title: 'ಪ್ರತಿ ತಿಂಗಳು ಎಷ್ಟು ದುಡ್ಡು ಬರುತ್ತೆ?', text: 'ಆಗ ತಿಂಗಳು ಕಳೆದಂತೆ ಎಷ್ಟು ಉಳಿದಿದೆ ಅಂತ ತೋರಿಸ್ತೀನಿ.', action: 'ಸಂಬಳ ಸೇರಿಸಿ' },
  first: { title: 'ಇವತ್ತು ಎಷ್ಟು ಖರ್ಚಾಯ್ತು?', text: '“ಟೀ 20, ಆಟೋ 80, ಊಟ 150” ಅಂತ ಎಲ್ಲ ಒಟ್ಟಿಗೆ ಹೇಳಿ.', action: 'ಹೇಳಿ', pay: 'ಸೇರಿಸಿ' },
};
