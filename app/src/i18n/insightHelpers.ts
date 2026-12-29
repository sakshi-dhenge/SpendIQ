import { longDate } from '../core/format.ts';
import type { Lang } from '../core/types.ts';
import { inEvery } from './every.ts';
import { categoryWords } from './words.ts';

export type InsightBudget = { budget: string; budgetName: string };
export const date = (day: string, lang: Lang) => longDate(new Date(`${day}T00:00:00`), lang);
export const words = (lang: Lang, b: InsightBudget) => categoryWords(lang, { id: b.budget, name: b.budgetName });

/** A bank prints "nach return charges". This is what it was for, and the first that fits wins. */
const FEES = [
  ['bounced', /bounce|return|dishono/i], ['late', /late/i], ['balance', /min.*bal|\bamb\b|non.?maint/i], ['sms', /\bsms\b/i], ['limit', /over.?limit/i], ['foreign', /forex|foreign|cross/i], ['interest', /interest|finance/i], ['cash', /atm|cash advance/i], ['card', /annual|renewal|joining|member/i],
] as const;

export const feeWords = inEvery<Record<(typeof FEES)[number][0], string>>('feeWords', {
  'en-IN': { bounced: 'for a payment that bounced', late: 'for paying late', balance: 'for a low balance', sms: 'for SMS alerts', limit: 'for going over the limit', foreign: 'for paying in foreign money', interest: 'in interest', cash: 'for taking out cash', card: 'for having the card' },
  'hi-IN': { bounced: 'बाउंस हुए पेमेंट का', late: 'देर से भरने का', balance: 'कम बैलेंस का', sms: 'SMS अलर्ट का', limit: 'लिमिट पार करने का', foreign: 'विदेशी पेमेंट का', interest: 'ब्याज का', cash: 'कैश निकालने का', card: 'कार्ड रखने का' },
  'mr-IN': { bounced: 'बाउन्स झालेल्या पेमेंटचा', late: 'उशिरा भरल्याचा', balance: 'कमी बॅलन्सचा', sms: 'SMS अलर्टचा', limit: 'लिमिट ओलांडल्याचा', foreign: 'परदेशी पेमेंटचा', interest: 'व्याजाचा', cash: 'कॅश काढल्याचा', card: 'कार्ड ठेवल्याचा' },
});

/** In the words of `feeWords`, or as the bank wrote it. */
export const feeFor = (name: string, lang: Lang) => { const fee = FEES.find(([, is]) => is.test(name)); return fee ? feeWords[lang][fee[0]] : name.replace(/^Bank charges, /, ''); };
