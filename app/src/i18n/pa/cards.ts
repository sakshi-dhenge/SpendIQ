import { rupees } from '../../core/format.ts';
import type { cardsCopy as Copy, cardWord as Word } from '../cards.ts';

export const cardsCopy: (typeof Copy)['en-IN'] = {
  pay: (card, back) => `${card} ਤੋਂ ਪੇਮੈਂਟ ਕਰੋ। ਲਗਭਗ ${rupees(back)} ਵਾਪਸ।`,
  which: (bank) => `ਇਹ ਕਿਹੜਾ ${bank} ਹੈ?`,
  whichNote: 'ਫਿਰ ਮੈਂ ਦੱਸ ਸਕਾਂਗੀ ਕਿ ਇਸ ਤੋਂ ਕਿੰਨਾ ਵਾਪਸ ਮਿਲਦਾ ਹੈ।',
  other: 'ਕੋਈ ਹੋਰ',
  another: (bank) => `ਕੋਈ ਹੋਰ ${bank}`,
  unknown: 'ਇਸ ਤੋਂ ਕਿੰਨਾ ਵਾਪਸ ਮਿਲਦਾ ਹੈ, ਇਹ ਮੈਨੂੰ ਨਹੀਂ ਪਤਾ।',
  gives: 'ਕਿੰਨਾ ਵਾਪਸ ਮਿਲਦਾ ਹੈ',
  where: { online: 'ਆਨਲਾਈਨ', shops: 'ਦੁਕਾਨਾਂ ਵਿੱਚ', eat: 'ਖਾਣਾ ਅਤੇ ਰਾਸ਼ਨ', rest: 'ਬਾਕੀ ਸਭ ਤੇ' },
  upTo: (n) => `ਮਹੀਨੇ ਵਿੱਚ ${rupees(n)} ਤੱਕ`,
  from: (n) => `${rupees(n)} ਜਾਂ ਵੱਧ ਦੇ ਆਰਡਰ ’ਤੇ`,
  none: 'ਜਿੱਥੇ ਤੁਹਾਡਾ ਖ਼ਰਚ ਹੁੰਦਾ ਹੈ, ਉੱਥੇ ਕੁਝ ਵਾਧੂ ਨਹੀਂ ਮਿਲਦਾ।',
  source: (site, when, bank) => (bank ? `${site} ਤੋਂ, ${when} ਵਿੱਚ ਵੇਖਿਆ।` : `${site} ਤੋਂ, ਬੈਂਕ ਦੀ ਸਾਈਟ ਤੋਂ ਨਹੀਂ। ${when} ਵਿੱਚ ਵੇਖਿਆ।`),
};

export const cardWord: (typeof Word)['en-IN'] = 'ਕਾਰਡ';
