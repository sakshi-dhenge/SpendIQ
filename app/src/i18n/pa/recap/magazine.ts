import { rupees } from '../../../core/format.ts';
import type { magazineCopy as Copy } from '../../recap/magazine.ts';

const list = (of: string[], and: string) => (of.length > 1 ? `${of.slice(0, -1).join(', ')} ${and} ${of.at(-1)}` : of.join(''));
const hourPa = (h: number) => `${h < 12 ? 'ਸਵੇਰੇ' : h < 16 ? 'ਦੁਪਹਿਰ' : h < 20 ? 'ਸ਼ਾਮ' : 'ਰਾਤ'} ${h % 12 || 12}`;

export const magazineCopy: (typeof Copy)['en-IN'] = {
  credit: 'ਸੰਕੇਤਕ ਤਸਵੀਰ',
  payments: (n) => `${n} ਪੇਮੈਂਟ`,
  versus: (b, m) => {
    const than = m.till ? `${m.till} ${m.before} ਤੱਕ` : m.before;
    const said = !b ? undefined : b.way === 'same' ? `ਲਗਭਗ ${than} ਜਿੰਨਾ ਹੀ` : `${than} ਨਾਲੋਂ ${b.percent}% ${b.way === 'less' ? 'ਘੱਟ' : 'ਵੱਧ'}`;
    if (m.till) return said ? `ਹੁਣ ਤੱਕ, ${said}।` : `${m.till} ${m.now} ਤੱਕ।`;
    return said ? `${said}।` : 'ਇਹ ਪੂਰੇ ਮਹੀਨੇ ਦਾ ਖ਼ਰਚ ਸੀ।';
  },
  danger: 'ਸਭ ਤੋਂ ਵੱਧ ਖ਼ਰਚ ਕਦੋਂ ਹੋਇਆ',
  weekday: (day) => day,
  hours: (from, to) => (to === 24 ? (from ? `${hourPa(from)} ਤੋਂ ਬਾਅਦ` : 'ਸਾਰਾ ਦਿਨ') : from ? `${hourPa(from)} ਤੋਂ ${hourPa(to)}` : `${hourPa(to)} ਤੋਂ ਪਹਿਲਾਂ`),
  part: (percent) => `ਖਾਣੇ ਅਤੇ ਸ਼ਾਪਿੰਗ ਦਾ ${percent}% ਪੈਸਾ ਇਸੇ ਸਮੇਂ ਗਿਆ।`,
  partOf: (spent, of) => `${rupees(of)} ਵਿੱਚੋਂ ${rupees(spent)}।`,
  loyal: 'ਵਾਰ-ਵਾਰ ਇੱਥੇ',
  visits: (n, food) => (food ? `${n} ਆਰਡਰ` : `${n} ਵਾਰ`),
  each: (spent, each) => `ਕੁੱਲ ${rupees(spent)}, ਹਰ ਵਾਰ ਲਗਭਗ ${rupees(each)}।`,
  leak: 'ਛੋਟੇ ਪੇਮੈਂਟ, ਮਿਲਾ ਕੇ',
  drip: 'ਬੂੰਦ-ਬੂੰਦ',
  small: (n, under) => `${n} ਪੇਮੈਂਟ, ਹਰ ਇੱਕ ${rupees(under)} ਤੋਂ ਘੱਟ।`,
  places: (names) => `ਸਭ ਤੋਂ ਵੱਧ ਵਾਰ ${list(names, 'ਅਤੇ')}। ਸਫ਼ਰ ਇਸ ਵਿੱਚ ਨਹੀਂ ਹੈ।`,
  noTravel: 'ਸਫ਼ਰ ਇਸ ਵਿੱਚ ਨਹੀਂ ਹੈ।',
  veto: 'ਜੋ ਤੁਸੀਂ ਛੱਡਿਆ',
  unspent: 'ਖ਼ਰਚ ਨਹੀਂ ਹੋਏ',
  saidNo: (n) => `ਤੁਸੀਂ ${n} ਵਾਰ ਨਾਂਹ ਕੀਤੀ।`,
  largest: (item, amount) => `ਸਭ ਤੋਂ ਮਹਿੰਗੀ ਖ਼ਰੀਦ: ${item}, ${amount}।`,
  cancelled: (names) => `ਤੁਸੀਂ ${list(names, 'ਅਤੇ')} ਬੰਦ ਕੀਤਾ।`,
  goal: 'ਤੁਹਾਡਾ ਟੀਚਾ',
  goa: 'ਗੋਆ',
  there: (percent) => `${percent}% ਪੂਰਾ`,
  saved: (saved, target) => `${rupees(target)} ਵਿੱਚੋਂ ${rupees(saved)}।`,
  from: (plan, skips) => `${[plan ? `${rupees(plan)} ਤੁਹਾਡੇ ਪਲਾਨ ਤੋਂ` : '', skips ? `${rupees(skips)} ਨਾਂਹ ਕਰਨ ਨਾਲ` : ''].filter(Boolean).join(', ')}।`,
  badge: (month) => `${month} ਦਾ ਤੁਹਾਡਾ ਬੈਜ`,
  who: (who, n, of) => ({
    slayer: { name: ['ਸਬਸਕ੍ਰਿਪਸ਼ਨ ਨੂੰ', 'ਅਲਵਿਦਾ'], mark: 'ਬੰਦ', why: `ਤੁਹਾਡੇ ਵੱਲੋਂ ਬੰਦ ਕੀਤੇ ਪਲਾਨ: ${n}।` },
    midnight: { name: ['ਮਿਡਨਾਈਟ', 'ਫ਼ੂਡੀ'], mark: `/ ${of}`, why: `${of} ਵਿੱਚੋਂ ${n} ਫ਼ੂਡ ਆਰਡਰ ਰਾਤ 11 ਵਜੇ ਤੋਂ ਬਾਅਦ ਆਏ।` },
    after8: { name: ['ਆਫ਼ਟਰ-8', 'ਫ਼ੂਡੀ'], mark: `/ ${of}`, why: `${of} ਵਿੱਚੋਂ ${n} ਫ਼ੂਡ ਆਰਡਰ ਰਾਤ 8 ਵਜੇ ਤੋਂ ਬਾਅਦ ਆਏ।` },
    minimalist: { name: ['ਸਾਦਗੀ ਵਿੱਚ', 'ਮਾਹਿਰ'], mark: 'ਬਜਟ', why: 'ਹਰ ਬਜਟ ਆਪਣੀ ਲਿਮਿਟ ਵਿੱਚ, ਅਤੇ ਪਿਛਲੇ ਮਹੀਨੇ ਨਾਲੋਂ ਘੱਟ ਖ਼ਰਚ।' },
    sayer: { name: ['ਨਾਂਹ ਕਹਿਣ ਵਿੱਚ', 'ਮਾਹਿਰ'], mark: 'ਵਾਰ ਨਾਂਹ', why: `ਤੁਸੀਂ ${n} ਵਾਰ ਨਾਂਹ ਕੀਤੀ।` },
    tracker: { name: ['ਪਾਈ-ਪਾਈ ਦਾ', 'ਹਿਸਾਬ'], mark: 'ਪੇਮੈਂਟ', why: `${n} ਪੇਮੈਂਟ, ਸਭ ਇੱਕੋ ਜਗ੍ਹਾ।` },
  })[who],
};
