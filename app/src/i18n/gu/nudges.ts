import { rupees } from '../../core/format.ts';
import type { nudgeWords as Copy } from '../nudges.ts';
import { shoppingCopy } from '../shopping.ts';

export const nudgeWords: (typeof Copy)['en-IN'] = {
  plan: (amount, what) => ({
    title: `તમે આજે ${what} ${rupees(amount)} અલગ રાખ્યા હતા`,
    body: 'તે પહેલેથી તમારા બજેટમાં ગણાયેલા છે.',
  }),
  watch: (items, prices, sample) => ({
    title: `તમે ${shoppingCopy['gu-IN'].list(items)} આજ માટે રાખ્યું હતું`,
    body: prices.length
      ? `${sample ? 'સેમ્પલ ભાવ. ' : ''}મેં છેલ્લે જોયેલો ભાવ: ${shoppingCopy['gu-IN'].list(prices)}.`
      : 'અત્યારે જોઈએ?',
  }),
  wish: (item, amount) => ({
    title: `${item} હજુ પણ જોઈએ છે?`,
    body: `તમે 24 કલાક રાહ જોઈ. જો છોડી દો તો ${rupees(amount)} તમારી પાસે રહેશે.`,
  }),
  reached: (cat, amount) => ({
    title: `${cat.name} — કુલ ખર્ચ ${rupees(amount)}`,
    body: 'તમે મને જણાવવા કહ્યું હતું. પૈસા ક્યાં ગયા તે જોવું છે?',
  }),
  month: (month, goal) => ({
    title: `${month} પૂરો થયો`,
    body: `જો કંઈ બાકી રહ્યું હોય, તો એક ટેપથી ${goal} માટે વર્ચ્યુઅલ વૉલેટમાં મૂકી શકાય.`,
  }),
  debit: (merchant, amount) => ({
    title: `કાલે ${merchant} ના ${rupees(amount)} કપાશે`,
    body: 'હજુ પણ વાપરો છો? તમારી UPI કે કાર્ડ એપમાં તેને રોકવાનો હજુ સમય છે.',
  }),
  over: (cat, by, from) => ({
    title: `${cat.budget} પાર થયું, ${rupees(by)} વધુ ખર્ચ`,
    body: `તમે છેલ્લે જોયું ત્યારે ${from.budgetOf}માં પૈસા બાકી હતા. હા કહો તો હું ખસેડી દઉં.`,
  }),
  tight: (cat, left) => ({
    title: `મહિનો પૂરો થાય ત્યાં સુધી ${cat.budget} ટાઈટ છે`,
    body: `છેલ્લે જોયું ત્યારે ${rupees(left)} બાકી હતા. આગળ કંઈ લેતા પહેલાં પૂછી લેજો.`,
  }),
  used: (cat) => ({
    title: `આ મહિના માટે ${cat.budget} પૂરું થઈ ગયું`,
    body: 'આગળ કંઈ લેતા પહેલાં પૂછી લેજો, ક્યાંથી પૈસા લઈ શકાય તે જોઈશું.',
  }),
  channel: 'ખર્ચનાં એલર્ટ',
  settings: {
    title: 'ખર્ચનાં એલર્ટ',
    on: 'તમે જે યાદ કરાવવા કહ્યું હોય તે અને ક્યારેક બીજું કંઈક',
    off: 'બંધ છે. હું શાંત રહીશ.',
    blocked: 'તમારા ફોને આ રોક્યું છે. મંજૂરી આપવા ટેપ કરો.',
    show: 'એલર્ટ બતાવો',
    showNote: 'આશરે 5 સેકન્ડમાં આવશે',
    coming: 'આવી રહ્યું છે',
    nothing: 'આજે કહેવા જેવું કંઈ નથી, એટલે હું શાંત રહીશ',
    close: 'બંધ કરો',
  },
};
