import { onDate } from '../../core/format.ts';
import type { jobsCopy as Copy } from '../jobs.ts';
import { categoryWords } from '../words.ts';

type Budget = 'groceries' | 'shopping';
const budget = (id: Budget) => categoryWords('pa-IN', { id, name: id === 'groceries' ? 'Groceries' : 'Shopping' });

export const jobsCopy: (typeof Copy)['en-IN'] = {
  cards: {
    listed: (d) => (d ? `${d} ਦਿਨਾਂ ਤੋਂ ਤੁਹਾਡੀ ਲਿਸਟ ਵਿੱਚ` : 'ਅੱਜ ਤੋਂ ਤੁਹਾਡੀ ਲਿਸਟ ਵਿੱਚ'),
    listedSample: (d) => `${d} ਦਿਨਾਂ ਤੋਂ ਤੁਹਾਡੀ ਲਿਸਟ ਵਿੱਚ, ਸੈਂਪਲ ਭਾਅ`,
    was: (n, was, sample) => [n, was && `ਪਹਿਲਾਂ ${was}`, sample && 'ਸੈਂਪਲ ਭਾਅ'].filter(Boolean).join(', '),
    fits: (x, _many, sure) => (sure ? `ਹੁਣ ${x} ਬਜਟ ਵਿੱਚ ਫਿੱਟ ਬੈਠਦਾ ਹੈ` : `ਹੁਣ ${x} ਸ਼ਾਇਦ ਬਜਟ ਵਿੱਚ ਆ ਜਾਵੇ`),
    price: (n, was, plus) => `ਭਾਅ ${n}${plus ? ', ਡਿਲੀਵਰੀ ਚਾਰਜ ਤੋਂ ਬਿਨਾਂ' : ''}${was ? `, ਪਹਿਲਾਂ ${was} ਸੀ` : ''}।`,
    left: (n, id) => `ਇਸ ਮਹੀਨੇ ${budget(id).for} ਤੁਹਾਡੇ ਕੋਲ ${n} ਬਾਕੀ ਹਨ।`,
    bought: (x) => `ਕੀ ${x} ਖ਼ਰੀਦ ਲਿਆ?`,
    boughtNote: 'ਜੇ ਖ਼ਰੀਦ ਲਿਆ, ਤਾਂ ਮੈਂ ਭਾਅ ਵੇਖਣਾ ਬੰਦ ਕਰ ਦਿਆਂਗੀ।',
    notYet: 'ਹਾਲੇ ਨਹੀਂ',
    notAnyMore: 'ਹੁਣ ਨਹੀਂ ਚਾਹੀਦਾ',
    yes: 'ਹਾਂ, ਲੈ ਲਿਆ',
    open: (shop) => `${shop} ਖੋਲ੍ਹੋ`,
    see: 'ਮੇਰੀ ਲਿਸਟ ਵੇਖੋ',
  },
  page: {
    title: 'ਸ਼ਾਪਿੰਗ ਹੈਲਪਰ',
    does: 'ਮੈਂ ਦੁਕਾਨਾਂ ਦੇ ਭਾਅ ਮਿਲਾਉਂਦੀ ਹਾਂ ਤੇ ਭਾਅ ’ਤੇ ਨਜ਼ਰ ਰੱਖਦੀ ਹਾਂ',
    none: 'ਤੁਹਾਡੀ ਲਿਸਟ ਵਿੱਚ ਹਾਲੇ ਕੁਝ ਨਹੀਂ',
    start: {
      basket: 'ਹਰ ਦੁਕਾਨ, ਡਿਲੀਵਰੀ ਚਾਰਜ ਸਮੇਤ',
      watch: 'ਜਦੋਂ ਰਨਿੰਗ ਜੁੱਤੀਆਂ 2,000 ਤੋਂ ਘੱਟ ਹੋਣ ਤਾਂ ਦੱਸੋ',
      watchNote: 'ਮੈਂ ਭਾਅ ਵੇਖਦੀ ਰਹਾਂਗੀ, ਅਤੇ ਇੱਕ ਵਾਰ ਦੱਸਾਂਗੀ',
    },
    at: (n, shop, plus, checked) => `${shop} ਤੇ ${n}${plus ? ', ਡਿਲੀਵਰੀ ਚਾਰਜ ਤੋਂ ਬਿਨਾਂ' : ''}, ${checked} ਵੇਖਿਆ`,
    checked: (h) => (h < 1 ? 'ਹੁਣੇ' : h < 24 ? `${h} ਘੰਟੇ ਪਹਿਲਾਂ` : `${Math.floor(h / 24)} ਦਿਨ ਪਹਿਲਾਂ`),
    unchecked: 'ਹਾਲੇ ਕੋਈ ਭਾਅ ਨਹੀਂ ਮਿਲਿਆ',
    waits: {
      limit: (n, inclusive) => (inclusive ? `ਭਾਅ ${n} ਜਾਂ ਉਸ ਤੋਂ ਘੱਟ ਹੋਣ ਤੇ ਦੱਸਾਂਗੀ` : `ਭਾਅ ${n} ਤੋਂ ਘੱਟ ਹੋਣ ਤੇ ਦੱਸਾਂਗੀ`),
      date: (d) => `ਉਦੋਂ ਵੀ ਬਜਟ ਵਿੱਚ ਰਿਹਾ ਤਾਂ ${onDate(d, 'pa-IN')} ਦੱਸਾਂਗੀ`,
      money: (id) => `ਭਾਅ ਠੀਕ ਹੈ, ਪਰ ਇਸ ਮਹੀਨੇ ਦੇ ${budget(id).budgetOf} ਵਿੱਚ ਇੰਨੇ ਪੈਸੇ ਨਹੀਂ ਹਨ`,
      nothing: 'ਇਸ ਮਹੀਨੇ ਦੇ ਬਜਟ ਵਿੱਚ ਫਿੱਟ ਬੈਠਦਾ ਹੈ',
      perhaps: 'ਡਿਲੀਵਰੀ ਚਾਰਜ ਜੋੜਨ ਤੋਂ ਬਾਅਦ ਸ਼ਾਇਦ ਫਿੱਟ ਬੈਠੇ',
    },
    seen: (checked) => `${checked} ਵੇਖਿਆ`,
    stop: 'ਰੋਕੋ',
    stopLabel: (x) => `${x} ਤੇ ਨਜ਼ਰ ਰੱਖਣਾ ਬੰਦ ਕਰੋ`,
    stopped: (x) => `ਬੰਦ ਕੀਤਾ: ${x}`,
    undo: 'ਵਾਪਸ ਲਓ',
    alone: 'ਤੁਹਾਨੂੰ ਪੁੱਛੇ ਬਿਨਾਂ',
    rules: [
      { title: 'ਭਾਅ ਵੇਖਣਾ', note: 'ਮੈਂ ਸਿਰਫ਼ ਪੜ੍ਹਦੀ ਹਾਂ', may: 'ਹਾਂ' },
      { title: 'ਕਾਰਟ ਭਰਨਾ', note: 'ਮੈਂ ਦੁਕਾਨ ਖੋਲ੍ਹਦੀ ਹਾਂ, ਚੋਣ ਤੁਸੀਂ ਕਰੋ', may: 'ਕਦੇ ਨਹੀਂ' },
      { title: 'ਆਰਡਰ ਜਾਂ ਪੇਮੈਂਟ', note: 'ਇਹ ਹਮੇਸ਼ਾ ਤੁਹਾਡੇ ਹੱਥ ਵਿੱਚ ਹੈ', may: 'ਕਦੇ ਨਹੀਂ' },
    ],
    sample: 'ਇਹ ਲਿਸਟ ਅਤੇ ਇਸਦੇ ਭਾਅ ਸੈਂਪਲ ਮਹੀਨੇ ਲਈ ਬਣਾਏ ਗਏ ਹਨ।',
  },
};
