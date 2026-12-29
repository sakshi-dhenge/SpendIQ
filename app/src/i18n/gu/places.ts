import { rupees, weekdayName } from '../../core/format.ts';
import type { placesCopy as Copy } from '../places.ts';

export const placesCopy: (typeof Copy)['en-IN'] = {
  shop: {
    remove: (dish) => `એક ${dish} હટાવો`,
    cart: (n, total) => `${n} આઇટમ · ${rupees(total)}`,
    viewCart: 'કાર્ટ જુઓ',
    order: 'તમારો ઓર્ડર',
    bill: 'બિલની વિગત',
    items: 'વાનગીઓની કિંમત',
    delivery: 'ડિલિવરી ફી',
    platform: 'પ્લેટફોર્મ ફી',
    gst: 'જીએસટી',
    toPay: 'ચૂકવવાની રકમ',
    pay: (n) => `${rupees(n)} ચૂકવો`,
    pretend: 'આ ડેમો છે. Swiggy સાથે જોડાયેલું નથી, કોઈ ઓર્ડર નહીં થાય.',
    placed: 'ડેમો ઓર્ડર થઈ ગયો',
    after: (left) => `આ પછી ${rupees(Math.abs(left))} ${left < 0 ? 'વધુ' : 'બાકી'}`,
    inCart: (left, total) => `ખાવા માટે અત્યારે ${rupees(Math.abs(left))} ${left < 0 ? 'વધુ' : 'બાકી'} · કાર્ટમાં ${rupees(total)}`,
    done: 'થઈ ગયું',
    bank: {
      from: 'બેંક મેસેજ, સેમ્પલ',
      body: (n) => `UPI દ્વારા Swiggy ને ${rupees(n)} ચૂકવ્યા.`,
      added: 'SpendIQ એ તેને તમારા મહિનામાં ઉમેરી દીધું.',
      notAdded: 'આ સેમ્પલ પેમેન્ટ છે, એટલે તમારા પોતાના મહિનામાં કંઈ બદલાયું નથી.',
    },
  },
  more: {
    month: 'તમારો મહિનો',
    how: 'હું કેવી રીતે કામ કરું છું',
    tryOut: { title: 'અજમાવી જુઓ', note: 'Swiggy ડેમો અને સેમ્પલ એલર્ટ' },
    sample: { title: 'સેમ્પલ મહિનો જુઓ', note: 'જોવા માટે કાલ્પનિક વ્યક્તિનો મહિનો' },
    putAside: 'તમારો પોતાનો મહિનો બાજુ પર મુકાશે, ડિલીટ નહીં થાય',
    putAsideNote: 'તે આ ફોન પર જેમ છે તેમ જ રહેશે. સેમ્પલ મહિનામાં તમે કંઈપણ કરો તેનાથી તેને કોઈ અસર નહીં થાય, અને આ સ્ક્રીનથી તે પાછો આવી જશે.',
    go: 'સેમ્પલ મહિનો જુઓ',
    stay: 'અત્યારે નહીં',
    failed: 'હું તમારો મહિનો બાજુ પર મૂકી શક્યો નહીં, એટલે કંઈ બદલાયું નથી.',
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
