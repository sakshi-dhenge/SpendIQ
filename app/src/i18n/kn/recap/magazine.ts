import { rupees } from '../../../core/format.ts';
import type { magazineCopy as Copy } from '../../recap/magazine.ts';
import { alli, ginta, listed, na, pays, span } from '../ends.ts';

const of = (n: number, all: number) => `${all} ಫುಡ್ ಆರ್ಡರ್‌ಗಳಲ್ಲಿ ${n}`;

export const magazineCopy: (typeof Copy)['en-IN'] = {
  credit: 'ಸಾಂಕೇತಿಕ ಚಿತ್ರ',
  payments: (n) => pays(n),
  versus: (b, m) => {
    const by = `${m.before} ${m.till}ರವರೆಗಿನ ಖರ್ಚಿ`;
    const said = !b ? undefined : b.way === 'same' ? `ಹೆಚ್ಚುಕಡಿಮೆ ${m.till ? `${by}ನ` : na(m.before)}ಷ್ಟೇ` : `${m.till ? `${by}ಗಿಂತ` : ginta(m.before)} ${b.percent}% ${b.way === 'less' ? 'ಕಡಿಮೆ' : 'ಜಾಸ್ತಿ'}`;
    if (m.till) return said ? `ಇಲ್ಲಿಯವರೆಗೆ, ${said}.` : `ಇಲ್ಲಿಯವರೆಗೆ, ${m.till} ${m.now} ತನಕ.`;
    return said ? `${said}.` : 'ಇದು ಇಡೀ ತಿಂಗಳ ಖರ್ಚು.';
  },
  danger: 'ಹೆಚ್ಚು ಖರ್ಚಾದ ಸಮಯ',
  weekday: (day) => `${day}ಗಳು`,
  hours: (from, to) => span(from, to),
  part: (percent) => `ಫುಡ್, ಶಾಪಿಂಗ್ ದುಡ್ಡಿನ ${percent}% ಇಲ್ಲೇ.`,
  partOf: (spent, all) => `${alli(rupees(all))} ${rupees(spent)}.`,
  loyal: 'ಮತ್ತೆ ಮತ್ತೆ ಹೋದ ಜಾಗ',
  visits: (n, food) => (food ? `${n} ಆರ್ಡರ್` : `${n} ಸಲ`),
  each: (spent, each) => `ಒಟ್ಟು ${rupees(spent)}, ಪ್ರತಿ ಸಲ ಸುಮಾರು ${rupees(each)}.`,
  leak: 'ಸಣ್ಣ ಪೇಮೆಂಟ್‌ಗಳು, ಒಟ್ಟಾಗಿ',
  drip: 'ಹನಿ ಹನಿಯಾಗಿ',
  small: (n, under) => `${pays(n)}, ಒಂದೊಂದು ${rupees(under)} ಒಳಗೆ.`,
  places: (names) => `ಹೆಚ್ಚು ಸಲ ${listed(names)}. ಟ್ರಾವೆಲ್ ಇದರಲ್ಲಿ ಇಲ್ಲ.`,
  noTravel: 'ಟ್ರಾವೆಲ್ ಇದರಲ್ಲಿ ಇಲ್ಲ.',
  veto: 'ನೀವು ಸ್ಕಿಪ್ ಮಾಡಿದ್ದು',
  unspent: 'ಖರ್ಚಾಗಲಿಲ್ಲ',
  saidNo: (n) => `${n === 1 ? 'ಒಂದು' : n} ಸಲ ಬೇಡ ಅಂದ್ರಿ.`,
  largest: (item, amount) => `ದೊಡ್ಡದು ${item}, ${amount}.`,
  cancelled: (names) => `ನೀವು ಕ್ಯಾನ್ಸಲ್ ಮಾಡಿದ್ದು ${listed(names)}.`,
  goal: 'ನಿಮ್ಮ ಗೋಲ್', goa: 'ಗೋವಾ',
  there: (percent) => `${percent}% ಆಗಿದೆ`,
  saved: (saved, target) => `${alli(rupees(target))} ${rupees(saved)}.`,
  from: (added, skips) => `${[added ? `ನೀವು ಹಾಕಿದ್ದು ${rupees(added)}` : '', skips ? `ಬೇಡ ಅಂದಿದ್ದರಿಂದ ${rupees(skips)}` : ''].filter(Boolean).join(', ')}.`,
  badge: (month) => `ನಿಮ್ಮ ${month} ಬ್ಯಾಡ್ಜ್`,
  who: (who, n, all) => ({
    slayer: { name: ['ಸಬ್‌ಸ್ಕ್ರಿಪ್ಶನ್', 'ಫಿನಿಶರ್'], mark: 'ಕ್ಯಾನ್ಸಲ್', why: `${n} ಪ್ಲಾನ್ ಕ್ಯಾನ್ಸಲ್ ಮಾಡಿದ್ರಿ.` },
    midnight: { name: ['ಮಿಡ್‌ನೈಟ್', 'ಫುಡೀ'], mark: `/ ${all}`, why: `${of(n, all)} ರಾತ್ರಿ 11ರ ನಂತರವೇ.` },
    after8: { name: ['8ರ ನಂತರದ', 'ಫುಡೀ'], mark: `/ ${all}`, why: `${of(n, all)} ರಾತ್ರಿ 8ರ ನಂತರವೇ.` },
    minimalist: { name: ['ಕಡಿಮೆಯಲ್ಲೇ', 'ತೃಪ್ತಿ'], mark: n === 1 ? 'ಬಜೆಟ್' : 'ಬಜೆಟ್‌ಗಳು', why: 'ಪ್ರತಿ ಬಜೆಟ್ ಲಿಮಿಟ್ ಒಳಗೇ, ಕಳೆದ ತಿಂಗಳಿಗಿಂತ ಕಡಿಮೆ ಖರ್ಚು.' },
    sayer: { name: ['ಬೇಡ ಅನ್ನೋ', 'ಕಲೆ'], mark: n === 1 ? 'ಬೇಡ' : 'ಸಲ ಬೇಡ', why: `${n} ಸಲ ಬೇಡ ಅಂದ್ರಿ.` },
    tracker: { name: ['ಪಕ್ಕಾ', 'ಲೆಕ್ಕ'], mark: n === 1 ? 'ಪೇಮೆಂಟ್' : 'ಪೇಮೆಂಟ್‌ಗಳು', why: `${pays(n)}, ಎಲ್ಲ ಒಂದೇ ಕಡೆ.` },
  })[who],
};
