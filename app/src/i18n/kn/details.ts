import { rupees } from '../../core/format.ts';
import type { detailsCopy as Copy } from '../details.ts';
import { alli } from './ends.ts';
import { knowCopy } from './know.ts';

export const detailsCopy: (typeof Copy)['en-IN'] = {
  title: {
    upi: 'UPI ಪೇಮೆಂಟ್', upi_lite: 'UPI Lite ಪೇಮೆಂಟ್', debit: 'ಕಾರ್ಡ್ ಪೇಮೆಂಟ್', credit: 'ಕಾರ್ಡ್ ಪೇಮೆಂಟ್', netbanking: 'ನೆಟ್ ಬ್ಯಾಂಕಿಂಗ್ ಪೇಮೆಂಟ್', autopay: 'ಆಟೋ ಪೇಮೆಂಟ್',
    cash: 'ATM ನಿಂದ ಕ್ಯಾಶ್', wallet: 'ವಾಲೆಟ್ ಪೇಮೆಂಟ್', transfer: 'ಬ್ಯಾಂಕ್ ಟ್ರಾನ್ಸ್‌ಫರ್',
  },
  payment: 'ಬ್ಯಾಂಕ್ ಪೇಮೆಂಟ್',
  way: { upi: 'UPI', upi_lite: 'UPI Lite', debit: 'ಡೆಬಿಟ್ ಕಾರ್ಡ್', credit: 'ಕ್ರೆಡಿಟ್ ಕಾರ್ಡ್', netbanking: 'ನೆಟ್ ಬ್ಯಾಂಕಿಂಗ್', autopay: 'ಆಟೋಪೇ', cash: 'ATM', wallet: 'ವಾಲೆಟ್', transfer: 'ಬ್ಯಾಂಕ್ ಟ್ರಾನ್ಸ್‌ಫರ್' },
  kind: { food_app: 'ಫುಡ್ ಆ್ಯಪ್', eating_out: 'ಹೊರಗೆ ಊಟ', quick: 'ಕ್ವಿಕ್ ಡೆಲಿವರಿ', grocery: 'ದಿನಸಿ', online: 'ಆನ್‌ಲೈನ್ ಅಂಗಡಿ', store: 'ಅಂಗಡಿ', cab: 'ಕ್ಯಾಬ್', travel: 'ಟ್ರಾವೆಲ್', fuel: 'ಪೆಟ್ರೋಲ್', health: 'ಆರೋಗ್ಯ', subscription: 'ಸಬ್‌ಸ್ಕ್ರಿಪ್ಶನ್', loan: 'ಲೋನ್', insurance: 'ಇನ್ಶೂರೆನ್ಸ್', invest: 'ಹೂಡಿಕೆ' },
  pharmacy: 'ಮೆಡಿಕಲ್ ಶಾಪ್',
  bill: { power: 'ಕರೆಂಟ್', gas: 'ಗ್ಯಾಸ್', water: 'ನೀರು', internet: 'ಇಂಟರ್ನೆಟ್', tv: 'TV', phone: 'ಫೋನ್, ಇಂಟರ್ನೆಟ್' },
  card: (bank) => `${bank} ಕಾರ್ಡ್`, creditCard: (bank) => `${bank} ಕ್ರೆಡಿಟ್ ಕಾರ್ಡ್`, debitCard: (bank) => `${bank} ಡೆಬಿಟ್ ಕಾರ್ಡ್`, account: (bank) => `${bank} ಅಕೌಂಟ್`,
  through: (x) => `${x} ಮೂಲಕ`, toId: (x) => `${x} IDಗೆ`, inApp: (x) => alli(x),
  label: { with: 'ಯಾವುದರಿಂದ', from: 'ಎಲ್ಲಿಂದ', how: 'ಹೇಗೆ', bought: 'ಕೊಂಡಿದ್ದು', order: 'ಆರ್ಡರ್', where: 'ಎಲ್ಲಿ', called: 'ಬ್ಯಾಂಕ್‌ನಲ್ಲಿ ಹೆಸರು', told: 'ಹೇಳಿದ್ದು', ref: 'ರೆಫರೆನ್ಸ್' },
  bank: (name, by) => (name ? `${name} ${by}` : `ಬ್ಯಾಂಕ್ ${by}`),
  by: { text: 'ಮೆಸೇಜ್', mail: 'ಇಮೇಲ್', both: 'ಮೆಸೇಜ್, ಇಮೇಲ್' },
  told: { statement: 'ನಿಮ್ಮ ಸ್ಟೇಟ್‌ಮೆಂಟ್', receipt: 'ನಿಮ್ಮ ರಸೀದಿ', upi_lite: 'ನಿಮ್ಮ UPI Lite ಹಿಸ್ಟರಿ', you: 'ನೀವು' },
  split: (paid, people) => knowCopy.part(paid, people),
  again: (n, of, month, total, person) => `${alli(month)} ${person ? '' : 'ಇಲ್ಲಿ '}${n === of ? `${n}ನೇ ಸಲ` : `${of} ಸಲದಲ್ಲಿ ${n}ನೇದು`}, ಒಟ್ಟು ${rupees(total)}`,
};
