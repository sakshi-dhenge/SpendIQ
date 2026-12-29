import { rupees } from '../../core/format.ts';
import type { homeCopy as Copy } from '../home.ts';

const listed = (names: string[], and: string) => (names.length > 1 ? `${names.slice(0, -1).join(', ')} ${and} ${names.at(-1)}` : names[0]);

export const homeCopy: (typeof Copy)['en-IN'] = {
  parts: { morning: 'ਸਵੇਰ', day: 'ਦੁਪਹਿਰ', evening: 'ਸ਼ਾਮ', night: 'ਰਾਤ' },
  low: (w) => `${listed(w.map((x) => x.inline), 'ਅਤੇ')} — ਥੋੜ੍ਹੇ ਪੈਸੇ ਬਾਕੀ`,
  todo: 'ਅੱਜ ਦੇ ਕੰਮ',
  know: 'ਕੰਮ ਦੀ ਗੱਲ',
  calm: { title: 'ਅੱਜ ਕੁਝ ਨਹੀਂ ਕਰਨਾ', note: 'ਕੁਝ ਹੋਵੇਗਾ ਤਾਂ ਦੱਸ ਦਿਆਂਗੀ।' },
  more: (n) => `${n} ਹੋਰ ਦਿਖਾਓ`,
  less: 'ਘੱਟ ਦਿਖਾਓ',
  known: {
    renews: (name) => `${name} ਰੀਨਿਊ ਹੋਵੇਗਾ`,
    every: { week: 'ਹਰ ਹਫ਼ਤੇ', month: 'ਹਰ ਮਹੀਨੇ', quarter: 'ਹਰ ਤਿੰਨ ਮਹੀਨੇ ਬਾਅਦ', year: 'ਸਾਲ ਵਿੱਚ ਇੱਕ ਵਾਰ' },
    goal: (saved, early) => `${early > 0 ? `${early} ਦਿਨ ਪਹਿਲਾਂ` : 'ਸਹੀ ਚੱਲ ਰਿਹਾ ਹੈ'}, ${rupees(saved)} ਜਮ੍ਹਾਂ`,
    goalWaits: 'ਇਸ ਮਹੀਨੇ ਪੈਸੇ ਬਚਣ ਤਾਂ ਪਾ ਲਿਓ',
    skipped: (n, days) => `${n} ${n === 1 ? 'ਚੀਜ਼' : 'ਚੀਜ਼ਾਂ'} ਛੱਡਣ ਨਾਲ ${days} ਦਿਨ ਜਲਦੀ`,
  },
  pill: {
    debit: 'ਬੰਦ ਕਰਨ ਜਾਓ',
    how: 'ਕਿਵੇਂ ਰੋਕੀਏ',
    learn: 'ਜੋੜੋ',
    reached: 'ਚੁਣੋ',
    move: (n) => `${rupees(n)} ਪਾਓ`,
    put: (n) => `${rupees(n)} ਜੋੜੋ`,
    yes: 'ਇੱਕੋ ਹੀ ਹੈ',
  },
  guess: { title: 'ਬਜਟ ਅੰਦਾਜ਼ੇ ਨਾਲ ਰੱਖੇ ਸਨ', note: 'ਆਮ ਤੌਰ ਤੇ ਜਿੰਨਾ ਖ਼ਰਚ ਹੁੰਦਾ ਹੈ, ਓਨਾ ਰੱਖੋ', action: 'ਰੱਖੋ' },
  starting: (more) => `ਮੈਂ ਅੰਦਾਜ਼ੇ ਨਾਲ ਪੈਸੇ ਵੱਖ-ਵੱਖ ਬਜਟਾਂ ਵਿੱਚ ਵੰਡੇ ਹਨ। ${more ? `ਹੋਰ ${rupees(more)} ਹਾਲੇ ਕਿਸੇ ਬਜਟ ਵਿੱਚ ਨਹੀਂ ਹਨ। ` : ''}ਬਦਲਣ ਲਈ ਬਜਟ ’ਤੇ ਟੈਪ ਕਰੋ।`,
  leftFor: (what) => `${what} ਬਾਕੀ`,
  budgets: 'ਇਸ ਮਹੀਨੇ ਹਰ ਬਜਟ ਵਿੱਚ ਕਿੰਨਾ ਬਾਕੀ ਹੈ',
  budgetLeft: (n) => `ਇਸ ਮਹੀਨੇ ${rupees(n)} ਬਾਕੀ`,
  budgetOver: (n) => `ਇਸ ਮਹੀਨੇ ${rupees(n)} ਵੱਧ`,
  goalPlan: (saved, target) => `${rupees(target)} ਵਿੱਚੋਂ ${rupees(saved)}, ਸਿਰਫ਼ ਹਿਸਾਬ ਵਿੱਚ`,
  goalDone: 'ਪੂਰੇ ਪੈਸੇ ਜਮ੍ਹਾਂ ਹੋ ਗਏ',
  hintSay: '31 ਨੂੰ ਦੋਸਤਾਂ ਨਾਲ ਡਿਨਰ, 1200',
  thenShops: 'ਹੁਣ ਭਾਅ ਮਿਲਾਓ',
  start: { title: 'ਹਰ ਮਹੀਨੇ ਕਿੰਨੇ ਪੈਸੇ ਆਉਂਦੇ ਹਨ?', text: 'ਫਿਰ ਮਹੀਨੇ ਭਰ ਦਿਖਾ ਸਕਾਂਗੀ ਕਿ ਕਿੰਨਾ ਬਾਕੀ ਹੈ।', action: 'ਤਨਖ਼ਾਹ ਜੋੜੋ' },
  first: { title: 'ਅੱਜ ਕਿੰਨਾ ਖ਼ਰਚ ਹੋਇਆ?', text: 'ਇੱਕੋ ਵਾਰ ਕਹਿ ਦਿਓ, ਜਿਵੇਂ “ਚਾਹ 20, ਆਟੋ 80 ਅਤੇ ਲੰਚ 150”।', action: 'ਦੱਸੋ', pay: 'ਜੋੜੋ' },
};
