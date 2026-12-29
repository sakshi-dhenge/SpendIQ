import { rupees } from '../../core/format.ts';
import type { shareCopy as Copy } from '../shared.ts';

export const shareCopy: (typeof Copy)['en-IN'] = {
  compare: (item, price) => (price ? `${rupees(price)} ਵਿੱਚ · ਅਜਿਹੇ ਹੀ ${item} ਦੇ ਭਾਅ` : `${item} ਦੇ ਭਾਅ ਮਿਲਾਓ`),
  lowest: 'ਮੈਨੂੰ ਇਹੀ ਸਭ ਤੋਂ ਘੱਟ ਭਾਅ ਮਿਲਿਆ।',
  others: (n, shop) => `ਸਭ ਤੋਂ ਨੇੜਲਾ ਭਾਅ ${shop} ਤੇ ${rupees(n)} ਹੈ।`,
  less: (n) => `ਤੁਹਾਡੇ ਭੇਜੇ ਭਾਅ ਨਾਲੋਂ ਇਹ ${rupees(n)} ਘੱਟ ਹੈ।`,
  ask: 'ਕਿਸ ਚੀਜ਼ ਤੇ ਨਜ਼ਰ ਹੈ, ਅਤੇ ਉਹ ਕਿੰਨੇ ਦੀ ਹੈ?',
};
