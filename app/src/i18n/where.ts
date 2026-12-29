import { count, rupees } from '../core/format.ts';
import type { Apart, Kind } from '../core/merchants.ts';
import type { Lang } from '../core/types.ts';
import type { Loose } from '../core/where.ts';
import { mr as joined } from './words.ts';

const ORDERS: Kind[] = ['food_app', 'quick', 'online'];
const pays = (one: { order: string; ride: string; pay: string }) => (kind: Kind, n: number) => `${n} ${ORDERS.includes(kind) ? one.order : kind === 'cab' ? one.ride : one.pay}`;

/** Where the month's money went: kinds of places, and the places themselves. */
const en = {
  title: 'Where it went',
  all: 'See every place',
  /** The parts too small for a line of their own. */
  rest: 'Everything else',
  none: 'Nothing spent yet this month',
  spentIn: (month: string) => `spent in ${month}`,
  times: (kind: Kind, n: number) => count(n, ORDERS.includes(kind) ? 'order' : kind === 'cab' ? 'ride' : 'payment'),
  most: (name: string, total: number, times: string) => `Of shops and apps, ${name} got the most: ${rupees(total)} in ${times}.`,
  line: (name: string, total: number, times: string) => `${name} ${rupees(total)}, ${times}`,
  loose: { health: 'Health', fun: 'Movies and fun', bills: 'Bills', people: 'People', cash: 'Cash', local: 'Other shops', unsorted: 'Not sorted yet' } as Record<Loose, string>,
  /** The kind of place, in front of how often: "App, 6 orders". */
  tag: {
    food_app: 'App', eating_out: 'Eating out', quick: 'Delivered', grocery: 'Shop', online: 'Online', store: 'Shop', cab: 'Ride', travel: 'Travel', fuel: 'Fuel', health: '', fun: '', subscription: 'Subscription',
    bills: 'Bill', loan: 'Repayment', insurance: 'Premium', invest: 'Investment', person: '', cash: '', local: '',
  } as Record<Kind, string>,
  outside: (n: number) => `${rupees(n)} of this is outside your budgets.`,
  move: { to: (name: string) => `Move ${name} to`, none: 'No budget', done: (name: string, to?: string) => (to ? `${name} is in ${to} now, and will be next time.` : `${name} doesn’t count in any budget now.`), hint: 'Tap one to say what it is, and I’ll remember it.', ai: 'sorted by AI' },
  /** The card that a payment opens. `once` is for a person, who can be paid for many things. */
  sheet: { other: 'Other', none: 'No budget', invest: 'Invested', loan: 'Loan', insurance: 'Insurance', once: (to: string) => `This one is in ${to} now.`, earlier: (n: number) => `And ${n} earlier`, split: 'Split with others', less: 'One person fewer', more: 'One person more' },
  apartTitle: 'Kept apart',
  apartNote: 'These payments aren’t included in spending.',
  apart: { goal: 'Paid for your goal', invest: 'Invested', loan: 'EMIs and loans', insurance: 'Insurance', subscription: 'Regular payments' } as Record<Apart, string>,
  paidFor: { invest: (when: string) => `invested ${when}`, loan: (when: string) => `paid towards EMIs and loans ${when}`, insurance: (when: string) => `paid for insurance ${when}` },
  included: 'Included in spending',
  manage: 'See upcoming payments',
  /** A refund, already taken off the payment. */
  back: (n: number) => `${rupees(n)} came back`,
  at: (place: string, when: string) => `spent on ${place} ${when}`,
};
export type WhereCopy = typeof en;

const hi: WhereCopy = {
  title: 'पैसा कहाँ गया',
  all: 'हर जगह देखें',
  rest: 'बाकी सब',
  none: 'इस महीने अभी कुछ खर्च नहीं हुआ',
  spentIn: (month) => `${month} में खर्च`,
  times: pays({ order: 'ऑर्डर', ride: 'राइड', pay: 'पेमेंट' }),
  most: (name, total, times) => `दुकानों और ऐप में सबसे ज़्यादा ${name} पर गए: ${times} में ${rupees(total)}।`,
  line: (name, total, times) => `${name} ${rupees(total)}, ${times}`,
  loose: { health: 'सेहत', fun: 'फ़िल्में और मस्ती', bills: 'बिल', people: 'लोग', cash: 'नकद', local: 'बाकी दुकानें', unsorted: 'अभी तय नहीं' },
  tag: {
    food_app: 'ऐप', eating_out: 'बाहर खाना', quick: 'घर पर', grocery: 'दुकान', online: 'ऑनलाइन', store: 'दुकान', cab: 'सवारी', travel: 'सफ़र', fuel: 'पेट्रोल', health: '', fun: '', subscription: 'सब्सक्रिप्शन',
    bills: 'बिल', loan: 'किस्त', insurance: 'प्रीमियम', invest: 'निवेश', person: '', cash: '', local: '',
  },
  outside: (n) => `इसमें से ${rupees(n)} आपके बजट से बाहर हैं।`,
  move: { to: (name) => `${name} को यहाँ रखें`, none: 'कोई बजट नहीं', done: (name, to) => (to ? `${name} अब ${to} में है, और आगे भी वहीं रहेगा।` : `${name} अब किसी बजट में नहीं गिना जाएगा।`), hint: 'किसी पर टैप करके बताएँ कि वह क्या है। मैं याद रखूँगी।', ai: 'AI ने छाँटा' },
  sheet: { other: 'बाकी', none: 'बजट नहीं', invest: 'निवेश', loan: 'लोन', insurance: 'बीमा', once: (to) => `यह पेमेंट अब ${to} में है।`, earlier: (n) => `और ${n}, इनसे पहले के`, split: 'औरों के साथ बाँटा', less: 'एक व्यक्ति कम', more: 'एक व्यक्ति ज़्यादा' },
  apartTitle: 'खर्च से अलग',
  apartNote: 'ये पेमेंट खर्च में नहीं गिने जाते।',
  apart: { goal: 'आपके लक्ष्य के लिए दिए', invest: 'निवेश', loan: 'ईएमआई और लोन', insurance: 'बीमा', subscription: 'नियमित पेमेंट' },
  paidFor: { invest: (when) => `${when} निवेश किए`, loan: (when) => `${when} ईएमआई और लोन में गए`, insurance: (when) => `${when} बीमे के लिए दिए` },
  included: 'खर्च में शामिल',
  manage: 'आने वाले पेमेंट देखें',
  back: (n) => `${rupees(n)} वापस आए`,
  at: (place, when) => `${when} ${place} पर खर्च`,
};

const mr: WhereCopy = {
  title: 'पैसे कुठे गेले',
  all: 'सगळ्या जागा पाहा',
  rest: 'बाकी सगळं',
  none: 'या महिन्यात अजून काही खर्च नाही',
  spentIn: (month) => `${joined(month, 'मध्ये')} खर्च`,
  times: (kind, n) => `${n} ${ORDERS.includes(kind) ? (n === 1 ? 'ऑर्डर' : 'ऑर्डर्स') : kind === 'cab' ? (n === 1 ? 'राइड' : 'राइड्स') : (n === 1 ? 'पेमेंट' : 'पेमेंट्स')}`,
  most: (name, total, times) => `दुकानं आणि ॲपमध्ये सर्वात जास्त ${name} वर गेले: ${times}, ${rupees(total)}.`,
  line: (name, total, times) => `${name} ${rupees(total)}, ${times}`,
  loose: { health: 'आरोग्य', fun: 'सिनेमा आणि मजा', bills: 'बिलं', people: 'लोक', cash: 'रोख', local: 'बाकी दुकानं', unsorted: 'अजून ठरलं नाही' },
  tag: {
    food_app: 'ॲप', eating_out: 'बाहेर खाणं', quick: 'घरपोच', grocery: 'दुकान', online: 'ऑनलाइन', store: 'दुकान', cab: 'राइड', travel: 'प्रवास', fuel: 'पेट्रोल', health: '', fun: '', subscription: 'सबस्क्रिप्शन',
    bills: 'बिल', loan: 'हप्ता', insurance: 'प्रीमियम', invest: 'गुंतवणूक', person: '', cash: '', local: '',
  },
  outside: (n) => `यातले ${rupees(n)} तुमच्या बजेटबाहेर आहेत.`,
  move: { to: (name) => `${name} इथे ठेवा`, none: 'बजेट नाही', done: (name, to) => (to ? `${name} आता ${to} मध्ये आहे, आणि पुढेही तिथेच राहील.` : `${name} आता कोणत्याही बजेटमध्ये मोजलं जाणार नाही.`), hint: 'एखाद्यावर टॅप करून ते काय आहे ते सांगा. मी लक्षात ठेवेन.', ai: 'AI ने लावलं' },
  sheet: { other: 'बाकी', none: 'बजेट नाही', invest: 'गुंतवणूक', loan: 'कर्ज', insurance: 'विमा', once: (to) => `हे पेमेंट आता ${to} मध्ये आहे.`, earlier: (n) => `आणखी ${n}, याआधीचे`, split: 'इतरांसोबत वाटलं', less: 'एक जण कमी', more: 'एक जण जास्त' },
  apartTitle: 'खर्चापासून वेगळे',
  apartNote: 'हे पैसे खर्चात मोजलेले नाहीत.',
  apart: { goal: 'तुमच्या ध्येयासाठी दिले', invest: 'गुंतवणूक', loan: 'ईएमआय आणि कर्ज', insurance: 'विमा', subscription: 'नियमित पेमेंट्स' },
  paidFor: { invest: (when) => `${when} गुंतवले`, loan: (when) => `${when} ईएमआय आणि कर्जासाठी भरले`, insurance: (when) => `${when} विम्यासाठी भरले` },
  included: 'खर्चात समाविष्ट',
  manage: 'पुढची पेमेंट्स पाहा',
  back: (n) => `${rupees(n)} परत आले`,
  at: (place, when) => `${when} ${place} वर खर्च`,
};

export const whereCopy: Record<Lang, WhereCopy> = { 'en-IN': en, 'hi-IN': hi, 'mr-IN': mr };
