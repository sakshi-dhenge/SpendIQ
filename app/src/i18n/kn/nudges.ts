import { rupees } from '../../core/format.ts';
import type { nudgeWords as Words } from '../nudges.ts';
import { alli, ge, ginta, listed } from './ends.ts';

export const nudgeWords: (typeof Words)['en-IN'] = {
  plan: (amount, what) => ({ title: `ಇವತ್ತು ${what} ${rupees(amount)} ತೆಗೆದಿಟ್ಟಿದ್ದೀರಿ`, body: 'ಇದು ಆಗಲೇ ನಿಮ್ಮ ಬಜೆಟ್ ಲೆಕ್ಕದಲ್ಲಿದೆ.' }),
  watch: (items, prices, sample) => ({ title: `${listed(items)}: ಇವತ್ತು ನೋಡೋಣ ಅಂದಿದ್ರಿ`, body: prices.length ? `${sample ? 'ಸ್ಯಾಂಪಲ್ ಬೆಲೆಗಳು. ' : ''}ಕೊನೆಯದಾಗಿ ನೋಡಿದ ಬೆಲೆ: ${listed(prices)}.` : 'ಈಗ ನೋಡೋಣವಾ?' }),
  wish: (item, amount) => ({ title: `${item} ಇನ್ನೂ ಬೇಕಾ?`, body: `ನೀವು 24 ಗಂಟೆ ಕಾದಿದ್ದೀರಿ. ಸ್ಕಿಪ್ ಮಾಡಿದರೆ ${rupees(amount)} ನಿಮ್ಮ ಹತ್ರವೇ ಇರುತ್ತೆ.` }),
  reached: (cat, amount) => ({ title: `${cat.name} ಖರ್ಚು ${rupees(amount)} ತಲುಪಿದೆ`, body: 'ಹೇಳಿ ಅಂತ ಕೇಳಿದ್ರಿ. ಎಲ್ಲಿಗೆ ಹೋಯ್ತು ನೋಡ್ತೀರಾ?' }),
  month: (month, goal) => ({ title: `${month} ಮುಗಿಯಿತು`, body: `ಏನಾದರೂ ಉಳಿದಿದ್ದರೆ, ಒಂದೇ ಟ್ಯಾಪ್‌ನಲ್ಲಿ ${ge(goal)} ಅಂತ ವರ್ಚುವಲ್ ವಾಲೆಟ್‌ಗೆ ಹಾಕಬಹುದು.` }),
  debit: (merchant, amount) => ({ title: `ನಾಳೆ ${ge(merchant)} ${rupees(amount)} ಕಟ್ ಆಗುತ್ತೆ`, body: 'ಇನ್ನೂ ಬಳಸ್ತಿದ್ದೀರಾ? ನಿಮ್ಮ UPI ಅಥವಾ ಕಾರ್ಡ್ ಆ್ಯಪ್‌ನಲ್ಲಿ ನಿಲ್ಲಿಸೋಕೆ ಸಮಯ ಇದೆ.' }),
  over: (cat, by, from) => ({ title: `${ginta(cat.budget)} ${rupees(by)} ಜಾಸ್ತಿ ಆಗಿದೆ`, body: `ನೀವು ಕೊನೆಯದಾಗಿ ನೋಡಿದಾಗ ${alli(from.budgetOf)} ದುಡ್ಡು ಉಳಿದಿತ್ತು. ಸರಿ ಅಂದರೆ ಬದಲಿಸ್ತೀನಿ.` }),
  tight: (cat, left) => ({ title: `ತಿಂಗಳ ಕೊನೆಯವರೆಗೆ ${cat.budget} ಟೈಟ್ ಇದೆ`, body: `ನೀವು ಕೊನೆಯದಾಗಿ ನೋಡಿದಾಗ ${rupees(left)} ಇತ್ತು. ಮುಂದಿನ ಖರ್ಚಿಗೆ ಮುಂಚೆ ನನ್ನನ್ನು ಕೇಳಿ.` }),
  used: (cat) => ({ title: `ಈ ತಿಂಗಳ ${cat.budget} ಮುಗಿದಿದೆ`, body: 'ಮುಂದಿನ ಖರ್ಚಿಗೆ ಮುಂಚೆ ನನ್ನನ್ನು ಕೇಳಿ, ಎಲ್ಲಿಂದ ಹೊಂದಿಸಬಹುದು ನೋಡೋಣ.' }),
  channel: 'ಸೂಚನೆಗಳು',
  settings: {
    title: 'ಸೂಚನೆಗಳು',
    on: 'ನೀವು ಹೇಳಿ ಅಂದಿದ್ದು, ಅದನ್ನು ಬಿಟ್ಟು ತೀರಾ ಕಡಿಮೆ',
    off: 'ಆಫ್. ಏನೂ ಕಳಿಸಲ್ಲ.',
    blocked: 'ನಿಮ್ಮ ಫೋನ್ ಇವನ್ನು ತಡೆಯುತ್ತಿದೆ. ಅನುಮತಿ ಕೊಡೋಕೆ ಟ್ಯಾಪ್ ಮಾಡಿ.',
    show: 'ಒಂದು ಸೂಚನೆ ತೋರಿಸಿ',
    showNote: 'ಸುಮಾರು 5 ಸೆಕೆಂಡ್‌ನಲ್ಲಿ ಬರುತ್ತೆ',
    coming: 'ಬರ್ತಿದೆ',
    nothing: 'ಇವತ್ತು ಹೇಳುವಂಥದ್ದು ಏನೂ ಇಲ್ಲ, ಹಾಗಾಗಿ ಏನೂ ಕಳಿಸಲ್ಲ',
    close: 'ಮುಚ್ಚಿ',
  },
};
