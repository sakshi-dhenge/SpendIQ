import { dayName, longDate, rupees, weekdayName } from '../../../core/format.ts';
import type { paperCopy as Copy } from '../../recap/paper.ts';

const GU = 'gu-IN';
const NOON = 12;
const whole = (words: string) => (words.length < 24 ? words.replaceAll(' ', '\u00a0') : words);
const GU_COUNTS = ['શૂન્ય', 'એક', 'બે', 'ત્રણ', 'ચાર', 'પાંચ', 'છ', 'સાત', 'આઠ', 'નવ', 'દસ', 'અગિયાર', 'બાર'];
const guN = (n: number) => GU_COUNTS[n] ?? String(n);
const guHour = (h: number) => (h < NOON ? `સવારે ${h}` : h < 16 ? `બપોરે ${h === NOON ? h : h - NOON}` : h < 20 ? `સાંજે ${h - NOON}` : `રાત્રે ${h - NOON}`);
const guSpan = (from: number, to: number) => (from <= 0 ? (to >= 24 ? 'આખો દિવસ' : `${guHour(to)} પહેલાં`) : to >= 24 ? `${guHour(from)} પછી` : `${guHour(from)} થી ${guHour(to)}`);

export const paperCopy: (typeof Copy)['en-IN'] = {
  paper: (m) => m,
  sections: { danger: 'સૌથી વધુ ખર્ચ ક્યારે થયો', loyal: 'જ્યાં તમે વારંવાર ગયા', leak: 'નાના પેમેન્ટ, બધા મળીને', veto: 'તમે જે છોડ્યું', goal: 'તમારો ગોલ', badge: 'મહિનાનો બેજ' },
  edition: (soFar) => (soFar ? 'અત્યાર સુધી' : 'આખો મહિનો'),
  from: (d) => `1 થી ${longDate(d, GU)} ${d.getFullYear()}`,
  on: (d) => `${dayName(d, GU)}, ${longDate(d, GU)} ${d.getFullYear()}`,

  less: (n, x) => `${x.month} માં ${n}% ઓછો ખર્ચ`,
  more: (n, x) => `${x.month} માં ${n}% વધુ ખર્ચ`,
  same: (x) => `${x.month} અને ${x.before} સરખા`,
  alone: (x) => `${x.month} નો કુલ ખર્ચ`,
  payments: (p, x) => `${x.soFar ? 'અત્યાર સુધીનો ખર્ચ' : 'આખા મહિનાનો ખર્ચ'}, ${p.count} પેમેન્ટમાં.`,
  then: (n, x) => `${x.before} માં ${x.soFar ? 'આ દિવસ સુધી ' : ''}${rupees(n)} હતો.`,
  regular: 'નિયમિત પેમેન્ટ આમાં નથી.',

  warning: 'હવામાનની ચેતવણી',
  hours: (p) => `${weekdayName(p.weekday, GU)}, ${guSpan(p.from, p.to)}`,
  share: (p) => `ખાવા અને શોપિંગનો હિસ્સો: ${rupees(p.of)} માંથી ${rupees(p.spent)}.`,

  regularAt: (shop) => `${shop} ના નિયમિત ગ્રાહક`,
  visits: (p) => `${guN(p.visits)} ${p.food ? 'ઓર્ડર' : 'વાર'}`,
  each: (n) => `દર વખતે આશરે ${rupees(n)}`,

  drops: (n) => `ટીપે-ટીપે ${rupees(n)}`,
  small: (p) => `${guN(p.count)} પેમેન્ટ, દરેક ${rupees(p.under)} થી ઓછા. મુસાફરી આમાં નથી.`,
  often: (names) => `સૌથી વધુ વાર: ${names.map(whole).join(', ')}.`,

  noes: (n) => `${guN(n)} વાર ના કહીને ખર્ચ થયા નથી`,
  largest: (item, n) => `છોડેલી સૌથી મોંઘી ખરીદી: ${item}, ${n}.`,
  stopped: (name, n) => `તમે જણાવ્યું કે ${name} બંધ કર્યું, ${rupees(n)}.`,

  packed: (goal, n, _isTrip) => `${goal}, ${n}% તૈયાર`,
  of: (p) => `${rupees(p.target)} માંથી ${rupees(p.saved)}`,
  sources: (p) => (p.fromPlan && p.fromSkips ? `${rupees(p.fromPlan)} પ્લાનમાંથી, ${whole(`${rupees(p.fromSkips)} ના કહેવાથી.`)}` : p.fromSkips ? 'બધા પૈસા ના કહેવાથી.' : 'બધા પૈસા પ્લાનમાંથી.'),
  began: (n, x) => `${x.month} ની શરૂઆતમાં ${n}%`,

  winner: (x) => `${x.month} નું ઇનામ`,
  who: { slayer: 'સબસ્ક્રિપ્શનને અલવિદા', midnight: 'મિડનાઇટ ફૂડી', after8: 'આફ્ટર-8 ફૂડી', minimalist: 'ઓછામાં ખુશ', sayer: 'ના કહેવામાં માહેર', tracker: 'પાક્કો હિસાબ' },
  why: {
    slayer: ({ count }) => `તમે જણાવ્યું કે ${guN(count)} પ્લાન બંધ ${count === 1 ? 'કર્યો' : 'કર્યા'}.`,
    midnight: ({ count, of }) => `${guN(of!)} માંથી ${guN(count)} ફૂડ ઓર્ડર રાત્રે 11 પછી આવ્યા.`,
    after8: ({ count, of }) => `${guN(of!)} માંથી ${guN(count)} ફૂડ ઓર્ડર રાત્રે 8 પછી આવ્યા.`,
    minimalist: ({ count }, x) => `${count === 1 ? 'બજેટની અંદર' : `બધા ${guN(count)} બજેટ લિમિટમાં`}, અને ${x.before} કરતાં ઓછો ખર્ચ.`,
    sayer: ({ count }) => `તમે ${guN(count)} વાર ના કહી.`,
    tracker: ({ count }) => `${count} પેમેન્ટ, બધા એક જ જગ્યાએ.`,
  },
  outOf: (n) => `${n} માંથી`,
  end: '.',
};
