import { rupees } from '../../core/format.ts';
import type { Kind } from '../../core/merchants.ts';
import type { whereCopy as Copy } from '../where.ts';

const ORDERS: Kind[] = ['food_app', 'quick', 'online'];
const pays = (kind: Kind, n: number) => `${n} ${ORDERS.includes(kind) ? 'ઓર્ડર' : kind === 'cab' ? 'રાઈડ' : 'પેમેન્ટ'}`;

export const whereCopy: (typeof Copy)['en-IN'] = {
  title: 'પૈસા ક્યાં ગયા',
  all: 'બધી જગ્યાઓ જુઓ',
  rest: 'બાકીનું બધું',
  none: 'આ મહિને હજુ કંઈ ખર્ચ થયો નથી',
  spentIn: (month) => `${month} માં ખર્ચ`,
  times: pays,
  most: (name, total, times) => `દુકાનો અને એપમાં સૌથી વધુ ${name} પર ગયા: ${times} માં ${rupees(total)}.`,
  line: (name, total, times) => `${name} ${rupees(total)}, ${times}`,
  loose: { health: 'આરોગ્ય', fun: 'મૂવી અને મજા', bills: 'બિલ', people: 'લોકો', cash: 'રોકડ', local: 'અન્ય દુકાનો', unsorted: 'હજુ નક્કી નથી' },
  tag: {
    food_app: 'એપ', eating_out: 'બહાર જમવાનું', quick: 'ઘરે ડિલિવરી', grocery: 'દુકાન', online: 'ઓનલાઇન', store: 'દુકાન', cab: 'રાઈડ', travel: 'મુસાફરી', fuel: 'પેટ્રોલ', health: '', fun: '', subscription: 'સબસ્ક્રિપ્શન',
    bills: 'બિલ', loan: 'હપ્તો', insurance: 'પ્રીમિયમ', invest: 'રોકાણ', person: '', cash: '', local: '',
  },
  outside: (n) => `આમાંથી ${rupees(n)} તમારા બજેટની બહાર છે.`,
  move: {
    to: (name) => `${name} ને અહીં મૂકો`,
    none: 'કોઈ બજેટ નહીં',
    done: (name, to) => (to ? `${name} હવે ${to} માં છે, અને આગળ પણ ત્યાં જ રહેશે.` : `${name} હવે કોઈ બજેટમાં ગણાશે નહીં.`),
    hint: 'તે શું છે તે કહેવા કોઈપણ પર ટેપ કરો, હું યાદ રાખીશ.',
    ai: 'AI એ ગોઠવ્યું',
  },
  sheet: {
    other: 'અન્ય ખર્ચ',
    none: 'બજેટ નહીં',
    invest: 'રોકાણ',
    loan: 'લોન',
    insurance: 'વીમો',
    once: (to) => `આ પેમેન્ટ હવે ${to} માં છે.`,
    earlier: (n) => `અને પહેલાનાં ${n}`,
    split: 'અન્ય સાથે વહેંચ્યું',
    less: 'એક વ્યક્તિ ઓછી',
    more: 'એક વ્યક્તિ વધુ',
  },
  apartTitle: 'ખર્ચથી અલગ',
  apartNote: 'આ પેમેન્ટ ખર્ચમાં ગણાતા નથી.',
  apart: { goal: 'તમારા ગોલ માટે ચૂકવ્યા', invest: 'રોકાણ', loan: 'EMI અને લોન', insurance: 'વીમો', subscription: 'નિયમિત પેમેન્ટ' },
  paidFor: {
    invest: (when) => `${when} રોકાણ કર્યું`,
    loan: (when) => `${when} EMI અને લોનમાં ચૂકવ્યા`,
    insurance: (when) => `${when} વીમા માટે ચૂકવ્યા`,
  },
  included: 'ખર્ચમાં સામેલ',
  manage: 'આવનારા પેમેન્ટ જુઓ',
  back: (n) => `${rupees(n)} પાછા આવ્યા`,
  at: (place, when) => `${when} ${place} પર ખર્ચ`,
};
