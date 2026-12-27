import { count, rupees } from '../core/format.ts';
import type { Kind } from '../core/merchants.ts';
import type { Lang } from '../core/types.ts';

const ORDERS: Kind[] = ['food_app', 'quick', 'online'];
const pays = (one: { order: string; ride: string; pay: string }) => (kind: Kind, n: number) => `${n} ${ORDERS.includes(kind) ? one.order : kind === 'cab' ? one.ride : one.pay}`;

/** Where the month's money went: kinds of places, and the places themselves. */
const en = {
  title: 'Where it went',
  all: 'See every place',
  none: 'Nothing spent yet this month',
  spentIn: (month: string) => `spent in ${month}`,
  kinds: {
    food_app: 'Food apps', eating_out: 'Eating out', quick: 'Delivered groceries', grocery: 'Grocery shops', online: 'Online shopping', store: 'Shops', cab: 'Cabs and autos',
    travel: 'Travel', fuel: 'Fuel', health: 'Health', fun: 'Movies and fun', subscription: 'Subscriptions', bills: 'Bills', finance: 'Loans and insurance', person: 'People', cash: 'Cash', local: 'Other places',
  } as Record<Kind, string>,
  times: (kind: Kind, n: number) => count(n, ORDERS.includes(kind) ? 'order' : kind === 'cab' ? 'ride' : 'payment'),
  most: (name: string, total: number, times: string) => `Of shops and apps, ${name} got the most: ${rupees(total)} in ${times}.`,
  each: (times: string, n: number) => `${times}, about ${rupees(n)} each`,
  line: (name: string, total: number, times: string) => `${name} ${rupees(total)}, ${times}`,
  outside: (n: number) => `${rupees(n)} of it has no budget.`,
  apart: 'People, cash and bills',
  regular: 'Regular payments',
  regularNote: 'Kept apart from your budgets',
  /** A refund, already taken off the payment. */
  back: (n: number) => `${rupees(n)} came back`,
  at: (place: string, when: string) => `spent on ${place} ${when}`,
};
export type WhereCopy = typeof en;

const hi: WhereCopy = {
  title: 'पैसा कहाँ गया',
  all: 'हर जगह देखें',
  none: 'इस महीने अभी कुछ ख़र्च नहीं हुआ',
  spentIn: (month) => `${month} में ख़र्च`,
  kinds: {
    food_app: 'फ़ूड ऐप', eating_out: 'बाहर खाना', quick: 'घर आया किराना', grocery: 'किराना दुकानें', online: 'ऑनलाइन शॉपिंग', store: 'दुकानें', cab: 'कैब और ऑटो',
    travel: 'सफ़र', fuel: 'पेट्रोल', health: 'सेहत', fun: 'फ़िल्में और मस्ती', subscription: 'सब्सक्रिप्शन', bills: 'बिल', finance: 'लोन और बीमा', person: 'लोग', cash: 'नकद', local: 'बाकी जगहें',
  },
  times: pays({ order: 'ऑर्डर', ride: 'राइड', pay: 'पेमेंट' }),
  most: (name, total, times) => `दुकानों और ऐप में सबसे ज़्यादा ${name} पर गए: ${times} में ${rupees(total)}।`,
  each: (times, n) => `${times}, हर बार क़रीब ${rupees(n)}`,
  line: (name, total, times) => `${name} ${rupees(total)}, ${times}`,
  outside: (n) => `इसमें से ${rupees(n)} किसी बजट में नहीं है।`,
  apart: 'लोग, नकद और बिल',
  regular: 'हर महीने के पेमेंट',
  regularNote: 'आपके बजट से अलग गिने जाते हैं',
  back: (n) => `${rupees(n)} वापस आए`,
  at: (place, when) => `${when} ${place} पर ख़र्च`,
};

const mr: WhereCopy = {
  title: 'पैसे कुठे गेले',
  all: 'सगळ्या जागा पाहा',
  none: 'या महिन्यात अजून काही खर्च नाही',
  spentIn: (month) => `${month}मध्ये खर्च`,
  kinds: {
    food_app: 'फूड ॲप', eating_out: 'बाहेर खाणं', quick: 'घरपोच किराणा', grocery: 'किराणा दुकानं', online: 'ऑनलाइन शॉपिंग', store: 'दुकानं', cab: 'कॅब आणि ऑटो',
    travel: 'प्रवास', fuel: 'पेट्रोल', health: 'आरोग्य', fun: 'सिनेमा आणि मजा', subscription: 'सबस्क्रिप्शन', bills: 'बिलं', finance: 'कर्ज आणि विमा', person: 'माणसं', cash: 'रोख', local: 'बाकी जागा',
  },
  times: pays({ order: 'ऑर्डर', ride: 'राइड', pay: 'पेमेंट' }),
  most: (name, total, times) => `दुकानं आणि ॲपमध्ये सर्वात जास्त ${name} वर गेले: ${times}, ${rupees(total)}.`,
  each: (times, n) => `${times}, दर वेळी साधारण ${rupees(n)}`,
  line: (name, total, times) => `${name} ${rupees(total)}, ${times}`,
  outside: (n) => `यातले ${rupees(n)} कोणत्याही बजेटमध्ये नाहीत.`,
  apart: 'माणसं, रोख आणि बिलं',
  regular: 'दर महिन्याचे पेमेंट',
  regularNote: 'तुमच्या बजेटपासून वेगळे मोजतो',
  back: (n) => `${rupees(n)} परत आले`,
  at: (place, when) => `${when} ${place} वर खर्च`,
};

export const whereCopy: Record<Lang, WhereCopy> = { 'en-IN': en, 'hi-IN': hi, 'mr-IN': mr };
