import { rupees } from '../../core/format.ts';
import type { skipsCopy as Copy } from '../skips.ts';
import { alli, ginta, inda } from './ends.ts';

export const skipsCopy: (typeof Copy)['en-IN'] = {
  on: (shop) => (shop ? `${alli(shop)} ಸ್ಕಿಪ್ ಮಾಡಿದ್ದು` : 'ಸ್ಕಿಪ್ ಮಾಡಿದ್ದು'),
  ask: 'ಅದು ಸುಮಾರು ಎಷ್ಟಿತ್ತು?', leaveOut: 'ಮೊತ್ತ ಬೇಡ', typeIt: 'ಟೈಪ್ ಮಾಡ್ತೀನಿ', back: 'ಹಿಂದೆ', save: 'ಆಯ್ತು',
  range: ({ from, to }) => (to === undefined ? `${ginta(rupees(from))} ಜಾಸ್ತಿ` : `${inda(rupees(from))} ${rupees(to)}`),
  about: (n) => `ಸುಮಾರು ${n}`, least: (n) => `ಕನಿಷ್ಠ ${n}`,
  tail: { exact: '', about: 'ಆಸುಪಾಸು', least: 'ಅಥವಾ ಜಾಸ್ತಿ' },
  beside: { exact: 'ಖರ್ಚಾಗಲಿಲ್ಲ', about: 'ಆಸುಪಾಸು, ಖರ್ಚಾಗಲಿಲ್ಲ', least: 'ಅಥವಾ ಜಾಸ್ತಿ, ಖರ್ಚಾಗಲಿಲ್ಲ' },
  inMonth: (n, month) => `${alli(month)} ${n} ಸ್ಕಿಪ್`,
  first: (month) => `${alli(month)} ನಿಮ್ಮ ಮೊದಲ ಸ್ಕಿಪ್`,
  together: (n) => `ಒಟ್ಟು ${n}`,
  leave: (shop) => `${inda(shop)} ಹೊರಗೆ`,
  title: 'ಸ್ಕಿಪ್‌ಗಳು',
  notSpent: (month) => `${alli(month)} ಖರ್ಚಾಗಲಿಲ್ಲ`,
  none: (month) => `${alli(month)} ಸ್ಕಿಪ್ ಇಲ್ಲ`,
  noneNote: 'ಶಾಪಿಂಗ್ ಆ್ಯಪ್‌ನಲ್ಲಿ “ಸ್ಕಿಪ್” ಆರಿಸಿದರೆ ಅದು ಇಲ್ಲಿ ಕಾಣುತ್ತೆ.',
  nudges: (n, of) => `${of} ಅಲರ್ಟ್‌ಗಳಲ್ಲಿ ${n} ಸ್ಕಿಪ್ ಆದವು`,
  skipped: (n) => `${n} ಸ್ಕಿಪ್`, ordered: (n) => `${n} ಆರ್ಡರ್`, neither: (n) => `${n} ಪೇಮೆಂಟ್ ಇಲ್ಲ`,
  noAmount: 'ಮೊತ್ತ ಹೇಳಿಲ್ಲ', remove: 'ಈ ಸ್ಕಿಪ್ ತೆಗೆಯಿರಿ',
  removed: 'ಸ್ಕಿಪ್ ತೆಗೆದಿದ್ದೀನಿ', changed: (name, n) => `${name}, ${n}`,
};
