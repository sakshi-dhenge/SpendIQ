import { rupees } from '../../core/format.ts';
import type { shareCopy as Copy } from '../shared.ts';

export const shareCopy: (typeof Copy)['en-IN'] = {
  compare: (item, price) => (price ? `${rupees(price)} માં · આવા જ ${item} ના ભાવ` : `${item} ના ભાવ સરખાવો`),
  lowest: 'મને આ સૌથી ઓછો ભાવ મળ્યો.',
  others: (n, shop) => `સૌથી નજીકનો ભાવ ${shop} પર ${rupees(n)} છે.`,
  less: (n) => `તમે મોકલેલા ભાવ કરતાં આ ${rupees(n)} ઓછું છે.`,
  ask: 'શું જુઓ છો, અને તે કેટલાનું છે?',
};
