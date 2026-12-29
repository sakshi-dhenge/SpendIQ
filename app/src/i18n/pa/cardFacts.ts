import { rupees } from '../../core/format.ts';
import type { cardFactCopy as Copy } from '../cardFacts.ts';

export const cardFactCopy: (typeof Copy)['en-IN'] = {
  name: (bank) => `${bank} ਕਾਰਡ`,
  owed: {
    after: (card) => `ਤੁਹਾਡੇ ${card} ਤੇ ਬਾਕੀ ਹਨ`,
    none: (card) => `ਤੁਹਾਡੇ ${card} ਤੇ ਕੁਝ ਬਾਕੀ ਨਹੀਂ ਹੈ।`,
    paid: (n) => `ਇਸਦਾ ਪਿਛਲਾ ਬਿੱਲ, ${rupees(n)}, ਭਰਿਆ ਗਿਆ ਹੈ।`,
    due: (n, on) => `ਇਸ ਵਿੱਚੋਂ ${rupees(n)} ${on} ਤੱਕ ਭਰਨੇ ਹਨ।`,
  },
  minimum: {
    after: (card) => `ਤੁਹਾਡੇ ${card} ਤੇ ਘੱਟੋ-ਘੱਟ ਭਰਨੇ ਹਨ`,
    bill: (n, on) => `ਪੂਰਾ ਬਿੱਲ ${rupees(n)} ਹੈ, ${on} ਤੱਕ। ਪੂਰਾ ਭਰਨ ਤੇ ਕੋਈ ਵਿਆਜ ਨਹੀਂ ਲੱਗਦਾ।`,
    unknown: 'ਬੈਂਕ ਦੇ ਮੈਸੇਜ ਵਿੱਚ ਮਿਨੀਮਮ ਨਹੀਂ ਲਿਖਿਆ ਸੀ।',
    none: 'ਕੋਈ ਕਾਰਡ ਬਿੱਲ ਭਰਨਾ ਬਾਕੀ ਨਹੀਂ ਹੈ।',
  },
  limit: {
    after: (card) => `ਤੁਹਾਡੇ ${card} ਤੇ ਹਾਲੇ ਹੋਰ ਵਰਤੇ ਜਾ ਸਕਦੇ ਹਨ`,
    said: (on) => `ਬੈਂਕ ਨੇ ਇਹ ${on} ਨੂੰ ਦੱਸਿਆ ਸੀ।`,
    unknown: (card) => `ਤੁਹਾਡੇ ${card} ਤੇ ਕਿੰਨੀ ਲਿਮਿਟ ਬਾਕੀ ਹੈ, ਇਹ ਬੈਂਕ ਨੇ ਨਹੀਂ ਦੱਸਿਆ।`,
    line: (card, n) => `${card}: ${rupees(n)}`,
  },
  since: {
    after: (card) => `ਪਿਛਲੇ ਬਿੱਲ ਤੋਂ ਬਾਅਦ ਤੁਹਾਡੇ ${card} ਤੇ ਖ਼ਰਚ`,
    none: (card) => `ਪਿਛਲੇ ਬਿੱਲ ਤੋਂ ਬਾਅਦ ਤੁਹਾਡੇ ${card} ਤੇ ਕੁਝ ਨਹੀਂ ਖ਼ਰੀਦਿਆ।`,
  },
  afterBill: {
    after: 'ਕਾਰਡ ਬਿੱਲ ਭਰਨ ਤੋਂ ਬਾਅਦ ਬੈਂਕ ਵਿੱਚ ਰਹਿਣਗੇ',
    bill: (n, on) => `ਬਿੱਲ ${rupees(n)} ਦਾ ਹੈ, ${on} ਤੱਕ।`,
  },
  afterCard: {
    after: 'ਕਾਰਡ ਦੀ ਸਾਰੀ ਬਕਾਇਆ ਰਕਮ ਭਰਨ ਤੋਂ ਬਾਅਦ ਬੈਂਕ ਵਿੱਚ ਰਹਿਣਗੇ',
    bill: (n, on) => `${on} ਤੱਕ ਕਾਰਡ ਦੇ ਸਿਰਫ਼ ${rupees(n)} ਹੀ ਭਰਨੇ ਜ਼ਰੂਰੀ ਹਨ।`,
    card: 'ਕਾਰਡ ਦਾ ਕੁੱਲ ਬਕਾਇਆ',
  },
};
