import type { Kind } from '../../core/merchants.ts';
import { rupees } from '../../core/format.ts';
import type { whereCopy as Copy } from '../where.ts';
import { alli, ge, pays } from './ends.ts';

const ORDERS: Kind[] = ['food_app', 'quick', 'online'];

export const whereCopy: (typeof Copy)['en-IN'] = {
  title: 'ದುಡ್ಡು ಎಲ್ಲಿಗೆ ಹೋಯ್ತು',
  all: 'ಎಲ್ಲ ಜಾಗಗಳನ್ನು ನೋಡಿ',
  rest: 'ಉಳಿದದ್ದೆಲ್ಲ',
  none: 'ಈ ತಿಂಗಳು ಇನ್ನೂ ಖರ್ಚಿಲ್ಲ',
  spentIn: (month) => `${alli(month)} ಖರ್ಚು`,
  times: (kind, n) => (ORDERS.includes(kind) ? `${n} ಆರ್ಡರ್` : kind === 'cab' ? `${n} ರೈಡ್` : pays(n)),
  most: (name, total, times) => `ಅಂಗಡಿ, ಆ್ಯಪ್‌ಗಳಲ್ಲಿ ಜಾಸ್ತಿ ಖರ್ಚು ${name} ಮೇಲೆ: ${times}, ${rupees(total)}.`,
  line: (name, total, times) => `${name} ${rupees(total)}, ${times}`,
  loose: { health: 'ಆರೋಗ್ಯ', fun: 'ಸಿನಿಮಾ, ಮೋಜು', bills: 'ಬಿಲ್‌ಗಳು', people: 'ಜನರು', cash: 'ಕ್ಯಾಶ್', local: 'ಬೇರೆ ಅಂಗಡಿಗಳು', unsorted: 'ಇನ್ನೂ ಗೊತ್ತಾಗದವು' },
  tag: {
    food_app: 'ಆ್ಯಪ್', eating_out: 'ಹೊರಗೆ ಊಟ', quick: 'ಡೆಲಿವರಿ', grocery: 'ಅಂಗಡಿ', online: 'ಆನ್‌ಲೈನ್', store: 'ಅಂಗಡಿ', cab: 'ರೈಡ್', travel: 'ಟ್ರಾವೆಲ್', fuel: 'ಪೆಟ್ರೋಲ್', health: '', fun: '', subscription: 'ಸಬ್‌ಸ್ಕ್ರಿಪ್ಶನ್',
    bills: 'ಬಿಲ್', loan: 'ಕಂತು', insurance: 'ಪ್ರೀಮಿಯಂ', invest: 'ಹೂಡಿಕೆ', person: '', cash: '', local: '',
  },
  outside: (n) => `ಇದರಲ್ಲಿ ${rupees(n)} ನಿಮ್ಮ ಬಜೆಟ್‌ಗಳ ಹೊರಗಿದೆ.`,
  move: { to: (name) => `${name}: ಯಾವ ಬಜೆಟ್‌ಗೆ?`, none: 'ಬಜೆಟ್ ಬೇಡ', done: (name, to) => (to ? `${name} ಈಗ ${alli(to)} ಇದೆ. ಮುಂದೆಯೂ ಅಲ್ಲೇ ಇರುತ್ತೆ.` : `${name} ಇನ್ನು ಯಾವ ಬಜೆಟ್‌ನಲ್ಲೂ ಲೆಕ್ಕಕ್ಕೆ ಬರಲ್ಲ.`), hint: 'ಅದು ಏನು ಅಂತ ಹೇಳೋಕೆ ಟ್ಯಾಪ್ ಮಾಡಿ. ನಾನು ನೆನಪಿಟ್ಟುಕೊಳ್ತೀನಿ.', ai: 'AI ವಿಂಗಡಿಸಿದ್ದು' },
  sheet: { other: 'ಇತರೆ', none: 'ಬಜೆಟ್ ಬೇಡ', invest: 'ಹೂಡಿಕೆ', loan: 'ಲೋನ್', insurance: 'ಇನ್ಶೂರೆನ್ಸ್', once: (to) => `ಇದು ಈಗ ${alli(to)} ಇದೆ.`, earlier: (n) => `ಹಿಂದಿನವು ಇನ್ನೂ ${n}`, split: 'ಬೇರೆಯವರ ಜೊತೆ ಹಂಚಿ', less: 'ಒಬ್ಬರನ್ನು ಕಡಿಮೆ ಮಾಡಿ', more: 'ಒಬ್ಬರನ್ನು ಸೇರಿಸಿ' },
  apartTitle: 'ಬೇರೆಯಾಗಿ ಇಟ್ಟವು',
  apartNote: 'ಈ ಪೇಮೆಂಟ್‌ಗಳನ್ನು ಖರ್ಚಿಗೆ ಸೇರಿಸಿಲ್ಲ.',
  apart: { goal: 'ಗೋಲ್‌ಗೆ ಕೊಟ್ಟಿದ್ದು', invest: 'ಹೂಡಿಕೆ', loan: 'EMI, ಲೋನ್', insurance: 'ಇನ್ಶೂರೆನ್ಸ್', subscription: 'ರೆಗ್ಯುಲರ್ ಪೇಮೆಂಟ್' },
  paidFor: { invest: (when) => `${when} ಹೂಡಿಕೆ ಮಾಡಿದ್ದು`, loan: (when) => `${when} EMI, ಲೋನ್‌ಗೆ ಕಟ್ಟಿದ್ದು`, insurance: (when) => `${when} ಇನ್ಶೂರೆನ್ಸ್‌ಗೆ ಕಟ್ಟಿದ್ದು` },
  included: 'ಖರ್ಚಿಗೆ ಸೇರಿಸಿದವು',
  manage: 'ಮುಂದಿನ ಪೇಮೆಂಟ್‌ಗಳನ್ನು ನೋಡಿ',
  back: (n) => `${rupees(n)} ವಾಪಸ್ ಬಂತು`,
  at: (place, when) => `${when} ${ge(place)} ಖರ್ಚು`,
};
