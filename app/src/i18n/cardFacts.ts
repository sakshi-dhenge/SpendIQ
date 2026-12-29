import { rupees } from '../core/format.ts';
import { mr } from './words.ts';
import { inEvery } from './every.ts';

/** One card, or one part of it: what is owed, the least that can be paid, what is still free on it, and what was bought since its bill. */
const en = {
  name: (bank: string) => `${bank} card`,
  owed: {
    after: (card: string) => `is owed on your ${card}`, none: (card: string) => `Nothing is owed on your ${card}.`, paid: (n: number) => `Its last bill, ${rupees(n)}, is paid.`,
    due: (n: number, on: string) => `${rupees(n)} of it is due on ${on}.`,
  },
  minimum: {
    after: (card: string) => `is the least you can pay on your ${card}`, bill: (n: number, on: string) => `The whole bill is ${rupees(n)}, due on ${on}. Pay all of it, and no interest is added.`,
    unknown: 'The bank’s message didn’t say the minimum.', none: 'No card bill is waiting to be paid.',
  },
  limit: { after: (card: string) => `can still be used on your ${card}`, said: (on: string) => `The bank said so on ${on}.`, unknown: (card: string) => `The bank hasn’t said how much of the limit is free on your ${card}.`, line: (card: string, n: number) => `${card}: ${rupees(n)}` },
  since: { after: (card: string) => `on your ${card} since its last bill`, none: (card: string) => `Nothing was bought on your ${card} since its last bill.` },
  afterBill: { after: 'stays in the bank after the card bill', bill: (n: number, on: string) => `The bill is ${rupees(n)}, by ${on}.` },
  afterCard: { after: 'stays in the bank after the whole card is paid', bill: (n: number, on: string) => `Only ${rupees(n)} of the card has to be paid by ${on}.`, card: 'All of the card' },
};
type Copy = typeof en;
const hi: Copy = {
  name: (bank) => `${bank} कार्ड`,
  owed: {
    after: (card) => `${card} पर बाकी हैं`, none: (card) => `${card} पर कुछ बाकी नहीं है।`, paid: (n) => `इसका पिछला बिल, ${rupees(n)}, भर दिया गया है।`,
    due: (n, on) => `इसमें से ${rupees(n)} ${on} तक भरने हैं।`,
  },
  minimum: {
    after: (card) => `${card} पर कम से कम भरने हैं`, bill: (n, on) => `पूरा बिल ${rupees(n)} है, ${on} तक। पूरा भरने पर ब्याज नहीं लगता।`,
    unknown: 'बैंक के मैसेज में मिनिमम नहीं लिखा था।', none: 'कार्ड का कोई बिल बाकी नहीं है।',
  },
  limit: { after: (card) => `${card} पर अभी और इस्तेमाल हो सकते हैं`, said: (on) => `बैंक ने यह ${on} को बताया था।`, unknown: (card) => `${card} पर कितनी लिमिट बाकी है, यह बैंक ने नहीं बताया।`, line: (card, n) => `${card}: ${rupees(n)}` },
  since: { after: (card) => `पिछले बिल के बाद ${card} से खर्च`, none: (card) => `पिछले बिल के बाद ${card} से कुछ नहीं खरीदा।` },
  afterBill: { after: 'कार्ड का बिल भरने के बाद बैंक में बचेंगे', bill: (n, on) => `बिल ${rupees(n)} का है, ${on} तक।` },
  afterCard: { after: 'पूरा कार्ड भरने के बाद बैंक में बचेंगे', bill: (n, on) => `${on} तक कार्ड के सिर्फ़ ${rupees(n)} भरने ज़रूरी हैं।`, card: 'पूरा कार्ड' },
};
const mrCopy: Copy = {
  name: (bank) => `${bank} कार्ड`,
  owed: {
    after: (card) => `${mr(card, 'वर')} बाकी आहेत`, none: (card) => `${mr(card, 'वर')} काहीच बाकी नाही.`, paid: (n) => `त्याचं मागचं बिल, ${rupees(n)}, भरलं आहे.`,
    due: (n, on) => `त्यातले ${rupees(n)} ${mr(on, 'पर्यंत')} भरायचे आहेत.`,
  },
  minimum: {
    after: (card) => `${mr(card, 'वर')} कमीत कमी भरायचे आहेत`, bill: (n, on) => `पूर्ण बिल ${rupees(n)} आहे, ${mr(on, 'पर्यंत')}. पूर्ण भरलं तर व्याज लागत नाही.`,
    unknown: 'बँकेच्या मेसेजमध्ये मिनिमम लिहिलं नव्हतं.', none: 'कार्डचं कोणतंही बिल बाकी नाही.',
  },
  limit: { after: (card) => `${mr(card, 'वर')} अजून वापरता येतील`, said: (on) => `बँकेने हे ${mr(on, 'ला')} सांगितलं.`, unknown: (card) => `${mr(card, 'वर')} किती लिमिट उरली आहे ते बँकेने सांगितलेलं नाही.`, line: (card, n) => `${card}: ${rupees(n)}` },
  since: { after: (card) => `मागच्या बिलानंतर ${mr(card, 'वर')} खर्च`, none: (card) => `मागच्या बिलानंतर ${mr(card, 'वर')} काही घेतलं नाही.` },
  afterBill: { after: 'कार्डचं बिल भरल्यावर बँकेत उरतील', bill: (n, on) => `बिल ${rupees(n)} चं आहे, ${mr(on, 'पर्यंत')}.` },
  afterCard: { after: 'पूर्ण कार्ड भरल्यावर बँकेत उरतील', bill: (n, on) => `${mr(on, 'पर्यंत')} कार्डचे फक्त ${rupees(n)} भरणं गरजेचं आहे.`, card: 'पूर्ण कार्ड' },
};
export const cardFactCopy = inEvery<Copy>('cardFactCopy', { 'en-IN': en, 'hi-IN': hi, 'mr-IN': mrCopy });
