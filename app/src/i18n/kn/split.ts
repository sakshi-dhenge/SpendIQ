import { exactly, rupees } from '../../core/format.ts';
import type { splitCopy as Copy } from '../split.ts';
import { alli, ge } from './ends.ts';

const of = (total: number, what?: string, on?: string) => `${what ? `${ge(what)} ` : 'ಒಟ್ಟು '}${exactly(total)}${on ? `, ${on}` : ''}`;

export const splitCopy: (typeof Copy)['en-IN'] = {
  each: 'ಒಬ್ಬೊಬ್ಬರಿಗೆ', of,
  says: (n, total, people, what, on) => `ಒಬ್ಬೊಬ್ಬರು **${exactly(n)}** ಕೊಡಬೇಕು: ${of(total, what, on)}, ${people} ಜನಕ್ಕೆ ಹಂಚಿದರೆ.`,
  yours: 'ನಿಮ್ಮದು', others: (n, all) => `${n === 1 ? 'ನಿಮ್ಮ ಫ್ರೆಂಡ್‌ನಿಂದ' : `ಉಳಿದ ${n} ಜನರಿಂದ`} ${exactly(all)}`,
  count: 'ನನ್ನ ಪಾಲು ಮಾತ್ರ ಲೆಕ್ಕ ಹಾಕಿ', back: (n, w) => `${rupees(n)} ವಾಪಸ್ ${ge(w.budgetOf)} ಬರುತ್ತೆ`, counted: (n, w) => `${rupees(n)} ವಾಪಸ್ ${alli(w.budgetOf)} ಇದೆ`,
  send: 'ಅವರನ್ನು ಕೇಳಿ', text: (n, what, on) => `ಹಾಯ್, ${what ? `${what} ಖರ್ಚಿನಲ್ಲಿ ` : ''}${on ? `(${on}) ` : ''}ನಿಮ್ಮ ಪಾಲು ${exactly(n)}.`,
};
