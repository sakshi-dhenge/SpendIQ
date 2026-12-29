import { rupees } from '../../core/format.ts';
import { date, feeFor, words, type feeWords as Fees, type insightCopy as Copy } from '../insights.ts';
import { alli, days, ge, inda } from './ends.ts';

const T = 'kn-IN';

export const feeWords: (typeof Fees)['en-IN'] = { bounced: 'ಬೌನ್ಸ್ ಆದ ಪೇಮೆಂಟ್‌ಗೆ', late: 'ತಡವಾಗಿ ಕಟ್ಟಿದ್ದಕ್ಕೆ', balance: 'ಬ್ಯಾಲೆನ್ಸ್ ಕಡಿಮೆ ಇದ್ದಿದ್ದಕ್ಕೆ', sms: 'SMS ಅಲರ್ಟ್‌ಗಳಿಗೆ', limit: 'ಲಿಮಿಟ್ ದಾಟಿದ್ದಕ್ಕೆ', foreign: 'ಬೇರೆ ಕರೆನ್ಸಿಯಲ್ಲಿ ಕೊಟ್ಟಿದ್ದಕ್ಕೆ', interest: 'ಬಡ್ಡಿ', cash: 'ಕ್ಯಾಶ್ ತೆಗೆದಿದ್ದಕ್ಕೆ', card: 'ಕಾರ್ಡ್ ಇಟ್ಟುಕೊಂಡಿದ್ದಕ್ಕೆ' };

export const insightCopy: (typeof Copy)['en-IN'] = {
  double: (f) => ({ title: `${alli(f.place)} ಎರಡು ಸಲ ಕೊಟ್ರಾ?`, note: `${date(f.on, T)}, ${f.minutes === 1 ? 'ಒಂದೇ ನಿಮಿಷದ' : `${f.minutes} ನಿಮಿಷದ`} ಅಂತರದಲ್ಲಿ ಎರಡು ಸಲ ${rupees(f.amount)}. ಒಂದು ತಪ್ಪಾಗಿದ್ದರೆ ವಾಪಸ್ ಕೇಳಬಹುದು.`, action: 'ಪೇಮೆಂಟ್ ನೋಡಿ' }),
  short: (f) => ({ title: `${ge(date(f.by, T))} ಇನ್ನೂ ${rupees(f.need)} ಬೇಕು`, note: `ಅಷ್ಟರೊಳಗೆ ${inda(f.bank || 'ಬ್ಯಾಂಕ್')} ${rupees(f.leaves)} ಹೋಗುತ್ತೆ, ಈಗ ಅಲ್ಲಿ ${rupees(f.has)} ಇದೆ.`, action: 'ಏನೇನು ಕಟ್ ಆಗುತ್ತೆ ನೋಡಿ' }),
  part_paid: (f) => ({ title: `ಕಾರ್ಡ್ ಬಿಲ್‌ನಲ್ಲಿ ಇನ್ನೂ ${rupees(f.left)} ಇದೆ`, note: `${f.card}, ಕೊನೆಯ ತಾರೀಖು ${date(f.due, T)}${f.late ? ' ದಾಟಿದೆ' : ''}. ಮುಂದಿನ ಬಿಲ್ ತನಕ ಬಿಟ್ಟರೆ ಸುಮಾರು ${rupees(f.interest)} ಬಡ್ಡಿ ಬೀಳುತ್ತೆ.`, action: 'ಕಾರ್ಡ್ ನೋಡಿ' }),
  fees: (f) => ({ title: `ಬ್ಯಾಂಕ್ ಚಾರ್ಜ್‌ಗಳಿಗೆ ${rupees(f.all)} ಹೋಯ್ತು`, note: `${f.count === 1 ? `${feeFor(f.name, T)}, ${date(f.on, T)}.` : `ಇತ್ತೀಚೆಗೆ ${f.count} ಚಾರ್ಜ್. ದೊಡ್ಡದು ${rupees(f.most)}, ${feeFor(f.name, T)}.`} ವಾಪಸ್ ಕೊಡಿ ಅಂತ ಬ್ಯಾಂಕ್ ಅನ್ನು ಕೇಳಬಹುದು.`, action: 'ಪೇಮೆಂಟ್ ನೋಡಿ' }),
  twice: (f) => ({ title: `ಒಟ್ಟಿಗೆ ${f.count} ${{ music: 'ಮ್ಯೂಸಿಕ್', video: 'ಸ್ಟ್ರೀಮಿಂಗ್', storage: 'ಸ್ಟೋರೇಜ್', ai: 'AI' }[f.job]} ಪ್ಲಾನ್‌ಗಳು`, note: `${f.names}: ತಿಂಗಳಿಗೆ ${rupees(f.all)}. ${f.least} ಇಲ್ಲದಿದ್ದರೆ ಅದರಲ್ಲಿ ${rupees(f.saves)} ಉಳಿಯುತ್ತೆ.`, action: 'ರಿಪೀಟ್ ಪೇಮೆಂಟ್‌ಗಳನ್ನು ನೋಡಿ' }),
  price_up: (f) => ({ title: `${f.name} ${rupees(f.more)} ಜಾಸ್ತಿ ಆಗಿದೆ`, note: `ಮುಂಚೆ ${rupees(f.was)}, ಈಗ ${rupees(f.now)}. ವರ್ಷಕ್ಕೆ ${rupees(f.year)} ಜಾಸ್ತಿ.`, action: 'ರಿಪೀಟ್ ಪೇಮೆಂಟ್‌ಗಳನ್ನು ನೋಡಿ' }),
  orders: (f) => ({ title: `ಈ ತಿಂಗಳು ${f.count} ಫುಡ್ ಆರ್ಡರ್`, note: `ಒಟ್ಟು ${rupees(f.all)}, ಒಂದೊಂದು ಸುಮಾರು ${rupees(f.each)}. ಮುಂದಿನ ತಿಂಗಳು ಎರಡು ಕಡಿಮೆ ಆದರೆ ಸುಮಾರು ${rupees(f.saves)} ಉಳಿಯುತ್ತೆ.`, action: 'ಫುಡ್ ನೋಡಿ' }),
  visits: (f) => ({ title: `${f.app} ${f.opened} ಸಲ ತೆರೆದಿದ್ದೀರಿ, ${f.paid ? `ದುಡ್ಡು ಕೊಟ್ಟಿದ್ದು ${f.paid} ಸಲ` : 'ಏನೂ ಕೊಟ್ಟಿಲ್ಲ'}`, note: 'ಕಳೆದ 7 ದಿನದಲ್ಲಿ, ನನಗೆ ಕಾಣೋ ಪೇಮೆಂಟ್‌ಗಳ ಪ್ರಕಾರ.', action: 'ಪೇಮೆಂಟ್‌ಗಳನ್ನು ನೋಡಿ' }),
  baskets: (f) => ({ title: `${f.count} ಸಣ್ಣ ದಿನಸಿ ಡೆಲಿವರಿ`, note: `ಈ ತಿಂಗಳು ಒಂದೊಂದು ಸುಮಾರು ${rupees(f.each)}. ಪ್ರತಿಯೊಂದಕ್ಕೂ ಬೇರೆ ಚಾರ್ಜ್ ಇರಬಹುದು, ಒಂದೇ ದೊಡ್ಡ ಆರ್ಡರ್‌ಗೆ ಒಂದೇ ಸಲ.`, action: 'ದಿನಸಿ ನೋಡಿ' }),
  cabs: (f) => ({ title: `${f.count} ಕ್ಯಾಬ್ ರೈಡ್, ${rupees(f.all)}`, note: `ಒಂದು ರೈಡ್ ಸುಮಾರು ${rupees(f.each)}, ನಿಮ್ಮ ಮೆಟ್ರೋ ಟ್ರಿಪ್ ಸುಮಾರು ${rupees(f.fare)}. ಎರಡು ಸಲ ಮೆಟ್ರೋದಲ್ಲಿ ಹೋದರೆ ${rupees(f.keeps)} ಉಳಿಯುತ್ತೆ.`, action: 'ಟ್ರಾವೆಲ್ ನೋಡಿ' }),
  big_one: (f) => ({ title: `ಒಂದೇ ಪೇಮೆಂಟ್‌ನಿಂದ ${words(T, f).budget} ಮೀರಿತು`, note: `${f.place}, ${rupees(f.amount)}. ${f.without ? `ಅದು ಇಲ್ಲದಿದ್ದರೆ ಇನ್ನೂ ${rupees(f.without)} ಉಳೀತಿತ್ತು.` : 'ಅದು ಇಲ್ಲದಿದ್ದರೆ ಸರಿಯಾಗಿ ಬಜೆಟ್‌ನಲ್ಲೇ ಇರ್ತಿತ್ತು.'}`, action: 'ಬಜೆಟ್ ನೋಡಿ' }),
  month: (f) => ({ title: `${words(T, f).on} ಮಾಮೂಲಿಗಿಂತ ${rupees(f.by)} ${f.way === 'less' ? 'ಕಡಿಮೆ' : 'ಜಾಸ್ತಿ'}`, note: `ಇಲ್ಲಿಯವರೆಗೆ ${f.spent ? rupees(f.spent) : 'ಏನೂ ಇಲ್ಲ'}. ಕಳೆದ ಎರಡು ತಿಂಗಳಲ್ಲಿ ಇದೇ ದಿನಕ್ಕೆ ಸುಮಾರು ${rupees(f.usual)} ಆಗಿತ್ತು.`, action: 'ಬಜೆಟ್ ನೋಡಿ' }),
  free: (f) => ({ title: `${ge(f.goal)} ಈಗ ${rupees(f.amount)} ಹಾಕಬಹುದು`, note: `${f.all ? 'ಅದಕ್ಕೆ ಇನ್ನು ಅಷ್ಟೇ ಬೇಕು' : `ಅದರಿಂದ ${days(f.days)} ಮೊದಲೇ ಪೂರ್ತಿ ಆಗುತ್ತೆ`}${f.of > f.amount ? `. ಸೇವ್ ಮಾಡಬಹುದಾದ ${rupees(f.of)}ರಲ್ಲಿ ಇದು ಒಂದು ಭಾಗ` : ''}. ಕಾರ್ಡ್ ಬಿಲ್, ರಿನ್ಯೂವಲ್‌ಗಳು, ಬಜೆಟ್‌ಗಳ ದುಡ್ಡು ಆಗಲೇ ತೆಗೆದಿಟ್ಟಿದೆ.`, action: 'ಹೇಗೆ ನೋಡಿ' }),
  ahead: (f) => ({ title: `${f.goal} ${days(f.days)} ಮುಂದಿದೆ`, note: `ಪ್ಲಾನ್‌ಗಿಂತ ಹೆಚ್ಚಾಗಿ ಸ್ಕಿಪ್ ಮಾಡಿದ್ದು, ಹಾಕಿದ್ದು ಸೇರಿ ${rupees(f.extra)}. ಈಗ ${ge(date(f.by, T))} ಪೂರ್ತಿ ಆಗಬಹುದು.`, action: 'ಗೋಲ್ ನೋಡಿ' }),
  refund: (f) => ({ title: `${inda(f.place)} ${rupees(f.amount)} ವಾಪಸ್ ಬಂತು`, note: f.budget ? `ಅದು ಮತ್ತೆ ನಿಮ್ಮ ${ge(words(T, f).budgetOf)} ಸೇರಿದೆ.` : 'ಅದು ಇನ್ನು ಖರ್ಚಿನ ಲೆಕ್ಕಕ್ಕೆ ಬರಲ್ಲ.', action: 'ಪೇಮೆಂಟ್ ನೋಡಿ' }),
};
