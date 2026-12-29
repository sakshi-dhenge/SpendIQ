import { rupees } from '../../core/format.ts';
import type { whatIfCopy as Copy } from '../whatIf.ts';
import { alli, ge, inda, listed } from './ends.ts';

type What = (typeof Copy)['en-IN'];

export const whatIfCopy: What = {
  title: 'ತಿಂಗಳಿಗೆ ಉಳಿಯೋದು',
  list: (names) => listed(names),
  lead: (a, how) => {
    if (typeof how === 'object') return a.is === 'orders' ? `${how.fewer} ಆರ್ಡರ್ ಕಡಿಮೆ ಮಾಡಿದರೆ` : a.is === 'cabs' ? `${how.fewer} ಕ್ಯಾಬ್ ಕಡಿಮೆ ಮಾಡಿದರೆ` : a.is === 'names' ? `${listed(a.names)}: ${how.fewer} ಪೇಮೆಂಟ್ ಕಡಿಮೆ ಮಾಡಿದರೆ` : `${a.on} ${how.fewer} ಪೇಮೆಂಟ್ ಕಡಿಮೆ ಮಾಡಿದರೆ`;
    if (a.is === 'orders') return how === 'half' ? 'ಅರ್ಧದಷ್ಟೇ ಆರ್ಡರ್ ಮಾಡಿದರೆ' : 'ಫುಡ್ ಡೆಲಿವರಿ ಬಿಟ್ಟರೆ';
    if (a.is === 'cabs') return how === 'half' ? 'ಕ್ಯಾಬ್ ಅರ್ಧಕ್ಕೆ ಇಳಿಸಿದರೆ' : 'ಕ್ಯಾಬ್ ಬಿಟ್ಟರೆ';
    if (a.is === 'names') return how === 'half' ? `${listed(a.names)} ಮೇಲೆ ಅರ್ಧದಷ್ಟೇ ಖರ್ಚು ಮಾಡಿದರೆ` : `${listed(a.names)} ನಿಲ್ಲಿಸಿದರೆ`;
    return how === 'half' ? `${a.on} ಅರ್ಧದಷ್ಟೇ ಖರ್ಚು ಮಾಡಿದರೆ` : `${a.on} ಏನೂ ಖರ್ಚು ಮಾಡದಿದ್ದರೆ`;
  },
  label: (a) => (a.is === 'orders' ? 'ಆರ್ಡರ್‌ಗಳು' : a.is === 'cabs' ? 'ಕ್ಯಾಬ್‌ಗಳು' : a.is === 'names' ? listed(a.names) : a.name),
  keeps: (lead, n) => `${lead} ತಿಂಗಳಿಗೆ ${n} ಉಳಿಯುತ್ತೆ`,
  none: (name, date) => `ಏನೂ ಕಡಿಮೆ ಮಾಡದಿದ್ದರೆ ಏನೂ ಬದಲಾಗಲ್ಲ${name ? `: ${name} ತಾರೀಖು ${date}` : ''}.`,
  more: (n) => `ತಿಂಗಳಿಗೆ ಇನ್ನೂ ${n}`,
  goal: (name, sooner, date) => `, ${name} ${sooner} ಮೊದಲೇ, ${ge(date)} ಪೂರ್ತಿ ಆಗುತ್ತೆ.`,
  moreGoal: (name, sooner, date) => ` ಹಾಕಿದರೆ ${name} ${sooner} ಮೊದಲೇ, ${ge(date)} ಪೂರ್ತಿ ಆಗುತ್ತೆ.`,
  same: (name, date) => `. ${name} ತಾರೀಖು ${date} ಹಾಗೇ ಇರುತ್ತೆ: ವ್ಯತ್ಯಾಸ ಒಂದು ದಿನಕ್ಕಿಂತ ಕಡಿಮೆ.`,
  short: (n) => `. ಸಾಮಾನ್ಯ ತಿಂಗಳಲ್ಲಿ ಖರ್ಚು ನಿಮ್ಮ ಸಂಬಳಕ್ಕಿಂತ ${rupees(n)} ಜಾಸ್ತಿ, ಹಾಗಾಗಿ ಮೊದಲು ಅದು ಅಲ್ಲಿಗೇ ಹೋಗುತ್ತೆ.`,
  year: (n) => `, ವರ್ಷಕ್ಕೆ ${rupees(n)}.`,
  moreYear: (n) => ` ಅಂದರೆ ವರ್ಷಕ್ಕೆ ${rupees(n)}.`,
  span: (d) => (d >= 14 ? `${Math.round(d / 7)} ವಾರ` : d === 1 ? 'ಒಂದು ದಿನ' : `${d} ದಿನ`),
  basis: (months, usual) => (!months ? 'ಈ ತಿಂಗಳ ಇಲ್ಲಿಯವರೆಗಿನ ಖರ್ಚಿನ ಪ್ರಕಾರ.' : months === 1 ? (usual ? `ಕಳೆದ ತಿಂಗಳು ${rupees(usual)} ಆಗಿತ್ತು.` : 'ಕಳೆದ ತಿಂಗಳು ಆಗಿದ್ದಷ್ಟು.') : `ಕಳೆದ ${months} ತಿಂಗಳ ಸರಾಸರಿ${usual ? ` ${rupees(usual)}` : ''}.`),
  card: {
    aMonth: 'ತಿಂಗಳಿಗೆ ಉಳಿಯುತ್ತೆ', moreAMonth: 'ತಿಂಗಳಿಗೆ ಹೆಚ್ಚುವರಿ', count: (month, out, all) => `${month}: ${all}ರಲ್ಲಿ ${out} ತೆಗೆದಿದ್ದು.`, hint: 'ಬದಲಿಸೋಕೆ ಟ್ಯಾಪ್ ಮಾಡಿ.',
    kept: 'ಉಳಿಯೋದು', today: 'ಇವತ್ತು', was: (date) => `ಮುಂಚೆ ${date}`, sooner: (s) => `${s} ಮೊದಲೇ`, sameDay: 'ಅದೇ ದಿನ',
    short: 'ಸಾಮಾನ್ಯ ತಿಂಗಳಲ್ಲಿ ಕಡಿಮೆ ಬೀಳೋದು', shortNote: 'ಉಳಿಯೋದು ಮೊದಲು ಇಲ್ಲಿಗೇ ಹೋಗುತ್ತೆ.', year: 'ಒಂದು ವರ್ಷದಲ್ಲಿ',
    payment: (n, out) => `${rupees(n)}, ${out ? 'ತೆಗೆದಿದ್ದು' : 'ಕೊಟ್ಟಿದ್ದು'}`,
    do: (month) => `${alli(month)} ಹೀಗೇ ಮಾಡೋಣ`, sets: (w, n, usual) => `${w.budget} ${rupees(n)}: ಸಾಮಾನ್ಯ ${rupees(usual)}ರಿಂದ ಉಳಿಯೋದನ್ನು ಕಳೆದು`,
    set: (w, n, date) => `${inda(date)} ${w.budget} ${rupees(n)}`,
  },
};
