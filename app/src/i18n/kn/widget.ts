import type { widgetCopy as Copy } from '../widget.ts';
import { days, ge } from './ends.ts';

export const widgetCopy: (typeof Copy)['en-IN'] = {
  start: 'ಶುರು ಮಾಡೋಕೆ ಟ್ಯಾಪ್ ಮಾಡಿ', ask: 'SpendIQ ಅನ್ನು ಕೇಳಿ',
  pin: { title: 'ಹೋಮ್ ಸ್ಕ್ರೀನ್‌ಗೆ ಸೇರಿಸಿ', note: 'SpendIQ ತೆರೆಯದೇ ಎಷ್ಟು ಉಳಿದಿದೆ ನೋಡಿ.' },
  over: 'ಈ ತಿಂಗಳು ಜಾಸ್ತಿ',
  plan: (item) => `ಇವತ್ತು ${ge(item)}`, counted: 'ಆಗಲೇ ಬಜೆಟ್‌ನಲ್ಲಿದೆ',
  kept: (n) => `${n} ಖರ್ಚಾಗಲಿಲ್ಲ`, saved: 'ಖರ್ಚಾಗಲಿಲ್ಲ', stays: 'ಇನ್ನೂ ನಿಮ್ಮ ಬಜೆಟ್‌ನಲ್ಲೇ ಇದೆ',
  sooner: (goal, n) => (n ? `ಸೇರಿದೆ, ${goal} ${days(n)} ಮೊದಲೇ` : `${goal} ವಾಲೆಟ್‌ನಲ್ಲಿದೆ`),
};
