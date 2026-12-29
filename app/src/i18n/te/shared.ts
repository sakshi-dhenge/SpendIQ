import { rupees } from '../../core/format.ts';
import type { shareCopy as Copy } from '../shared.ts';
import { te } from './ends.ts';

export const shareCopy: (typeof Copy)['en-IN'] = {
  compare: (item, price) => (price ? `${te(rupees(price), 'కి')} · ఇలాంటి ${item} ధరలు పోల్చండి` : `${item} ధరలు పోల్చండి`),
  lowest: 'నాకు దొరికినవాటిలో ఇదే తక్కువ.',
  others: (n, shop) => `దగ్గరి ధర ${te(shop, 'లో')} ${rupees(n)}.`,
  less: (n) => `మీరు పంపిన ధర కంటే ఇది ${rupees(n)} తక్కువ.`,
  ask: 'ఏం చూస్తున్నారు, దాని ధర ఎంత?',
};
