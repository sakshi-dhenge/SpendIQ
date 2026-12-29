import { dayName, longDate, rupees, weekdayName } from '../../../core/format.ts';
import type { paperCopy as Copy } from '../../recap/paper.ts';
import { alli, ginta, pays, span } from '../ends.ts';

const T = 'kn-IN';
const COUNTS = ['ಸೊನ್ನೆ', 'ಒಂದು', 'ಎರಡು', 'ಮೂರು', 'ನಾಲ್ಕು', 'ಐದು', 'ಆರು', 'ಏಳು', 'ಎಂಟು', 'ಒಂಬತ್ತು', 'ಹತ್ತು', 'ಹನ್ನೊಂದು', 'ಹನ್ನೆರಡು'];
const word = (n: number) => COUNTS[n] ?? String(n);
const times = (n: number) => `${word(n)} ಸಲ`;
/** Short words that stay on one line. */
const whole = (words: string) => (words.length < 24 ? words.replaceAll(' ', '\u00a0') : words);

export const paperCopy: (typeof Copy)['en-IN'] = {
  paper: (month) => month,
  sections: { danger: 'ಹೆಚ್ಚು ಖರ್ಚಾದ ಸಮಯ', loyal: 'ಮತ್ತೆ ಮತ್ತೆ ಹೋದ ಜಾಗ', leak: 'ಸಣ್ಣ ಪೇಮೆಂಟ್‌ಗಳು, ಒಟ್ಟಾಗಿ', veto: 'ನೀವು ಸ್ಕಿಪ್ ಮಾಡಿದ್ದು', goal: 'ನಿಮ್ಮ ಗೋಲ್', badge: 'ತಿಂಗಳ ಬ್ಯಾಡ್ಜ್' },
  edition: (soFar) => (soFar ? 'ಇಲ್ಲಿಯವರೆಗೆ' : 'ಇಡೀ ತಿಂಗಳು'),
  from: (d) => `1ರಿಂದ ${longDate(d, T)} ${d.getFullYear()}`,
  on: (d) => `${dayName(d, T)}, ${longDate(d, T)} ${d.getFullYear()}`,

  less: (percent, x) => `${alli(x.month)} ${percent}% ಕಡಿಮೆ ಖರ್ಚು`,
  more: (percent, x) => `${alli(x.month)} ${percent}% ಜಾಸ್ತಿ ಖರ್ಚು`,
  same: (x) => `${x.month}, ${x.before} ಹೆಚ್ಚುಕಡಿಮೆ ಸಮ`,
  alone: (x) => `${x.month} ಒಟ್ಟು ಖರ್ಚು`,
  payments: (p, x) => `${x.soFar ? 'ಇಲ್ಲಿಯವರೆಗಿನ ಖರ್ಚು' : 'ತಿಂಗಳ ಖರ್ಚು'}, ${p.count === 1 ? 'ಒಂದು ಪೇಮೆಂಟ್‌ನಲ್ಲಿ' : `${p.count} ಪೇಮೆಂಟ್‌ಗಳಲ್ಲಿ`}.`,
  then: (n, x) => `${alli(x.before)} ${x.soFar ? 'ಇದೇ ದಿನಕ್ಕೆ ' : ''}${rupees(n)}.`,
  regular: 'ರೆಗ್ಯುಲರ್ ಪೇಮೆಂಟ್‌ಗಳು ಇದರಲ್ಲಿ ಇಲ್ಲ.',

  warning: 'ಹವಾಮಾನ ಎಚ್ಚರಿಕೆ',
  hours: (p) => `${weekdayName(p.weekday, T)}ಗಳು, ${span(p.from, p.to)}`,
  share: (p) => `ಫುಡ್, ಶಾಪಿಂಗ್ ದುಡ್ಡಿನಲ್ಲಿ: ${alli(rupees(p.of))} ${rupees(p.spent)}.`,

  regularAt: (shop) => `${shop} ರೆಗ್ಯುಲರ್ ಕಸ್ಟಮರ್`,
  visits: (p) => (p.food ? `${word(p.visits)} ಆರ್ಡರ್` : times(p.visits)),
  each: (n) => `ಪ್ರತಿ ಸಲ ಸುಮಾರು ${rupees(n)}`,

  drops: (n) => `ಹನಿ ಹನಿಯಾಗಿ ${rupees(n)}`,
  small: (p) => `${word(p.count)} ಪೇಮೆಂಟ್, ಒಂದೊಂದು ${rupees(p.under)} ಒಳಗೆ. ಟ್ರಾವೆಲ್ ಇದರಲ್ಲಿ ಇಲ್ಲ.`,
  often: (names) => `ಹೆಚ್ಚು ಸಲ: ${names.map(whole).join(', ')}.`,

  noes: (n) => `${times(n)} ಬೇಡ ಅಂದಿದ್ದರಿಂದ ಖರ್ಚಾಗಲಿಲ್ಲ`,
  largest: (item, n) => `ದೊಡ್ಡ “ಬೇಡ”: ${item}, ${n}.`,
  stopped: (name, n) => `${name} ನಿಲ್ಲಿಸಿದ್ದಾಗಿ ಹೇಳಿದ್ರಿ, ${rupees(n)}.`,

  packed: (goal, percent, isTrip) => `${goal}, ${percent}% ${isTrip ? 'ರೆಡಿ' : 'ಆಗಿದೆ'}`,
  of: (p) => `${alli(rupees(p.target))} ${rupees(p.saved)}`,
  sources: (p) => (p.added && p.fromSkips ? `ನೀವು ಹಾಕಿದ್ದು ${rupees(p.added)}, ${whole(`ಬೇಡ ಅಂದಿದ್ದರಿಂದ ${rupees(p.fromSkips)}.`)}` : p.fromSkips ? 'ಎಲ್ಲ ಬೇಡ ಅಂದಿದ್ದರಿಂದಲೇ.' : 'ಎಲ್ಲ ನೀವು ಹಾಕಿದ್ದೇ.'),
  began: (percent, x) => `${x.month} ಶುರುವಿನಲ್ಲಿ ${percent}%`,

  winner: (x) => `${x.month} ಬಹುಮಾನ`,
  who: { slayer: 'ಸಬ್‌ಸ್ಕ್ರಿಪ್ಶನ್ ಫಿನಿಶರ್', midnight: 'ಮಿಡ್‌ನೈಟ್ ಫುಡೀ', after8: '8ರ ನಂತರದ ಫುಡೀ', minimalist: 'ಕಡಿಮೆಯಲ್ಲೇ ತೃಪ್ತಿ', sayer: 'ಬೇಡ ಅನ್ನೋ ಕಲೆ', tracker: 'ಪಕ್ಕಾ ಲೆಕ್ಕ' },
  why: {
    slayer: ({ count }) => `${word(count)} ಪ್ಲಾನ್ ನಿಲ್ಲಿಸಿದ್ದಾಗಿ ಹೇಳಿದ್ರಿ.`,
    midnight: ({ count, of }) => `${word(of!)} ಫುಡ್ ಆರ್ಡರ್‌ಗಳಲ್ಲಿ ${word(count)} ${whole('ರಾತ್ರಿ 11ರ ನಂತರವೇ.')}`,
    after8: ({ count, of }) => `${word(of!)} ಫುಡ್ ಆರ್ಡರ್‌ಗಳಲ್ಲಿ ${word(count)} ${whole('ರಾತ್ರಿ 8ರ ನಂತರವೇ.')}`,
    minimalist: ({ count }, x) => `${count === 1 ? 'ಬಜೆಟ್ ಲಿಮಿಟ್ ಒಳಗೇ' : `${word(count)} ಬಜೆಟ್‌ಗಳೂ ಲಿಮಿಟ್ ಒಳಗೇ`}, ${ginta(x.before)} ಕಡಿಮೆ ಖರ್ಚು.`,
    sayer: ({ count }) => `${times(count)} ಬೇಡ ಅಂದ್ರಿ.`,
    tracker: ({ count }) => `${pays(count)}, ಎಲ್ಲ ಒಂದೇ ಕಡೆ.`,
  },
  outOf: (n) => alli(String(n)),
  end: '.',
};
