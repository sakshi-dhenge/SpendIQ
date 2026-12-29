import { rupees } from '../../core/format.ts';
import type { shareCopy as Copy } from '../shared.ts';

export const shareCopy: (typeof Copy)['en-IN'] = {
  compare: (item, price) => (price ? `${rupees(price)}-এ · এমনই ${item}-এর দাম মেলান` : `${item}-এর দাম মেলান`),
  lowest: 'এর চেয়ে কম দাম আর পাইনি।',
  others: (n, shop) => `সবচেয়ে কাছের দাম ${shop}-এ ${rupees(n)}।`,
  less: (n) => `আপনার পাঠানো দামের চেয়ে ${rupees(n)} কম।`,
  ask: 'কী দেখছেন আর দাম কত?',
};
