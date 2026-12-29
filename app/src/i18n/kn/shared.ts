import { rupees } from '../../core/format.ts';
import type { shareCopy as Copy } from '../shared.ts';
import { alli, ge } from './ends.ts';

export const shareCopy: (typeof Copy)['en-IN'] = {
  compare: (item, price) => (price ? `${ge(rupees(price))} · ಇಂಥದ್ದೇ ${item} ಬೆಲೆ ಹೋಲಿಸಿ` : `${item} ಬೆಲೆ ಹೋಲಿಸಿ`),
  lowest: 'ನನಗೆ ಸಿಕ್ಕಿದ್ದರಲ್ಲಿ ಇದೇ ಕಡಿಮೆ.',
  others: (n, shop) => `ಹತ್ತಿರದ ಬೆಲೆ ${alli(shop)} ${rupees(n)}.`,
  less: (n) => `ನೀವು ಕಳಿಸಿದ ಬೆಲೆಗಿಂತ ಇದು ${rupees(n)} ಕಡಿಮೆ.`,
  ask: 'ಏನು ನೋಡ್ತಿದ್ದೀರಿ, ಅದರ ಬೆಲೆ ಎಷ್ಟು?',
};
