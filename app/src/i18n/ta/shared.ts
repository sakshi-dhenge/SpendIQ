import type { shareCopy as Copy } from '../shared.ts';
import { rupees } from '../../core/format.ts';

export const shareCopy: (typeof Copy)['en-IN'] = {
  compare: (item, price) => (price ? `${rupees(price)} · இதே மாதிரி ${item} ஒப்பிட` : `${item} விலையை ஒப்பிட`),
  lowest: 'எனக்குக் கிடைத்ததில் இதுதான் குறைந்த விலை.',
  others: (n, shop) => `அடுத்த குறைந்த விலை ${rupees(n)}, ${shop}.`,
  less: (n) => `நீங்கள் அனுப்பிய விலையை விட ${rupees(n)} குறைவு.`,
  ask: 'என்ன பார்க்கிறீர்கள், விலை எவ்வளவு?',
};
