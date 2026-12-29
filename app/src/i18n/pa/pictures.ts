import { rupees } from '../../core/format.ts';
import type { pictureCopy as Copy, pictureHours as Hours } from '../pictures.ts';

export const pictureHours: (typeof Hours)['en-IN'] = {
  morning: 'ਸਵੇਰੇ',
  afternoon: 'ਦੁਪਹਿਰ ਨੂੰ',
  evening: 'ਸ਼ਾਮ ਨੂੰ',
  night: 'ਰਾਤ ਨੂੰ',
  no_time: 'ਸਮੇਂ ਤੋਂ ਬਿਨਾਂ ਪੇਮੈਂਟਾਂ ਵਿੱਚ',
};

const paMost = (when: string, times: boolean) => `ਸਭ ਤੋਂ ਵੱਧ ${times ? 'ਪੇਮੈਂਟ' : 'ਖ਼ਰਚ'} ${when}`;

export const pictureCopy: (typeof Copy)['en-IN'] = {
  below: (month, since) => (since ? `${since} ਤੋਂ ${month} ਨਾਲੋਂ ਘੱਟ` : `ਪੂਰੇ ਮਹੀਨੇ ${month} ਨਾਲੋਂ ਘੱਟ`),
  above: (month, since) => (since ? `${since} ਤੋਂ ${month} ਨਾਲੋਂ ਵੱਧ` : `ਪੂਰੇ ਮਹੀਨੇ ${month} ਨਾਲੋਂ ਵੱਧ`),
  near: (month) => `${month} ਦੇ ਆਸ-ਪਾਸ`,
  ahead: (n, date) => `${date} ਤੱਕ ਲਗਭਗ ${rupees(n)} ਹੋਰ`,
  about: (n) => `ਲਗਭਗ ${rupees(n)}`,
  topDay: (_day, on, times) => paMost(on, times),
  topWeekday: (day, times) => paMost(`${day} ਨੂੰ`, times),
  topHour: (part, times) => paMost(pictureHours[part], times),
  topMonth: (month, times) => paMost(`${month} ਵਿੱਚ`, times),
  already: (month) => `${month} ਹੁਣ ਤੋਂ ਹੀ ਸਭ ਤੋਂ ਵੱਧ ਹੈ`,
  usual: (n) => `ਆਮ ਤੌਰ ਤੇ ${rupees(n)}`,
  cut: 'ਜਗ੍ਹਾ ਮੁਤਾਬਕ ਇਸਦਾ ਕਾਲਮ ਛੋਟਾ ਦਿਖਾਇਆ ਹੈ',
  most: (name, half) => `${half ? 'ਅੱਧੇ ਤੋਂ ਵੱਧ' : 'ਸਭ ਤੋਂ ਵੱਧ'}: ${name}`,
  reason: (name) => `ਸਭ ਤੋਂ ਵੱਡਾ ਫ਼ਰਕ: ${name}`,
  times: (name, n) => `${name}: ${n} ਗੁਣਾ`,
  higher: (name) => `${name} ਵੱਧ ਹੈ`,
  alike: 'ਲਗਭਗ ਬਰਾਬਰ',
  only: (name) => `ਸਿਰਫ਼ ${name}`,
  leaves: (n, date) => `${date} ਤੱਕ ${rupees(n)} ਕੱਟਣਗੇ`,
  allLeaves: (date) => `ਇਹ ਸਭ ${date} ਤੱਕ ਕੱਟੇਗਾ`,
  left: (p) => (p ? `${p}% ਬਾਕੀ ਹੈ` : 'ਕੁਝ ਬਾਕੀ ਨਹੀਂ'),
  free: (p) => `ਇਸ ਵਿੱਚੋਂ ${p}% ਬਚਾਇਆ ਜਾ ਸਕਦਾ ਹੈ`,
  saved: (p) => `${p}% ਪੂਰਾ`,
  goes: (from, to) => `${from}% ਤੋਂ ${to}% ਤੱਕ`,
  over: (p) => `ਬਜਟ ਨਾਲੋਂ ${p}% ਵੱਧ`,
  plan: {
    now: 'ਹੁਣ',
    after: 'ਬਾਅਦ ਵਿੱਚ',
    short: (n) => `${rupees(n)} ਘੱਟ`,
    room: 'ਬਜਟ ਵਿੱਚ ਇੰਨੇ ਪੈਸੇ ਹਨ',
    all: 'ਜੋ ਬਾਕੀ ਹੈ, ਸਭ ਲੱਗ ਜਾਵੇਗਾ',
    over: 'ਬਜਟ ਵਿੱਚ ਇੰਨਾ ਬਾਕੀ ਨਹੀਂ ਹੈ',
    from: (from) => `${from.budgetOf} ਵਿੱਚੋਂ ਪੈਸੇ ਮਿਲ ਜਾਣਗੇ`,
  },
  stays: (p) => `ਤਨਖ਼ਾਹ ਦਾ ${p}% ਬਚੇਗਾ`,
  overPay: 'ਤੁਹਾਡੀ ਤਨਖ਼ਾਹ ਨਾਲੋਂ ਵੱਧ',
};
