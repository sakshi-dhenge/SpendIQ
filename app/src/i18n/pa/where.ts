import { rupees } from '../../core/format.ts';
import type { Kind } from '../../core/merchants.ts';
import type { whereCopy as Copy } from '../where.ts';

const ORDERS: Kind[] = ['food_app', 'quick', 'online'];
const pays = (kind: Kind, n: number) => `${n} ${ORDERS.includes(kind) ? 'ਆਰਡਰ' : kind === 'cab' ? 'ਰਾਈਡ' : 'ਪੇਮੈਂਟ'}`;

export const whereCopy: (typeof Copy)['en-IN'] = {
  title: 'ਪੈਸਾ ਕਿੱਥੇ ਗਿਆ',
  all: 'ਸਾਰੀਆਂ ਥਾਵਾਂ ਵੇਖੋ',
  rest: 'ਬਾਕੀ ਸਭ',
  none: 'ਇਸ ਮਹੀਨੇ ਹਾਲੇ ਕੁਝ ਖ਼ਰਚ ਨਹੀਂ ਹੋਇਆ',
  spentIn: (month) => `${month} ਵਿੱਚ ਖ਼ਰਚ`,
  times: pays,
  most: (name, total, times) => `ਦੁਕਾਨਾਂ ਅਤੇ ਐਪਾਂ ਵਿੱਚ ਸਭ ਤੋਂ ਵੱਧ ${name} ਤੇ ਗਏ: ${times} ਵਿੱਚ ${rupees(total)}।`,
  line: (name, total, times) => `${name} ${rupees(total)}, ${times}`,
  loose: { health: 'ਸਿਹਤ', fun: 'ਫ਼ਿਲਮਾਂ ਅਤੇ ਮਸਤੀ', bills: 'ਬਿੱਲ', people: 'ਲੋਕ', cash: 'ਨਕਦ', local: 'ਹੋਰ ਦੁਕਾਨਾਂ', unsorted: 'ਹਾਲੇ ਤੈਅ ਨਹੀਂ' },
  tag: {
    food_app: 'ਐਪ', eating_out: 'ਬਾਹਰ ਖਾਣਾ', quick: 'ਘਰ ਡਿਲੀਵਰੀ', grocery: 'ਦੁਕਾਨ', online: 'ਆਨਲਾਈਨ', store: 'ਦੁਕਾਨ', cab: 'ਰਾਈਡ', travel: 'ਸਫ਼ਰ', fuel: 'ਪੈਟਰੋਲ', health: '', fun: '', subscription: 'ਸਬਸਕ੍ਰਿਪਸ਼ਨ',
    bills: 'ਬਿੱਲ', loan: 'ਕਿਸ਼ਤ', insurance: 'ਪ੍ਰੀਮੀਅਮ', invest: 'ਨਿਵੇਸ਼', person: '', cash: '', local: '',
  },
  outside: (n) => `ਇਸ ਵਿੱਚੋਂ ${rupees(n)} ਤੁਹਾਡੇ ਬਜਟ ਤੋਂ ਬਾਹਰ ਹਨ।`,
  move: {
    to: (name) => `${name} ਨੂੰ ਇੱਥੇ ਰੱਖੋ`,
    none: 'ਕੋਈ ਬਜਟ ਨਹੀਂ',
    done: (name, to) => (to ? `${name} ਹੁਣ ${to} ਵਿੱਚ ਹੈ, ਅਤੇ ਅੱਗੇ ਵੀ ਉੱਥੇ ਹੀ ਰਹੇਗਾ।` : `${name} ਹੁਣ ਕਿਸੇ ਬਜਟ ਵਿੱਚ ਨਹੀਂ ਗਿਣਿਆ ਜਾਵੇਗਾ।`),
    hint: 'ਇਹ ਕੀ ਹੈ ਦੱਸਣ ਲਈ ਕਿਸੇ ਤੇ ਵੀ ਟੈਪ ਕਰੋ, ਮੈਂ ਯਾਦ ਰੱਖਾਂਗਾ।',
    ai: 'AI ਨੇ ਛਾਂਟਿਆ',
  },
  sheet: {
    other: 'ਹੋਰ ਖ਼ਰਚ',
    none: 'ਬਜਟ ਨਹੀਂ',
    invest: 'ਨਿਵੇਸ਼',
    loan: 'ਲੋਨ',
    insurance: 'ਬੀਮਾ',
    once: (to) => `ਇਹ ਪੇਮੈਂਟ ਹੁਣ ${to} ਵਿੱਚ ਹੈ।`,
    earlier: (n) => `ਅਤੇ ਪਹਿਲਾਂ ਦੇ ${n}`,
    split: 'ਹੋਰਾਂ ਨਾਲ ਵੰਡਿਆ',
    less: 'ਇੱਕ ਵਿਅਕਤੀ ਘੱਟ',
    more: 'ਇੱਕ ਵਿਅਕਤੀ ਵੱਧ',
  },
  apartTitle: 'ਖ਼ਰਚ ਤੋਂ ਵੱਖ',
  apartNote: 'ਇਹ ਪੇਮੈਂਟ ਖ਼ਰਚ ਵਿੱਚ ਨਹੀਂ ਗਿਣੇ ਜਾਂਦੇ।',
  apart: { goal: 'ਤੁਹਾਡੇ ਟੀਚੇ ਲਈ ਦਿੱਤੇ', invest: 'ਨਿਵੇਸ਼', loan: 'EMI ਅਤੇ ਲੋਨ', insurance: 'ਬੀਮਾ', subscription: 'ਨਿਯਮਿਤ ਪੇਮੈਂਟ' },
  paidFor: {
    invest: (when) => `${when} ਨਿਵੇਸ਼ ਕੀਤਾ`,
    loan: (when) => `${when} EMI ਅਤੇ ਲੋਨ ਵਿੱਚ ਦਿੱਤੇ`,
    insurance: (when) => `${when} ਬੀਮੇ ਲਈ ਦਿੱਤੇ`,
  },
  included: 'ਖ਼ਰਚ ਵਿੱਚ ਸ਼ਾਮਲ',
  manage: 'ਆਉਣ ਵਾਲੇ ਪੇਮੈਂਟ ਵੇਖੋ',
  back: (n) => `${rupees(n)} ਵਾਪਸ ਆਏ`,
  at: (place, when) => `${when} ${place} ਤੇ ਖ਼ਰਚ`,
};
