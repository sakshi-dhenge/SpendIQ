import { rupees } from '../../core/format.ts';
import type { homeCopy as Copy } from '../home.ts';

const listed = (names: string[], and: string) => (names.length > 1 ? `${names.slice(0, -1).join(', ')} ${and} ${names.at(-1)}` : names[0]);

export const homeCopy: (typeof Copy)['en-IN'] = {
  parts: { morning: 'સવાર', day: 'બપોર', evening: 'સાંજ', night: 'રાત' },
  low: (w) => `${listed(w.map((x) => x.inline), 'અને')} — થોડા જ પૈસા બાકી`,
  todo: 'કરવાનું છે',
  know: 'જાણવા જેવું',
  calm: { title: 'આજે કંઈ કરવાનું નથી', note: 'કંઈ હશે ત્યારે જણાવીશ.' },
  more: (n) => `વધુ ${n} બતાવો`,
  less: 'ઓછું બતાવો',
  known: {
    renews: (name) => `${name} રિન્યુ થશે`,
    every: { week: 'દર અઠવાડિયે', month: 'દર મહિને', quarter: 'દર ત્રણ મહિને', year: 'વર્ષમાં એકવાર' },
    goal: (saved, early) => `${early > 0 ? `${early} દિવસ વહેલા` : 'બરાબર ચાલે છે'}, ${rupees(saved)} જમા`,
    goalWaits: 'આ મહિને પૈસા બચે ત્યારે મૂકી શકાશે',
    skipped: (n, days) => `${n} ${n === 1 ? 'વસ્તુ' : 'વસ્તુઓ'} છોડવાથી ${days} દિવસ વહેલા`,
  },
  pill: {
    debit: 'બંધ કરવા જાઓ',
    how: 'કેવી રીતે રોકવું',
    learn: 'ઉમેરો',
    reached: 'પસંદ કરો',
    move: (n) => `${rupees(n)} મૂકો`,
    put: (n) => `${rupees(n)} ઉમેરો`,
    yes: 'એક જ છે',
  },
  guess: { title: 'બજેટ અંદાજે રાખ્યાં હતાં', note: 'સામાન્ય રીતે જેટલો ખર્ચ થાય એટલું રાખો', action: 'રાખો' },
  starting: (more) => `મેં અંદાજ પ્રમાણે પૈસા અલગ અલગ બજેટમાં વહેંચ્યા છે. ${more ? `બીજા ${rupees(more)} હજુ કોઈ બજેટમાં નથી. ` : ''}બદલવા માટે બજેટ પર ટેપ કરો.`,
  leftFor: (what) => `${what} બાકી`,
  budgets: 'આ મહિને દરેક બજેટમાં કેટલું બાકી છે',
  budgetLeft: (n) => `આ મહિને ${rupees(n)} બાકી`,
  budgetOver: (n) => `આ મહિને ${rupees(n)} વધુ`,
  goalPlan: (saved, target) => `${rupees(target)} માંથી ${rupees(saved)}, ફક્ત હિસાબમાં`,
  goalDone: 'પૂરા પૈસા જમા થઈ ગયા',
  hintSay: '31 તારીખે મિત્રો સાથે ડિનર, 1200',
  thenShops: 'હવે ભાવ સરખાવો',
  start: { title: 'દર મહિને કેટલા પૈસા આવે છે?', text: 'પછી મહિના દરમિયાન કેટલું બાકી છે તે બતાવી શકીશ.', action: 'પગાર ઉમેરો' },
  first: { title: 'આજે કેટલો ખર્ચ થયો?', text: 'એકસાથે કહી દો, જેમ કે “ચા 20, રિક્ષા 80 અને લંચ 150”.', action: 'જણાવો', pay: 'ઉમેરો' },
};
