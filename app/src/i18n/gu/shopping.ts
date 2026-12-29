import { rupees } from '../../core/format.ts';
import type { packUnits as Units, productNames as Names, shoppingCopy as Copy } from '../shopping.ts';

export const productNames: (typeof Names)['en-IN'] = {
  milk: 'દૂધ', eggs: 'ઈંડાં', bread: 'બ્રેડ', atta: 'લોટ', rice: 'ચોખા', dal: 'દાળ', paneer: 'પનીર', curd: 'દહીં', butter: 'માખણ', oil: 'તેલ', sugar: 'ખાંડ', tea: 'ચાની પત્તી',
  coffee: 'કોફી', salt: 'મીઠું', onions: 'ડુંગળી', potatoes: 'બટાકા', tomatoes: 'ટામેટાં', bananas: 'કેળાં', apples: 'સફરજન', poha: 'પૌંઆ', soap: 'સાબુ', detergent: 'ડિટર્જન્ટ',
  biscuits: 'બિસ્કિટ', pizza: 'પિઝા', shoes: 'શૂઝ', headphones: 'હેડફોન', earbuds: 'ઇયરબડ', phone: 'ફોન', shirt: 'શર્ટ', backpack: 'બેગ', running: 'રનિંગ',
};

export const packUnits: (typeof Units)['en-IN'] = {
  g: ['ગ્રામ', 'કિલો'],
  ml: ['મિલી', 'લિટર'],
  pc: ['', ''],
};

const list = (xs: string[]) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} અને ${xs.at(-1)}` : xs[0] ?? '');

export const shoppingCopy: (typeof Copy)['en-IN'] = {
  idea: 'દૂધ, ઈંડાં અને બ્રેડ ક્યાં સૌથી સસ્તા મળશે?',
  list,
  size: (s) => `સાઇઝ ${s}`,
  sample: 'સેમ્પલ ભાવ',
  live: 'અત્યારના ભાવ',
  choices: (n, from) => (n === 1 ? `એક મળ્યું, ${rupees(from)} નું.` : `${n} વિકલ્પો મળ્યા, ${rupees(from)} થી શરૂ.`),
  leftAt: (price, left, w) => `${rupees(price)} માં લો તો ${w.for} ${rupees(left)} બાકી રહેશે.`,
  checking: (n) => (n ? `${n} દુકાનોમાં ભાવ જોઈ રહી છું` : 'દુકાનોમાં ભાવ જોઈ રહી છું'),
  delivered: (shop, n) => `${shop}, ડિલિવરી સહિત ${rupees(n)}.`,
  at: (shop, noFees) => `${shop} પર, ${noFees ? 'ફી અલગ' : 'ડિલિવરી સહિત'}`,
  beforeFees: (shop, n) => `${shop}, ફી વગર ${rupees(n)}.`,
  row: {
    waiting: 'જોઈ રહી છું',
    ready: 'ભાવ મળી ગયો',
    fees: (n) => `આમાં ${rupees(n)} ફી સામેલ`,
    free: 'ફ્રી ડિલિવરી',
    noFees: 'ફી બતાવી નથી',
    missing: (items) => `${items} નથી`,
    failed: 'તપાસી શકાયું નહીં',
    other: (size) => `ફક્ત ${size}`,
  },
  dearerByFees: (shop) => `${shop} પર ફી પહેલાં સસ્તું છે, પછી નહીં.`,
  unknownFees: (shop) => `${shop} તેની ફી બતાવતું નથી, એટલે ત્યાં હજુ ઓછું હોઈ શકે.`,
  leaves: (n, w) => `આ પછી ${w.for} ${rupees(n)} રહેશે.`,
  over: (n, w) => `${w.for} જેટલા બાકી છે તેના કરતાં આ ${rupees(n)} વધુ છે.`,
  notNow: 'અત્યારે નહીં',
  open: (shop) => `${shop} ખોલો`,
  opened: (shop) => `${shop} ખુલ્લું છે.`,
  openedNote: 'ત્યાં શોધવા દરેક પર ટેપ કરો. તેમની એપમાં જાતે તપાસીને પેમેન્ટ કરો.',
  now: {
    title: 'શું તમને આ અત્યારે જ જોઈએ છે?',
    body: (left, w, date) => `${date} સુધી ${w.for} તમારી પાસે ${rupees(left)} છે.`,
    wait: 'રાહ જોઈ શકાય',
    need: 'અત્યારે જ જોઈએ',
  },
  later: {
    title: (month) => `આના માટે ${month} વધુ યોગ્ય રહેશે.`,
    body: 'હું ભાવ પર નજર રાખીશ, અને જ્યારે આ મહિનાના બજેટમાં બેસે ત્યારે એકવાર જણાવીશ.',
    no: 'ના, રહેવા દો',
    watch: 'નજર રાખો',
  },
  watching: {
    title: (item) => `${item} પર નજર છે.`,
    under: (n) => `${rupees(n)} થી ઓછા`,
    body: 'જ્યારે મહિનાના બજેટમાં બેસશે ત્યારે એકવાર જણાવીશ. ત્યાં સુધી તમારે કંઈ કરવાનું નથી.',
    see: 'મારી યાદી જુઓ',
  },
  noneUnder: (n) => `હજુ ${rupees(n)} થી ઓછામાં કંઈ નથી.`,
  lowest: (shop, n) => `સૌથી ઓછો ભાવ ${shop} પર ${rupees(n)} છે.`,
  notFound: (item) => `મને ${item} મળ્યું નહીં.`,
  notHere: 'ત્યાં નથી',
  notFoundNote: 'હું જે દુકાનો તપાસી શકું છું ત્યાં અત્યારે આ નથી.',
  cannot: (item) => `હું હજુ ${item} ના ભાવ તપાસી શકતી નથી.`,
  cannotNote: 'અત્યારે હું કરિયાણાના ભાવ સરખાવી શકું છું.',
  unclear: 'મારે શું શોધવું?',
  unclearNote: '“દૂધ, ઈંડાં અને બ્રેડ” અથવા “3,000 થી ઓછામાં રનિંગ શૂઝ” એમ કહો.',
  failed: 'દુકાનો સુધી પહોંચી શકાયું નહીં.',
  failedNote: 'થોડી વાર પછી ફરી પ્રયાસ કરો.',
  again: 'ફરી પ્રયાસ કરો',
  done: 'થઈ ગયું',
};
