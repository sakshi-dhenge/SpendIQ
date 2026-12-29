import { rupees } from '../../core/format.ts';
import type { whatIfCopy as Copy } from '../whatIf.ts';

const list = (names: string[]) => (names.length > 1 ? `${names.slice(0, -1).join(', ')} અને ${names.at(-1)}` : names[0] ?? '');

export const whatIfCopy: (typeof Copy)['en-IN'] = {
  title: 'મહિને રહેશે',
  list,
  lead: (a, how) => {
    if (typeof how === 'object') {
      return a.is === 'orders'
        ? `${how.fewer} ઓર્ડર ઓછા કરવાથી`
        : a.is === 'cabs'
          ? `${how.fewer} કેબ ઓછી લેવાથી`
          : a.is === 'names'
            ? `${list(a.names)} પર ${how.fewer} પેમેન્ટ ઓછા કરવાથી`
            : `${a.on} ${how.fewer} પેમેન્ટ ઓછા કરવાથી`;
    }
    if (a.is === 'orders') return how === 'half' ? 'અડધા ઓર્ડર કરવાથી' : 'ફૂડ ડિલિવરી બંધ કરવાથી';
    if (a.is === 'cabs') return how === 'half' ? 'અડધી વાર કેબ લેવાથી' : 'કેબ બંધ કરવાથી';
    if (a.is === 'names') return how === 'half' ? `${list(a.names)} પર અડધો ખર્ચ કરવાથી` : `${list(a.names)} બંધ કરવાથી`;
    return how === 'half' ? `${a.on} અડધો ખર્ચ કરવાથી` : `${a.on} કંઈ ખર્ચ ન કરવાથી`;
  },
  label: (a) => (a.is === 'orders' ? 'ઓર્ડર' : a.is === 'cabs' ? 'કેબ' : a.is === 'names' ? list(a.names) : a.name),
  keeps: (lead, n) => `${lead} દર મહિને ${n} રહેશે`,
  none: (name, date) => `કંઈ ન છોડો તો કંઈ નહીં બદલાય${name ? `: ${name} ${date} એ જ રહેશે` : ''}.`,
  more: (n) => `દર મહિને ${n} વધુ`,
  goal: (name, sooner, date) => `, અને ${name} ${sooner} વહેલા પૂરો થશે, ${date} ના રોજ.`,
  moreGoal: (name, sooner, date) => ` મૂકવાથી ${name} ${sooner} વહેલા પૂરો થશે, ${date} ના રોજ.`,
  same: (name, date) => `. ${name} ${date} એ જ રહેશે: આનાથી એક દિવસથી ઓછો ફેર પડે છે.`,
  short: (n) => `. સામાન્ય મહિને ખર્ચ તમારા પગાર કરતાં ${rupees(n)} વધુ થાય છે, એટલે પહેલાં એ ખોટ પૂરી થશે.`,
  year: (n) => `, વર્ષમાં ${rupees(n)}.`,
  moreYear: (n) => ` મૂકવાથી વર્ષમાં ${rupees(n)} થશે.`,
  span: (days) => (days >= 14 ? `${Math.round(days / 7)} અઠવાડિયાં` : `${days} દિવસ`),
  basis: (months, usual) => (!months
    ? 'આ મહિનાના અત્યાર સુધીના હિસાબ મુજબ.'
    : months === 1
      ? (usual ? `ગયા મહિને ${rupees(usual)} થયા હતા.` : 'ગયા મહિને જેટલા થયા હતા તેટલા.')
      : `છેલ્લા ${months} મહિનાની સરેરાશ${usual ? ` ${rupees(usual)} છે` : ''}.`),
  card: {
    aMonth: 'મહિને રહેશે',
    moreAMonth: 'મહિને વધુ',
    count: (month, out, all) => `${month}: ${all} માંથી ${out} છોડ્યા.`,
    hint: 'બદલવા કોઈપણ પર ટેપ કરો.',
    kept: 'રહેશે',
    today: 'આજે',
    was: (date) => `પહેલાં ${date}`,
    sooner: (span) => `${span} વહેલા`,
    sameDay: 'એ જ દિવસ',
    short: 'સામાન્ય મહિને ખૂટે છે',
    shortNote: 'જે રહેશે તે પહેલાં અહીં જશે.',
    year: 'વર્ષમાં',
    payment: (n, out) => `${rupees(n)}, ${out ? 'છોડ્યું' : 'ચૂકવ્યું'}`,
    do: (month) => `${month} માં આવું કરો`,
    sets: (w, n, usual) => `${w.budget} ${rupees(n)} થશે: સામાન્ય ${rupees(usual)} માંથી તમે રાખ્યા તે બાદ કરીને`,
    set: (w, n, date) => `${date} થી ${w.budget} ${rupees(n)}`,
  },
};
