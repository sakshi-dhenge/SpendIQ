import { rupees } from '../../core/format.ts';
import type { didCopy as Copy } from '../did.ts';

export const didCopy: (typeof Copy)['en-IN'] = {
  undo: 'પાછું લો',
  done: 'થઈ ગયું',
  keeping: (name) => `${name} ચાલુ રહેશે`,
  cancelled: (name) => `${name} વિશે હવે યાદ નહીં કરાવું`,
  later: 'હું પછી ફરી પૂછીશ',
  budgets: 'તમારા બજેટ હવે તમારા અસલી ખર્ચ મુજબ છે',
  bought: (n, budget) => `${budget} માં ${rupees(n)} ઉમેરાયા`,
  stays: (n, budget) => `${rupees(n)} ${budget} માં જ રહ્યા`,
  again: 'સેમ્પલ મહિનો ફરી શરૂ થયો',
  wipes: 'તેમાં તમે જે બદલ્યું હતું તે જતું રહેશે.',
  restart: 'ફરી શરૂ કરો',
};
