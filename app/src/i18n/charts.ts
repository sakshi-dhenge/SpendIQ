import type { Form } from '../features/talk/chart.ts';
import { inEvery } from './every.ts';

/** The button on a picture, and the ways it offers. A name has to fit under a small icon. */
export const wayCopy = inEvery<{ other: string; /** On a bar that is much larger than the rest. */ cut: string; /** The columns of a table to either side. */ before: string; after: string; name: Record<Exclude<Form, 'none'>, string> }>('wayCopy', {
  'en-IN': { other: 'Show it another way', cut: 'Drawn shorter to fit', before: 'Columns before', after: 'Columns after', name: { bars: 'Bars', line: 'Line', parts: 'Parts', pie: 'Pie', table: 'Table', calendar: 'Calendar', steps: 'Changes', list: 'List' } },
  'hi-IN': { other: 'दूसरी तरह दिखाएँ', cut: 'जगह के लिए छोटा दिखाया है', before: 'पहले के कॉलम', after: 'आगे के कॉलम', name: { bars: 'बार', line: 'लाइन', parts: 'हिस्से', pie: 'पाई', table: 'टेबल', calendar: 'कैलेंडर', steps: 'बदलाव', list: 'लिस्ट' } },
  'mr-IN': { other: 'वेगळ्या प्रकारे दाखवा', cut: 'जागेसाठी लहान दाखवले आहे', before: 'आधीचे कॉलम', after: 'पुढचे कॉलम', name: { bars: 'बार', line: 'लाइन', parts: 'भाग', pie: 'पाय', table: 'टेबल', calendar: 'कॅलेंडर', steps: 'बदल', list: 'यादी' } },
});
