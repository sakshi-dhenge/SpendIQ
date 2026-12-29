import { rupees } from '../../core/format.ts';
import type { cardWord as Word, cardsCopy as Copy } from '../cards.ts';
import { alli, inda } from './ends.ts';

export const cardWord: (typeof Word)['en-IN'] = 'ಕಾರ್ಡ್';
export const cardsCopy: (typeof Copy)['en-IN'] = {
  pay: (card, back) => `${inda(card)} ಕೊಡಿ. ಸುಮಾರು ${rupees(back)} ವಾಪಸ್ ಬರುತ್ತೆ.`,
  which: (bank) => `ಇದು ಯಾವ ${bank}?`,
  whichNote: 'ಆಗ ಅದು ಏನು ವಾಪಸ್ ಕೊಡುತ್ತೆ ಅಂತ ಹೇಳಬಲ್ಲೆ.',
  other: 'ಬೇರೆಯದು', another: (bank) => `ಬೇರೆ ${bank}`, unknown: 'ಇದು ಏನು ವಾಪಸ್ ಕೊಡುತ್ತೆ ಅಂತ ನನಗೆ ಗೊತ್ತಿಲ್ಲ.',
  gives: 'ಇದು ವಾಪಸ್ ಕೊಡೋದು',
  where: { online: 'ಆನ್‌ಲೈನ್', shops: 'ಅಂಗಡಿಗಳಲ್ಲಿ', eat: 'ಫುಡ್, ದಿನಸಿ', rest: 'ಉಳಿದ ಎಲ್ಲ' },
  upTo: (n) => `ತಿಂಗಳಿಗೆ ${rupees(n)} ತನಕ`, from: (n) => `${inda(rupees(n))} ಮೇಲಿನ ಆರ್ಡರ್‌ಗಳಿಗೆ`,
  none: 'ನೀವು ಕೊಳ್ಳೋ ಕಡೆ ಹೆಚ್ಚುವರಿ ಏನೂ ಇಲ್ಲ.',
  source: (site, when, bank) => (bank ? `${inda(site)}, ${alli(when)} ನೋಡಿದ್ದು.` : `${inda(site)}, ಬ್ಯಾಂಕ್‌ನಿಂದ ಅಲ್ಲ. ${alli(when)} ನೋಡಿದ್ದು.`),
};
