import type { Ledger } from '../core/ask.ts';
import { longDate, monthName, rupees, weekdayName } from '../core/format.ts';
import { placeFor, type Kind } from '../core/merchants.ts';
import { monthsOf } from '../core/months.ts';
import { DAY_PARTS, draw, monthsBack, REST, type Drawn, type Money, type Mover, type Part } from '../core/screen.ts';
import type { Lang } from '../core/types.ts';
import type { Loose } from '../core/where.ts';
import { numerals } from '../services/parse.ts';
import { planCopy, whenWords } from './plan.ts';
import { whereCopy } from './where.ts';
import { categoryWords, mr as joined } from './words.ts';

type DayPart = (typeof DAY_PARTS)[number];
type Reason = { more: boolean; count: number; before: number };

/** Under this, two months were the same to anybody living them. */
const SAME = 100;

const EN_ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ');
const EN_TENS = 'twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
const NUMERAL: Record<Lang, (n: number) => string> = {
  'en-IN': (n) => EN_ONES[n] ?? EN_TENS[Math.floor(n / 10) - 2] + (n % 10 ? `-${EN_ONES[n % 10]}` : ''),
  'hi-IN': (n) => numerals.hi[n],
  'mr-IN': (n) => numerals.mr[n],
};
const SCALES = [10_000_000, 100_000, 1000, 100];
const SCALE: Record<Lang, readonly string[]> = { 'en-IN': [' crore', ' lakh', ' thousand', ' hundred'], 'hi-IN': [' करोड़', ' लाख', ' हज़ार', ' सौ'], 'mr-IN': [' कोटी', ' लाख', ' हजार', 'शे'] };
/** One and a half, two and a half, and then "and a half" for the rest. */
const HALF: Record<Lang, readonly [string, string, (k: string) => string]> = {
  'en-IN': ['one and a half', 'two and a half', (k) => `${k} and a half`], 'hi-IN': ['डेढ़', 'ढाई', (k) => `साढ़े ${k}`], 'mr-IN': ['दीड', 'अडीच', (k) => `साडे${k}`],
};

/** A whole number as it is said: 1,800 is "eighteen hundred", 2,500 is "ढाई हज़ार" and 350 is "साडेतीनशे". */
function numberWords(n: number, lang: Lang): string {
  if (n < 100) return NUMERAL[lang](n);
  if (n === 100 && lang === 'mr-IN') return 'शंभर';
  const inHundreds = n < 3000 && n % 1000 !== 0 && n % 500 !== 0;
  const i = SCALES.findIndex((scale) => n >= scale && !(inHundreds && scale === 1000));
  const [scale, name] = [SCALES[i], SCALE[lang][i]];
  const k = Math.floor(n / scale);
  if ((n / scale) % 1 === 0.5 && k < 100 && !(lang === 'en-IN' && scale === 100)) return `${k <= 2 ? HALF[lang][k - 1] : HALF[lang][2](NUMERAL[lang](k))}${name}`;
  const rest = n % scale;
  return `${numberWords(k, lang)}${name}${rest ? ` ${numberWords(rest, lang)}` : ''}`;
}

const STEPS: [below: number, step: number][] = [[100, 10], [400, 50], [3000, 100], [10_000, 500], [100_000, 1000], [1_000_000, 10_000], [Infinity, 100_000]];
const ABOUT: Record<Lang, (n: string) => string> = { 'en-IN': (n) => `about ${n}`, 'hi-IN': (n) => `क़रीब ${n}`, 'mr-IN': (n) => `साधारण ${n}` };
const RUPEES: Record<Lang, string> = { 'en-IN': 'rupees', 'hi-IN': 'रुपये', 'mr-IN': 'रुपये' };
/** An amount the way people say one aloud: 5,160 is "about five thousand rupees". */
export function spokenRupees(n: number, lang: Lang): string {
  const step = n < 10 ? 1 : STEPS.find(([below]) => n < below)![1];
  const round = Math.round(n / step) * step;
  const words = `${numberWords(round, lang)} ${RUPEES[lang]}`;
  return round === n ? words : ABOUT[lang](words);
}
const times = (n: number, lang: Lang) => (n < 100 ? NUMERAL[lang](n) : String(n));
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** What a kind of place is called: alone, and in the form its sentences need. In English that is the verb, in Hindi and Marathi "on it". */
type KindWords = Record<Kind, readonly [name: string, form: string]>;

const en = {
  /** Where money went. Hindi and Marathi bend the name, so a kind of place brings its own form. */
  to: (name: string, _on?: string) => name,
  rest: 'Everything else',
  unsorted: ['Payments I couldn’t place', ''] as readonly [string, string],
  kinds: {
    food_app: ['Delivery apps', 'are'], eating_out: ['Eating out', 'is'], quick: ['Quick delivery', 'is'], grocery: ['Grocery shops', 'are'], online: ['Online shopping', 'is'], store: ['Shops', 'are'],
    cab: ['Cabs and autos', 'are'], travel: ['Travel', 'is'], fuel: ['Fuel', 'is'], health: ['Health', 'is'], fun: ['Movies and fun', 'are'], subscription: ['Subscriptions', 'are'], bills: ['Bills', 'are'],
    invest: ['Investments', 'are'], loan: ['Loan payments', 'are'], insurance: ['Insurance', 'is'], person: ['Money to people', 'is'], cash: ['Cash', 'is'], local: ['Other places', 'are'],
  } as KindWords,
  hours: { morning: 'Morning', afternoon: 'Afternoon', evening: 'Evening', night: 'Night', no_time: 'Time not known' } as Record<DayPart, string>,
  /** The same, as when something happens. */
  atHours: { morning: 'in the morning', afternoon: 'in the afternoon', evening: 'in the evening', night: 'at night', no_time: 'at a time I can’t see' } as Record<DayPart, string>,
  onDate: (date: string) => `on ${date}`,
  onWeekday: (day: string) => `on ${day}s`,
  names: (all: string[]) => `on ${all.join(' and ')}`,
  without: (what: string) => `without ${what}`,
  above: (n: number) => `only payments above ${rupees(n)}`,
  spent: (on: string | undefined, when: string) => `${on ?? 'spent'} ${when}`,
  payments: (n: number, on: string | undefined, when: string, above?: number) => `in ${n === 1 ? 'one payment' : `${n} payments`} ${above ? `above ${rupees(above)} ` : ''}${on ? `${on} ` : ''}${when}`,
  /** `than` is a date in this month's question, and a month's name for one that is over. `when` is only given for a month that is over. */
  versus: (more: boolean, on: string | undefined, than: string, when?: string) => [more ? 'more' : 'less', on ?? 'spent', when, when ? 'than in' : 'than by', than].filter(Boolean).join(' '),
  same: (than: string, over: boolean) => `the same as ${over ? 'in' : 'by'} ${than}`,
  aboutSame: 'That is about the same.',
  more: (n: number, more: boolean, than: string) => `${rupees(n)} ${more ? 'more' : 'less'} than by ${than}.`,
  /** Why the two months differ: the name of a place or a kind of place, and how often. */
  moved: (name: string, form: string | undefined, n: number, r: Reason) => `${name} ${form ?? 'is'} ${rupees(n)} ${r.more ? 'more' : 'less'}: ${en.often(r)}.`,
  alsoMoved: (name: string, form: string | undefined, n: number, more: boolean) => `${name} ${form ?? 'is'} ${rupees(n)} ${more ? 'more' : 'less'}.`,
  often: ({ more, count, before }: Reason, say: (n: number) => string = String) => {
    const t = (n: number) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${say(n)} times`);
    if (!before) return `${t(count)}, and not at all before`;
    if (!count) return `not at all, and ${t(before)} before`;
    return count === before ? `${t(count)} both times, but each one came to ${more ? 'more' : 'less'}` : `${t(count)}, it was ${before === 1 ? 'once' : say(before)}`;
  },
  spread: 'No one place explains it. It is many small changes.',
  notSeen: (month: string) => `I haven’t seen any of ${month}, so I can’t compare the two.`,
  partSeen: (month: string, from?: string) => (from ? `I’ve only seen ${month} from ${from}, so I can’t compare the two.` : `I haven’t seen all of ${month}, so I can’t compare the two.`),
  abroad: 'Some card payments were in another currency, so I can’t compare the two fairly.',
  most: (name: string, percent: number) => `${name} got the most, ${percent}% of it.`,
  mostAt: (when: string, percent: number) => `Most of it went ${when}: ${percent}% of it.`,
  biggestAt: (when: string, percent: number) => `The most went ${when}: ${percent}% of it.`,
  overHalf: (name: string, n: number, count: string) => `More than half went to ${name.toLowerCase()}: ${rupees(n)} in ${count}.`,
  allOf: (name: string, count: string) => `All of it was ${name}, in ${count}.`,
  largest: (name: string, n: number, date: string) => `The largest was ${name}, ${rupees(n)}, on ${date}.`,
  latest: (name: string, n: number, date: string) => `The latest was ${name}, ${rupees(n)}, on ${date}.`,
  shares: ['almost all of it', 'more than half of it', 'about half of it', 'about a third of it', 'about a quarter of it'],
  say: {
    total: (n: string, count: string, one: boolean) => `${n}, in ${count} ${one ? 'payment' : 'payments'}.`,
    than: (n: string, more: boolean) => `That’s ${n} ${more ? 'more' : 'less'} than last month by now.`,
    aboutSame: 'That’s about the same as last month by now.',
    inAll: (n: string) => `In all, ${n}.`,
    because: (more: boolean, kind: string, often: string) => `It’s ${more ? 'more' : 'less'}, mostly because of ${kind.toLowerCase()}: ${often}.`,
    spread: (more: boolean) => `It’s ${more ? 'more' : 'less'}, through many small changes and no single reason.`,
    difference: (n: string, more: boolean) => `In all, ${n} ${more ? 'more' : 'less'}.`,
    /** `share` is left out when it is small. */
    most: (name: string, share?: string) => `${name} got the most${share ? `, ${share}` : ''}.`,
    onePlace: (share?: string) => (share ? `One place got the most, ${share}.` : 'It went to many places, a little at each.'),
    overHalf: (kind: string) => `More than half went to ${kind.toLowerCase()}.`,
    at: (when: string, share?: string) => `The most went ${when}${share ? `, ${share}` : ''}.`,
    largest: (n: string) => `The largest one was ${n}.`,
  },
};
type Copy = Omit<typeof en, 'often'> & { often: (r: Reason, say?: (n: number) => string) => string };

const hi: Copy = {
  to: (name, on) => on ?? `${name} पर`,
  rest: 'बाकी सब',
  unsorted: ['जो पेमेंट पहचाने नहीं गए', 'उन पेमेंट में, जो पहचाने नहीं गए,'],
  kinds: {
    food_app: ['डिलीवरी ऐप', 'डिलीवरी ऐप पर'], eating_out: ['बाहर का खाना', 'बाहर खाने पर'], quick: ['झटपट डिलीवरी', 'झटपट डिलीवरी पर'], grocery: ['किराने की दुकानें', 'किराने की दुकानों पर'], online: ['ऑनलाइन शॉपिंग', 'ऑनलाइन शॉपिंग पर'], store: ['दुकानें', 'दुकानों पर'],
    cab: ['कैब और ऑटो', 'कैब और ऑटो पर'], travel: ['सफ़र', 'सफ़र पर'], fuel: ['पेट्रोल', 'पेट्रोल पर'], health: ['सेहत', 'सेहत पर'], fun: ['फ़िल्में और मस्ती', 'फ़िल्मों और मस्ती पर'], subscription: ['सब्सक्रिप्शन', 'सब्सक्रिप्शन पर'], bills: ['बिल', 'बिलों पर'],
    invest: ['निवेश', 'निवेश में'], loan: ['लोन की किस्तें', 'लोन की किस्तों में'], insurance: ['बीमा', 'बीमे पर'], person: ['लोगों को दिए पैसे', 'लोगों को'], cash: ['नकद', 'नकद में'], local: ['बाकी जगहें', 'बाकी जगहों पर'],
  },
  hours: { morning: 'सुबह', afternoon: 'दोपहर', evening: 'शाम', night: 'रात', no_time: 'समय पता नहीं' },
  atHours: { morning: 'सुबह', afternoon: 'दोपहर में', evening: 'शाम को', night: 'रात में', no_time: 'ऐसे समय पर जो दिखता नहीं' },
  onDate: (date) => `${date} को`,
  onWeekday: (day) => `${day} को`,
  names: (all) => `${all.join(' और ')} पर`,
  without: (what) => `${what} को छोड़कर`,
  above: (n) => `सिर्फ़ ${rupees(n)} से ऊपर के पेमेंट`,
  spent: (on, when) => `${when} ${on ?? 'ख़र्च'}`,
  payments: (n, on, when, above) => `${when} ${on ? `${on} ` : ''}${above ? `${rupees(above)} से ऊपर के ` : ''}${n} पेमेंट में`,
  versus: (more, on, than, when) => [than, when ? 'के मुक़ाबले' : 'तक के मुक़ाबले', when, on, more ? 'ज़्यादा' : 'कम'].filter(Boolean).join(' '),
  same: (than, over) => `${than} ${over ? '' : 'तक '}जितना ही`,
  aboutSame: 'यह लगभग उतना ही है।',
  more: (n, more, than) => `${than} तक के मुक़ाबले ${rupees(n)} ${more ? 'ज़्यादा' : 'कम'}।`,
  moved: (name, form, n, r) => `${form ?? `${name} पर`} ${rupees(n)} ${r.more ? 'ज़्यादा' : 'कम'}: ${hi.often(r)}।`,
  alsoMoved: (name, form, n, more) => `${form ?? `${name} पर`} ${rupees(n)} ${more ? 'ज़्यादा' : 'कम'}।`,
  often: ({ more, count, before }, say = String) => {
    const t = (n: number) => `${n === 1 ? 'एक' : say(n)} बार`;
    if (!before) return `${t(count)}, पहले एक बार भी नहीं`;
    if (!count) return `एक बार भी नहीं, पहले ${t(before)}`;
    return count === before ? `दोनों महीने ${t(count)}, पर हर बार ${more ? 'ज़्यादा' : 'कम'} का` : `${t(count)}, पहले ${t(before)}`;
  },
  spread: 'इसकी कोई एक वजह नहीं है, कई छोटे-छोटे बदलाव हैं।',
  notSeen: (month) => `${month} का कुछ नहीं दिखा, इसलिए दोनों की तुलना नहीं हो सकती।`,
  partSeen: (month, from) => `${month} ${from ? `सिर्फ़ ${from} से` : 'पूरा नहीं'} दिखता${from ? ' है' : ''}, इसलिए दोनों की तुलना नहीं हो सकती।`,
  abroad: 'कार्ड के कुछ पेमेंट दूसरी करेंसी में थे, इसलिए दोनों महीनों की सही तुलना नहीं हो सकती।',
  most: (to, percent) => `सबसे ज़्यादा ${to} गए, कुल का ${percent}%।`,
  mostAt: (when, percent) => `ज़्यादातर ख़र्च ${when} हुआ, कुल का ${percent}%।`,
  biggestAt: (when, percent) => `सबसे ज़्यादा ख़र्च ${when} हुआ, कुल का ${percent}%।`,
  overHalf: (to, n, count) => `आधे से ज़्यादा ${to} गए: ${count} में ${rupees(n)}।`,
  allOf: (name, count) => `सारा ख़र्च ${name} पर हुआ, ${count} में।`,
  largest: (name, n, date) => `सबसे बड़ा ${name}, ${rupees(n)}, ${date} को।`,
  latest: (name, n, date) => `सबसे नया ${name}, ${rupees(n)}, ${date} को।`,
  shares: ['लगभग पूरा', 'आधे से ज़्यादा', 'क़रीब आधा', 'क़रीब एक तिहाई', 'क़रीब एक चौथाई'],
  say: {
    total: (n, count) => `${n}, ${count} पेमेंट में।`,
    than: (n, more) => `पिछले महीने इस दिन तक से ${n} ${more ? 'ज़्यादा' : 'कम'}।`,
    aboutSame: 'पिछले महीने इस दिन तक भी लगभग इतना ही था।',
    inAll: (n) => `कुल मिलाकर ${n}।`,
    because: (more, kind, often) => `${more ? 'ज़्यादा' : 'कम'} हुआ है। सबसे बड़ी वजह, ${kind}: ${often}।`,
    spread: (more) => `${more ? 'ज़्यादा' : 'कम'} हुआ है, पर कोई एक वजह नहीं, कई छोटे बदलाव हैं।`,
    difference: (n, more) => `कुल मिलाकर ${n} ${more ? 'ज़्यादा' : 'कम'}।`,
    most: (to, share) => `सबसे ज़्यादा ${to} गया${share ? `, ${share}` : ''}।`,
    onePlace: (share) => (share ? `सबसे ज़्यादा एक ही जगह गया, ${share}।` : 'कई जगहों पर थोड़ा-थोड़ा गया।'),
    overHalf: (to) => `आधे से ज़्यादा ${to} गया।`,
    at: (when, share) => `सबसे ज़्यादा ख़र्च ${when} हुआ${share ? `, ${share}` : ''}।`,
    largest: (n) => `सबसे बड़ा ${n} का था।`,
  },
};

const mr: Copy = {
  to: (name, on) => on ?? joined(name, 'वर'),
  rest: 'बाकी सगळं',
  unsorted: ['ओळख न पटलेली पेमेंट्स', 'ओळख न पटलेल्या पेमेंट्सवर'],
  kinds: {
    food_app: ['डिलिव्हरी ॲप्स', 'डिलिव्हरी ॲप्सवर'], eating_out: ['बाहेरचं खाणं', 'बाहेर खाण्यावर'], quick: ['झटपट डिलिव्हरी', 'झटपट डिलिव्हरीवर'], grocery: ['किराणा दुकानं', 'किराणा दुकानांवर'], online: ['ऑनलाइन शॉपिंग', 'ऑनलाइन शॉपिंगवर'], store: ['दुकानं', 'दुकानांवर'],
    cab: ['कॅब आणि रिक्षा', 'कॅब आणि रिक्षावर'], travel: ['प्रवास', 'प्रवासावर'], fuel: ['पेट्रोल', 'पेट्रोलवर'], health: ['आरोग्य', 'आरोग्यावर'], fun: ['सिनेमा आणि मजा', 'सिनेमा आणि मजेवर'], subscription: ['सबस्क्रिप्शन', 'सबस्क्रिप्शनवर'], bills: ['बिलं', 'बिलांवर'],
    invest: ['गुंतवणूक', 'गुंतवणुकीत'], loan: ['कर्जाचे हप्ते', 'कर्जाच्या हप्त्यांवर'], insurance: ['विमा', 'विम्यावर'], person: ['लोकांना दिलेले पैसे', 'लोकांना'], cash: ['रोख', 'रोखीत'], local: ['बाकी ठिकाणं', 'बाकी ठिकाणी'],
  },
  hours: { morning: 'सकाळ', afternoon: 'दुपार', evening: 'संध्याकाळ', night: 'रात्र', no_time: 'वेळ माहीत नाही' },
  atHours: { morning: 'सकाळी', afternoon: 'दुपारी', evening: 'संध्याकाळी', night: 'रात्री', no_time: 'न दिसणाऱ्या वेळी' },
  onDate: (date) => joined(date, 'ला'),
  onWeekday: (day) => `${day}ी`,
  names: (all) => joined(all.join(' आणि '), 'वर'),
  without: (what) => `${what} सोडून`,
  above: (n) => `फक्त ${rupees(n)} च्या वरची पेमेंट्स`,
  spent: (on, when) => `${when} ${on ?? 'खर्च'}`,
  payments: (n, on, when, above) => `${when} ${on ? `${on} ` : ''}${above ? `${rupees(above)} च्या वरच्या ` : ''}${n} ${n === 1 ? 'पेमेंटमध्ये' : 'पेमेंट्समध्ये'}`,
  versus: (more, on, than, when) => [when ? joined(than, 'च्या') : joined(than, 'पर्यंतच्या'), 'तुलनेत', when, on, more ? 'जास्त' : 'कमी'].filter(Boolean).join(' '),
  same: (than, over) => (over ? `${joined(than, 'इतकाच')}` : `${joined(than, 'पर्यंत')} होता तितकाच`),
  aboutSame: 'हे साधारण तेवढंच आहे.',
  more: (n, more, than) => `${joined(than, 'पर्यंतच्या')} तुलनेत ${rupees(n)} ${more ? 'जास्त' : 'कमी'}.`,
  moved: (name, form, n, r) => `${form ?? joined(name, 'वर')} ${rupees(n)} ${r.more ? 'जास्त' : 'कमी'}: ${mr.often(r)}.`,
  alsoMoved: (name, form, n, more) => `${form ?? joined(name, 'वर')} ${rupees(n)} ${more ? 'जास्त' : 'कमी'}.`,
  often: ({ more, count, before }, say = String) => {
    const t = (n: number) => (n === 1 ? 'एकदा' : `${say(n)} वेळा`);
    if (!before) return `${t(count)}, आधी एकदाही नाही`;
    if (!count) return `एकदाही नाही, आधी ${t(before)}`;
    return count === before ? `दोन्ही महिन्यांत ${t(count)}, पण दर वेळी ${more ? 'जास्त' : 'कमी'}` : `${t(count)}, आधी ${t(before)}`;
  },
  spread: 'याचं एकच कारण नाही, बरेच छोटे बदल आहेत.',
  notSeen: (month) => `${joined(month, 'मधलं')} काही दिसलं नाही, त्यामुळे दोन्हींची तुलना करता येत नाही.`,
  partSeen: (month, from) => `${month} ${from ? `फक्त ${joined(from, 'पासून')} दिसतो` : 'पूर्ण दिसत नाही'}, त्यामुळे दोन्हींची तुलना करता येत नाही.`,
  abroad: 'कार्डची काही पेमेंट्स दुसऱ्या चलनात होती, त्यामुळे दोन्ही महिन्यांची नीट तुलना करता येत नाही.',
  most: (to, percent) => `सगळ्यात जास्त ${to} गेले, एकूण खर्चाच्या ${percent}%.`,
  mostAt: (when, percent) => `बहुतेक खर्च ${when} झाला, एकूण खर्चाच्या ${percent}%.`,
  biggestAt: (when, percent) => `सगळ्यात जास्त खर्च ${when} झाला, एकूण खर्चाच्या ${percent}%.`,
  overHalf: (to, n, count) => `अर्ध्याहून जास्त ${to} गेले: ${count}, ${rupees(n)}.`,
  allOf: (name, count) => `सगळा खर्च ${joined(name, 'वर')} झाला, ${count}.`,
  largest: (name, n, date) => `सगळ्यात मोठं ${name}, ${rupees(n)}, ${joined(date, 'ला')}.`,
  latest: (name, n, date) => `सगळ्यात नवीन ${name}, ${rupees(n)}, ${joined(date, 'ला')}.`,
  shares: ['जवळपास सगळा', 'अर्ध्याहून जास्त', 'साधारण अर्धा', 'साधारण एक तृतीयांश', 'साधारण एक चतुर्थांश'],
  say: {
    total: (n, count, one) => `${n}, ${count} ${one ? 'पेमेंटमध्ये' : 'पेमेंट्समध्ये'}.`,
    than: (n, more) => `मागच्या महिन्यात या दिवसापर्यंत होते त्यापेक्षा ${n} ${more ? 'जास्त' : 'कमी'}.`,
    aboutSame: 'मागच्या महिन्यातही या दिवसापर्यंत साधारण एवढेच होते.',
    inAll: (n) => `एकूण ${n}.`,
    because: (more, kind, often) => `खर्च ${more ? 'जास्त' : 'कमी'} झाला आहे. मुख्य कारण म्हणजे ${kind}: ${often}.`,
    spread: (more) => `खर्च ${more ? 'जास्त' : 'कमी'} झाला आहे, पण एकच कारण नाही, बरेच छोटे बदल आहेत.`,
    difference: (n, more) => `एकूण ${n} ${more ? 'जास्त' : 'कमी'}.`,
    most: (to, share) => `सगळ्यात जास्त खर्च ${to} झाला${share ? `, ${share}` : ''}.`,
    onePlace: (share) => (share ? `सगळ्यात जास्त खर्च एकाच ठिकाणी झाला, ${share}.` : 'बऱ्याच ठिकाणी थोडा थोडा खर्च झाला.'),
    overHalf: (to) => `अर्ध्याहून जास्त खर्च ${to} झाला.`,
    at: (when, share) => `सगळ्यात जास्त खर्च ${when} झाला${share ? `, ${share}` : ''}.`,
    largest: (n) => `सगळ्यात मोठं पेमेंट, ${n}.`,
  },
};
const copy: Record<Lang, Copy> = { 'en-IN': en, 'hi-IN': hi, 'mr-IN': mr };

/** What no budget covers, in the words this page uses for the same kind of place. */
const outside = (id: Loose, lang: Lang) => (id === 'unsorted' ? copy[lang].unsorted : copy[lang].kinds[id === 'people' ? 'person' : id]);
const isDayPart = (key: string): key is DayPart => (DAY_PARTS as readonly string[]).includes(key);
const dated = (key: string) => new Date(`${key}T00:00:00`);

/** What a part of a split, or a reason, is called on the screen. */
export function partName(p: Part | Mover, by: 'budget' | 'place' | 'day' | 'weekday' | 'hour' | 'reason', l: Pick<Ledger, 'categories'>, lang: Lang): string {
  const say = copy[lang];
  if (p.key === REST) return say.rest;
  if (p.name) return p.name;
  if (by === 'reason') return say.kinds[p.kind ?? 'local'][0];
  if (by === 'day') return longDate(dated(p.key), lang);
  if (by === 'weekday') return weekdayName(Number(p.key), lang);
  if (by === 'hour') return isDayPart(p.key) ? say.hours[p.key] : p.key;
  const c = l.categories.find((x) => x.id === p.key);
  return c ? categoryWords(lang, c).name : outside(p.key as Loose, lang)[0];
}

/** What stands around the big amount (`leading` in `core/screen.ts`), what it means, and what the voice says, which names no shop or person. */
export type Words = { lead: string; note: string; spoken: string };

export function wordsFor(d: Drawn, l: Ledger, now: Date, lang: Lang): Words {
  const say = copy[lang];
  const { of } = d;
  const c = l.categories.find((x) => x.id === of.budget);
  const on = of.names?.length ? say.names(of.names) : c && categoryWords(lang, c).on;
  const when = whenWords(of.period, of.span, lang);
  const only = [of.without?.length && say.without(of.without.join(planCopy[lang].and)), of.above && d.as !== 'list' && say.above(of.above)].filter(Boolean);
  const lead = (text: string) => [text, ...only].join(', ');
  const none = planCopy[lang].spentText(0);
  const nothing = { lead: lead(say.spent(on, when)), note: of.names ? `${none} ${planCopy[lang].notSeen.add}` : none, spoken: none };
  const spokenTimes = (n: number) => times(n, lang);

  if (d.as === 'versus') {
    const back = monthsBack(of, now) ?? 0;
    const month = new Date(now.getFullYear(), now.getMonth() - back - 1, 1);
    const lastDay = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
    const than = back ? monthName(month, lang) : longDate(new Date(month.getFullYear(), month.getMonth(), Math.min(d.till, lastDay)), lang);
    if (!d.whole) {
      const seen = monthsOf(l.spends, now);
      const missing = [back + 1, back].find((n) => !seen[n]?.whole && (n || !back)) ?? back + 1;
      const m = new Date(now.getFullYear(), now.getMonth() - missing, 1);
      const from = seen[missing]?.from;
      const note = seen[missing]?.whole ? say.abroad : from === undefined ? say.notSeen(monthName(m, lang)) : say.partSeen(monthName(m, lang), from > 4 ? longDate(new Date(m.getFullYear(), m.getMonth(), from), lang) : undefined);
      return { lead: lead(say.spent(on, when)), note, spoken: note };
    }
    if (!d.now && !d.before) return nothing;
    const by = d.now - d.before;
    const more = by > 0;
    const change = (m: Mover) => m.now - m.before;
    const known = d.movers.filter((m) => m.key !== REST && change(m));
    // The reason goes the way the total went. What pulled the other way comes after it.
    const main = known.find((m) => (more ? change(m) > 0 : change(m) < 0));
    const next = known.find((m) => m !== main);
    const text = by === 0 ? `${say.spent(on, when)}, ${say.same(than, back > 0)}` : say.versus(more, on, than, back ? when : undefined);
    const form = (m: Mover) => (m.name ? undefined : say.kinds[m.kind ?? 'local'][1]);
    if (Math.abs(by) < SAME && !known.some((m) => Math.abs(change(m)) >= SAME)) return { lead: lead(text), note: say.aboutSame, spoken: say.aboutSame };
    if (!main || !by) return { lead: lead(text), note: by ? say.spread : say.aboutSame, spoken: by ? `${say.say.spread(more)} ${say.say.difference(spokenRupees(Math.abs(by), lang), more)}` : say.aboutSame };
    const reason = { more, count: main.nowCount, before: main.beforeCount };
    return {
      lead: lead(text),
      note: [say.moved(partName(main, 'reason', l, lang), form(main), Math.abs(change(main)), reason), next && say.alsoMoved(partName(next, 'reason', l, lang), form(next), Math.abs(change(next)), change(next) > 0)].filter(Boolean).join(' '),
      spoken: `${say.say.because(more, say.kinds[main.kind ?? 'local'][0], say.often(reason, spokenTimes))} ${say.say.difference(spokenRupees(Math.abs(by), lang), more)}`,
    };
  }

  const count = d.as === 'list' ? d.ids.length : d.count;
  if (!count) return nothing;
  const nameOf = (id?: string) => { const s = l.spends.find((x) => x.id === id); return s && { s, name: placeFor(s)?.name ?? s.merchant, date: longDate(new Date(s.at), lang) }; };
  const amount = spokenRupees(d.amount, lang);
  const inPayments = capital(say.say.total(amount, times(count, lang), count === 1));

  if (d.as === 'list') {
    const first = nameOf(d.ids[0])!;
    const largest = Math.max(...d.ids.map((id) => nameOf(id)?.s.amount ?? 0));
    return {
      lead: lead(say.payments(count, on, when, of.above)),
      note: (d.order === 'latest' ? say.latest : say.largest)(first.name, first.s.amount, first.date),
      spoken: count === 1 ? inPayments : `${inPayments} ${say.say.largest(spokenRupees(largest, lang))}`,
    };
  }
  if (d.as === 'total') {
    const v = monthsBack(of, now) === 0 ? draw({ as: 'versus', of, than: 'last_month' }, l, now) : undefined;
    const by = v?.as === 'versus' && v.whole ? v.now - v.before : undefined;
    const list = draw({ as: 'list', of, order: 'largest' }, l, now);
    const top = nameOf(list?.as === 'list' ? list.ids[0] : undefined);
    const until = longDate(new Date(now.getFullYear(), now.getMonth() - 1, Math.min(now.getDate(), new Date(now.getFullYear(), now.getMonth(), 0).getDate())), lang);
    return {
      lead: lead(say.spent(on, when)),
      note: by !== undefined && Math.abs(by) >= SAME ? say.more(Math.abs(by), by > 0, until) : planCopy[lang].spentText(count, top && `${top.name}, ${rupees(top.s.amount)}`),
      spoken: by === undefined ? inPayments : `${capital(say.say.inAll(amount))} ${Math.abs(by) >= SAME ? say.say.than(spokenRupees(Math.abs(by), lang), by > 0) : say.say.aboutSame}`,
    };
  }

  const top = d.parts[0];
  const share = top.amount / d.amount;
  const percent = Math.round(share * 100);
  const portion = (x: number) => say.shares[[0.9, 0.55, 0.45, 0.3, 0.2].findIndex((least) => x >= least)] as string | undefined;
  const total = say.say.inAll(amount);
  const text = lead(say.spent(on, when));
  const payments = (kind: Kind | undefined, n: number) => whereCopy[lang].times(kind ?? 'local', n);
  if (d.by === 'day' || d.by === 'weekday' || d.by === 'hour') {
    const at = d.by === 'day' ? say.onDate(longDate(dated(top.key), lang)) : d.by === 'weekday' ? say.onWeekday(weekdayName(Number(top.key), lang)) : say.atHours[top.key as DayPart];
    return { lead: text, note: (share > 0.5 ? say.mostAt : say.biggestAt)(at, percent), spoken: `${say.say.at(at, portion(share))} ${total}` };
  }
  if (d.by === 'budget') {
    const budget = l.categories.find((x) => x.id === top.key);
    const to = say.to(partName(top, 'budget', l, lang), budget ? categoryWords(lang, budget).on : outside(top.key as Loose, lang)[1]);
    return { lead: text, note: say.most(to, percent), spoken: `${say.say.most(to, portion(share))} ${total}` };
  }
  if (d.parts.length === 1) return { lead: text, note: say.allOf(top.name, payments(top.kind, top.count)), spoken: inPayments };
  // Two apps with half of it between them say more than the first of them alone.
  const kinds = new Map<Kind, { amount: number; count: number; places: number }>();
  for (const p of d.parts) if (p.kind) { const k = kinds.get(p.kind) ?? { amount: 0, count: 0, places: 0 }; kinds.set(p.kind, { amount: k.amount + p.amount, count: k.count + p.count, places: k.places + 1 }); }
  const [half] = [...kinds].filter(([, k]) => k.places > 1 && k.amount > d.amount / 2);
  if (half && share <= 0.5) {
    const [kind, k] = half;
    const to = say.to(...say.kinds[kind]);
    return { lead: text, note: say.overHalf(to, k.amount, payments(kind, k.count)), spoken: `${say.say.overHalf(to)} ${total}` };
  }
  return { lead: text, note: say.most(say.to(top.name), percent), spoken: `${say.say.onePlace(portion(share))} ${total}` };
}
