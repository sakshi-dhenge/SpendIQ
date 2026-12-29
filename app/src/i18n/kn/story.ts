import { rupees } from '../../core/format.ts';
import type { storyCopy as Copy } from '../story.ts';
import { alli, days, ge, ginta, pays } from './ends.ts';

export const storyCopy: (typeof Copy)['en-IN'] = {
  row: (month) => `30 ಸೆಕೆಂಡ್‌ನಲ್ಲಿ ನಿಮ್ಮ ${month}`,
  rowNote: 'ನಿಮ್ಮ ಪೇಮೆಂಟ್‌ಗಳಿಂದ, ಚಾಣಕ್ಯಳ ಮಾತಲ್ಲಿ',
  nudge: (month) => ({ title: `30 ಸೆಕೆಂಡ್‌ನಲ್ಲಿ ನಿಮ್ಮ ${month}`, body: 'ನಿಮ್ಮ ಪೇಮೆಂಟ್‌ಗಳನ್ನು ನೋಡಿ ಚಾಣಕ್ಯ ನಿಮ್ಮ ತಿಂಗಳ ಕಥೆ ಹೇಳ್ತಾಳೆ.' }),
  all: (month, count, amount, soFar) => `${alli(month)} ${soFar ? 'ಇಲ್ಲಿಯವರೆಗೆ ' : ''}${pays(count)}, ಒಟ್ಟು ${rupees(amount)}.`,
  where: (first, amount, then, most, monthly) => `${most ? 'ಜಾಸ್ತಿ ಹೋಗಿದ್ದು' : 'ನನಗೆ ಹೆಸರು ಗೊತ್ತಿರೋದರಲ್ಲಿ ಜಾಸ್ತಿ ಹೋಗಿದ್ದು'} ${first}: ${rupees(amount)}.${then.length ? ` ಆಮೇಲೆ ${then.join(', ')}.` : ''}${monthly ? ` ಪ್ರತಿ ತಿಂಗಳು ಹೋಗೋ ${rupees(monthly)} ಇದರಲ್ಲಿ ಇಲ್ಲ.` : ''}`,
  changed: (by, more, before, sameDay) => `${sameDay ? `${before} ತಿಂಗಳ ಇದೇ ದಿನಕ್ಕಿಂತ` : ginta(before)} ಇದು ${rupees(by)} ${more ? 'ಜಾಸ್ತಿ' : 'ಕಡಿಮೆ'}.`,
  reason: (name, by, more) => `ಅದರಲ್ಲಿ ${name} ಒಂದೇ ${rupees(by)} ${more ? 'ಜಾಸ್ತಿ' : 'ಕಡಿಮೆ'}.`,
  reasonGone: (name, by, month) => `ಅದರಲ್ಲಿ ${rupees(by)} ${name}, ${month ? alli(month) : 'ಈ ಸಲ'} ಅಲ್ಲಿಗೆ ಹೋಗಿಲ್ಲ.`,
  reasonNew: (name, by, before) => `ಅದರಲ್ಲಿ ${rupees(by)} ${name}, ಅದು ${alli(before)} ಇರಲಿಲ್ಲ.`,
  monthly: 'ಪ್ರತಿ ತಿಂಗಳು',
  short: { people: 'ಜನರು', bills: 'ಬಿಲ್‌ಗಳು', health: 'ಆರೋಗ್ಯ', fun: 'ಮೋಜು', cash: 'ಕ್ಯಾಶ್', local: 'ಹತ್ತಿರದ ಅಂಗಡಿಗಳು' },
  wentBack: (name, count, amount) => `${ge(name)} ${count} ಸಲ ಹೋದ್ರಿ, ಒಟ್ಟು ${rupees(amount)}.`,
  next: (month, what, keeps) => `${ge(month)} ಒಂದು ವಿಷಯ: ${what}. ಅದರಿಂದ ತಿಂಗಳಿಗೆ ${rupees(keeps)} ಉಳಿಯುತ್ತೆ.`,
  nextGoal: (month, what, keeps, goal, d) => `${ge(month)} ಒಂದು ವಿಷಯ: ${what}. ಅದರಿಂದ ತಿಂಗಳಿಗೆ ${rupees(keeps)} ಉಳಿಯುತ್ತೆ, ${goal} ${days(d)} ಹತ್ತಿರವಾಗುತ್ತೆ.`,
  stop: '.',
  kept: 'ಉಳಿಯೋದು',
  days: (till, month) => `1–${till} ${month}`,
  ask: 'ಚಾಣಕ್ಯಳನ್ನು ಕೇಳಿ',
  plan: (month) => ({ label: `${month} ಪ್ಲಾನ್`, ask: `ನನಗೆ ${month} ಪ್ಲಾನ್ ಮಾಡಿ ಕೊಡಿ` }),
  question: (what) => `ಮುಂದಿನ ತಿಂಗಳು ಇದನ್ನು ಹೇಗೆ ಶುರು ಮಾಡೋದು: ${what}?`,
  close: 'ಮುಚ್ಚಿ',
  sound: (on) => (on ? 'ವಾಯ್ಸ್ ಆಫ್ ಮಾಡಿ' : 'ವಾಯ್ಸ್ ಆನ್ ಮಾಡಿ'),
  part: (n, of) => `${of}ರಲ್ಲಿ ${n}ನೇ ಭಾಗ`,
  hint: 'ಮುಂದಿನ ಭಾಗಕ್ಕೆ ಬಲಗಡೆ, ಹಿಂದಿನದಕ್ಕೆ ಎಡಗಡೆ ಟ್ಯಾಪ್ ಮಾಡಿ. ನಿಲ್ಲಿಸೋಕೆ ಒತ್ತಿ ಹಿಡಿಯಿರಿ.',
};
