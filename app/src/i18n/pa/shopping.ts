import { rupees } from '../../core/format.ts';
import type { packUnits as Units, productNames as Names, shoppingCopy as Copy } from '../shopping.ts';

export const productNames: (typeof Names)['en-IN'] = {
  milk: 'ਦੁੱਧ', eggs: 'ਆਂਡੇ', bread: 'ਬ੍ਰੈੱਡ', atta: 'ਆਟਾ', rice: 'ਚੌਲ', dal: 'ਦਾਲ', paneer: 'ਪਨੀਰ', curd: 'ਦਹੀਂ', butter: 'ਮੱਖਣ', oil: 'ਤੇਲ', sugar: 'ਖੰਡ', tea: 'ਚਾਹ ਪੱਤੀ',
  coffee: 'ਕੌਫ਼ੀ', salt: 'ਲੂਣ', onions: 'ਪਿਆਜ਼', potatoes: 'ਆਲੂ', tomatoes: 'ਟਮਾਟਰ', bananas: 'ਕੇਲੇ', apples: 'ਸੇਬ', poha: 'ਪੋਹਾ', soap: 'ਸਾਬਣ', detergent: 'ਡਿਟਰਜੈਂਟ',
  biscuits: 'ਬਿਸਕੁਟ', pizza: 'ਪੀਜ਼ਾ', shoes: 'ਜੁੱਤੀਆਂ', headphones: 'ਹੈੱਡਫ਼ੋਨ', earbuds: 'ਈਅਰਬਡ', phone: 'ਫ਼ੋਨ', shirt: 'ਸ਼ਰਟ', backpack: 'ਬੈਗ', running: 'ਰਨਿੰਗ',
};

export const packUnits: (typeof Units)['en-IN'] = {
  g: ['ਗ੍ਰਾਮ', 'ਕਿਲੋ'],
  ml: ['ਮਿਲੀ', 'ਲਿਟਰ'],
  pc: ['', ''],
};

const list = (xs: string[]) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} ਅਤੇ ${xs.at(-1)}` : xs[0] ?? '');

export const shoppingCopy: (typeof Copy)['en-IN'] = {
  idea: 'ਦੁੱਧ, ਆਂਡੇ ਅਤੇ ਬ੍ਰੈੱਡ ਕਿੱਥੇ ਸਭ ਤੋਂ ਸਸਤੇ ਮਿਲਣਗੇ?',
  list,
  size: (s) => `ਸਾਈਜ਼ ${s}`,
  sample: 'ਸੈਂਪਲ ਭਾਅ',
  live: 'ਹੁਣੇ ਦੇ ਭਾਅ',
  choices: (n, from) => (n === 1 ? `ਇੱਕ ਮਿਲਿਆ, ${rupees(from)} ਦਾ।` : `${n} ਵਿਕਲਪ ਮਿਲੇ, ${rupees(from)} ਤੋਂ ਸ਼ੁਰੂ।`),
  leftAt: (price, left, w) => `${rupees(price)} ਵਿੱਚ ਲੈਣ ਤੇ ${w.for} ${rupees(left)} ਬਾਕੀ ਰਹਿਣਗੇ।`,
  checking: (n) => (n ? `${n} ਦੁਕਾਨਾਂ ਦੇ ਭਾਅ ਵੇਖ ਰਹੀ ਹਾਂ` : 'ਦੁਕਾਨਾਂ ਦੇ ਭਾਅ ਵੇਖ ਰਹੀ ਹਾਂ'),
  delivered: (shop, n) => `${shop}, ਡਿਲੀਵਰੀ ਸਮੇਤ ${rupees(n)}।`,
  at: (shop, noFees) => `${shop} ਤੇ, ${noFees ? 'ਫ਼ੀਸ ਵੱਖਰੀ' : 'ਡਿਲੀਵਰੀ ਸਮੇਤ'}`,
  beforeFees: (shop, n) => `${shop}, ਫ਼ੀਸ ਤੋਂ ਬਿਨਾਂ ${rupees(n)}।`,
  row: {
    waiting: 'ਵੇਖ ਰਹੀ ਹਾਂ',
    ready: 'ਭਾਅ ਮਿਲ ਗਿਆ',
    fees: (n) => `ਇਸ ਵਿੱਚ ${rupees(n)} ਫ਼ੀਸ ਸ਼ਾਮਲ`,
    free: 'ਫ਼੍ਰੀ ਡਿਲੀਵਰੀ',
    noFees: 'ਫ਼ੀਸ ਨਹੀਂ ਦਿਖਾਈ',
    missing: (items) => `${items} ਨਹੀਂ`,
    failed: 'ਵੇਖ ਨਹੀਂ ਸਕੀ',
    other: (size) => `ਸਿਰਫ਼ ${size}`,
  },
  dearerByFees: (shop) => `${shop} ਤੇ ਫ਼ੀਸ ਤੋਂ ਪਹਿਲਾਂ ਸਸਤਾ ਹੈ, ਬਾਅਦ ਵਿੱਚ ਨਹੀਂ।`,
  unknownFees: (shop) => `${shop} ਆਪਣੀ ਫ਼ੀਸ ਨਹੀਂ ਦਿਖਾਉਂਦਾ, ਇਸ ਲਈ ਉੱਥੇ ਹੋਰ ਘੱਟ ਵੀ ਹੋ ਸਕਦਾ ਹੈ।`,
  leaves: (n, w) => `ਇਸ ਤੋਂ ਬਾਅਦ ${w.for} ${rupees(n)} ਰਹਿਣਗੇ।`,
  over: (n, w) => `${w.for} ਜਿੰਨਾ ਬਾਕੀ ਹੈ, ਇਹ ਉਸ ਨਾਲੋਂ ${rupees(n)} ਵੱਧ ਹੈ।`,
  notNow: 'ਹੁਣ ਨਹੀਂ',
  open: (shop) => `${shop} ਖੋਲ੍ਹੋ`,
  opened: (shop) => `${shop} ਖੁੱਲ੍ਹ ਗਿਆ ਹੈ।`,
  openedNote: 'ਉੱਥੇ ਲੱਭਣ ਲਈ ਹਰ ਇੱਕ ਤੇ ਟੈਪ ਕਰੋ। ਉਹਨਾਂ ਦੀ ਐਪ ਵਿੱਚ ਆਪ ਵੇਖ ਕੇ ਪੇਮੈਂਟ ਕਰੋ।',
  now: {
    title: 'ਕੀ ਇਹ ਹੁਣੇ ਚਾਹੀਦਾ ਹੈ?',
    body: (left, w, date) => `${date} ਤੱਕ ${w.for} ਤੁਹਾਡੇ ਕੋਲ ${rupees(left)} ਹਨ।`,
    wait: 'ਰੁਕਿਆ ਜਾ ਸਕਦਾ ਹੈ',
    need: 'ਹੁਣੇ ਚਾਹੀਦਾ ਹੈ',
  },
  later: {
    title: (month) => `ਇਸ ਲਈ ${month} ਜ਼ਿਆਦਾ ਠੀਕ ਰਹੇਗਾ।`,
    body: 'ਮੈਂ ਭਾਅ ਤੇ ਨਜ਼ਰ ਰੱਖਾਂਗੀ, ਅਤੇ ਜਦੋਂ ਮਹੀਨੇ ਦੇ ਬਜਟ ਵਿੱਚ ਆਵੇਗਾ ਤਾਂ ਇੱਕ ਵਾਰ ਦੱਸਾਂਗੀ।',
    no: 'ਨਹੀਂ, ਰਹਿਣ ਦਿਓ',
    watch: 'ਨਜ਼ਰ ਰੱਖੋ',
  },
  watching: {
    title: (item) => `${item} ਤੇ ਨਜ਼ਰ ਹੈ।`,
    under: (n) => `${rupees(n)} ਤੋਂ ਘੱਟ`,
    body: 'ਜਦੋਂ ਮਹੀਨੇ ਦੇ ਬਜਟ ਵਿੱਚ ਆਵੇਗਾ ਤਾਂ ਇੱਕ ਵਾਰ ਦੱਸਾਂਗੀ। ਉਦੋਂ ਤੱਕ ਕੁਝ ਨਹੀਂ ਕਰਨਾ।',
    see: 'ਮੇਰੀ ਲਿਸਟ ਵੇਖੋ',
  },
  noneUnder: (n) => `ਹਾਲੇ ${rupees(n)} ਤੋਂ ਘੱਟ ਵਿੱਚ ਕੁਝ ਨਹੀਂ।`,
  lowest: (shop, n) => `ਸਭ ਤੋਂ ਘੱਟ ਭਾਅ ${shop} ਤੇ ${rupees(n)} ਹੈ।`,
  notFound: (item) => `ਮੈਨੂੰ ${item} ਨਹੀਂ ਮਿਲਿਆ।`,
  notHere: 'ਉੱਥੇ ਨਹੀਂ',
  notFoundNote: 'ਜਿਹੜੀਆਂ ਦੁਕਾਨਾਂ ਮੈਂ ਵੇਖ ਸਕਦੀ ਹਾਂ, ਉੱਥੇ ਇਹ ਹਾਲੇ ਨਹੀਂ ਹੈ।',
  cannot: (item) => `ਮੈਂ ਹਾਲੇ ${item} ਦੇ ਭਾਅ ਨਹੀਂ ਵੇਖ ਸਕਦੀ।`,
  cannotNote: 'ਹਾਲ ਦੀ ਘੜੀ ਮੈਂ ਰਾਸ਼ਨ ਦੇ ਭਾਅ ਮਿਲਾ ਸਕਦੀ ਹਾਂ।',
  unclear: 'ਮੈਂ ਕੀ ਲੱਭਾਂ?',
  unclearNote: '“ਦੁੱਧ, ਆਂਡੇ ਅਤੇ ਬ੍ਰੈੱਡ” ਜਾਂ “3,000 ਤੋਂ ਘੱਟ ਵਿੱਚ ਰਨਿੰਗ ਜੁੱਤੀਆਂ” ਕਹੋ।',
  failed: 'ਦੁਕਾਨਾਂ ਤੱਕ ਪਹੁੰਚ ਨਹੀਂ ਸਕੀ।',
  failedNote: 'ਥੋੜ੍ਹੀ ਦੇਰ ਬਾਅਦ ਦੁਬਾਰਾ ਕੋਸ਼ਿਸ਼ ਕਰੋ।',
  again: 'ਦੁਬਾਰਾ ਕੋਸ਼ਿਸ਼ ਕਰੋ',
  done: 'ਹੋ ਗਿਆ',
};
