import { rupees, weekdayName } from '../../core/format.ts';
import type { placesCopy as Copy } from '../places.ts';

const T = 'kn-IN';

export const placesCopy: (typeof Copy)['en-IN'] = {
  shop: {
    remove: (dish) => `ಒಂದು ${dish} ತೆಗೆಯಿರಿ`,
    cart: (n, total) => `${n} ಐಟಂ · ${rupees(total)}`,
    viewCart: 'ಕಾರ್ಟ್ ನೋಡಿ', order: 'ನಿಮ್ಮ ಆರ್ಡರ್', bill: 'ಬಿಲ್ ವಿವರ',
    items: 'ಐಟಂಗಳ ಬೆಲೆ', delivery: 'ಡೆಲಿವರಿ ಫೀ', platform: 'ಪ್ಲಾಟ್‌ಫಾರ್ಮ್ ಫೀ', gst: 'GST', toPay: 'ಕೊಡಬೇಕಾದ್ದು',
    pay: (n) => `${rupees(n)} ಪೇ ಮಾಡಿ`,
    pretend: 'ಇದು ಡೆಮೊ. Swiggy ಗೆ ಕನೆಕ್ಟ್ ಆಗಿಲ್ಲ, ಏನೂ ಆರ್ಡರ್ ಆಗಲ್ಲ.',
    placed: 'ಡೆಮೊ ಆರ್ಡರ್ ಆಯ್ತು', done: 'ಸರಿ',
    after: (left) => `ಇದಾದ ಮೇಲೆ ${rupees(Math.abs(left))} ${left < 0 ? 'ಜಾಸ್ತಿ' : 'ಉಳಿಯುತ್ತೆ'}`,
    inCart: (left, total) => `${left < 0 ? `ಈಗ ಫುಡ್ ಬಜೆಟ್‌ಗಿಂತ ${rupees(-left)} ಜಾಸ್ತಿ` : `ಈಗ ಫುಡ್‌ಗೆ ${rupees(left)} ಉಳಿದಿದೆ`} · ಕಾರ್ಟ್‌ನಲ್ಲಿ ${rupees(total)}`,
    bank: {
      from: 'ಬ್ಯಾಂಕ್ ಮೆಸೇಜ್, ಸ್ಯಾಂಪಲ್',
      body: (n) => `UPI ಮೂಲಕ Swiggy ಗೆ ${rupees(n)} ಕೊಟ್ಟಿದ್ದೀರಿ.`,
      added: 'SpendIQ ಇದನ್ನು ಈ ತಿಂಗಳ ಖರ್ಚಿಗೆ ಸೇರಿಸಿದೆ.',
      notAdded: 'ಇದು ಡೆಮೊ ಪೇಮೆಂಟ್, ಹಾಗಾಗಿ ನಿಮ್ಮ ತಿಂಗಳ ಲೆಕ್ಕ ಬದಲಾಗಿಲ್ಲ.',
    },
  },
  more: {
    month: 'ನಿಮ್ಮ ತಿಂಗಳು',
    how: 'ನಾನು ಹೇಗೆ ಕೆಲಸ ಮಾಡ್ತೀನಿ',
    tryOut: { title: 'ಟ್ರೈ ಮಾಡಿ ನೋಡಿ', note: 'Swiggy ಡೆಮೊ, ಒಂದು ಸ್ಯಾಂಪಲ್ ನೋಟಿಫಿಕೇಶನ್' },
    sample: { title: 'ಸ್ಯಾಂಪಲ್ ತಿಂಗಳು ನೋಡಿ', note: 'ಡೆಮೊಗಾಗಿ ಮಾಡಿರುವ ತಿಂಗಳ ಲೆಕ್ಕ' },
    putAside: 'ನಿಮ್ಮ ತಿಂಗಳ ಲೆಕ್ಕ ಹಾಗೇ ಇರುತ್ತೆ',
    putAsideNote: 'ಅದು ಈ ಫೋನ್‌ನಲ್ಲಿ ಇದ್ದ ಹಾಗೇ ಇರುತ್ತೆ. ಸ್ಯಾಂಪಲ್ ತಿಂಗಳಲ್ಲಿ ನೀವು ಏನು ಮಾಡಿದರೂ ಅದು ಬದಲಾಗಲ್ಲ. ಇದೇ ಸ್ಕ್ರೀನ್‌ನಿಂದ ವಾಪಸ್ ತರಬಹುದು.',
    go: 'ಸ್ಯಾಂಪಲ್ ತಿಂಗಳು ನೋಡಿ',
    stay: 'ಈಗ ಬೇಡ',
    failed: 'ನಿಮ್ಮ ತಿಂಗಳನ್ನು ಪಕ್ಕಕ್ಕೆ ಇಡೋಕೆ ಆಗಲಿಲ್ಲ, ಹಾಗಾಗಿ ಏನೂ ಬದಲಾಗಿಲ್ಲ.',
    visiting: 'ಇದು ಸ್ಯಾಂಪಲ್ ತಿಂಗಳು. ನಿಮ್ಮ ಸ್ವಂತ ತಿಂಗಳು ಈ ಫೋನ್‌ನಲ್ಲೇ, ನೀವು ಬಿಟ್ಟ ಹಾಗೇ ಇದೆ.',
    back: 'ನನ್ನ ಸ್ವಂತ ತಿಂಗಳಿಗೆ ವಾಪಸ್',
  },
  helper: {
    promise: 'ನಾನು ಬೆಲೆ ಮಾತ್ರ ನೋಡ್ತೀನಿ. ಆರ್ಡರ್, ಪೇಮೆಂಟ್ ನಿಮ್ಮ ಕೈಯಲ್ಲೇ ಇರುತ್ತೆ.',
  },
  add: {
    tell: 'ಏನಾದರೂ ಕೊಳ್ಳೋಕೆ ಹೊರಟಿದ್ದೀನಿ',
  },
  calendar: {
    costly: (day) => `ಸಾಮಾನ್ಯವಾಗಿ ಜಾಸ್ತಿ ಖರ್ಚಾಗೋದು ${weekdayName(day, T)}.`,
    whyCostly: (day) => `${weekdayName(day, T)} ನನಗೆ ಯಾಕೆ ಜಾಸ್ತಿ ಖರ್ಚಾಗುತ್ತೆ?`,
    costlier: 'ಜಾಸ್ತಿ ಖರ್ಚು',
    aside: 'ತೆಗೆದಿಟ್ಟಿದ್ದು',
    charge: 'ಕಟ್ ಆಗೋದು',
    asideDay: (n) => `${rupees(n)} ತೆಗೆದಿಟ್ಟಿದೆ`,
    chargeDay: (n) => `ಸುಮಾರು ${rupees(n)} ಕಟ್ ಆಗಲಿದೆ`,
  },
};
