import { rupees, weekdayName } from '../../core/format.ts';
import type { placesCopy as Copy } from '../places.ts';

export const placesCopy: (typeof Copy)['en-IN'] = {
  shop: {
    offer: 'આજે રાત્રે ફ્રી ડિલિવરી',
    added: 'ઉમેરાયું',
    remove: (dish) => `${dish} હટાવો`,
    cart: (n, total) => `${n} આઇટમ, ${rupees(total)}`,
    viewCart: 'કાર્ટ જુઓ',
    order: 'તમારો ઓર્ડર',
    delivery: 'ડિલિવરી',
    free: 'ફ્રી',
    toPay: 'ચૂકવવાની રકમ',
    pay: (n) => `${rupees(n)} ચૂકવો`,
    pretend: 'સેમ્પલ પેમેન્ટ. કોઈ પૈસા કપાશે નહીં.',
    placed: 'ઓર્ડર થઈ ગયો',
    arriving: (mins) => `${mins} મિનિટમાં પહોંચશે`,
    done: 'થઈ ગયું',
    bank: {
      from: 'બેંક મેસેજ, સેમ્પલ',
      body: (n) => `UPI દ્વારા Khaana ને ${rupees(n)} ચૂકવ્યા.`,
      added: 'SpendIQ એ તેને તમારા મહિનામાં ઉમેરી દીધું.',
      notAdded: 'આ સેમ્પલ પેમેન્ટ છે, એટલે તમારા પોતાના મહિનામાં કંઈ બદલાયું નથી.',
    },
  },
  more: {
    month: 'તમારો મહિનો',
    how: 'હું કેવી રીતે કામ કરું છું',
    pay: { title: 'પગાર અને કલાક', note: 'તમારા એક કલાકના કામની કિંમત કેટલી છે' },
    income: 'આવક અને કલાક',
    tryOut: { title: 'અજમાવી જુઓ', note: 'સેમ્પલ ફૂડ એપ અને એલર્ટ' },
    sample: { title: 'સેમ્પલ મહિનો જુઓ', note: 'જોવા માટે કાલ્પનિક વ્યક્તિનો મહિનો' },
    putAside: 'તમારો પોતાનો મહિનો બાજુ પર મુકાશે, ડિલીટ નહીં થાય',
    putAsideNote: 'તે આ ફોન પર જેમ છે તેમ જ રહેશે. સેમ્પલ મહિનામાં તમે કંઈપણ કરો તેનાથી તેને કોઈ અસર નહીં થાય, અને આ સ્ક્રીનથી તે પાછો આવી જશે.',
    go: 'સેમ્પલ મહિનો જુઓ',
    stay: 'અત્યારે નહીં',
    failed: 'હું તમારો મહિનો બાજુ પર મૂકી શકી નહીં, એટલે કંઈ બદલાયું નથી.',
    visiting: 'આ સેમ્પલ મહિનો છે. તમારો પોતાનો મહિનો આ ફોન પર જ છે, જેમ તમે છોડ્યો હતો.',
    back: 'મારા પોતાના મહિના પર પાછા',
  },
  helper: {
    promise: 'હું ફક્ત ભાવ જોઉં છું. ઓર્ડર અને પેમેન્ટ તમારા હાથમાં જ રહે છે.',
  },
  add: {
    tell: 'મારે કંઈક ખરીદવું છે',
  },
  calendar: {
    costly: (day) => `${weekdayName(day, 'gu-IN')} ના રોજ સામાન્ય રીતે સૌથી વધુ ખર્ચ થાય છે.`,
    whyCostly: (day) => `${weekdayName(day, 'gu-IN')} ના રોજ મારો સૌથી વધુ ખર્ચ કેમ થાય છે?`,
    costlier: 'વધુ ખર્ચ',
    aside: 'અલગ રાખ્યા',
    charge: 'કપાવાનો છે',
    asideDay: (n) => `${rupees(n)} અલગ રાખ્યા`,
    chargeDay: (n) => `આશરે ${rupees(n)} નો ચાર્જ આવવાનો છે`,
  },
};
