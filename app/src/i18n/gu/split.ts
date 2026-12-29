import { exactly, rupees } from '../../core/format.ts';
import type { splitCopy as Copy } from '../split.ts';

const ofText = (total: number, what?: string, on?: string) => (what ? `${[what, on].filter(Boolean).join(', ')}: ${exactly(total)}` : `કુલ ${exactly(total)}${on ? `, ${on}` : ''}`);

export const splitCopy: (typeof Copy)['en-IN'] = {
  each: 'દરેકના',
  of: ofText,
  says: (n, total, people, what, on) => `દરેકના ભાગે **${exactly(n)}** આવે છે: ${ofText(total, what, on)}, ${people} લોકોમાં સરખા ભાગે.`,
  yours: 'તમારો',
  others: (n, all) => `${n === 1 ? 'તમારા મિત્ર' : `બાકીના ${n}`} પાસેથી ${exactly(all)}`,
  count: 'ફક્ત મારો ભાગ જ ગણો',
  back: (n, w) => `${rupees(n)} ${w.budgetOf}માં પાછા આવશે`,
  counted: (n, w) => `${rupees(n)} ${w.budgetOf}માં પાછા આવી ગયા`,
  send: 'તેમની પાસેથી માંગો',
  text: (n, what, on) => `નમસ્તે, ${on ? `${on} ના ` : ''}${what ? `${what} માટેના ` : ''}${on || what ? 'ખર્ચમાં ' : ''}તમારો ભાગ ${exactly(n)} છે.`,
};
