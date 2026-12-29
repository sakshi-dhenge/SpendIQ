import { rupees } from '../../../core/format.ts';
import type { magazineCopy as Copy } from '../../recap/magazine.ts';

const list = (of: string[], and: string) => (of.length > 1 ? `${of.slice(0, -1).join(', ')} ${and} ${of.at(-1)}` : of.join(''));
const hourGu = (h: number) => `${h < 12 ? 'સવારે' : h < 16 ? 'બપોરે' : h < 20 ? 'સાંજે' : 'રાત્રે'} ${h % 12 || 12}`;

export const magazineCopy: (typeof Copy)['en-IN'] = {
  credit: 'પ્રતીકાત્મક તસવીર',
  payments: (n) => `${n} પેમેન્ટ`,
  versus: (b, m) => {
    const than = m.till ? `${m.till} ${m.before} સુધી` : m.before;
    const said = !b ? undefined : b.way === 'same' ? `લગભગ ${than} જેટલું જ` : `${than} કરતાં ${b.percent}% ${b.way === 'less' ? 'ઓછું' : 'વધુ'}`;
    if (m.till) return said ? `અત્યાર સુધી, ${said}.` : `${m.till} ${m.now} સુધી.`;
    return said ? `${said}.` : 'આ આખા મહિનાનો ખર્ચ હતો.';
  },
  danger: 'સૌથી વધુ ખર્ચ ક્યારે થયો',
  weekday: (day) => day,
  hours: (from, to) => (to === 24 ? (from ? `${hourGu(from)} પછી` : 'આખો દિવસ') : from ? `${hourGu(from)} થી ${hourGu(to)}` : `${hourGu(to)} પહેલાં`),
  part: (percent) => `ખાવા અને શોપિંગના ${percent}% પૈસા આ સમયે ગયા.`,
  partOf: (spent, of) => `${rupees(of)} માંથી ${rupees(spent)}.`,
  loyal: 'જ્યાં તમે વારંવાર ગયા',
  visits: (n, food) => (food ? `${n} ઓર્ડર` : `${n} વાર`),
  each: (spent, each) => `કુલ ${rupees(spent)}, દર વખતે આશરે ${rupees(each)}.`,
  leak: 'નાના પેમેન્ટ, બધા મળીને',
  drip: 'ટીપે-ટીપે',
  small: (n, under) => `${n} પેમેન્ટ, દરેક ${rupees(under)} થી ઓછા.`,
  places: (names) => `સૌથી વધુ વાર ${list(names, 'અને')}. મુસાફરી આમાં નથી.`,
  noTravel: 'મુસાફરી આમાં નથી.',
  veto: 'તમે જે છોડ્યું',
  unspent: 'ખર્ચ થયા નથી',
  saidNo: (n) => `તમે ${n} વાર ના પાડી.`,
  largest: (item, amount) => `સૌથી મોંઘી ખરીદી: ${item}, ${amount}.`,
  cancelled: (names) => `તમે ${list(names, 'અને')} બંધ કર્યું.`,
  goal: 'તમારો ગોલ',
  goa: 'ગોવા',
  there: (percent) => `${percent}% પૂરું`,
  saved: (saved, target) => `${rupees(target)} માંથી ${rupees(saved)}.`,
  from: (plan, skips) => `${[plan ? `${rupees(plan)} તમારા પ્લાનમાંથી` : '', skips ? `${rupees(skips)} ના પાડવાથી` : ''].filter(Boolean).join(', ')}.`,
  badge: (month) => `${month} નો તમારો બેજ`,
  who: (who, n, of) => ({
    slayer: { name: ['સબસ્ક્રિપ્શનને', 'અલવિદા'], mark: 'બંધ', why: `તમે બંધ કરેલા પ્લાન: ${n}.` },
    midnight: { name: ['મિડનાઇટ', 'ફૂડી'], mark: `/ ${of}`, why: `${of} માંથી ${n} ફૂડ ઓર્ડર રાત્રે 11 વાગ્યા પછી આવ્યા.` },
    after8: { name: ['આફ્ટર-8', 'ફૂડી'], mark: `/ ${of}`, why: `${of} માંથી ${n} ફૂડ ઓર્ડર રાત્રે 8 વાગ્યા પછી આવ્યા.` },
    minimalist: { name: ['સાદગીમાં', 'માહેર'], mark: 'બજેટ', why: 'દરેક બજેટ લિમિટમાં, અને ગયા મહિના કરતાં ઓછો ખર્ચ.' },
    sayer: { name: ['ના કહેવામાં', 'માહેર'], mark: 'વાર ના', why: `તમે ${n} વાર ના પાડી.` },
    tracker: { name: ['પાઈ-પાઈનો', 'હિસાબ'], mark: 'પેમેન્ટ', why: `${n} પેમેન્ટ, બધા એક જ જગ્યાએ.` },
  })[who],
};
