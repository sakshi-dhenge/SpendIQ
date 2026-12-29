import { rupees } from '../../core/format.ts';
import type { pictureCopy as Copy, pictureHours as Hours } from '../pictures.ts';
import { ge, ginta, inda, na } from './ends.ts';

export const pictureHours: (typeof Hours)['en-IN'] = { morning: 'ಬೆಳಿಗ್ಗೆ', afternoon: 'ಮಧ್ಯಾಹ್ನ', evening: 'ಸಂಜೆ', night: 'ರಾತ್ರಿ', no_time: 'ಸಮಯ ಗೊತ್ತಿಲ್ಲದ ಪೇಮೆಂಟ್‌ಗಳು' };
const most = (when: string, times: boolean) => `ಜಾಸ್ತಿ ${times ? 'ಪೇಮೆಂಟ್' : 'ಖರ್ಚು'}: ${when}`;

export const pictureCopy: (typeof Copy)['en-IN'] = {
  below: (month, since) => `${since ? inda(since) : 'ಇಡೀ ತಿಂಗಳು'} ${ginta(month)} ಕಡಿಮೆ`,
  above: (month, since) => `${since ? inda(since) : 'ಇಡೀ ತಿಂಗಳು'} ${ginta(month)} ಜಾಸ್ತಿ`,
  near: (month) => `ಹೆಚ್ಚುಕಡಿಮೆ ${na(month)}ಷ್ಟೇ`,
  ahead: (n, date) => `${date} ಒಳಗೆ ಇನ್ನೂ ಸುಮಾರು ${rupees(n)}`, about: (n) => `ಸುಮಾರು ${rupees(n)}`,
  topDay: (day, _on, times) => most(day, times), topWeekday: (day, times) => most(`${day}ಗಳು`, times), topHour: (part, times) => most(pictureHours[part], times), topMonth: (month, times) => most(month, times),
  already: (month) => `ಆಗಲೇ ${month} ಎಲ್ಲಕ್ಕಿಂತ ಜಾಸ್ತಿ`,
  usual: (n) => `ಸಾಮಾನ್ಯವಾಗಿ ${rupees(n)}`,
  cut: 'ಜಾಗ ಸಾಲದ್ದಕ್ಕೆ ಇದರ ಕಾಲಂ ಚಿಕ್ಕದಾಗಿದೆ',
  most: (name, half) => `${half ? 'ಅರ್ಧಕ್ಕಿಂತ ಜಾಸ್ತಿ' : 'ಜಾಸ್ತಿ ಹೋಗಿದ್ದು'}: ${name}`,
  reason: (name) => `ದೊಡ್ಡ ವ್ಯತ್ಯಾಸ: ${name}`,
  times: (name, n) => `${name}: ${n} ಪಟ್ಟು`,
  higher: (name) => `${name} ಜಾಸ್ತಿ`, alike: 'ಹೆಚ್ಚುಕಡಿಮೆ ಸಮ', only: (name) => `${name} ಮಾತ್ರ`,
  leaves: (n, date) => `${date} ಒಳಗೆ ${rupees(n)} ಹೋಗುತ್ತೆ`, allLeaves: (date) => `ಇದೆಲ್ಲ ${date} ಒಳಗೆ ಹೋಗುತ್ತೆ`,
  left: (p) => (p ? `${p}% ಉಳಿದಿದೆ` : 'ಏನೂ ಉಳಿದಿಲ್ಲ'), free: (p) => `ಇದರಲ್ಲಿ ${p}% ಮಿಕ್ಕಿದೆ`, saved: (p) => `${p}% ಆಗಿದೆ`,
  goes: (from, to) => `${inda(`${from}%`)} ${ge(`${to}%`)}`, over: (p) => `ಬಜೆಟ್‌ಗಿಂತ ${p}% ಜಾಸ್ತಿ`,
  plan: {
    now: 'ಈಗ', after: 'ಆಮೇಲೆ', short: (n) => `${rupees(n)} ಕಡಿಮೆ`,
    room: 'ಇದಕ್ಕೆ ಸಾಕಷ್ಟು ಇದೆ', all: 'ಉಳಿದಿದ್ದೆಲ್ಲ ಇದಕ್ಕೇ ಹೋಗುತ್ತೆ', over: 'ಬಜೆಟ್‌ನಲ್ಲಿ ಅಷ್ಟು ಉಳಿದಿಲ್ಲ',
    from: (from) => `${inda(from.budgetOf)} ಹೊಂದಿಸಬಹುದು`,
  },
  stays: (p) => `ಸಂಬಳದಲ್ಲಿ ${p}% ಉಳಿಯುತ್ತೆ`, overPay: 'ಸಂಬಳಕ್ಕಿಂತ ಜಾಸ್ತಿ',
};
