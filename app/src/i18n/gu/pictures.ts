import { rupees } from '../../core/format.ts';
import type { pictureCopy as Copy, pictureHours as Hours } from '../pictures.ts';

export const pictureHours: (typeof Hours)['en-IN'] = {
  morning: 'સવારે',
  afternoon: 'બપોરે',
  evening: 'સાંજે',
  night: 'રાત્રે',
  no_time: 'સમય વિનાના પેમેન્ટમાં',
};

const guMost = (when: string, times: boolean) => `સૌથી વધુ ${times ? 'પેમેન્ટ' : 'ખર્ચ'} ${when}`;

export const pictureCopy: (typeof Copy)['en-IN'] = {
  below: (month, since) => (since ? `${since} થી ${month} કરતાં ઓછું` : `આખા મહિને ${month} કરતાં ઓછું`),
  above: (month, since) => (since ? `${since} થી ${month} કરતાં વધુ` : `આખા મહિને ${month} કરતાં વધુ`),
  near: (month) => `${month} ની આસપાસ`,
  ahead: (n, date) => `${date} સુધીમાં આશરે ${rupees(n)} વધુ`,
  about: (n) => `આશરે ${rupees(n)}`,
  topDay: (_day, on, times) => guMost(on, times),
  topWeekday: (day, times) => guMost(`${day} ના રોજ`, times),
  topHour: (part, times) => guMost(pictureHours[part], times),
  topMonth: (month, times) => guMost(`${month} માં`, times),
  already: (month) => `${month} અત્યારથી જ સૌથી વધુ છે`,
  usual: (n) => `સામાન્ય રીતે ${rupees(n)}`,
  cut: 'જગ્યા મુજબ ગોઠવવા આ કોલમ ટૂંકો બતાવ્યો છે',
  most: (name, half) => `${half ? 'અડધાથી વધુ' : 'સૌથી વધુ'}: ${name}`,
  reason: (name) => `સૌથી મોટો ફેરફાર: ${name}`,
  times: (name, n) => `${name}: ${n} ગણું`,
  higher: (name) => `${name} વધુ છે`,
  alike: 'લગભગ સરખું',
  only: (name) => `ફક્ત ${name}`,
  leaves: (n, date) => `${date} સુધીમાં ${rupees(n)} કપાશે`,
  allLeaves: (date) => `આ બધું ${date} સુધીમાં કપાશે`,
  left: (p) => (p ? `${p}% બાકી છે` : 'કંઈ બાકી નથી'),
  free: (p) => `આમાંથી ${p}% બચાવી શકાય`,
  saved: (p) => `${p}% પૂરું થયું`,
  goes: (from, to) => `${from}% થી ${to}% સુધી`,
  over: (p) => `બજેટ કરતાં ${p}% વધુ`,
  plan: {
    now: 'અત્યારે',
    after: 'પછી',
    short: (n) => `${rupees(n)} ખૂટે`,
    room: 'બજેટમાં એટલા પૈસા છે',
    all: 'જેટલું બાકી છે તે બધું વપરાઈ જશે',
    over: 'બજેટમાં એટલું બાકી નથી',
    from: (from) => `${from.budgetOf}માંથી પૈસા મળશે`,
  },
  stays: (p) => `પગારના ${p}% રહેશે`,
  overPay: 'તમારા પગાર કરતાં વધુ',
};
