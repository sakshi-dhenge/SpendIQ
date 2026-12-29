import { rupees } from '../core/format.ts';
import { inEvery } from './every.ts';

export const monthlyCopy = inEvery<{ noDaily: string; below: (n: number) => string; unsure: string }>('monthlyCopy', {
  'en-IN': {
    noDaily: 'There’s no daily limit.',
    below: (n) => `only payments below ${rupees(n)}`,
    unsure: 'I can’t answer that by myself yet. Ask me about your payments, budgets or goal.',
  },
  'hi-IN': {
    noDaily: 'हर दिन के खर्च की कोई सीमा नहीं है।',
    below: (n) => `सिर्फ़ ${rupees(n)} से कम के पेमेंट`,
    unsure: 'अभी मैं अपने आप इसका जवाब नहीं दे सकता। अपने पेमेंट, बजट या लक्ष्य के बारे में पूछिए।',
  },
  'mr-IN': {
    noDaily: 'रोजच्या खर्चाला वेगळी मर्यादा नाही.',
    below: (n) => `फक्त ${rupees(n)} पेक्षा कमी रकमेची पेमेंट्स`,
    unsure: 'अजून मला स्वतःहून याचं उत्तर देता येत नाही. तुमचे पेमेंट, बजेट किंवा ध्येय याबद्दल विचारा.',
  },
});
