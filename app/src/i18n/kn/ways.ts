import { rupees } from '../../core/format.ts';
import type { waysCopy as Copy } from '../ways.ts';
import { alli, days, listed } from './ends.ts';

export const waysCopy: (typeof Copy)['en-IN'] = {
  title: 'ಉಳಿಸೋ ದಾರಿಗಳು',
  keep: 'ಪ್ರತಿ ತಿಂಗಳು ಉಳಿಸಬಹುದು',
  sooner: (goal, d) => `ಹೀಗೆ ಉಳಿಸಿದ ಪ್ರತಿ ತಿಂಗಳು ${goal} ${days(d)} ಹತ್ತಿರವಾಗುತ್ತೆ.`,
  then: 'ಆಮೇಲೆ', also: 'ಇವನ್ನೂ ನೋಡಬಹುದು',
  less: (of, n, week) => {
    const what = ({ food_app: 'ಫುಡ್ ಆರ್ಡರ್', eating_out: 'ಹೊರಗಿನ ಊಟ', cab: 'ರೈಡ್', online: 'ಆನ್‌ಲೈನ್ ಆರ್ಡರ್', store: 'ಶಾಪಿಂಗ್ ಟ್ರಿಪ್' } as Partial<Record<typeof of, string>>)[of] ?? 'ಔಟಿಂಗ್';
    return `${week ? 'ವಾರಕ್ಕೆ' : 'ತಿಂಗಳಿಗೆ'} ${n === 1 ? 'ಒಂದು' : 'ಎರಡು'} ${what} ಕಡಿಮೆ ಮಾಡಿ`;
  },
  seen: (month, count, each) => `${alli(month)} ${count}, ಒಂದೊಂದು ಸುಮಾರು ${rupees(each)}`,
  seenFees: (month, count, all, fees) => `${alli(month)} ${count}, ${rupees(all)}. ಅದರಲ್ಲಿ ಸುಮಾರು ${rupees(fees)} ಪ್ಲಾಟ್‌ಫಾರ್ಮ್ ಫೀ.`,
  card: (name, places, month, missed) => ({ title: `${places.length ? alli(listed(places)) : 'ಆನ್‌ಲೈನ್‌ನಲ್ಲಿ'} ${name} ಬಳಸಿ`, why: `${alli(month)} ${rupees(missed)} ಬೇರೆ ರೀತಿ ಕೊಟ್ಟಿದ್ದೀರಿ.` }),
  cabs: (month, count, each, fare) => ({ title: 'ಎರಡು ಕ್ಯಾಬ್ ಬದಲು ಮೆಟ್ರೋ', why: `${alli(month)} ${count}, ಒಂದೊಂದು ಸುಮಾರು ${rupees(each)}. ಮೆಟ್ರೋ ಸುಮಾರು ${rupees(fare)}.` }),
  twice: (job, names, all, least) => ({ title: `ಒಂದೇ ${{ music: 'ಮ್ಯೂಸಿಕ್', video: 'ಸ್ಟ್ರೀಮಿಂಗ್', storage: 'ಸ್ಟೋರೇಜ್', ai: 'AI' }[job]} ಪ್ಲಾನ್ ಇಟ್ಟುಕೊಳ್ಳಿ`, why: `${names}, ಸೇರಿ ತಿಂಗಳಿಗೆ ${rupees(all)}. ${least} ನಿಲ್ಲಿಸಿದರೆ ಇಷ್ಟು ಉಳಿಯುತ್ತೆ.` }),
  plan: (name, when) => ({ title: `${name} ನಿಲ್ಲಿಸಿ`, why: `ರಿನ್ಯೂ: ${when}. ಇನ್ನು ಬಳಸದಿದ್ದರೆ ಮಾತ್ರ.` }),
  lower: (w, n) => `${w.budget} ${rupees(n)} ಕಡಿಮೆ ಮಾಡಿ`,
  lowered: (w, limit) => `${w.budget} ಈಗ ತಿಂಗಳಿಗೆ ${rupees(limit)}`,
  see: 'ನೋಡಿ', plans: 'ಎರಡೂ ಪ್ಲಾನ್ ನೋಡಿ', theCard: 'ಕಾರ್ಡ್ ನೋಡಿ',
  later: 'ಈಗ ಬೇಡ', laterSaid: 'ಸರಿ, ಈ ತಿಂಗಳು ಬೇಡ',
  none: { title: 'ವಿಶೇಷವಾಗಿ ಇನ್ನೂ ಏನೂ ಕಂಡಿಲ್ಲ', note: 'ತಿಂಗಳು ಕಳೆದಂತೆ ನಿಮ್ಮ ಆರ್ಡರ್, ರೈಡ್, ಪ್ಲಾನ್‌ಗಳನ್ನು ನೋಡ್ತಾ ಇರ್ತೀನಿ.' },
  now: (n) => `ಇದಲ್ಲದೆ, ನಿಮ್ಮ ಬ್ಯಾಂಕ್‌ನಲ್ಲಿ ${rupees(n)} ಹೆಚ್ಚುವರಿ ಇದೆ, ಅದನ್ನು ಇವತ್ತೇ ಸೇವಿಂಗ್ಸ್‌ಗೆ ಹಾಕಬಹುದು.`,
  home: (n) => `ತಿಂಗಳಿಗೆ ${rupees(n)} ಉಳಿಸಬಹುದು`,
  homeNote: (first, more) => (more ? `${first}, ಇನ್ನೂ ${more}` : first),
  go: 'ದಾರಿಗಳನ್ನು ನೋಡಿ', choose: 'ಶುರು ಮಾಡೋಕೆ ಒಂದು ಆರಿಸಿ',
  start: { title: 'ಉಳಿಸೋದನ್ನು ಯಾವುದರಿಂದ ಶುರು ಮಾಡಲಿ?', note: 'ಚಾಣಕ್ಯಳ ಜೊತೆ ಮಾತಾಡಿ ನೋಡಿ' },
};
