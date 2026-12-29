import { rupees, weekdayName } from '../../core/format.ts';
import type { placesCopy as Copy } from '../places.ts';

export const placesCopy: (typeof Copy)['en-IN'] = {
  shop: {
    remove: (dish) => `ਇੱਕ ${dish} ਹਟਾਓ`,
    cart: (n, total) => `${n} ਆਈਟਮ · ${rupees(total)}`,
    viewCart: 'ਕਾਰਟ ਵੇਖੋ',
    order: 'ਤੁਹਾਡਾ ਆਰਡਰ',
    bill: 'ਬਿੱਲ ਦਾ ਵੇਰਵਾ',
    items: 'ਖਾਣੇ ਦੀ ਕੀਮਤ',
    delivery: 'ਡਿਲੀਵਰੀ ਫ਼ੀਸ',
    platform: 'ਪਲੇਟਫ਼ਾਰਮ ਫ਼ੀਸ',
    gst: 'ਜੀਐੱਸਟੀ',
    toPay: 'ਕੁੱਲ',
    pay: (n) => `${rupees(n)} ਭਰੋ`,
    pretend: 'ਇਹ ਡੈਮੋ ਹੈ। Swiggy ਨਾਲ ਜੁੜਿਆ ਨਹੀਂ, ਕੋਈ ਆਰਡਰ ਨਹੀਂ ਜਾਵੇਗਾ।',
    placed: 'ਡੈਮੋ ਆਰਡਰ ਹੋ ਗਿਆ',
    after: (left) => `ਇਸ ਤੋਂ ਬਾਅਦ ${rupees(Math.abs(left))} ${left < 0 ? 'ਵੱਧ' : 'ਬਾਕੀ'}`,
    inCart: (left, total) => `ਖਾਣੇ ਲਈ ਹੁਣ ${rupees(Math.abs(left))} ${left < 0 ? 'ਵੱਧ' : 'ਬਾਕੀ'} · ਕਾਰਟ ਵਿੱਚ ${rupees(total)}`,
    done: 'ਹੋ ਗਿਆ',
    bank: {
      from: 'ਬੈਂਕ ਮੈਸੇਜ, ਸੈਂਪਲ',
      body: (n) => `UPI ਰਾਹੀਂ Swiggy ਨੂੰ ${rupees(n)} ਦਿੱਤੇ ਗਏ।`,
      added: 'SpendIQ ਨੇ ਇਸਨੂੰ ਤੁਹਾਡੇ ਮਹੀਨੇ ਵਿੱਚ ਜੋੜ ਦਿੱਤਾ।',
      notAdded: 'ਇਹ ਸੈਂਪਲ ਪੇਮੈਂਟ ਹੈ, ਇਸ ਲਈ ਤੁਹਾਡੇ ਆਪਣੇ ਮਹੀਨੇ ਵਿੱਚ ਕੁਝ ਨਹੀਂ ਬਦਲਿਆ।',
    },
  },
  more: {
    month: 'ਤੁਹਾਡਾ ਮਹੀਨਾ',
    how: 'ਮੈਂ ਕਿਵੇਂ ਕੰਮ ਕਰਦਾ ਹਾਂ',
    tryOut: { title: 'ਅਜ਼ਮਾ ਕੇ ਵੇਖੋ', note: 'Swiggy ਡੈਮੋ ਅਤੇ ਸੈਂਪਲ ਅਲਰਟ' },
    sample: { title: 'ਸੈਂਪਲ ਮਹੀਨਾ ਵੇਖੋ', note: 'ਵੇਖਣ ਲਈ ਕਾਲਪਨਿਕ ਵਿਅਕਤੀ ਦਾ ਮਹੀਨਾ' },
    putAside: 'ਤੁਹਾਡਾ ਆਪਣਾ ਮਹੀਨਾ ਵੱਖਰਾ ਰੱਖਿਆ ਜਾਵੇਗਾ, ਮਿਟੇਗਾ ਨਹੀਂ',
    putAsideNote: 'ਇਹ ਇਸੇ ਫ਼ੋਨ ਤੇ ਬਿਲਕੁਲ ਉਵੇਂ ਹੀ ਰਹੇਗਾ। ਸੈਂਪਲ ਮਹੀਨੇ ਵਿੱਚ ਕੁਝ ਵੀ ਕਰਨ ਨਾਲ ਇਸ ਤੇ ਅਸਰ ਨਹੀਂ ਪਵੇਗਾ, ਅਤੇ ਇਸੇ ਸਕ੍ਰੀਨ ਤੋਂ ਇਹ ਵਾਪਸ ਆ ਜਾਵੇਗਾ।',
    go: 'ਸੈਂਪਲ ਮਹੀਨਾ ਵੇਖੋ',
    stay: 'ਹੁਣ ਨਹੀਂ',
    failed: 'ਮੈਂ ਤੁਹਾਡਾ ਮਹੀਨਾ ਵੱਖਰਾ ਨਹੀਂ ਰੱਖ ਸਕਿਆ, ਇਸ ਲਈ ਕੁਝ ਨਹੀਂ ਬਦਲਿਆ।',
    visiting: 'ਇਹ ਸੈਂਪਲ ਮਹੀਨਾ ਹੈ। ਤੁਹਾਡਾ ਆਪਣਾ ਮਹੀਨਾ ਇਸੇ ਫ਼ੋਨ ਤੇ ਹੈ, ਜਿਵੇਂ ਤੁਸੀਂ ਛੱਡਿਆ ਸੀ।',
    back: 'ਆਪਣੇ ਮਹੀਨੇ ਤੇ ਵਾਪਸ',
  },
  helper: {
    promise: 'ਮੈਂ ਸਿਰਫ਼ ਭਾਅ ਵੇਖਦਾ ਹਾਂ। ਆਰਡਰ ਤੇ ਪੇਮੈਂਟ ਤੁਸੀਂ ਆਪ ਕਰੋ।',
  },
  add: {
    tell: 'ਕੁਝ ਖ਼ਰੀਦਣਾ ਹੈ',
  },
  calendar: {
    costly: (day) => `${weekdayName(day, 'pa-IN')} ਨੂੰ ਆਮ ਤੌਰ ਤੇ ਸਭ ਤੋਂ ਵੱਧ ਖ਼ਰਚ ਹੁੰਦਾ ਹੈ।`,
    whyCostly: (day) => `${weekdayName(day, 'pa-IN')} ਨੂੰ ਮੇਰਾ ਸਭ ਤੋਂ ਵੱਧ ਖ਼ਰਚ ਕਿਉਂ ਹੁੰਦਾ ਹੈ?`,
    costlier: 'ਵੱਧ ਖ਼ਰਚ',
    aside: 'ਵੱਖਰੇ ਰੱਖੇ',
    charge: 'ਕੱਟਣ ਵਾਲਾ',
    asideDay: (n) => `${rupees(n)} ਵੱਖਰੇ ਰੱਖੇ`,
    chargeDay: (n) => `ਲਗਭਗ ${rupees(n)} ਦਾ ਚਾਰਜ ਆਉਣ ਵਾਲਾ ਹੈ`,
  },
};
