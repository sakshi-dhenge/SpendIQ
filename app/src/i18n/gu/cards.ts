import { rupees } from '../../core/format.ts';
import type { cardsCopy as Copy, cardWord as Word } from '../cards.ts';

export const cardsCopy: (typeof Copy)['en-IN'] = {
  pay: (card, back) => `${card} થી ચૂકવો. આશરે ${rupees(back)} પાછા મળશે.`,
  which: (bank) => `આ કયું ${bank} છે?`,
  whichNote: 'પછી હું જણાવી શકીશ કે તેનાથી કેટલા પાછા મળે છે.',
  other: 'બીજું કોઈ',
  another: (bank) => `બીજું ${bank}`,
  unknown: 'આનાથી કેટલા પાછા મળે છે તે મને ખબર નથી.',
  gives: 'કેટલા પાછા મળે છે',
  where: { online: 'ઓનલાઇન', shops: 'દુકાનોમાં', eat: 'ખાવાનું અને કરિયાણું', rest: 'બાકી બધા પર' },
  upTo: (n) => `મહિને ${rupees(n)} સુધી`,
  from: (n) => `${rupees(n)} કે તેથી વધુના ઓર્ડર પર`,
  none: 'તમે જ્યાં ખરીદી કરો છો ત્યાં કંઈ વધારાનું મળતું નથી.',
  source: (site, when, bank) => (bank ? `${site} પરથી, ${when} માં તપાસ્યું.` : `${site} પરથી, બેંકની સાઇટથી નહીં. ${when} માં તપાસ્યું.`),
};

export const cardWord: (typeof Word)['en-IN'] = 'કાર્ડ';
