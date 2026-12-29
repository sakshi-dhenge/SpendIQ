import { onDate } from '../../core/format.ts';
import type { jobsCopy as Copy } from '../jobs.ts';
import { categoryWords } from '../words.ts';

type Budget = 'groceries' | 'shopping';
const budget = (id: Budget) => categoryWords('gu-IN', { id, name: id === 'groceries' ? 'Groceries' : 'Shopping' });

export const jobsCopy: (typeof Copy)['en-IN'] = {
  cards: {
    listed: (d) => (d ? `${d} દિવસથી તમારી યાદીમાં` : 'આજથી તમારી યાદીમાં'),
    listedSample: (d) => `${d} દિવસથી તમારી યાદીમાં, સેમ્પલ ભાવ`,
    was: (n, was, sample) => [n, was && `પહેલાં ${was}`, sample && 'સેમ્પલ ભાવ'].filter(Boolean).join(', '),
    fits: (x, _many, sure) => (sure ? `હવે ${x} બજેટમાં બેસે છે` : `હવે ${x} કદાચ બજેટમાં બેસી શકે`),
    price: (n, was, plus) => `ભાવ ${n}${plus ? ', ડિલિવરી ચાર્જ વગર' : ''}${was ? `, પહેલાં ${was} હતો` : ''}.`,
    left: (n, id) => `આ મહિને ${budget(id).for} તમારી પાસે ${n} બાકી છે.`,
    bought: (x) => `શું તમે ${x} ખરીદી લીધું?`,
    boughtNote: 'જો ખરીદી લીધું હોય, તો હું ભાવ જોવાનું બંધ કરી દઈશ.',
    notYet: 'હજુ નહીં',
    notAnyMore: 'હવે નથી જોઈતું',
    yes: 'હા, ખરીદ્યું',
    open: (shop) => `${shop} ખોલો`,
    see: 'મારી યાદી જુઓ',
  },
  page: {
    title: 'શોપિંગ હેલ્પર',
    does: 'હું દુકાનોના ભાવ સરખાવું છું અને ભાવ પર નજર રાખું છું',
    none: 'તમારી યાદીમાં હજુ કંઈ નથી',
    start: {
      basket: 'દરેક દુકાન, ડિલિવરી ચાર્જ સહિત',
      watch: 'રનિંગ શૂઝ 2,000 થી ઓછા થાય ત્યારે જણાવજો',
      watchNote: 'હું ભાવ જોતી રહીશ, અને એકવાર જણાવીશ',
    },
    at: (n, shop, plus, checked) => `${shop} પર ${n}${plus ? ', ડિલિવરી ચાર્જ વગર' : ''}, ${checked} તપાસ્યું`,
    checked: (h) => (h < 1 ? 'હમણાં જ' : h < 24 ? `${h} કલાક પહેલાં` : `${Math.floor(h / 24)} દિવસ પહેલાં`),
    unchecked: 'હજુ કોઈ ભાવ મળ્યો નથી',
    waits: {
      limit: (n, inclusive) => (inclusive ? `ભાવ ${n} કે તેથી ઓછો થાય ત્યારે જણાવીશ` : `ભાવ ${n} થી ઓછો થાય ત્યારે જણાવીશ`),
      date: (d) => `ત્યારે પણ બજેટમાં બેસે તો ${onDate(d, 'gu-IN')} ના રોજ જણાવીશ`,
      money: (id) => `ભાવ બરાબર છે, પણ આ મહિનાના ${budget(id).budgetOf}માં એટલા પૈસા નથી`,
      nothing: 'આ મહિનાના બજેટમાં બેસે છે',
      perhaps: 'ડિલિવરી ચાર્જ ઉમેર્યા પછી કદાચ બજેટમાં બેસી શકે',
    },
    seen: (checked) => `${checked} તપાસ્યું`,
    stop: 'રોકો',
    stopLabel: (x) => `${x} પર નજર રાખવાનું બંધ કરો`,
    stopped: (x) => `બંધ કર્યું: ${x}`,
    undo: 'પાછું લો',
    alone: 'તમને પૂછ્યા વિના',
    rules: [
      { title: 'ભાવ જોવા', note: 'હું ફક્ત વાંચું છું', may: 'હા' },
      { title: 'કાર્ટ ભરવું', note: 'હું દુકાન ખોલું છું, પસંદગી તમે કરો', may: 'ક્યારેય નહીં' },
      { title: 'ઓર્ડર કે પેમેન્ટ', note: 'આ હંમેશા તમે જ કરો છો', may: 'ક્યારેય નહીં' },
    ],
    sample: 'આ યાદી અને તેના ભાવ સેમ્પલ મહિના માટે બનાવેલા છે.',
  },
};
