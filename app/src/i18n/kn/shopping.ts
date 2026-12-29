import { rupees } from '../../core/format.ts';
import type { packUnits as Units, productNames as Names, shoppingCopy as Copy } from '../shopping.ts';
import { alli, ge, inda, listed } from './ends.ts';

export const productNames: (typeof Names)['en-IN'] = {
  milk: 'ಹಾಲು', eggs: 'ಮೊಟ್ಟೆ', bread: 'ಬ್ರೆಡ್', atta: 'ಗೋಧಿ ಹಿಟ್ಟು', rice: 'ಅಕ್ಕಿ', dal: 'ಬೇಳೆ', paneer: 'ಪನೀರ್', curd: 'ಮೊಸರು', butter: 'ಬೆಣ್ಣೆ', oil: 'ಎಣ್ಣೆ', sugar: 'ಸಕ್ಕರೆ', tea: 'ಟೀ ಪುಡಿ',
  coffee: 'ಕಾಫಿ', salt: 'ಉಪ್ಪು', onions: 'ಈರುಳ್ಳಿ', potatoes: 'ಆಲೂಗಡ್ಡೆ', tomatoes: 'ಟೊಮೆಟೊ', bananas: 'ಬಾಳೆಹಣ್ಣು', apples: 'ಸೇಬು', poha: 'ಅವಲಕ್ಕಿ', soap: 'ಸೋಪು', detergent: 'ಡಿಟರ್ಜೆಂಟ್',
  biscuits: 'ಬಿಸ್ಕೆಟ್', pizza: 'ಪಿಜ್ಜಾ', shoes: 'ಶೂಸ್', headphones: 'ಹೆಡ್‌ಫೋನ್ಸ್', earbuds: 'ಇಯರ್‌ಬಡ್ಸ್', phone: 'ಫೋನ್', shirt: 'ಶರ್ಟ್', backpack: 'ಬ್ಯಾಗ್', running: 'ರನ್ನಿಂಗ್',
};
export const packUnits: (typeof Units)['en-IN'] = { g: ['ಗ್ರಾಂ', 'ಕೆಜಿ'], ml: ['ಮಿ.ಲೀ', 'ಲೀಟರ್'], pc: ['', ''] };

export const shoppingCopy: (typeof Copy)['en-IN'] = {
  idea: 'ಹಾಲು, ಮೊಟ್ಟೆ, ಬ್ರೆಡ್ ಎಲ್ಲಿ ಕಡಿಮೆ ಬೆಲೆ?',
  list: (xs) => listed(xs),
  size: (s) => `ಸೈಜ್ ${s}`,
  sample: 'ಸ್ಯಾಂಪಲ್ ಬೆಲೆಗಳು',
  live: 'ಈಗಿನ ಬೆಲೆಗಳು',
  choices: (n, from) => (n === 1 ? `ಒಂದು ಸಿಕ್ಕಿದೆ, ${rupees(from)}.` : `${n} ಸಿಕ್ಕಿವೆ, ${inda(rupees(from))} ಶುರು.`),
  leftAt: (price, left, w) => `${ge(rupees(price))} ಕೊಂಡರೆ, ${w.for} ${rupees(left)} ಉಳಿಯುತ್ತೆ.`,
  checking: (n) => (n ? `${n} ಅಂಗಡಿ ನೋಡ್ತಿದ್ದೀನಿ` : 'ಅಂಗಡಿಗಳನ್ನು ನೋಡ್ತಿದ್ದೀನಿ'),
  delivered: (shop, n) => `${shop}, ಡೆಲಿವರಿ ಸೇರಿ ${rupees(n)}.`,
  at: (shop, noFees) => `${alli(shop)}, ${noFees ? 'ಚಾರ್ಜ್ ಬಿಟ್ಟು' : 'ಡೆಲಿವರಿ ಸೇರಿ'}`,
  beforeFees: (shop, n) => `${shop}, ಚಾರ್ಜ್ ಬಿಟ್ಟು ${rupees(n)}.`,
  row: {
    waiting: 'ನೋಡ್ತಿದ್ದೀನಿ',
    ready: 'ಬೆಲೆ ಸಿಕ್ಕಿದೆ',
    fees: (n) => `ಚಾರ್ಜ್ ${rupees(n)} ಸೇರಿ`,
    free: 'ಫ್ರೀ ಡೆಲಿವರಿ',
    noFees: 'ಚಾರ್ಜ್ ತೋರಿಸಿಲ್ಲ',
    missing: (items) => `${items} ಇಲ್ಲ`,
    failed: 'ನೋಡೋಕಾಗಲಿಲ್ಲ',
    other: (size) => `${size} ಮಾತ್ರ ಇದೆ`,
  },
  dearerByFees: (shop) => `ಚಾರ್ಜ್ ಸೇರಿಸೋ ಮುಂಚೆ ${alli(shop)} ಕಡಿಮೆ, ಸೇರಿಸಿದ ಮೇಲೆ ಅಲ್ಲ.`,
  unknownFees: (shop) => `${shop} ಚಾರ್ಜ್ ತೋರಿಸಲ್ಲ, ಹಾಗಾಗಿ ಅಲ್ಲಿ ಇನ್ನೂ ಕಡಿಮೆ ಇರಬಹುದು.`,
  leaves: (n, w) => `ಕೊಂಡರೆ ${w.for} ${rupees(n)} ಉಳಿಯುತ್ತೆ.`,
  over: (n, w) => `${w.for} ಉಳಿದಿರೋದಕ್ಕಿಂತ ಇದು ${rupees(n)} ಜಾಸ್ತಿ.`,
  notNow: 'ಈಗ ಬೇಡ',
  open: (shop) => `${shop} ತೆರೆಯಿರಿ`,
  opened: (shop) => `${shop} ತೆರೆದಿದೆ.`,
  openedNote: 'ಒಂದೊಂದನ್ನೂ ಟ್ಯಾಪ್ ಮಾಡಿದರೆ ಅಲ್ಲಿ ಕಾಣುತ್ತೆ. ನೋಡಿಕೊಂಡು, ಅವರ ಆ್ಯಪ್‌ನಲ್ಲೇ ಪೇ ಮಾಡಿ.',
  now: { title: 'ಇದು ಈಗಲೇ ಬೇಕಾ?', body: (left, w, date) => `${date} ತನಕ ${w.for} ${rupees(left)} ಇದೆ.`, wait: 'ಕಾಯಬಹುದು', need: 'ಈಗಲೇ ಬೇಕು' },
  later: { title: (month) => `ಇದಕ್ಕೆ ${month} ಆದರೆ ಒಳ್ಳೇದು.`, body: 'ಬೆಲೆ ನೋಡ್ತಾ ಇರ್ತೀನಿ, ನಿಮ್ಮ ತಿಂಗಳಿಗೆ ಹೊಂದಿದಾಗ ಒಂದು ಸಲ ಹೇಳ್ತೀನಿ.', no: 'ಬೇಡ', watch: 'ನೋಡ್ತಾ ಇರಿ' },
  watching: { title: (item) => `${item} ಬೆಲೆ ನೋಡ್ತಿದ್ದೀನಿ.`, under: (n) => `${rupees(n)} ಒಳಗೆ`, body: 'ಹೊಂದಿದಾಗ ಒಂದು ಸಲ ಹೇಳ್ತೀನಿ. ಅಲ್ಲಿಯವರೆಗೆ ನೀವು ಏನೂ ಮಾಡಬೇಕಿಲ್ಲ.', see: 'ನನ್ನ ಲಿಸ್ಟ್ ನೋಡಿ' },
  noneUnder: (n) => `${rupees(n)} ಒಳಗೆ ಇನ್ನೂ ಯಾವುದೂ ಇಲ್ಲ.`,
  lowest: (shop, n) => `ಎಲ್ಲಕ್ಕಿಂತ ಕಡಿಮೆ ${alli(shop)}, ${rupees(n)}.`,
  notFound: (item) => `${item} ಸಿಗಲಿಲ್ಲ.`,
  notHere: 'ಅಲ್ಲಿ ಇಲ್ಲ',
  notFoundNote: 'ನಾನು ನೋಡಬಲ್ಲ ಯಾವ ಅಂಗಡಿಯಲ್ಲೂ ಈಗ ಇಲ್ಲ.',
  cannot: (item) => `${item} ಬೆಲೆ ಇನ್ನೂ ನೋಡೋಕಾಗಲ್ಲ.`,
  cannotNote: 'ಸದ್ಯಕ್ಕೆ ದಿನಸಿ ಬೆಲೆ ಹೋಲಿಸಬಲ್ಲೆ.',
  unclear: 'ಏನು ಹುಡುಕಬೇಕು?',
  unclearNote: '“ಹಾಲು, ಮೊಟ್ಟೆ, ಬ್ರೆಡ್” ಅಥವಾ “3,000 ಒಳಗೆ ರನ್ನಿಂಗ್ ಶೂಸ್” ಅಂತ ಹೇಳಿ.',
  failed: 'ಅಂಗಡಿಗಳನ್ನು ತಲುಪೋಕೆ ಆಗಲಿಲ್ಲ.',
  failedNote: 'ಸ್ವಲ್ಪ ಹೊತ್ತು ಬಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.',
  again: 'ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ',
  done: 'ಆಯ್ತು',
};
