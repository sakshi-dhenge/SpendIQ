import { rupees } from '../../core/format.ts';
import type { aloudCopy as Aloud, lookCopy as Copy } from '../screen.ts';
import { alli, dated, ge, inda, listed, pays } from './ends.ts';

type Look = (typeof Copy)['en-IN'];

export const aloudCopy: (typeof Aloud)['en-IN'] = { about: (n) => `ಸುಮಾರು ${n}`, rupees: 'ರೂಪಾಯಿ', percent: 'ಪರ್ಸೆಂಟ್' };

const before = (than: string) => `${than} ತನಕ ಆಗಿದ್ದಕ್ಕಿಂತ`;
const often: Look['often'] = ({ more, count, before: was }, say = String) => {
  const t = (n: number) => (n === 1 ? 'ಒಂದು ಸಲ' : `${say(n)} ಸಲ`);
  if (!was) return `${t(count)}, ಮುಂಚೆ ಒಂದು ಸಲವೂ ಇಲ್ಲ`;
  if (!count) return `ಈ ಸಲ ಒಂದೂ ಇಲ್ಲ, ಮುಂಚೆ ${t(was)}`;
  return count === was ? `ಎರಡೂ ತಿಂಗಳು ${t(count)}, ಆದರೆ ಪ್ರತಿ ಸಲ ${more ? 'ಜಾಸ್ತಿ' : 'ಕಡಿಮೆ'}` : `${t(count)}, ಮುಂಚೆ ${t(was)}`;
};

export const lookCopy: Look = {
  to: (name, on) => on ?? `${name} ಮೇಲೆ`,
  rest: 'ಉಳಿದ ಎಲ್ಲ',
  unsorted: ['ಯಾವುದು ಅಂತ ಗೊತ್ತಾಗದ ಪೇಮೆಂಟ್‌ಗಳು', 'ಯಾವುದು ಅಂತ ಗೊತ್ತಾಗದ ಪೇಮೆಂಟ್‌ಗಳಿಗೆ'],
  kinds: {
    food_app: ['ಡೆಲಿವರಿ ಆ್ಯಪ್‌ಗಳು', 'ಡೆಲಿವರಿ ಆ್ಯಪ್‌ಗಳ ಮೇಲೆ'], eating_out: ['ಹೊರಗೆ ಊಟ', 'ಹೊರಗೆ ಊಟದ ಮೇಲೆ'], quick: ['ಕ್ವಿಕ್ ಡೆಲಿವರಿ', 'ಕ್ವಿಕ್ ಡೆಲಿವರಿ ಮೇಲೆ'], grocery: ['ದಿನಸಿ ಅಂಗಡಿಗಳು', 'ದಿನಸಿ ಅಂಗಡಿಗಳಲ್ಲಿ'], online: ['ಆನ್‌ಲೈನ್ ಶಾಪಿಂಗ್', 'ಆನ್‌ಲೈನ್ ಶಾಪಿಂಗ್ ಮೇಲೆ'], store: ['ಅಂಗಡಿಗಳು', 'ಅಂಗಡಿಗಳಲ್ಲಿ'],
    cab: ['ಕ್ಯಾಬ್, ಆಟೋ', 'ಕ್ಯಾಬ್, ಆಟೋ ಮೇಲೆ'], travel: ['ಟ್ರಾವೆಲ್', 'ಟ್ರಾವೆಲ್ ಮೇಲೆ'], fuel: ['ಪೆಟ್ರೋಲ್', 'ಪೆಟ್ರೋಲ್ ಮೇಲೆ'], health: ['ಆರೋಗ್ಯ', 'ಆರೋಗ್ಯದ ಮೇಲೆ'], fun: ['ಸಿನಿಮಾ, ಮೋಜು', 'ಸಿನಿಮಾ, ಮೋಜಿನ ಮೇಲೆ'], subscription: ['ಸಬ್‌ಸ್ಕ್ರಿಪ್ಶನ್‌ಗಳು', 'ಸಬ್‌ಸ್ಕ್ರಿಪ್ಶನ್‌ಗಳ ಮೇಲೆ'], bills: ['ಬಿಲ್‌ಗಳು', 'ಬಿಲ್‌ಗಳ ಮೇಲೆ'],
    invest: ['ಹೂಡಿಕೆ', 'ಹೂಡಿಕೆಗೆ'], loan: ['ಲೋನ್ ಕಂತುಗಳು', 'ಲೋನ್ ಕಂತುಗಳಿಗೆ'], insurance: ['ಇನ್ಶೂರೆನ್ಸ್', 'ಇನ್ಶೂರೆನ್ಸ್‌ಗೆ'], person: ['ಜನರಿಗೆ ಕಳಿಸಿದ್ದು', 'ಜನರಿಗೆ'], cash: ['ಕ್ಯಾಶ್', 'ಕ್ಯಾಶ್ ಆಗಿ'], local: ['ಬೇರೆ ಜಾಗಗಳು', 'ಬೇರೆ ಜಾಗಗಳಲ್ಲಿ'],
  },
  hours: { morning: 'ಬೆಳಿಗ್ಗೆ', afternoon: 'ಮಧ್ಯಾಹ್ನ', evening: 'ಸಂಜೆ', night: 'ರಾತ್ರಿ', no_time: 'ಸಮಯ ಗೊತ್ತಿಲ್ಲ' },
  atHours: { morning: 'ಬೆಳಿಗ್ಗೆ', afternoon: 'ಮಧ್ಯಾಹ್ನ', evening: 'ಸಂಜೆ', night: 'ರಾತ್ರಿ', no_time: 'ಗೊತ್ತಿಲ್ಲದ ಸಮಯದಲ್ಲಿ' },
  onDate: (date) => dated(date),
  onWeekday: (day) => `${day}ಗಳಲ್ಲಿ`,
  inMonth: (month) => alli(month),
  names: (all) => `${listed(all)} ಮೇಲೆ`,
  inDays: (n) => `${n} ದಿನದಲ್ಲಿ`,
  onDays: { weekdays: 'ಸೋಮವಾರದಿಂದ ಶುಕ್ರವಾರ', weekends: 'ವೀಕೆಂಡ್‌ನಲ್ಲಿ' },
  onlyAt: (when) => `${when} ಮಾತ್ರ`,
  untimed: (n) => (n === 1 ? 'ಒಂದು ಪೇಮೆಂಟ್‌ನ ಸಮಯ ಗೊತ್ತಿಲ್ಲ, ಹಾಗಾಗಿ ಅದು ಇದರಲ್ಲಿ ಇಲ್ಲ.' : `${n} ಪೇಮೆಂಟ್‌ಗಳ ಸಮಯ ಗೊತ್ತಿಲ್ಲ, ಹಾಗಾಗಿ ಅವು ಇದರಲ್ಲಿ ಇಲ್ಲ.`),
  without: (what) => `${what} ಬಿಟ್ಟು`,
  above: (n) => `${rupees(n)} ಮೇಲಿನ ಪೇಮೆಂಟ್‌ಗಳು ಮಾತ್ರ`,
  spent: (on, when) => `${when} ${on ? `${on} ` : ''}ಖರ್ಚು`,
  payments: (n, on, when, above) => `${when} ${on ? `${on} ` : ''}${above ? `${rupees(above)} ಮೇಲಿನ ` : ''}${n === 1 ? 'ಒಂದು ಪೇಮೆಂಟ್‌ನಲ್ಲಿ' : `${n} ಪೇಮೆಂಟ್‌ಗಳಲ್ಲಿ`}`,
  made: (on, when) => `${when} ${on ?? 'ಮಾಡಿದ್ದು'}`,
  cameTo: (n) => `ಒಟ್ಟು ${rupees(n)}.`,
  moreTimes: (n, more, than) => `${before(than)} ${n} ${more ? 'ಜಾಸ್ತಿ' : 'ಕಡಿಮೆ'}.`,
  mostTimes: (on, count) => `ಹೆಚ್ಚು ${on}: ${count}.`,
  end: '.',
  everything: 'ಎಲ್ಲದರ ಮೇಲೆ',
  apart: (a, b, more) => (more ? `${a} ಜಾಸ್ತಿ, ${b} ಕಡಿಮೆ` : `${a} ಕಡಿಮೆ, ${b} ಜಾಸ್ತಿ`),
  alike: (a, b) => `${a}, ${b} ಸಮ`,
  versus: (more, on, than, when) => [when ? `${than} ತಿಂಗಳಿಗಿಂತ` : before(than), when, on, more ? 'ಜಾಸ್ತಿ' : 'ಕಡಿಮೆ'].filter(Boolean).join(' '),
  same: (than, over) => (over ? `${than} ತಿಂಗಳಷ್ಟೇ` : `${than} ತನಕ ಆಗಿದ್ದಷ್ಟೇ`),
  aboutSame: 'ಹೆಚ್ಚುಕಡಿಮೆ ಅಷ್ಟೇ ಇದೆ.',
  more: (n, more, than) => `${before(than)} ${rupees(n)} ${more ? 'ಜಾಸ್ತಿ' : 'ಕಡಿಮೆ'}.`,
  moved: (name, form, n, r) => `${form ?? `${name} ಮೇಲೆ`} ${rupees(n)} ${r.more ? 'ಜಾಸ್ತಿ' : 'ಕಡಿಮೆ'}: ${often(r)}.`,
  alsoMoved: (name, form, n, more) => `${form ?? `${name} ಮೇಲೆ`} ${rupees(n)} ${more ? 'ಜಾಸ್ತಿ' : 'ಕಡಿಮೆ'}.`,
  often,
  spread: 'ಇದಕ್ಕೆ ಒಂದೇ ಕಾರಣ ಇಲ್ಲ, ಹಲವು ಸಣ್ಣ ಸಣ್ಣ ಬದಲಾವಣೆಗಳಿವೆ.',
  notSeen: (month) => `${alli(month)} ಏನೂ ನೋಡಿಲ್ಲ, ಹಾಗಾಗಿ ಎರಡನ್ನೂ ಹೋಲಿಸೋಕಾಗಲ್ಲ.`,
  partSeen: (month, from) => (from ? `${alli(month)} ${inda(from)} ಮಾತ್ರ ನೋಡಿದ್ದೀನಿ, ಹಾಗಾಗಿ ಎರಡನ್ನೂ ಹೋಲಿಸೋಕಾಗಲ್ಲ.` : `${month} ಪೂರ್ತಿ ನೋಡಿಲ್ಲ, ಹಾಗಾಗಿ ಎರಡನ್ನೂ ಹೋಲಿಸೋಕಾಗಲ್ಲ.`),
  noTime: 'ಕೆಲವು ಪೇಮೆಂಟ್‌ಗಳ ಸಮಯ ಗೊತ್ತಿಲ್ಲ, ಹಾಗಾಗಿ ಎರಡನ್ನೂ ಸರಿಯಾಗಿ ಹೋಲಿಸೋಕಾಗಲ್ಲ.',
  abroad: 'ಕೆಲವು ಕಾರ್ಡ್ ಪೇಮೆಂಟ್‌ಗಳು ಬೇರೆ ಕರೆನ್ಸಿಯಲ್ಲಿವೆ, ಹಾಗಾಗಿ ಎರಡನ್ನೂ ಸರಿಯಾಗಿ ಹೋಲಿಸೋಕಾಗಲ್ಲ.',
  most: (to, percent) => `ಜಾಸ್ತಿ ಖರ್ಚು ${to}, ಒಟ್ಟು ಖರ್ಚಿನ ${percent}%.`,
  mostAt: (when, percent) => `ಬಹುಪಾಲು ಖರ್ಚು ${when}, ಒಟ್ಟು ಖರ್ಚಿನ ${percent}%.`,
  biggestAt: (when, percent) => `ಜಾಸ್ತಿ ಖರ್ಚು ${when}, ಒಟ್ಟು ಖರ್ಚಿನ ${percent}%.`,
  overHalf: (to, n, count) => `ಅರ್ಧಕ್ಕಿಂತ ಜಾಸ್ತಿ ${to}: ${count}, ${rupees(n)}.`,
  allOf: (name, count) => `ಎಲ್ಲ ${name} ಮೇಲೆಯೇ, ${count}.`,
  knownFrom: (date) => `ನನಗೆ ಗೊತ್ತಿರೋ ಮೊದಲ ಪೇಮೆಂಟ್ ${date}.`,
  largest: (name, n, date) => `ದೊಡ್ಡದು ${name}, ${rupees(n)}, ${date}.`,
  latest: (name, n, date) => `ಕೊನೆಯದು ${name}, ${rupees(n)}, ${date}.`,
  shares: ['ಹೆಚ್ಚುಕಡಿಮೆ ಎಲ್ಲ', 'ಅರ್ಧಕ್ಕಿಂತ ಜಾಸ್ತಿ', 'ಸುಮಾರು ಅರ್ಧ', 'ಸುಮಾರು ಮೂರನೇ ಒಂದು ಭಾಗ', 'ಸುಮಾರು ಕಾಲು ಭಾಗ'],
  each: (on, when) => `${when} ${on ? `${on} ` : ''}ಒಂದು ಪೇಮೆಂಟ್‌ನ ಸರಾಸರಿ`,
  eachNote: (n, all) => `${pays(n)}, ಒಟ್ಟು ${rupees(all)}.`,
  topOf: (n, latest, on, when) => `${when} ${on ? `${on} ` : ''}${n === 1 ? '' : `${n} `}${latest ? 'ಕೊನೆಯ' : 'ದೊಡ್ಡ'} ${n === 1 ? 'ಪೇಮೆಂಟ್‌ನಲ್ಲಿ' : 'ಪೇಮೆಂಟ್‌ಗಳಲ್ಲಿ'}`,
  usualMonth: (on) => `ಸಾಮಾನ್ಯ ತಿಂಗಳಲ್ಲಿ ${on ? `${on} ` : ''}ಖರ್ಚು`,
  monthNote: (month, n, now, so) => `ಜಾಸ್ತಿ ${alli(month)}, ${rupees(n)}. ${alli(now)} ಇಲ್ಲಿಯವರೆಗೆ ${rupees(so)}.`,
  heading: (on, till) => `${till} ತನಕ ${on ? `${on} ` : ''}ಆಗಬಹುದಾದ ಖರ್ಚು`,
  range: (low, high, months) => (low === high ? `${months === 1 ? 'ಕಳೆದ ತಿಂಗಳ' : `ಕಳೆದ ${months} ತಿಂಗಳ`} ಇದೇ ದಿನಗಳ ಪ್ರಕಾರ.` : `${inda(rupees(low))} ${rupees(high)} ನಡುವೆ, ಕಳೆದ ${months} ತಿಂಗಳ ಇದೇ ದಿನಗಳ ಪ್ರಕಾರ.`),
  stillDue: (n) => `ರೆಗ್ಯುಲರ್ ಪೇಮೆಂಟ್‌ಗಳಿಗೆ ಇನ್ನೂ ${rupees(n)} ಕಟ್ ಆಗುತ್ತೆ. ಅದು ಇದರಲ್ಲಿ ಇಲ್ಲ.`,
  early: 'ಒಂದು ಪೂರ್ತಿ ತಿಂಗಳು ಕಳೆದರೆ, ಈ ತಿಂಗಳು ಎಷ್ಟಕ್ಕೆ ಮುಗಿಯುತ್ತೆ ಅಂತ ಹೇಳಬಲ್ಲೆ.',
  regular: 'ಸಾಮಾನ್ಯ ತಿಂಗಳಲ್ಲಿ ರೆಗ್ಯುಲರ್ ಪೇಮೆಂಟ್‌ಗಳು', plans: 'ಸಾಮಾನ್ಯ ತಿಂಗಳಲ್ಲಿ ಸಬ್‌ಸ್ಕ್ರಿಪ್ಶನ್‌ಗಳು', nonePlans: 'ಯಾವ ಸಬ್‌ಸ್ಕ್ರಿಪ್ಶನೂ ಕಾಣ್ತಿಲ್ಲ.',
  nextCharge: (n, name, amount, date) => `${pays(n)}. ಮುಂದಿನದು ${name}, ${rupees(amount)}, ${date}.`,
  noneRegular: 'ಪ್ರತಿ ತಿಂಗಳು ಬರೋದು ಯಾವುದೂ ಕಾಣ್ತಿಲ್ಲ.',
  odd: (n) => (n ? 'ಪೇಮೆಂಟ್, ಒಂದು ಸಲ ನೋಡಿ' : 'ವಿಚಿತ್ರ ಅನ್ನಿಸೋ ಪೇಮೆಂಟ್'),
  noOdd: 'ಎರಡು ಸಲ ಹೋಗಿದ್ದು, ಬೆಲೆ ಏರಿದ್ದು, ಚಾರ್ಜ್, ಮಾಮೂಲಿಗಿಂತ ದೊಡ್ಡ ಮೊತ್ತ, ಯಾವುದೂ ಕಾಣ್ತಿಲ್ಲ.',
  odds: {
    double: (name, n, date) => `${ge(name)} ${rupees(n)} ಎರಡು ಸಲ ಹೋಗಿರಬಹುದು, ${date}.`,
    price_up: (name, n, _, was) => `${name} ${inda(rupees(was))} ${ge(rupees(n))} ಏರಿದೆ.`,
    fees: (name, n, date) => `${name}: ${rupees(n)} ಚಾರ್ಜ್, ${date}.`,
    unusual: (name, n, date, was) => `${name}: ${dated(date)} ${rupees(n)}, ಸಾಮಾನ್ಯವಾಗಿ ಸುಮಾರು ${rupees(was)}.`,
    first_large: (name, n, date) => `${name} ಹೊಸದು, ${rupees(n)}, ${date}.`,
  },
  say: {
    total: (n, count, one) => `${n}, ${count} ${one ? 'ಪೇಮೆಂಟ್‌ನಲ್ಲಿ' : 'ಪೇಮೆಂಟ್‌ಗಳಲ್ಲಿ'}.`,
    than: (n, more) => `ಕಳೆದ ತಿಂಗಳು ಇದೇ ದಿನಕ್ಕೆ ಆಗಿದ್ದಕ್ಕಿಂತ ${n} ${more ? 'ಜಾಸ್ತಿ' : 'ಕಡಿಮೆ'}.`,
    aboutSame: 'ಕಳೆದ ತಿಂಗಳು ಇದೇ ದಿನಕ್ಕೂ ಹೆಚ್ಚುಕಡಿಮೆ ಇಷ್ಟೇ.',
    inAll: (n) => `ಒಟ್ಟು ${n}.`,
    because: (more, kind, how) => `${more ? 'ಜಾಸ್ತಿ ಆಗಿದೆ' : 'ಕಡಿಮೆ ಆಗಿದೆ'}. ಮುಖ್ಯ ಕಾರಣ ${kind}: ${how}.`,
    spread: (more) => `${more ? 'ಜಾಸ್ತಿ ಆಗಿದೆ' : 'ಕಡಿಮೆ ಆಗಿದೆ'}, ಆದರೆ ಒಂದೇ ಕಾರಣ ಇಲ್ಲ, ಹಲವು ಸಣ್ಣ ಬದಲಾವಣೆಗಳು.`,
    difference: (n, more) => `ಒಟ್ಟಿನಲ್ಲಿ ${n} ${more ? 'ಜಾಸ್ತಿ' : 'ಕಡಿಮೆ'}.`,
    first: (n, more) => `ಮೊದಲನೆಯದು ${n} ${more ? 'ಜಾಸ್ತಿ' : 'ಕಡಿಮೆ'}.`,
    by: (n) => `ವ್ಯತ್ಯಾಸ ${n}.`,
    alike: 'ಎರಡೂ ಹೆಚ್ಚುಕಡಿಮೆ ಸಮ.',
    count: (n) => `${n} ಪೇಮೆಂಟ್`,
    most: (to, share) => `ಜಾಸ್ತಿ ಖರ್ಚು ${to}${share ? `, ${share}` : ''}.`,
    onePlace: (share) => (share ? `ಜಾಸ್ತಿ ಒಂದೇ ಕಡೆ ಹೋಗಿದೆ, ${share}.` : 'ಹಲವು ಕಡೆ ಸ್ವಲ್ಪ ಸ್ವಲ್ಪ ಹೋಗಿದೆ.'),
    overHalf: (to) => `ಅರ್ಧಕ್ಕಿಂತ ಜಾಸ್ತಿ ${to}.`,
    at: (when, share) => `ಜಾಸ್ತಿ ಖರ್ಚು ${when}${share ? `, ${share}` : ''}.`,
    largest: (n) => `ದೊಡ್ಡದು ${n}.`,
  },
};
