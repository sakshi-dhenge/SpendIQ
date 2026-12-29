import type { recapCopy as Copy } from '../recap.ts';

export const recapCopy: (typeof Copy)['en-IN'] = {
  of: (n, all) => `${all}ರಲ್ಲಿ ${n}`,
  paused: 'ನಿಂತಿದೆ',
  pause: 'ಸ್ವಲ್ಪ ನಿಲ್ಲಿಸಿ',
  play: 'ಪ್ಲೇ',
  listen: 'ಕೇಳಿ',
  stop: 'ನಿಲ್ಲಿಸಿ',
  next: 'ಮುಂದೆ',
  back: 'ಹಿಂದಿನ ಪೇಜ್',
  close: 'ಮುಚ್ಚಿ',
  ways: 'ಉಳಿಸೋ ದಾರಿಗಳನ್ನು ನೋಡಿ',
  row: (month, soFar) => (soFar ? `ನಿಮ್ಮ ${month}, ಇಲ್ಲಿಯವರೆಗೆ` : `ನಿಮ್ಮ ${month}`),
  rowNote: 'ಮುಖ್ಯ ವಿಷಯಗಳು, ಒಂದು ಪೇಜ್‌ಗೆ ಒಂದು',
  nudge: (month) => ({ title: `ನಿಮ್ಮ ${month}`, body: 'ನಿಮ್ಮ ಪೇಮೆಂಟ್‌ಗಳ ಮುಖ್ಯ ವಿಷಯಗಳು, ಒಂದು ಪೇಜ್‌ಗೆ ಒಂದು.' }),
};
