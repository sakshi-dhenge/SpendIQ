import { rupees } from '../../core/format.ts';
import type { cardFactCopy as Copy } from '../cardFacts.ts';
import { alli, dated, ge, inda } from './ends.ts';

export const cardFactCopy: (typeof Copy)['en-IN'] = {
  name: (bank) => `${bank} ಕಾರ್ಡ್`,
  owed: {
    after: (card) => `ನಿಮ್ಮ ${card} ಮೇಲೆ ಬಾಕಿ`, none: (card) => `ನಿಮ್ಮ ${card} ಮೇಲೆ ಬಾಕಿ ಏನೂ ಇಲ್ಲ.`, paid: (n) => `ಅದರ ಕೊನೆಯ ಬಿಲ್ ${rupees(n)} ಕಟ್ಟಿ ಆಗಿದೆ.`,
    due: (n, on) => `${on} ಒಳಗೆ ಅದರಲ್ಲಿ ${rupees(n)} ಕಟ್ಟಬೇಕು.`,
  },
  minimum: {
    after: (card) => `ನಿಮ್ಮ ${ge(card)} ಕನಿಷ್ಠ ಕಟ್ಟಬೇಕಾದ್ದು`, bill: (n, on) => `ಒಟ್ಟು ಬಿಲ್ ${rupees(n)}, ಕೊನೆಯ ತಾರೀಖು ${on}. ಪೂರ್ತಿ ಕಟ್ಟಿದರೆ ಬಡ್ಡಿ ಬೀಳಲ್ಲ.`,
    unknown: 'ಮಿನಿಮಮ್ ಎಷ್ಟು ಅಂತ ಬ್ಯಾಂಕ್ ಮೆಸೇಜ್‌ನಲ್ಲಿ ಇಲ್ಲ.', none: 'ಕಟ್ಟಬೇಕಾದ ಕಾರ್ಡ್ ಬಿಲ್ ಯಾವುದೂ ಇಲ್ಲ.',
  },
  limit: { after: (card) => `ನಿಮ್ಮ ${alli(card)} ಇನ್ನೂ ಬಳಸಬಹುದು`, said: (on) => `${dated(on)} ಬ್ಯಾಂಕ್ ಹೇಳಿದ್ದು.`, unknown: (card) => `ನಿಮ್ಮ ${alli(card)} ಎಷ್ಟು ಲಿಮಿಟ್ ಉಳಿದಿದೆ ಅಂತ ಬ್ಯಾಂಕ್ ಇನ್ನೂ ಹೇಳಿಲ್ಲ.`, line: (card, n) => `${card}: ${rupees(n)}` },
  since: { after: (card) => `ಕೊನೆಯ ಬಿಲ್ ಆದ ಮೇಲೆ ನಿಮ್ಮ ${card} ಮೇಲೆ`, none: (card) => `ಕೊನೆಯ ಬಿಲ್ ಆದ ಮೇಲೆ ನಿಮ್ಮ ${inda(card)} ಏನೂ ಕೊಂಡಿಲ್ಲ.` },
  afterBill: { after: 'ಕಾರ್ಡ್ ಬಿಲ್ ಕಟ್ಟಿದ ಮೇಲೆ ಬ್ಯಾಂಕ್‌ನಲ್ಲಿ ಇರುತ್ತೆ', bill: (n, on) => `ಬಿಲ್ ${rupees(n)}, ಕೊನೆಯ ತಾರೀಖು ${on}.` },
  afterCard: { after: 'ಕಾರ್ಡ್ ಪೂರ್ತಿ ಕಟ್ಟಿದ ಮೇಲೆ ಬ್ಯಾಂಕ್‌ನಲ್ಲಿ ಇರುತ್ತೆ', bill: (n, on) => `${on} ಒಳಗೆ ${rupees(n)} ಮಾತ್ರ ಕಟ್ಟಬೇಕು.`, card: 'ಕಾರ್ಡ್ ಪೂರ್ತಿ' },
};
