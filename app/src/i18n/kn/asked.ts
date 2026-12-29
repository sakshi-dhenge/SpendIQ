import { rupees } from '../../core/format.ts';
import type { askedCopy as Copy } from '../asked.ts';
import { alli, days, ge, inda } from './ends.ts';

export const askedCopy: (typeof Copy)['en-IN'] = {
  goal: {
    target: (name) => `${name} ಗೋಲ್`, saved: (name) => `${ge(name)} ಇಲ್ಲಿಯವರೆಗೆ ಸೇವ್ ಆಗಿದ್ದು`, when: (name) => `${ge(name)} ಪೂರ್ತಿ ಸೇವ್ ಆಗೋ ದಿನ`, pace: (name, date) => `ತಿಂಗಳಿಗೆ ಹಾಕಿದರೆ ${name} ${ge(date)} ಪೂರ್ತಿ ಆಗುತ್ತೆ`,
    toGo: (n) => `ಇನ್ನೂ ${rupees(n)} ಬೇಕು.`, has: (n) => `ಇಲ್ಲಿಯವರೆಗೆ ${rupees(n)} ಸೇವ್ ಆಗಿದೆ.`, by: (n, date) => `ತಿಂಗಳಿಗೆ ${rupees(n)} ಹಾಕಿದರೆ ${ge(date)} ಪೂರ್ತಿ ಆಗುತ್ತೆ.`, days: (d, n) => `ಅಂದರೆ ಇನ್ನೂ ${days(d)}, ತಿಂಗಳಿಗೆ ${rupees(n)} ಹಾಕಿದರೆ.`,
  },
  keep: {
    from: (n, w) => `${inda(w.budgetOf)} ${rupees(n)} ತೆಗೆಯಬಹುದು.`, fromText: (left, till, stays, w) => (stays ? `ಅಲ್ಲಿ ${till} ${rupees(left)} ಇದೆ, ಹಾಗಾಗಿ ${w.for} ${rupees(stays)} ಉಳಿಯುತ್ತೆ.` : `ಅಲ್ಲಿ ${till} ಇರೋದು ಅಷ್ಟೇ.`),
    few: (n) => `${rupees(n)} ಒಂದಕ್ಕಿಂತ ಹೆಚ್ಚು ಬಜೆಟ್‌ಗಳಿಂದ ಬರಬಹುದು.`, line: (name, n, left) => `${name}: ಉಳಿದ ${rupees(left)}ರಲ್ಲಿ ${rupees(n)}`,
    most: (n) => `ಈ ತಿಂಗಳು ನಿಮ್ಮ ಬಜೆಟ್‌ಗಳಿಂದ ಹೆಚ್ಚೆಂದರೆ ${rupees(n)} ಸಿಗುತ್ತೆ.`, mostText: (short) => `ನೀವು ಉಳಿಸಬೇಕು ಅಂದಿದ್ದಕ್ಕಿಂತ ಇದು ${rupees(short)} ಕಡಿಮೆ.`,
    not: (w) => `${inda(w.budgetOf)} ಮಾತ್ರ ಆಗಲ್ಲ.`, notText: (left, short, w) => `${w.for} ${rupees(left)} ಉಳಿದಿದೆ, ನೀವು ಉಳಿಸಬೇಕು ಅಂದಿದ್ದಕ್ಕಿಂತ ${rupees(short)} ಕಡಿಮೆ.`, rest: (w, left) => `ಉಳಿದದ್ದನ್ನು ${inda(w.budgetOf)} ತೆಗೆಯಬಹುದು, ಅಲ್ಲಿ ${rupees(left)} ಇದೆ.`,
  },
  due: { after: (card) => `${card} ಬಿಲ್ ಕಟ್ಟೋಕೆ ಕೊನೆಯ ದಿನ`, text: (n, least) => `ಕಟ್ಟಬೇಕಾದ್ದು ${rupees(n)}.${least ? ` ಮಿನಿಮಮ್ ${rupees(least)}.` : ''}` },
  minimum: { after: (card) => `${card} ಬಿಲ್‌ನಲ್ಲಿ ಇನ್ನೂ ಬಾಕಿ ಇರುತ್ತೆ`, text: (least, on) => `ಮಿನಿಮಮ್ ${rupees(least)}, ಕೊನೆಯ ತಾರೀಖು ${on}. ಅಷ್ಟೇ ಕಟ್ಟಿದರೆ ಉಳಿದಿದ್ದರ ಮೇಲೆ ಬಡ್ಡಿ ಬೀಳುತ್ತೆ. ಎಷ್ಟು ಅಂತ ಬ್ಯಾಂಕ್ ಮೆಸೇಜ್‌ನಲ್ಲಿ ಇಲ್ಲ.` },
  paidWith: { card: (card) => `ನೀವು ${inda(card)} ಕೊಟ್ಟಿದ್ದೀರಿ.`, bank: (bank) => `ಅದು ನಿಮ್ಮ ${bank} ಅಕೌಂಟ್‌ನಿಂದ ಹೋಗಿದೆ.`, unknown: 'ಯಾವುದರಿಂದ ಹೋಯ್ತು ಅಂತ ಬ್ಯಾಂಕ್ ಮೆಸೇಜ್‌ನಲ್ಲಿ ಇಲ್ಲ.', row: (name, n, on) => `${name}, ${rupees(n)}, ${on}.`, line: (from, n) => `${from}: ${rupees(n)}` },
  topOne: (name, n, on) => `ದೊಡ್ಡದು **${rupees(n)}**: ${name}, ${on}.`,
  thisOne: (name, n, on) => `${alli(name)} **${rupees(n)}**, ${on}.`,
  skipped: { line: (what, n) => `${what} ಸ್ಕಿಪ್ ಮಾಡಿದ್ದೀರಿ, ${rupees(n)}`, note: (all, left) => `ಖರ್ಚಿಗೆ ಏನೂ ಸೇರಿಸಿಲ್ಲ. ${left ? `${left} ` : ''}ಈ ತಿಂಗಳು ಸ್ಕಿಪ್ ಮಾಡಿದ್ದರಿಂದ ${all} ಖರ್ಚಾಗಲಿಲ್ಲ.` },
  back: 'ಬೇರೆಯವರು ನಿಮಗೆ ಕೊಡಬೇಕಾದ್ದು',
  inYear: 'ಒಂದು ವರ್ಷದಲ್ಲಿ ನಿಮಗೆ ಉಳಿಯೋದು',
  sum: 'ಒಟ್ಟು',
  under: (what, w) => `${what} ಈಗ ${alli(w.budgetOf)} ಇದೆ. ಬದಲಿಸೋಕೆ “ಇದನ್ನು ಶಾಪಿಂಗ್‌ಗೆ ಹಾಕಿ” ಅನ್ನಿ.`,
  noBudget: (what) => `${what} ನಿಮ್ಮ ಯಾವ ಬಜೆಟ್‌ನಲ್ಲೂ ಇಲ್ಲ, ಹಾಗಾಗಿ ಅವುಗಳಿಂದ ಏನೂ ಕಡಿಮೆ ಆಗಲ್ಲ. ತಿಂಗಳ ಒಟ್ಟು ಲೆಕ್ಕದಲ್ಲಿ ಮಾತ್ರ ಇದೆ. ಬದಲಿಸೋಕೆ “ಇದನ್ನು ಶಾಪಿಂಗ್‌ಗೆ ಹಾಕಿ” ಅನ್ನಿ.`,
};
