import { rupees } from '../../core/format.ts';
import type { askedCopy as Copy } from '../asked.ts';

export const askedCopy: (typeof Copy)['en-IN'] = {
  goal: {
    target: (name) => `${name} ਦਾ ਪੂਰਾ ਟੀਚਾ ਹੈ`,
    saved: (name) => `${name} ਲਈ ਹੁਣ ਤੱਕ ਜਮ੍ਹਾਂ ਹੋਏ ਹਨ`,
    when: (name) => `ਤੱਕ ${name} ਲਈ ਪੂਰੇ ਪੈਸੇ ਜਮ੍ਹਾਂ ਹੋ ਜਾਣਗੇ`,
    pace: (name, date) => `ਹਰ ਮਹੀਨੇ ਜੋੜਨ ਨਾਲ ${date} ਤੱਕ ${name} ਪੂਰਾ`,
    toGo: (n) => `ਹਾਲੇ ${rupees(n)} ਹੋਰ ਜਮ੍ਹਾਂ ਕਰਨੇ ਹਨ।`,
    has: (n) => `ਹੁਣ ਤੱਕ ${rupees(n)} ਜਮ੍ਹਾਂ ਹੋਏ ਹਨ।`,
    by: (n, date) => `ਹਰ ਮਹੀਨੇ ${rupees(n)} ਜੋੜਨ ਨਾਲ ${date} ਤੱਕ ਪੂਰਾ ਹੋਵੇਗਾ।`,
    days: (days, n) => `ਯਾਨੀ ਹੁਣ ਤੋਂ ${days} ਦਿਨ, ਹਰ ਮਹੀਨੇ ${rupees(n)} ਦੇ ਹਿਸਾਬ ਨਾਲ।`,
  },
  keep: {
    from: (n, w) => `${rupees(n)} ${w.budgetOf} ਵਿੱਚੋਂ ਨਿਕਲ ਸਕਦੇ ਹਨ।`,
    fromText: (left, till, stays, w) => (stays ? `ਉੱਥੇ ${till} ${rupees(left)} ਬਾਕੀ ਹਨ, ਸੋ ${w.for} ${rupees(stays)} ਰਹਿਣਗੇ।` : `ਉੱਥੇ ${till} ਇੰਨੇ ਹੀ ਬਾਕੀ ਹਨ।`),
    few: (n) => `${rupees(n)} ਇੱਕ ਤੋਂ ਵੱਧ ਬਜਟਾਂ ਵਿੱਚੋਂ ਆ ਸਕਦੇ ਹਨ।`,
    line: (name, n, left) => `${name}: ਬਾਕੀ ${rupees(left)} ਵਿੱਚੋਂ ${rupees(n)}`,
    most: (n) => `ਇਸ ਮਹੀਨੇ ਤੁਹਾਡੇ ਬਜਟਾਂ ਵਿੱਚੋਂ ਵੱਧ ਤੋਂ ਵੱਧ ${rupees(n)} ਨਿਕਲ ਸਕਦੇ ਹਨ।`,
    mostText: (short) => `ਜਿੰਨਾ ਰੱਖਣਾ ਹੈ, ਉਸ ਨਾਲੋਂ ${rupees(short)} ਘੱਟ।`,
    not: (w) => `ਸਿਰਫ਼ ${w.budgetOf} ਵਿੱਚੋਂ ਨਹੀਂ ਹੋਵੇਗਾ।`,
    notText: (left, short, w) => `${w.for} ${rupees(left)} ਬਾਕੀ ਹਨ, ਜੋ ਲੋੜੀਂਦੇ ਨਾਲੋਂ ${rupees(short)} ਘੱਟ ਹਨ।`,
    rest: (w, left) => `ਬਾਕੀ ${w.budgetOf} ਵਿੱਚੋਂ ਆ ਸਕਦੇ ਹਨ, ਉੱਥੇ ${rupees(left)} ਬਾਕੀ ਹਨ।`,
  },
  due: {
    after: (card) => `ਤੁਹਾਡੇ ${card} ਦਾ ਬਿੱਲ ਭਰਨ ਦੀ ਆਖ਼ਰੀ ਤਰੀਕ ਹੈ`,
    text: (n, least) => `${rupees(n)} ਭਰਨੇ ਹਨ।${least ? ` ਮਿਨੀਮਮ ${rupees(least)} ਹੈ।` : ''}`,
  },
  minimum: {
    after: (card) => `ਤੁਹਾਡੇ ${card} ਦੇ ਬਿੱਲ ਵਿੱਚੋਂ ਫਿਰ ਵੀ ਬਾਕੀ ਰਹਿਣਗੇ`,
    text: (least, on) => `ਮਿਨੀਮਮ ${rupees(least)} ਹੈ, ${on} ਤੱਕ। ਸਿਰਫ਼ ਓਨਾ ਭਰਨ ਤੇ ਬਾਕੀ ਸਾਰੀ ਰਕਮ ਤੇ ਵਿਆਜ ਲੱਗੇਗਾ। ਕਿੰਨਾ ਲੱਗੇਗਾ, ਇਹ ਬੈਂਕ ਦੇ ਮੈਸੇਜ ਵਿੱਚ ਨਹੀਂ ਲਿਖਿਆ।`,
  },
  paidWith: {
    card: (card) => `ਤੁਸੀਂ ਆਪਣੇ ${card} ਤੋਂ ਦਿੱਤੇ ਸਨ।`,
    bank: (bank) => `ਇਹ ਤੁਹਾਡੇ ${bank} ਖਾਤੇ ਵਿੱਚੋਂ ਗਏ ਸਨ।`,
    unknown: 'ਬੈਂਕ ਦੇ ਮੈਸੇਜ ਵਿੱਚ ਖਾਤੇ ਜਾਂ ਕਾਰਡ ਦਾ ਜ਼ਿਕਰ ਨਹੀਂ ਸੀ।',
    row: (name, n, on) => `${name}, ${rupees(n)}, ${on} ਨੂੰ।`,
    line: (from, n) => `${from}: ${rupees(n)}`,
  },
  topOne: (name, n, on) => `ਸਭ ਤੋਂ ਵੱਡਾ **${rupees(n)}** ਦਾ ਸੀ: ${name}, ${on} ਨੂੰ।`,
  thisOne: (name, n, on) => `${on} ਨੂੰ ${name} ਤੇ **${rupees(n)}**।`,
  skipped: {
    line: (what, n) => `${what} ਛੱਡਿਆ, ${rupees(n)}`,
    note: (all, left) => `ਖ਼ਰਚ ਵਿੱਚ ਕੁਝ ਨਹੀਂ ਗਿਣਿਆ ਗਿਆ। ${left ? `${left} ` : ''}ਇਸ ਮਹੀਨੇ ਛੱਡਣ ਨਾਲ ${all} ਖ਼ਰਚ ਨਹੀਂ ਹੋਏ।`,
  },
  back: 'ਬਾਕੀ ਲੋਕਾਂ ਤੋਂ ਲੈਣੇ ਹਨ',
  inYear: 'ਸਾਲ ਵਿੱਚ ਤੁਹਾਡੇ ਕੋਲ ਰਹਿਣਗੇ',
  sum: 'ਇਹ ਬਣਦਾ ਹੈ',
  under: (what, w) => `${what} ${w.budgetOf} ਵਿੱਚ ਹੈ। ਬਦਲਣ ਲਈ ਕਹੋ “ਇਸਨੂੰ ਸ਼ਾਪਿੰਗ ਵਿੱਚ ਪਾ ਦਿਓ”।`,
  noBudget: (what) => `${what} ਤੁਹਾਡੇ ਕਿਸੇ ਵੀ ਬਜਟ ਵਿੱਚ ਨਹੀਂ ਹੈ, ਇਸ ਲਈ ਕਿਸੇ ਬਜਟ ਵਿੱਚੋਂ ਕੁਝ ਨਹੀਂ ਘਟਿਆ। ਇਹ ਮਹੀਨੇ ਦੇ ਕੁੱਲ ਖ਼ਰਚ ਵਿੱਚ ਗਿਣਿਆ ਜਾਂਦਾ ਹੈ। ਬਦਲਣ ਲਈ ਕਹੋ “ਇਸਨੂੰ ਸ਼ਾਪਿੰਗ ਵਿੱਚ ਪਾ ਦਿਓ”।`,
};
