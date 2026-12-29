import { rupees } from '../../core/format.ts';
import type { didCopy as Copy } from '../did.ts';

export const didCopy: (typeof Copy)['en-IN'] = {
  undo: 'ਵਾਪਸ ਲਓ',
  done: 'ਹੋ ਗਿਆ',
  keeping: (name) => `${name} ਚਾਲੂ ਰਹੇਗਾ`,
  cancelled: (name) => `${name} ਬਾਰੇ ਹੁਣ ਯਾਦ ਨਹੀਂ ਕਰਵਾਵਾਂਗਾ`,
  later: 'ਮੈਂ ਬਾਅਦ ਵਿੱਚ ਦੁਬਾਰਾ ਪੁੱਛਾਂਗਾ',
  budgets: 'ਤੁਹਾਡੇ ਬਜਟ ਹੁਣ ਤੁਹਾਡੇ ਅਸਲੀ ਖ਼ਰਚ ਮੁਤਾਬਕ ਹਨ',
  bought: (n, budget) => `${budget} ਵਿੱਚ ${rupees(n)} ਜੁੜ ਗਏ`,
  stays: (n, budget) => `${rupees(n)} ${budget} ਵਿੱਚ ਹੀ ਰਹੇ`,
  again: 'ਸੈਂਪਲ ਮਹੀਨਾ ਦੁਬਾਰਾ ਸ਼ੁਰੂ ਹੋ ਗਿਆ',
  wipes: 'ਇਸ ਵਿੱਚ ਜੋ ਤੁਸੀਂ ਬਦਲਿਆ ਸੀ, ਉਹ ਚਲਾ ਜਾਵੇਗਾ।',
  restart: 'ਦੁਬਾਰਾ ਸ਼ੁਰੂ ਕਰੋ',
};
