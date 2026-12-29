import { rupees } from '../../core/format.ts';
import type { nudgeWords as Copy } from '../nudges.ts';
import { shoppingCopy } from '../shopping.ts';

export const nudgeWords: (typeof Copy)['en-IN'] = {
  plan: (amount, what) => ({
    title: `ਅੱਜ ${what} ${rupees(amount)} ਵੱਖਰੇ ਰੱਖੇ ਸਨ`,
    body: 'ਇਹ ਪਹਿਲਾਂ ਹੀ ਤੁਹਾਡੇ ਬਜਟ ਵਿੱਚ ਗਿਣੇ ਹੋਏ ਹਨ।',
  }),
  watch: (items, prices, sample) => ({
    title: `ਤੁਸੀਂ ${shoppingCopy['pa-IN'].list(items)} ਅੱਜ ਲਈ ਰੱਖਿਆ ਸੀ`,
    body: prices.length
      ? `${sample ? 'ਸੈਂਪਲ ਭਾਅ। ' : ''}ਮੈਂ ਆਖ਼ਰੀ ਵਾਰ ਵੇਖਿਆ ਭਾਅ: ${shoppingCopy['pa-IN'].list(prices)}।`
      : 'ਹੁਣ ਵੇਖੀਏ?',
  }),
  wish: (item, amount) => ({
    title: `${item} ਹਾਲੇ ਵੀ ਚਾਹੀਦਾ ਹੈ?`,
    body: `24 ਘੰਟੇ ਹੋ ਗਏ। ਜੇ ਛੱਡ ਦਿਓ ਤਾਂ ${rupees(amount)} ਤੁਹਾਡੇ ਕੋਲ ਰਹਿਣਗੇ।`,
  }),
  reached: (cat, amount) => ({
    title: `${cat.name} — ਕੁੱਲ ਖ਼ਰਚ ${rupees(amount)}`,
    body: 'ਤੁਸੀਂ ਦੱਸਣ ਲਈ ਕਿਹਾ ਸੀ। ਵੇਖਣਾ ਹੈ ਪੈਸੇ ਕਿੱਥੇ ਗਏ?',
  }),
  month: (month, goal) => ({
    title: `${month} ਪੂਰਾ ਹੋਇਆ`,
    body: `ਜੇ ਕੁਝ ਬਾਕੀ ਰਿਹਾ ਹੈ, ਤਾਂ ਇੱਕ ਟੈਪ ਨਾਲ ${goal} ਲਈ ਵਰਚੁਅਲ ਵਾਲਿਟ ਵਿੱਚ ਪਾਇਆ ਜਾ ਸਕਦਾ ਹੈ।`,
  }),
  debit: (merchant, amount) => ({
    title: `ਕੱਲ੍ਹ ${merchant} ਦੇ ${rupees(amount)} ਕੱਟਣਗੇ`,
    body: 'ਹਾਲੇ ਵੀ ਵਰਤੋਂ ਵਿੱਚ ਹੈ? ਆਪਣੀ UPI ਜਾਂ ਕਾਰਡ ਐਪ ਵਿੱਚ ਇਸਨੂੰ ਰੋਕਣ ਦਾ ਹਾਲੇ ਸਮਾਂ ਹੈ।',
  }),
  over: (cat, by, from) => ({
    title: `${cat.budget} ਪਾਰ ਹੋ ਗਿਆ, ${rupees(by)} ਵੱਧ ਖ਼ਰਚ`,
    body: `ਆਖ਼ਰੀ ਵਾਰ ਵੇਖਣ ਤੇ ${from.budgetOf} ਵਿੱਚ ਪੈਸੇ ਬਾਕੀ ਸਨ। ਹਾਂ ਕਹੋ ਤਾਂ ਮੈਂ ਉੱਥੋਂ ਪਾ ਦਿਆਂ।`,
  }),
  tight: (cat, left) => ({
    title: `ਮਹੀਨਾ ਖ਼ਤਮ ਹੋਣ ਤੱਕ ${cat.budget} ਟਾਈਟ ਹੈ`,
    body: `ਆਖ਼ਰੀ ਵਾਰ ਵੇਖਣ ਤੇ ${rupees(left)} ਬਾਕੀ ਸਨ। ਅਗਲੀ ਖ਼ਰੀਦ ਤੋਂ ਪਹਿਲਾਂ ਪੁੱਛ ਲਿਓ।`,
  }),
  used: (cat) => ({
    title: `ਇਸ ਮਹੀਨੇ ਲਈ ${cat.budget} ਪੂਰਾ ਹੋ ਗਿਆ`,
    body: 'ਅਗਲੀ ਖ਼ਰੀਦ ਤੋਂ ਪਹਿਲਾਂ ਪੁੱਛ ਲਿਓ, ਵੇਖਾਂਗੇ ਪੈਸੇ ਕਿੱਥੋਂ ਲੈ ਸਕੀਏ।',
  }),
  channel: 'ਖ਼ਰਚ ਦੇ ਅਲਰਟ',
  settings: {
    title: 'ਖ਼ਰਚ ਦੇ ਅਲਰਟ',
    on: 'ਜੋ ਤੁਸੀਂ ਯਾਦ ਕਰਵਾਉਣ ਲਈ ਕਿਹਾ ਸੀ ਤੇ ਕਦੇ-ਕਦਾਈਂ ਕੁਝ ਹੋਰ',
    off: 'ਬੰਦ ਹਨ। ਮੈਂ ਸ਼ਾਂਤ ਰਹਾਂਗਾ।',
    blocked: 'ਤੁਹਾਡੇ ਫ਼ੋਨ ਨੇ ਇਹਨਾਂ ਨੂੰ ਰੋਕਿਆ ਹੋਇਆ ਹੈ। ਇਜਾਜ਼ਤ ਦੇਣ ਲਈ ਟੈਪ ਕਰੋ।',
    show: 'ਅਲਰਟ ਦਿਖਾਓ',
    showNote: 'ਲਗਭਗ 5 ਸਕਿੰਟਾਂ ਵਿੱਚ ਆਵੇਗਾ',
    coming: 'ਆ ਰਿਹਾ ਹੈ',
    nothing: 'ਅੱਜ ਕਹਿਣ ਲਾਇਕ ਕੁਝ ਨਹੀਂ, ਇਸ ਲਈ ਮੈਂ ਸ਼ਾਂਤ ਰਹਾਂਗਾ',
    close: 'ਬੰਦ ਕਰੋ',
  },
};
