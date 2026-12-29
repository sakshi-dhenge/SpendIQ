import type { featureCopy as Copy } from '../../recap/features.ts';
import { days, pays } from '../ends.ts';

export const featureCopy: (typeof Copy)['en-IN'] = {
  label: 'ಅಂಕಿಗಳಲ್ಲಿ',
  clock: { a: 'ಮಧ್ಯಾಹ್ನಕ್ಕೂ ಮುಂಚೆ', b: 'ರಾತ್ರಿ 9ರ ನಂತರ', more: { a: (by) => `ರಾತ್ರಿ 9ರ ನಂತರದ ಖರ್ಚಿಗಿಂತ ${by} ಜಾಸ್ತಿ.`, b: (by) => `ಮಧ್ಯಾಹ್ನಕ್ಕೂ ಮುಂಚಿನ ಖರ್ಚಿಗಿಂತ ${by} ಜಾಸ್ತಿ.` } },
  baskets: { a: 'ಕ್ವಿಕ್ ಡೆಲಿವರಿ', b: 'ದಿನಸಿ ಅಂಗಡಿಗಳು', more: { a: (by) => `ದಿನಸಿ ಅಂಗಡಿಗಳಿಗಿಂತ ${by} ಜಾಸ್ತಿ.`, b: (by) => `ಕ್ವಿಕ್ ಡೆಲಿವರಿ ಆ್ಯಪ್‌ಗಳಿಗಿಂತ ${by} ಜಾಸ್ತಿ.` } },
  orders: { a: 'ಫುಡ್ ಆ್ಯಪ್‌ಗಳು', b: 'ರೆಸ್ಟೋರೆಂಟ್‌ಗಳು', more: { a: (by) => `ರೆಸ್ಟೋರೆಂಟ್‌ಗಳಿಗಿಂತ ${by} ಜಾಸ್ತಿ.`, b: (by) => `ಫುಡ್ ಆ್ಯಪ್‌ಗಳಿಗಿಂತ ${by} ಜಾಸ್ತಿ.` } },
  weekend: { a: 'ಶನಿವಾರ, ಭಾನುವಾರ', b: 'ಉಳಿದ ದಿನಗಳು', more: { a: (by) => `ಉಳಿದ ಎಲ್ಲ ದಿನಗಳಿಗಿಂತ ${by} ಜಾಸ್ತಿ.`, b: (by) => `ಎಲ್ಲ ಶನಿವಾರ, ಭಾನುವಾರಗಳಿಗಿಂತ ${by} ಜಾಸ್ತಿ.` } },
  busy: { title: 'ಜಾಸ್ತಿ ಪೇಮೆಂಟ್ ಆದ ದಿನ', line: (count, places) => `ಒಂದೇ ದಿನ ${places} ಕಡೆ ${pays(count)}.` },
  gap: { title: 'ಎಲ್ಲಕ್ಕಿಂತ ದೊಡ್ಡ ಗ್ಯಾಪ್', days, line: (from, to) => `${from} – ${to}: ಫುಡ್ ಆ್ಯಪ್‌ಗಳಿಗೆ ಏನೂ ಕೊಟ್ಟಿಲ್ಲ.` },
  journeys: { title: 'ಕ್ಯಾಬ್, ಎಲ್ಲ ಸೇರಿ', line: (count, each) => `${pays(count)}, ಪ್ರತಿ ಸಲ ಸುಮಾರು ${each}.` },
  repeat: { title: 'ಅದೇ ಜಾಗ, ಅದೇ ಬೆಲೆ', line: (amount, times) => `ಒಂದೇ ಕಡೆ ${amount}, ${times} ಸಲ.`, named: (place, amount, times) => `${place}: ${amount}, ${times} ಸಲ.` },
  three: { title: 'ಅತಿ ದೊಡ್ಡ ಮೂರು ಪೇಮೆಂಟ್‌ಗಳು', line: 'ಅಂಗಡಿಗಳಲ್ಲಿ ಮಾಡಿದ ಖರ್ಚಿನ ಇಷ್ಟು ಭಾಗ ಈ ಮೂರು ಪೇಮೆಂಟ್‌ಗಳದ್ದೇ.' },
  halfway: { title: 'ಅರ್ಧ ಖರ್ಚು ಈ ತಾರೀಖಿಗೇ', line: (n, rest) => `ಅಂಗಡಿಗಳಲ್ಲಿ ಮೊದಲ ಅರ್ಧ ಖರ್ಚು ${n} ದಿನದಲ್ಲಿ ಆಯ್ತು. ಉಳಿದ ಅರ್ಧ ${rest} ದಿನದಲ್ಲಿ.` },
};
