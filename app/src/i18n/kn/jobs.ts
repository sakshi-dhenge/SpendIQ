import { onDate } from '../../core/format.ts';
import type { jobsCopy as Copy } from '../jobs.ts';
import { alli, days } from './ends.ts';
import { budgetWords } from './words.ts';

export const jobsCopy: (typeof Copy)['en-IN'] = {
  cards: {
    listed: (d) => (d ? `ನಿಮ್ಮ ಲಿಸ್ಟ್‌ನಲ್ಲಿ ${days(d)}ದಿಂದ ಇದೆ` : 'ಇವತ್ತಿಂದ ನಿಮ್ಮ ಲಿಸ್ಟ್‌ನಲ್ಲಿದೆ'), listedSample: (d) => `ನಿಮ್ಮ ಲಿಸ್ಟ್‌ನಲ್ಲಿ ${days(d)}ದಿಂದ ಇದೆ, ಸ್ಯಾಂಪಲ್ ಬೆಲೆ`,
    was: (n, was, sample) => [n, was && `ಮುಂಚೆ ${was}`, sample && 'ಸ್ಯಾಂಪಲ್ ಬೆಲೆ'].filter(Boolean).join(', '),
    fits: (x, _many, sure) => `${x} ಈಗ ${sure ? 'ಹೊಂದುತ್ತೆ' : 'ಹೊಂದಬಹುದು'}`,
    price: (n, was, plus) => `${n}${plus ? ', ಡೆಲಿವರಿ ಬಿಟ್ಟು' : ''}${was ? `, ಮುಂಚೆ ${was}` : ''}.`,
    left: (n, id) => `ಈ ತಿಂಗಳು ${budgetWords[id].for} ${n} ಇದೆ.`,
    bought: (x) => `${x} ಕೊಂಡ್ರಾ?`, boughtNote: 'ಕೊಂಡಿದ್ದರೆ, ಬೆಲೆ ನೋಡೋದು ನಿಲ್ಲಿಸ್ತೀನಿ.',
    notYet: 'ಇನ್ನೂ ಇಲ್ಲ', notAnyMore: 'ಇನ್ನು ಬೇಡ', yes: 'ಹೌದು, ಕೊಂಡೆ', open: (shop) => `${shop} ತೆರೆಯಿರಿ`, see: 'ನನ್ನ ಲಿಸ್ಟ್ ನೋಡಿ',
  },
  page: {
    title: 'ಶಾಪಿಂಗ್ ಹೆಲ್ಪರ್',
    does: 'ನಿಮಗಾಗಿ ಅಂಗಡಿಗಳನ್ನು ಹೋಲಿಸಿ, ಬೆಲೆ ಗಮನಿಸ್ತೀನಿ',
    none: 'ನಿಮ್ಮ ಲಿಸ್ಟ್‌ನಲ್ಲಿ ಇನ್ನೂ ಏನೂ ಇಲ್ಲ',
    start: { basket: 'ನಾನು ನೋಡಬಲ್ಲ ಎಲ್ಲ ಅಂಗಡಿಗಳು, ಡೆಲಿವರಿ ಸೇರಿ', watch: 'ರನ್ನಿಂಗ್ ಶೂಸ್ 2,000 ಒಳಗೆ ಬಂದರೆ ಹೇಳಿ', watchNote: 'ನೋಡ್ತಾ ಇರ್ತೀನಿ, ಒಂದು ಸಲ ಹೇಳ್ತೀನಿ' },
    at: (n, shop, plus, checked) => `${alli(shop)} ${n}${plus ? ', ಡೆಲಿವರಿ ಬಿಟ್ಟು' : ''}, ${checked}`,
    checked: (h) => (h < 1 ? 'ಈಗ ತಾನೇ' : h < 24 ? `${h} ಗಂಟೆ ಹಿಂದೆ` : `${Math.floor(h / 24)} ದಿನದ ಹಿಂದೆ`),
    unchecked: 'ಬೆಲೆ ಇನ್ನೂ ಸಿಕ್ಕಿಲ್ಲ',
    waits: {
      limit: (n, inclusive) => `${inclusive ? `${n} ಅಥವಾ ಕಡಿಮೆ` : `${n} ಒಳಗೆ`} ಆದಾಗ ಹೇಳ್ತೀನಿ`,
      date: (d) => `ಆಗಲೂ ಹೊಂದಿದರೆ, ${onDate(d, 'kn-IN')} ಹೇಳ್ತೀನಿ`,
      money: (id) => `ಬೆಲೆ ಚೆನ್ನಾಗಿದೆ, ಆದರೆ ಈ ತಿಂಗಳು ${alli(budgetWords[id].budgetOf)} ಸಾಲಲ್ಲ`,
      nothing: 'ಈ ತಿಂಗಳಿಗೆ ಹೊಂದುತ್ತೆ',
      perhaps: 'ಡೆಲಿವರಿ ಸೇರಿಸಿದ ಮೇಲೂ ಹೊಂದಬಹುದು',
    },
    seen: (checked) => `ನೋಡಿದ್ದು ${checked}`,
    stop: 'ನಿಲ್ಲಿಸಿ', stopLabel: (x) => `${x} ಬೆಲೆ ನೋಡೋದು ನಿಲ್ಲಿಸಿ`, stopped: (x) => `ನಿಲ್ಲಿಸಿದ್ದೀನಿ: ${x}`, undo: 'ಅನ್‌ಡೂ',
    alone: 'ನಿಮ್ಮನ್ನು ಕೇಳದೇ',
    rules: [
      { title: 'ಬೆಲೆ ನೋಡೋದು', note: 'ಓದ್ತೀನಿ, ಅಷ್ಟೇ', may: 'ಮಾಡ್ತೀನಿ' },
      { title: 'ಕಾರ್ಟ್ ತುಂಬೋದು', note: 'ಅಂಗಡಿ ತೆರೀತೀನಿ, ನೀವು ಆರಿಸ್ತೀರಿ', may: 'ಯಾವತ್ತೂ ಮಾಡಲ್ಲ' },
      { title: 'ಆರ್ಡರ್, ಪೇಮೆಂಟ್', note: 'ಇದನ್ನು ಯಾವಾಗಲೂ ನೀವೇ ಮಾಡ್ತೀರಿ', may: 'ಯಾವತ್ತೂ ಮಾಡಲ್ಲ' },
    ],
    sample: 'ಈ ಲಿಸ್ಟ್, ಬೆಲೆಗಳು ಸ್ಯಾಂಪಲ್ ತಿಂಗಳಿಗಾಗಿ ಮಾಡಿದ್ದು.',
  },
};
