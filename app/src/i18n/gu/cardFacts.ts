import { rupees } from '../../core/format.ts';
import type { cardFactCopy as Copy } from '../cardFacts.ts';

export const cardFactCopy: (typeof Copy)['en-IN'] = {
  name: (bank) => `${bank} કાર્ડ`,
  owed: {
    after: (card) => `તમારા ${card} પર બાકી છે`,
    none: (card) => `તમારા ${card} પર કંઈ બાકી નથી.`,
    paid: (n) => `તેનું છેલ્લું બિલ, ${rupees(n)}, ભરાઈ ગયું છે.`,
    due: (n, on) => `તેમાંથી ${rupees(n)} ${on} સુધીમાં ભરવાના છે.`,
  },
  minimum: {
    after: (card) => `તમારા ${card} પર ઓછામાં ઓછા ભરવાના છે`,
    bill: (n, on) => `આખું બિલ ${rupees(n)} છે, ${on} સુધીમાં. પૂરું ભરી દો, કોઈ વ્યાજ નહીં લાગે.`,
    unknown: 'બેંકના મેસેજમાં મિનિમમ રકમ લખી ન હતી.',
    none: 'કોઈ કાર્ડ બિલ ભરવાનું બાકી નથી.',
  },
  limit: {
    after: (card) => `તમારા ${card} પર હજુ વાપરી શકાય`,
    said: (on) => `બેંકે ${on} ના રોજ આ જણાવ્યું હતું.`,
    unknown: (card) => `તમારા ${card} પર કેટલી લિમિટ બાકી છે તે બેંકે જણાવ્યું નથી.`,
    line: (card, n) => `${card}: ${rupees(n)}`,
  },
  since: {
    after: (card) => `છેલ્લા બિલ પછી તમારા ${card} પર ખર્ચ`,
    none: (card) => `છેલ્લા બિલ પછી તમારા ${card} પર કંઈ ખરીદ્યું નથી.`,
  },
  afterBill: {
    after: 'કાર્ડ બિલ ભર્યા પછી બેંકમાં રહેશે',
    bill: (n, on) => `બિલ ${rupees(n)} નું છે, ${on} સુધીમાં.`,
  },
  afterCard: {
    after: 'કાર્ડની આખી બાકી રકમ ભર્યા પછી બેંકમાં રહેશે',
    bill: (n, on) => `${on} સુધીમાં કાર્ડના ફક્ત ${rupees(n)} જ ભરવાના છે.`,
    card: 'કાર્ડની કુલ બાકી રકમ',
  },
};
