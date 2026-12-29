import { dayName, longDate, rupees, weekdayName } from '../../../core/format.ts';
import type { paperCopy as Copy } from '../../recap/paper.ts';

const PA = 'pa-IN';
const NOON = 12;
const whole = (words: string) => (words.length < 24 ? words.replaceAll(' ', '\u00a0') : words);
const PA_COUNTS = ['ਸਿਫ਼ਰ', 'ਇੱਕ', 'ਦੋ', 'ਤਿੰਨ', 'ਚਾਰ', 'ਪੰਜ', 'ਛੇ', 'ਸੱਤ', 'ਅੱਠ', 'ਨੌਂ', 'ਦਸ', 'ਗਿਆਰਾਂ', 'ਬਾਰਾਂ'];
const paN = (n: number) => PA_COUNTS[n] ?? String(n);
const paHour = (h: number) => (h < NOON ? `ਸਵੇਰੇ ${h}` : h < 16 ? `ਦੁਪਹਿਰ ${h === NOON ? h : h - NOON}` : h < 20 ? `ਸ਼ਾਮ ${h - NOON}` : `ਰਾਤ ${h - NOON}`);
const paSpan = (from: number, to: number) => (from <= 0 ? (to >= 24 ? 'ਸਾਰਾ ਦਿਨ' : `${paHour(to)} ਤੋਂ ਪਹਿਲਾਂ`) : to >= 24 ? `${paHour(from)} ਤੋਂ ਬਾਅਦ` : `${paHour(from)} ਤੋਂ ${paHour(to)}`);

export const paperCopy: (typeof Copy)['en-IN'] = {
  paper: (m) => m,
  sections: { danger: 'ਸਭ ਤੋਂ ਵੱਧ ਖ਼ਰਚ ਕਦੋਂ ਹੋਇਆ', loyal: 'ਵਾਰ-ਵਾਰ ਇੱਥੇ', leak: 'ਛੋਟੇ ਪੇਮੈਂਟ, ਮਿਲਾ ਕੇ', veto: 'ਜੋ ਤੁਸੀਂ ਛੱਡਿਆ', goal: 'ਤੁਹਾਡਾ ਟੀਚਾ', badge: 'ਮਹੀਨੇ ਦਾ ਬੈਜ' },
  edition: (soFar) => (soFar ? 'ਹੁਣ ਤੱਕ' : 'ਪੂਰਾ ਮਹੀਨਾ'),
  from: (d) => `1 ਤੋਂ ${longDate(d, PA)} ${d.getFullYear()}`,
  on: (d) => `${dayName(d, PA)}, ${longDate(d, PA)} ${d.getFullYear()}`,

  less: (n, x) => `${x.month} ਵਿੱਚ ${n}% ਘੱਟ ਖ਼ਰਚ`,
  more: (n, x) => `${x.month} ਵਿੱਚ ${n}% ਵੱਧ ਖ਼ਰਚ`,
  same: (x) => `${x.month} ਅਤੇ ${x.before} ਬਰਾਬਰ`,
  alone: (x) => `${x.month} ਦਾ ਕੁੱਲ ਖ਼ਰਚ`,
  payments: (p, x) => `${x.soFar ? 'ਹੁਣ ਤੱਕ ਦਾ ਖ਼ਰਚ' : 'ਪੂਰੇ ਮਹੀਨੇ ਦਾ ਖ਼ਰਚ'}, ${p.count} ਪੇਮੈਂਟਾਂ ਵਿੱਚ।`,
  then: (n, x) => `${x.before} ਵਿੱਚ ${x.soFar ? 'ਇਸ ਦਿਨ ਤੱਕ ' : ''}${rupees(n)} ਸੀ।`,
  regular: 'ਨਿਯਮਿਤ ਪੇਮੈਂਟ ਇਸ ਵਿੱਚ ਨਹੀਂ ਹਨ।',

  warning: 'ਮੌਸਮ ਦੀ ਚੇਤਾਵਨੀ',
  hours: (p) => `${weekdayName(p.weekday, PA)}, ${paSpan(p.from, p.to)}`,
  share: (p) => `ਖਾਣੇ ਅਤੇ ਸ਼ਾਪਿੰਗ ਦਾ ਹਿੱਸਾ: ${rupees(p.of)} ਵਿੱਚੋਂ ${rupees(p.spent)}।`,

  regularAt: (shop) => `${shop} ਦੇ ਪੱਕੇ ਗਾਹਕ`,
  visits: (p) => `${paN(p.visits)} ${p.food ? 'ਆਰਡਰ' : 'ਵਾਰ'}`,
  each: (n) => `ਹਰ ਵਾਰ ਲਗਭਗ ${rupees(n)}`,

  drops: (n) => `ਬੂੰਦ-ਬੂੰਦ ਕਰਕੇ ${rupees(n)}`,
  small: (p) => `${paN(p.count)} ਪੇਮੈਂਟ, ਹਰ ਇੱਕ ${rupees(p.under)} ਤੋਂ ਘੱਟ। ਸਫ਼ਰ ਇਸ ਵਿੱਚ ਨਹੀਂ ਹੈ।`,
  often: (names) => `ਸਭ ਤੋਂ ਵੱਧ ਵਾਰ: ${names.map(whole).join(', ')}।`,

  noes: (n) => `${paN(n)} ਵਾਰ ਨਾਂਹ ਕਹਿ ਕੇ ਖ਼ਰਚ ਨਹੀਂ ਹੋਏ`,
  largest: (item, n) => `ਸਭ ਤੋਂ ਮਹਿੰਗੀ ਚੀਜ਼ ਜੋ ਛੱਡੀ: ${item}, ${n}।`,
  stopped: (name, n) => `ਤੁਸੀਂ ਦੱਸਿਆ ਕਿ ${name} ਬੰਦ ਕੀਤਾ, ${rupees(n)}।`,

  packed: (goal, n, _isTrip) => `${goal}, ${n}% ਤਿਆਰ`,
  of: (p) => `${rupees(p.target)} ਵਿੱਚੋਂ ${rupees(p.saved)}`,
  sources: (p) => (p.fromPlan && p.fromSkips ? `${rupees(p.fromPlan)} ਪਲਾਨ ਤੋਂ, ${whole(`${rupees(p.fromSkips)} ਨਾਂਹ ਕਹਿਣ ਨਾਲ।`)}` : p.fromSkips ? 'ਸਾਰੇ ਪੈਸੇ ਨਾਂਹ ਕਹਿਣ ਨਾਲ।' : 'ਸਾਰੇ ਪੈਸੇ ਪਲਾਨ ਤੋਂ।'),
  began: (n, x) => `${x.month} ਦੀ ਸ਼ੁਰੂਆਤ ਵਿੱਚ ${n}%`,

  winner: (x) => `${x.month} ਦਾ ਇਨਾਮ`,
  who: { slayer: 'ਸਬਸਕ੍ਰਿਪਸ਼ਨ ਨੂੰ ਅਲਵਿਦਾ', midnight: 'ਮਿਡਨਾਈਟ ਫ਼ੂਡੀ', after8: 'ਆਫ਼ਟਰ-8 ਫ਼ੂਡੀ', minimalist: 'ਥੋੜ੍ਹੇ ਵਿੱਚ ਖ਼ੁਸ਼', sayer: 'ਨਾਂਹ ਕਹਿਣ ਵਿੱਚ ਮਾਹਿਰ', tracker: 'ਪੱਕਾ ਹਿਸਾਬ' },
  why: {
    slayer: ({ count }) => `ਤੁਸੀਂ ਦੱਸਿਆ ਕਿ ${paN(count)} ਪਲਾਨ ਬੰਦ ${count === 1 ? 'ਕੀਤਾ' : 'ਕੀਤੇ'}।`,
    midnight: ({ count, of }) => `${paN(of!)} ਵਿੱਚੋਂ ${paN(count)} ਫ਼ੂਡ ਆਰਡਰ ਰਾਤ 11 ਤੋਂ ਬਾਅਦ ਆਏ।`,
    after8: ({ count, of }) => `${paN(of!)} ਵਿੱਚੋਂ ${paN(count)} ਫ਼ੂਡ ਆਰਡਰ ਰਾਤ 8 ਤੋਂ ਬਾਅਦ ਆਏ।`,
    minimalist: ({ count }, x) => `${count === 1 ? 'ਬਜਟ ਦੇ ਅੰਦਰ' : `ਸਾਰੇ ${paN(count)} ਬਜਟ ਲਿਮਿਟ ਵਿੱਚ`}, ਅਤੇ ${x.before} ਨਾਲੋਂ ਘੱਟ ਖ਼ਰਚ।`,
    sayer: ({ count }) => `ਤੁਸੀਂ ${paN(count)} ਵਾਰ ਨਾਂਹ ਕਹੀ।`,
    tracker: ({ count }) => `${count} ਪੇਮੈਂਟ, ਸਭ ਇੱਕੋ ਜਗ੍ਹਾ।`,
  },
  outOf: (n) => `${n} ਵਿੱਚੋਂ`,
  end: '।',
};
