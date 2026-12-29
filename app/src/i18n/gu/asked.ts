import { rupees } from '../../core/format.ts';
import type { askedCopy as Copy } from '../asked.ts';

export const askedCopy: (typeof Copy)['en-IN'] = {
  goal: {
    target: (name) => `${name} નો ગોલ છે`,
    saved: (name) => `${name} માટે અત્યાર સુધી જમા થયા છે`,
    when: (name) => `ત્યાં સુધીમાં ${name} માટે પૂરા પૈસા જમા થઈ જશે`,
    pace: (name, date) => `દર મહિને મૂકો તો ${date} સુધીમાં ${name} પૂરો`,
    toGo: (n) => `હજુ ${rupees(n)} જમા કરવાના છે.`,
    has: (n) => `અત્યાર સુધી ${rupees(n)} જમા થયા છે.`,
    by: (n, date) => `દર મહિને ${rupees(n)} મૂકો તો ${date} સુધીમાં પૂરો થશે.`,
    days: (days, n) => `એટલે અત્યારથી ${days} દિવસ, દર મહિને ${rupees(n)} લેખે.`,
  },
  keep: {
    from: (n, w) => `${rupees(n)} ${w.budgetOf}માંથી આવી શકે.`,
    fromText: (left, till, stays, w) => (stays ? `ત્યાં ${till} ${rupees(left)} બાકી છે, એટલે ${w.for} ${rupees(stays)} રહેશે.` : `ત્યાં ${till} આટલા જ બાકી છે.`),
    few: (n) => `${rupees(n)} એકથી વધુ બજેટમાંથી આવી શકે.`,
    line: (name, n, left) => `${name}: બાકી ${rupees(left)} માંથી ${rupees(n)}`,
    most: (n) => `આ મહિને તમારા બજેટમાંથી વધુમાં વધુ ${rupees(n)} નીકળી શકે.`,
    mostText: (short) => `તમે જેટલા રાખવા માંગો છો તેના કરતાં ${rupees(short)} ઓછા.`,
    not: (w) => `ફક્ત ${w.budgetOf}માંથી નહીં થાય.`,
    notText: (left, short, w) => `${w.for} ${rupees(left)} બાકી છે, જે તમે રાખવા માંગો છો તેના કરતાં ${rupees(short)} ઓછા છે.`,
    rest: (w, left) => `બાકીના ${w.budgetOf}માંથી આવી શકે, ત્યાં ${rupees(left)} બાકી છે.`,
  },
  due: {
    after: (card) => `તમારા ${card} નું બિલ ભરવાની છેલ્લી તારીખ છે`,
    text: (n, least) => `${rupees(n)} ભરવાના છે.${least ? ` મિનિમમ ${rupees(least)} છે.` : ''}`,
  },
  minimum: {
    after: (card) => `તમારા ${card} ના બિલમાંથી હજુ બાકી રહેશે`,
    text: (least, on) => `મિનિમમ ${rupees(least)} છે, ${on} સુધીમાં. ફક્ત એટલું જ ભરવાથી બાકીની રકમ પર વ્યાજ લાગશે. કેટલું લાગશે તે બેંકના મેસેજમાં લખ્યું નથી.`,
  },
  paidWith: {
    card: (card) => `તમે તમારા ${card} થી ચૂકવ્યા હતા.`,
    bank: (bank) => `તે તમારા ${bank} ખાતામાંથી કપાયા હતા.`,
    unknown: 'બેંકના મેસેજમાં કયું ખાતું કે કાર્ડ હતું તે લખ્યું ન હતું.',
    row: (name, n, on) => `${name}, ${rupees(n)}, ${on} ના રોજ.`,
    line: (from, n) => `${from}: ${rupees(n)}`,
  },
  topOne: (name, n, on) => `સૌથી મોટું **${rupees(n)}** નું હતું: ${name}, ${on} ના રોજ.`,
  thisOne: (name, n, on) => `${on} ના રોજ ${name} પર **${rupees(n)}**.`,
  skipped: {
    line: (what, n) => `${what} છોડ્યું, ${rupees(n)}`,
    note: (all, left) => `ખર્ચમાં કંઈ ગણાયું નથી. ${left ? `${left} ` : ''}આ મહિને છોડવાથી ${all} ખર્ચ થયા નથી.`,
  },
  back: 'બીજા લોકો પાસેથી લેવાના છે',
  inYear: 'વર્ષમાં તમારી પાસે રહેશે',
  sum: 'આ થાય છે',
  under: (what, w) => `${what} ${w.budgetOf}માં છે. બદલવા માટે કહો “આને શોપિંગમાં મૂકો”.`,
  noBudget: (what) => `${what} તમારા કોઈપણ બજેટમાં નથી, એટલે કોઈ બજેટમાંથી કંઈ કપાયું નથી. તે મહિનાના કુલ ખર્ચમાં ગણાય છે. બદલવા માટે કહો “આને શોપિંગમાં મૂકો”.`,
};
