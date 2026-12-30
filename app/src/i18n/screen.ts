import type { Ledger } from '../core/ask.ts';
import { bookOf } from '../core/book.ts';
import { dayKey } from '../core/money.ts';
import { sharesOut } from '../core/sum.ts';
import { exactly, longDate, monthName, monthShort, rupees, weekdayName } from '../core/format.ts';
import type { Kind } from '../core/merchants.ts';
import { changeOf, DAY_PARTS, leading, monthsBack, REST, sizeOf, type By, type DayPart, type Drawn, type Money, type Mover, type Odd, type Part, type Slice } from '../core/screen.ts';
import { isLater, type First } from '../core/langs.ts';
import type { Lang } from '../core/types.ts';
import type { Loose } from '../core/where.ts';
import { numerals } from '../services/parse.ts';
import { planCopy, whenWords } from './plan.ts';
import { whereCopy } from './where.ts';
import { budgetWords, categoryWords, mr as joined } from './words.ts';
import { monthlyCopy } from './monthly.ts';
import { inEvery } from './every.ts';

type Reason = { more: boolean; count: number; before: number };

/** Under this, two months were the same to anybody living them. */
const SAME = 100;

const EN_ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ');
const EN_TENS = 'twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
const NUMERAL: Record<First, (n: number) => string> = {
  'en-IN': (n) => EN_ONES[n] ?? EN_TENS[Math.floor(n / 10) - 2] + (n % 10 ? `-${EN_ONES[n % 10]}` : ''),
  'hi-IN': (n) => numerals.hi[n],
  'mr-IN': (n) => numerals.mr[n],
};
const SCALES = [10_000_000, 100_000, 1000, 100];
const SCALE: Record<First, readonly string[]> = { 'en-IN': [' crore', ' lakh', ' thousand', ' hundred'], 'hi-IN': [' करोड़', ' लाख', ' हज़ार', ' सौ'], 'mr-IN': [' कोटी', ' लाख', ' हजार', 'शे'] };
/** One and a half, two and a half, and then "and a half" for the rest. */
const HALF: Record<First, readonly [string, string, (k: string) => string]> = {
  'en-IN': ['one and a half', 'two and a half', (k) => `${k} and a half`], 'hi-IN': ['डेढ़', 'ढाई', (k) => `साढ़े ${k}`], 'mr-IN': ['दीड', 'अडीच', (k) => `साडे${k}`],
};

/** A whole number as it is said: 1,800 is "eighteen hundred", 2,500 is "ढाई हज़ार" and 350 is "साडेतीनशे". */
function numberWords(n: number, lang: First): string {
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
/** What the voice puts around a number. English, Hindi and Marathi say the number in words, and the others leave it in digits for Sarvam to read. */
export const aloudCopy = inEvery<{ about: (n: string) => string; rupees: string; percent: string }>('aloudCopy', {
  'en-IN': { about: (n) => `about ${n}`, rupees: 'rupees', percent: 'percent' },
  'hi-IN': { about: (n) => `क़रीब ${n}`, rupees: 'रुपये', percent: 'प्रतिशत' },
  'mr-IN': { about: (n) => `साधारण ${n}`, rupees: 'रुपये', percent: 'टक्के' },
});
/** An amount the way people say one aloud: 5,160 is "about five thousand rupees". `exact` for what has to be paid to the rupee. */
export function spokenRupees(n: number, lang: Lang, exact = false): string {
  const step = exact || n < 10 ? 1 : STEPS.find(([below]) => n < below)![1];
  const round = Math.round(n / step) * step;
  const say = aloudCopy[lang];
  const words = `${isLater(lang) ? round.toLocaleString('en-IN') : numberWords(round, lang)} ${say.rupees}`;
  return round === n ? words : say.about(words);
}
const times = (n: number, lang: Lang) => (n < 100 && !isLater(lang) ? NUMERAL[lang](n) : String(n));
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
  inMonth: (month: string) => `in ${month}`,
  names: (all: string[]) => `on ${all.join(' and ')}`,
  /** Which days, in the form that goes before a part of the day. */
  inDays: (n: number) => (n === 1 ? 'in 1 day' : `in ${n} days`),
  onDays: { weekdays: 'on weekdays', weekends: 'on weekends' } as Record<'weekdays' | 'weekends', string>,
  onlyAt: (when: string) => `only ${when}`,
  untimed: (n: number) => (n === 1 ? 'One payment came without a time, so it isn’t in this.' : `${n} payments came without a time, so they aren’t in this.`),
  without: (what: string) => `without ${what}`,
  above: (n: number) => `only payments above ${rupees(n)}`,
  spent: (on: string | undefined, when: string) => `${on ?? 'spent'} ${when}`,
  payments: (n: number, on: string | undefined, when: string, above?: number) => `in ${n === 1 ? 'one payment' : `${n} payments`} ${above ? `above ${rupees(above)} ` : ''}${on ? `${on} ` : ''}${when}`,
  /** After a number of payments: "10 payments made this month". */
  made: (on: string | undefined, when: string) => `${on ?? 'made'} ${when}`,
  cameTo: (n: number) => `${rupees(n)} in all.`,
  moreTimes: (n: number, more: boolean, than: string) => `${n} ${more ? 'more' : 'fewer'} than there were by ${than}.`,
  /** The part of a split with the most payments. `on` is where or when. */
  mostTimes: (on: string, count: string) => `The most were ${on}: ${count}.`,
  end: '.',
  everything: 'on everything',
  /** Two slices side by side: "more on Swiggy than on Zomato". */
  apart: (a: string, b: string, more: boolean, times: boolean) => `${more ? 'more' : times ? 'fewer' : 'less'} ${a} than ${b}`,
  alike: (a: string, b: string) => `the same ${a} and ${b}`,
  /** `than` is a date in this month's question, and a month's name for one that is over. `when` is only given for a month that is over. */
  versus: (more: boolean, on: string | undefined, than: string, when?: string, times = false) => [more ? 'more' : times ? 'fewer' : 'less', on ?? (times ? 'made' : 'spent'), when, when ? 'than in' : 'than by', than].filter(Boolean).join(' '),
  same: (than: string, over: boolean) => `the same as ${over ? 'in' : 'by'} ${than}`,
  aboutSame: 'That is about the same.',
  more: (n: number, more: boolean, than: string) => `${rupees(n)} ${more ? 'more' : 'less'} than you’d spent by ${than}.`,
  /** Why the two months differ: the name of a place or a kind of place, and how often. */
  moved: (name: string, form: string | undefined, n: number, r: Reason) => `${name} ${form ?? 'is'} ${rupees(n)} ${r.more ? 'more' : 'less'}: ${en.often(r)}.`,
  alsoMoved: (name: string, form: string | undefined, n: number, more: boolean) => `${name} ${form ?? 'is'} ${rupees(n)} ${more ? 'more' : 'less'}.`,
  often: ({ more, count, before }: Reason, say: (n: number) => string = String) => {
    const t = (n: number) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${say(n)} times`);
    if (!before) return `${t(count)}, and not at all before`;
    if (!count) return `nothing there this time, ${t(before)} before`;
    return count === before ? `${t(count)} both times, but each one came to ${more ? 'more' : 'less'}` : `${t(count)}, it was ${before === 1 ? 'once' : say(before)}`;
  },
  spread: 'No one place explains it. It is many small changes.',
  notSeen: (month: string) => `I haven’t seen any of ${month}, so I can’t compare the two.`,
  partSeen: (month: string, from?: string) => (from ? `I’ve only seen ${month} from ${from}, so I can’t compare the two.` : `I haven’t seen all of ${month}, so I can’t compare the two.`),
  noTime: 'Some payments came without a time, so I can’t compare the two fairly.',
  abroad: 'Some card payments were in another currency, so I can’t compare the two fairly.',
  most: (name: string, percent: number) => `${name} got the most, ${percent}% of it.`,
  mostAt: (when: string, percent: number) => `Most of it went ${when}: ${percent}% of it.`,
  biggestAt: (when: string, percent: number) => `The most went ${when}: ${percent}% of it.`,
  overHalf: (name: string, n: number, count: string) => `More than half went to ${name.toLowerCase()}: ${rupees(n)} in ${count}.`,
  allOf: (name: string, count: string) => `All of it was ${name}, in ${count}.`,
  knownFrom: (date: string) => `The first payment I know of is from ${date}.`,
  largest: (name: string, n: number, date: string) => `The largest was ${name}, ${rupees(n)}, on ${date}.`,
  latest: (name: string, n: number, date: string) => `The latest was ${name}, ${rupees(n)}, on ${date}.`,
  shares: ['almost all of it', 'more than half of it', 'about half of it', 'about a third of it', 'about a quarter of it'],
  each: (on: string | undefined, when: string) => `for one payment ${on ? `${on} ` : ''}${when}, on average`,
  eachNote: (n: number, all: number) => `${n === 1 ? 'One payment' : `${n} payments`}, ${rupees(all)} in all.`,
  topOf: (n: number, latest: boolean, on: string | undefined, when: string) => `in ${n === 1 ? `the ${latest ? 'latest' : 'largest'} payment` : `the ${n} ${latest ? 'latest' : 'largest'} payments`} ${on ? `${on} ` : ''}${when}`,
  usualMonth: (on: string | undefined) => `${on ? `${on} ` : ''}in a usual month`,
  monthNote: (month: string, n: number, now: string, so: number) => `The most was ${month}, ${rupees(n)}. ${now} so far is ${rupees(so)}.`,
  heading: (on: string | undefined, till: string) => `likely spent ${on ? `${on} ` : ''}by ${till}`,
  range: (low: number, high: number, months: number) => (low === high ? `Going by the same days of ${months === 1 ? 'last month' : `the last ${months} months`}.` : `Between ${rupees(low)} and ${rupees(high)}, going by the same days of the last ${months} months.`),
  stillDue: (n: number) => `${rupees(n)} of regular charges are still to come, and aren’t in this.`,
  early: 'I need one whole month to go by before I can say where this one ends.',
  regular: 'in regular charges in a usual month', plans: 'in subscriptions in a usual month', nonePlans: 'I don’t see any subscription.',
  nextCharge: (n: number, name: string, amount: number, date: string) => `${n === 1 ? 'One charge' : `${n} charges`}. The next is ${name}, ${rupees(amount)}, on ${date}.`,
  noneRegular: 'I don’t see anything that comes back every month.',
  odd: (n: number) => (n ? `${n === 1 ? 'payment' : 'payments'} worth a look` : 'payments look odd'),
  noOdd: 'I don’t see a double payment, a price that went up, a fee or an unusually large amount.',
  odds: {
    double: (name: string, n: number, date: string) => `${name} may have charged ${rupees(n)} twice, on ${date}.`,
    price_up: (name: string, n: number, _: string, was: number) => `${name} went from ${rupees(was)} to ${rupees(n)}.`,
    fees: (name: string, n: number, date: string) => `${name} took ${rupees(n)} on ${date}.`,
    unusual: (name: string, n: number, date: string, was: number) => `${name} was ${rupees(n)} on ${date}. It is usually about ${rupees(was)}.`,
    first_large: (name: string, n: number, date: string) => `${name} was new, ${rupees(n)}, on ${date}.`,
  } as Record<Odd['kind'], (name: string, n: number, date: string, was: number) => string>,
  say: {
    total: (n: string, count: string, one: boolean) => `${n}, in ${count} ${one ? 'payment' : 'payments'}.`,
    than: (n: string, more: boolean) => `That’s ${n} ${more ? 'more' : 'less'} than last month by now.`,
    aboutSame: 'That’s about the same as last month by now.',
    inAll: (n: string) => `In all, ${n}.`,
    because: (more: boolean, kind: string, often: string) => `It’s ${more ? 'more' : 'less'}, mostly because of ${kind.toLowerCase()}: ${often}.`,
    spread: (more: boolean) => `It’s ${more ? 'more' : 'less'}, through many small changes and no single reason.`,
    difference: (n: string, more: boolean) => `In all, ${n} ${more ? 'more' : 'less'}.`,
    /** Two slices whose names aren't said aloud. */
    first: (n: string, more: boolean) => `The first one is ${more ? 'more' : 'less'}, by ${n}.`,
    by: (n: string) => `The difference is ${n}.`,
    alike: 'The two are about the same.',
    count: (n: string, one: boolean) => `${n} ${one ? 'payment' : 'payments'}`,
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
  inMonth: (month) => `${month} में`,
  names: (all) => `${all.join(' और ')} पर`,
  inDays: (n) => `${n} दिनों में`,
  onDays: { weekdays: 'कामकाजी दिनों में', weekends: 'वीकेंड पर' },
  onlyAt: (when) => `सिर्फ़ ${when}`,
  untimed: (n) => `${n} पेमेंट का समय नहीं पता, इसलिए ${n === 1 ? 'वह' : 'वे'} इसमें ${n === 1 ? 'नहीं है' : 'नहीं हैं'}।`,
  without: (what) => `${what} को छोड़कर`,
  above: (n) => `सिर्फ़ ${rupees(n)} से ऊपर के पेमेंट`,
  spent: (on, when) => `${when} ${on ?? 'खर्च'}`,
  payments: (n, on, when, above) => `${when} ${on ? `${on} ` : ''}${above ? `${rupees(above)} से ऊपर के ` : ''}${n} पेमेंट में`,
  made: (on, when) => `${when} ${on ?? 'हुए'}`,
  cameTo: (n) => `कुल ${rupees(n)}।`,
  moreTimes: (n, more, than) => `${than} तक के मुक़ाबले ${n} ${more ? 'ज़्यादा' : 'कम'}।`,
  mostTimes: (on, count) => `सबसे ज़्यादा ${on}: ${count}।`,
  end: '।',
  everything: 'सब पर',
  apart: (a, b, more) => `${b.replace(/ (पर|में|को)$/, '')} से ${more ? 'ज़्यादा' : 'कम'} ${a}`,
  alike: (a, b) => `${a} और ${b} बराबर`,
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
  noTime: 'कुछ पेमेंट का समय नहीं पता, इसलिए दोनों की सही तुलना नहीं हो सकती।',
  abroad: 'कार्ड के कुछ पेमेंट दूसरी करेंसी में थे, इसलिए दोनों महीनों की सही तुलना नहीं हो सकती।',
  most: (to, percent) => `सबसे ज़्यादा ${to} गए, कुल का ${percent}%।`,
  mostAt: (when, percent) => `ज़्यादातर खर्च ${when} हुआ, कुल का ${percent}%।`,
  biggestAt: (when, percent) => `सबसे ज़्यादा खर्च ${when} हुआ, कुल का ${percent}%।`,
  overHalf: (to, n, count) => `आधे से ज़्यादा ${to} गए: ${count} में ${rupees(n)}।`,
  allOf: (name, count) => `सारा खर्च ${name} पर हुआ, ${count} में।`,
  knownFrom: (date) => `मुझे ${date} से पहले के पेमेंट नहीं पता।`,
  largest: (name, n, date) => `सबसे बड़ा ${name}, ${rupees(n)}, ${date} को।`,
  latest: (name, n, date) => `सबसे नया ${name}, ${rupees(n)}, ${date} को।`,
  shares: ['लगभग पूरा', 'आधे से ज़्यादा', 'क़रीब आधा', 'क़रीब एक तिहाई', 'क़रीब एक चौथाई'],
  each: (on, when) => `${when} ${on ? `${on} ` : ''}एक पेमेंट का औसत`,
  eachNote: (n, all) => `${n} पेमेंट, कुल ${rupees(all)}।`,
  topOf: (n, latest, on, when) => `${when} ${on ? `${on} ` : ''}${n === 1 ? '' : `${n} `}सबसे ${latest ? 'नए' : 'बड़े'} पेमेंट में`,
  usualMonth: (on) => `${on ? `${on} ` : ''}आम महीने का खर्च`,
  monthNote: (month, n, now, so) => `सबसे ज़्यादा ${month} में, ${rupees(n)}। ${now} में अब तक ${rupees(so)}।`,
  heading: (on, till) => `${till} तक ${on ? `${on} ` : ''}खर्च का अंदाज़ा`,
  range: (low, high, months) => (low === high ? `${months === 1 ? 'पिछले महीने' : `पिछले ${months} महीनों`} के इन्हीं दिनों के हिसाब से।` : `${rupees(low)} से ${rupees(high)} के बीच, पिछले ${months} महीनों के इन्हीं दिनों के हिसाब से।`),
  stillDue: (n) => `${rupees(n)} के तय पेमेंट अभी कटने बाकी हैं, वे इसमें नहीं हैं।`,
  early: 'एक पूरा महीना देख लूँ, फिर बता पाऊँगा कि यह महीना कहाँ रुकेगा।',
  regular: 'आम महीने में अपने आप कटने वाले पेमेंट', plans: 'आम महीने में सब्सक्रिप्शन के', nonePlans: 'कोई सब्सक्रिप्शन नहीं दिखा।',
  nextCharge: (n, name, amount, date) => `${n} पेमेंट। अगला ${name}, ${rupees(amount)}, ${date} को।`,
  noneRegular: 'हर महीने कटने वाला कुछ नहीं दिखा।',
  odd: (n) => (n ? 'पेमेंट देखने लायक' : 'अजीब पेमेंट'),
  noOdd: 'दो बार कटा पेमेंट, बढ़ी हुई कीमत, कोई चार्ज या बहुत बड़ी रकम नहीं दिखी।',
  odds: {
    double: (name, n, date) => `${name} के ${rupees(n)} शायद दो बार कटे, ${date} को।`,
    price_up: (name, n, _, was) => `${name} ${rupees(was)} से बढ़कर ${rupees(n)} हुआ।`,
    fees: (name, n, date) => `${name}: ${rupees(n)} का चार्ज, ${date} को।`,
    unusual: (name, n, date, was) => `${name} पर ${date} को ${rupees(n)} लगे, आम तौर पर क़रीब ${rupees(was)} लगते हैं।`,
    first_large: (name, n, date) => `${name} नई जगह है, ${rupees(n)}, ${date} को।`,
  },
  say: {
    total: (n, count) => `${n}, ${count} पेमेंट में।`,
    than: (n, more) => `पिछले महीने इस दिन तक से ${n} ${more ? 'ज़्यादा' : 'कम'}।`,
    aboutSame: 'पिछले महीने इस दिन तक भी लगभग इतना ही था।',
    inAll: (n) => `कुल मिलाकर ${n}।`,
    because: (more, kind, often) => `${more ? 'ज़्यादा' : 'कम'} हुआ है। सबसे बड़ी वजह, ${kind}: ${often}।`,
    spread: (more) => `${more ? 'ज़्यादा' : 'कम'} हुआ है, पर कोई एक वजह नहीं, कई छोटे बदलाव हैं।`,
    difference: (n, more) => `कुल मिलाकर ${n} ${more ? 'ज़्यादा' : 'कम'}।`,
    first: (n, more) => `पहला वाला ${n} ${more ? 'ज़्यादा' : 'कम'} है।`,
    by: (n) => `फ़र्क़ ${n} का है।`,
    alike: 'दोनों लगभग बराबर हैं।',
    count: (n) => `${n} पेमेंट`,
    most: (to, share) => `सबसे ज़्यादा ${to} गया${share ? `, ${share}` : ''}।`,
    onePlace: (share) => (share ? `सबसे ज़्यादा एक ही जगह गया, ${share}।` : 'कई जगहों पर थोड़ा-थोड़ा गया।'),
    overHalf: (to) => `आधे से ज़्यादा ${to} गया।`,
    at: (when, share) => `सबसे ज़्यादा खर्च ${when} हुआ${share ? `, ${share}` : ''}।`,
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
  inMonth: (month) => joined(month, 'मध्ये'),
  names: (all) => joined(all.join(' आणि '), 'वर'),
  inDays: (n) => `${n} दिवसांत`,
  onDays: { weekdays: 'कामाच्या दिवसांत', weekends: 'वीकेंडला' },
  onlyAt: (when) => `फक्त ${when}`,
  untimed: (n) => (n === 1 ? '1 पेमेंटची वेळ माहीत नाही, त्यामुळे ते यात नाही.' : `${n} पेमेंट्सची वेळ माहीत नाही, त्यामुळे ती यात नाहीत.`),
  without: (what) => `${what} सोडून`,
  above: (n) => `फक्त ${rupees(n)} च्या वरची पेमेंट्स`,
  spent: (on, when) => `${when} ${on ?? 'खर्च'}`,
  payments: (n, on, when, above) => `${when} ${on ? `${on} ` : ''}${above ? `${rupees(above)} च्या वरच्या ` : ''}${n} ${n === 1 ? 'पेमेंटमध्ये' : 'पेमेंट्समध्ये'}`,
  made: (on, when) => `${when} ${on ?? 'झाली'}`,
  cameTo: (n) => `एकूण ${rupees(n)}.`,
  moreTimes: (n, more, than) => `${joined(than, 'पर्यंतच्या')} तुलनेत ${n} ${more ? 'जास्त' : 'कमी'}.`,
  mostTimes: (on, count) => `सगळ्यात जास्त ${on}: ${count}.`,
  end: '.',
  everything: 'सगळ्यावर',
  apart: (a, b, more) => `${joined(b.replace(/( ?वर|मध्ये|ला|(?<=महिन्या|आठवड्या|दिवसां)त)$/, ''), 'पेक्षा')} ${more ? 'जास्त' : 'कमी'} ${a}`,
  alike: (a, b) => `${a} आणि ${b} सारखंच`,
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
  noTime: 'काही पेमेंट्सची वेळ माहीत नाही, त्यामुळे दोन्हींची नीट तुलना करता येत नाही.',
  abroad: 'कार्डची काही पेमेंट्स दुसऱ्या चलनात होती, त्यामुळे दोन्ही महिन्यांची नीट तुलना करता येत नाही.',
  most: (to, percent) => `सगळ्यात जास्त ${to} गेले, एकूण खर्चाच्या ${percent}%.`,
  mostAt: (when, percent) => `बहुतेक खर्च ${when} झाला, एकूण खर्चाच्या ${percent}%.`,
  biggestAt: (when, percent) => `सगळ्यात जास्त खर्च ${when} झाला, एकूण खर्चाच्या ${percent}%.`,
  overHalf: (to, n, count) => `अर्ध्याहून जास्त ${to} गेले: ${count}, ${rupees(n)}.`,
  allOf: (name, count) => `सगळा खर्च ${joined(name, 'वर')} झाला, ${count}.`,
  knownFrom: (date) => `${joined(date, 'च्या')} आधीची पेमेंट्स मला माहीत नाहीत.`,
  largest: (name, n, date) => `सगळ्यात मोठं ${name}, ${rupees(n)}, ${joined(date, 'ला')}.`,
  latest: (name, n, date) => `सगळ्यात नवीन ${name}, ${rupees(n)}, ${joined(date, 'ला')}.`,
  shares: ['जवळपास सगळा', 'अर्ध्याहून जास्त', 'साधारण अर्धा', 'साधारण एक तृतीयांश', 'साधारण एक चतुर्थांश'],
  each: (on, when) => `${when} ${on ? `${on} ` : ''}एका पेमेंटची सरासरी`,
  eachNote: (n, all) => `${n} ${n === 1 ? 'पेमेंट' : 'पेमेंट्स'}, एकूण ${rupees(all)}.`,
  topOf: (n, latest, on, when) => `${when} ${on ? `${on} ` : ''}${n === 1 ? `सगळ्यात ${latest ? 'नवीन' : 'मोठ्या'} पेमेंटमध्ये` : `${n} सगळ्यात ${latest ? 'नवीन' : 'मोठ्या'} पेमेंट्समध्ये`}`,
  usualMonth: (on) => `${on ? `${on} ` : ''}साधारण एका महिन्याचा खर्च`,
  monthNote: (month, n, now, so) => `सगळ्यात जास्त ${month}, ${rupees(n)}. ${now} आतापर्यंत ${rupees(so)}.`,
  heading: (on, till) => `${joined(till, 'पर्यंत')} ${on ? `${on} ` : ''}खर्चाचा अंदाज`,
  range: (low, high, months) => (low === high ? `${months === 1 ? 'मागच्या महिन्यातल्या' : `मागच्या ${months} महिन्यांतल्या`} याच दिवसांवरून.` : `${rupees(low)} ते ${rupees(high)} च्या दरम्यान, मागच्या ${months} महिन्यांतल्या याच दिवसांवरून.`),
  stillDue: (n) => `${rupees(n)} ची ठरलेली पेमेंट्स अजून कापली जायची आहेत, ती यात नाहीत.`,
  early: 'एक पूर्ण महिना बघू दे, मग हा महिना कुठे थांबेल ते सांगू शकेन.',
  regular: 'साधारण एका महिन्यात आपोआप कापली जाणारी पेमेंट्स', plans: 'साधारण एका महिन्यात सबस्क्रिप्शनचे', nonePlans: 'कोणतंही सबस्क्रिप्शन दिसलं नाही.',
  nextCharge: (n, name, amount, date) => `${n} ${n === 1 ? 'पेमेंट' : 'पेमेंट्स'}. पुढचं ${name}, ${rupees(amount)}, ${joined(date, 'ला')}.`,
  noneRegular: 'दर महिन्याला कापलं जाणारं काही दिसलं नाही.',
  odd: (n) => (n ? (n === 1 ? 'पेमेंट बघण्यासारखं' : 'पेमेंट्स बघण्यासारखी') : 'वेगळी पेमेंट्स'),
  noOdd: 'दोनदा कापलेलं पेमेंट, वाढलेली किंमत, चार्ज किंवा खूप मोठी रक्कम दिसली नाही.',
  odds: {
    double: (name, n, date) => `${name} चे ${rupees(n)} कदाचित दोनदा कापले गेले, ${joined(date, 'ला')}.`,
    price_up: (name, n, _, was) => `${name} ${rupees(was)} वरून ${rupees(n)} झालं.`,
    fees: (name, n, date) => `${name}: ${rupees(n)} चा चार्ज, ${joined(date, 'ला')}.`,
    unusual: (name, n, date, was) => `${name} वर ${joined(date, 'ला')} ${rupees(n)} गेले, एरवी साधारण ${rupees(was)} जातात.`,
    first_large: (name, n, date) => `${name} ही नवीन जागा आहे, ${rupees(n)}, ${joined(date, 'ला')}.`,
  },
  say: {
    total: (n, count, one) => `${n}, ${count} ${one ? 'पेमेंटमध्ये' : 'पेमेंट्समध्ये'}.`,
    than: (n, more) => `मागच्या महिन्यात या दिवसापर्यंत होते त्यापेक्षा ${n} ${more ? 'जास्त' : 'कमी'}.`,
    aboutSame: 'मागच्या महिन्यातही या दिवसापर्यंत साधारण एवढेच होते.',
    inAll: (n) => `एकूण ${n}.`,
    because: (more, kind, often) => `खर्च ${more ? 'जास्त' : 'कमी'} झाला आहे. मुख्य कारण म्हणजे ${kind}: ${often}.`,
    spread: (more) => `खर्च ${more ? 'जास्त' : 'कमी'} झाला आहे, पण एकच कारण नाही, बरेच छोटे बदल आहेत.`,
    difference: (n, more) => `एकूण ${n} ${more ? 'जास्त' : 'कमी'}.`,
    first: (n, more) => `पहिलं ${n} ${more ? 'जास्त' : 'कमी'} आहे.`,
    by: (n) => `फरक ${n} आहे.`,
    alike: 'दोन्ही साधारण सारखेच आहेत.',
    count: (n, one) => `${n} ${one ? 'पेमेंट' : 'पेमेंट्स'}`,
    most: (to, share) => `सगळ्यात जास्त खर्च ${to} झाला${share ? `, ${share}` : ''}.`,
    onePlace: (share) => (share ? `सगळ्यात जास्त खर्च एकाच ठिकाणी झाला, ${share}.` : 'बऱ्याच ठिकाणी थोडा थोडा खर्च झाला.'),
    overHalf: (to) => `अर्ध्याहून जास्त खर्च ${to} झाला.`,
    at: (when, share) => `सगळ्यात जास्त खर्च ${when} झाला${share ? `, ${share}` : ''}.`,
    largest: (n) => `सगळ्यात मोठं पेमेंट, ${n}.`,
  },
};
export const lookCopy = inEvery<Copy>('lookCopy', { 'en-IN': en, 'hi-IN': hi, 'mr-IN': mr });

/** What no budget covers, in the words this page uses for the same kind of place. */
/** A budget they have removed since has no name left, so its payments are unsorted. */
/** Food is food also for somebody who has no budget for it. */
const outside = (id: Loose, lang: Lang) => (id in budgetWords['en-IN'] ? [budgetWords[lang][id as keyof typeof budgetWords['en-IN']].name, budgetWords[lang][id as keyof typeof budgetWords['en-IN']].on] as const : undefined) ?? (id === 'unsorted' ? undefined : lookCopy[lang].kinds[id === 'people' ? 'person' : id]) ?? lookCopy[lang].unsorted;
const isDayPart = (key: string): key is DayPart => (DAY_PARTS as readonly string[]).includes(key);
const dated = (key: string) => new Date(`${key}T00:00:00`);

/** What a part of a split, or a reason, is called on the screen. */
export function partName(p: Part | Mover, by: By | 'reason', l: Pick<Ledger, 'categories'>, lang: Lang): string {
  const say = lookCopy[lang];
  if (p.key === REST) return say.rest;
  if (p.name) return p.name;
  if (by === 'reason') return say.kinds[p.kind ?? 'local'][0];
  if (by === 'day') return longDate(dated(p.key), lang);
  if (by === 'month') return monthShort(dated(`${p.key}-01`), lang);
  if (by === 'weekday') return weekdayName(Number(p.key), lang);
  if (by === 'hour') return isDayPart(p.key) ? say.hours[p.key] : p.key;
  const c = l.categories.find((x) => x.id === p.key);
  return c ? categoryWords(lang, c).name : outside(p.key as Loose, lang)[0];
}

/** The big number itself: an amount, or how many payments when the look counts them. */
export const leadingText = (d: Drawn, lang: Lang) => (d.as === 'odd' ? String(leading(d)) : d.as === 'sum' && d.unit ? `${leading(d).toLocaleString('en-IN')}${d.unit === 'percent' ? '%' : ''}` : 'show' in d && d.show === 'times' ? whereCopy[lang].times('local', leading(d)) : d.as === 'sum' && sharesOut(d.sum, d.value) ? exactly(d.value) : rupees(leading(d)));
/** What is odd about one payment. */
export const oddLine = (x: Odd, lang: Lang) => lookCopy[lang].odds[x.kind](x.name, x.amount, longDate(dated(x.on), lang), x.was ?? 0);

/** What a slice of money is called, one field at a time, so that a comparison can say only what differs. */
function sliceWords(of: Money, l: Pick<Ledger, 'categories'>, lang: Lang) {
  const say = lookCopy[lang];
  const c = l.categories.find((x) => x.id === of.budget);
  return {
    on: of.names?.length ? say.names(of.names) : c && categoryWords(lang, c).on,
    when: whenWords(of.period, of.span, lang),
    at: [of.days && say.onDays[of.days], of.time && say.atHours[of.time]].filter(Boolean).join(' '),
    without: of.without?.length ? say.without(of.without.join(planCopy[lang].and)) : '',
    threshold: of.above ? say.above(of.above) : of.below ? monthlyCopy[lang].below(of.below) : '',
  };
}

type Versus = Extract<Drawn, { as: 'versus' }>;
const daysSoFar = (which: 'weekdays' | 'weekends', now: Date) => Array.from({ length: now.getDate() }, (_, i) => new Date(now.getFullYear(), now.getMonth(), i + 1).getDay()).filter((d) => (d === 0 || d === 6) === (which === 'weekends')).length;
/** Two slices the person named, such as Swiggy and Zomato, or December and October. */
function sideBySide(d: Versus, l: Ledger, now: Date, lang: Lang): Words {
  const say = lookCopy[lang];
  const [a, b] = d.slices.map((x) => sliceWords(x.of, l, lang));
  const fields = ['on', 'at', 'when', 'without', 'threshold'] as const;
  const differ = fields.filter((k) => a[k] !== b[k]);
  // "All of it" has no words of its own, so the days it covers stand in for it.
  const named = (x: typeof a) => differ.map((k) => x[k] || (k === 'on' ? say.everything : '')).filter(Boolean).join(' ') || x.when;
  const [one, two] = [named(a), named(b)];
  const [on, when] = [differ.includes('on') ? undefined : a.on, differ.includes('when') ? '' : a.when];
  const both = [on ? say.spent(on, when).trim() : when, !differ.includes('at') && a.at && say.onlyAt(a.at), ...(['without', 'threshold'] as const).map((k) => !differ.includes(k) && a[k])].filter(Boolean);
  const [x, y] = d.slices.map((s) => sizeOf(s, d.show));
  const text = [x === y ? say.alike(one, two) : say.apart(one, two, x > y, d.show === 'times'), ...both].join(', ');
  // Two days of a week against five say little without how many days each had.
  const each = (name: string, s: Slice) => `${capital(name)}: ${rupees(s.amount)}, ${whereCopy[lang].times('local', s.count)}${s.of.days && s.of.period === 'this_month' ? `, ${say.inDays(daysSoFar(s.of.days, now))}` : ''}${say.end}`;
  const by = d.show === 'times' ? say.say.count(times(Math.abs(x - y), lang), Math.abs(x - y) === 1) : spokenRupees(Math.abs(x - y), lang);
  // A shop's name and an exact number are never said aloud.
  const quiet = d.slices.some((s) => s.of.names || s.of.without) || /\d/.test(text);
  return { lead: text, note: `${each(one, d.slices[0])} ${each(two, d.slices[1])}`, spoken: x === y ? say.say.alike : quiet ? say.say.first(by, x > y) : `${capital(text)}${say.end} ${say.say.by(by)}` };
}

/** What stands around the big number (`leadingText`), what it means, and what the voice says, which names no shop or person. */
export type Words = { lead: string; note: string; spoken: string };

export function wordsFor(d: Drawn, l: Ledger, now: Date, lang: Lang): Words {
  const w = wordsOf(d, l, now, lang);
  return d.untimed && !(d.as === 'versus' && d.gap) ? { ...w, note: `${w.note} ${lookCopy[lang].untimed(d.untimed)}` } : w;
}

function wordsOf(d: Drawn, l: Ledger, now: Date, lang: Lang): Words {
  const say = lookCopy[lang];
  // The words are the model's, and what it is made of stands beside them, so nobody has to believe it.
  if (d.as === 'sum') return { lead: `${d.title}: ${d.working}`, note: '', spoken: `${capital(d.unit ? `${Number.isInteger(leading(d)) ? times(leading(d), lang) : leading(d)}${d.unit === 'percent' ? '%' : ''}` : spokenRupees(leading(d), lang))} ${d.title}${say.end}` };
  if (d.as === 'odd') return { lead: say.odd(d.found.length), note: d.found.length ? d.found.slice(0, 2).map((x) => oddLine(x, lang)).join(' ') : say.noOdd, spoken: d.found.length ? `${capital(times(d.found.length, lang))} ${say.odd(d.found.length)}${say.end}` : say.noOdd };
  if (d.as === 'repeats') {
    const next = [...d.list].sort((a, b) => (a.on < b.on ? -1 : 1))[0];
    const lead = d.only ? say.plans : say.regular;
    if (!next) return { lead, note: d.only ? say.nonePlans : say.noneRegular, spoken: d.only ? say.nonePlans : say.noneRegular };
    return { lead, note: say.nextCharge(d.list.length, next.name, next.amount, longDate(dated(next.on), lang)), spoken: `${capital(spokenRupees(d.amount, lang))} ${lead}${say.end}` };
  }
  const { of } = d;
  // An average has a sentence of its own. Everything else is counted or added up.
  const average = 'show' in d && d.show === 'average';
  const show = 'show' in d && d.show === 'times';
  const { on, when, at, without, threshold } = sliceWords(of, l, lang);
  const only = [at && say.onlyAt(at), without, (d.as !== 'list' || !of.above) && threshold].filter(Boolean);
  const lead = (text: string) => [text, ...only].join(', ');
  const plain = lead((average ? say.each : show ? say.made : say.spent)(on, when));
  const none = planCopy[lang].spentText(0);
  const nothing = { lead: d.as === 'list' && d.title ? d.title : plain, note: of.names ? `${none} ${planCopy[lang].notSeen.add}` : none, spoken: none };
  const spokenTimes = (n: number) => times(n, lang);

  if (d.as === 'forecast') {
    const till = longDate(new Date(now.getFullYear(), now.getMonth() + 1, 0), lang);
    if (!d.months) return { lead: plain, note: say.early, spoken: say.early };
    const text = lead(say.heading(on, till));
    return { lead: text, note: [say.range(d.low, d.high, d.months), d.due && say.stillDue(d.due)].filter(Boolean).join(' '), spoken: `${capital(spokenRupees(d.middle, lang))} ${say.heading(on, till)}${say.end}` };
  }
  if (d.as === 'months') {
    const whole = d.months.filter((m) => m.whole);
    const so = d.months.at(-1);
    if (!whole.length || !so) return { lead: plain, note: say.early, spoken: say.early };
    const top = whole.reduce((a, b) => (b.amount > a.amount ? b : a));
    const name = (key: string) => monthName(dated(`${key}-01`), lang);
    return { lead: lead(say.usualMonth(on)), note: say.monthNote(name(top.key), top.amount, name(so.key), so.amount), spoken: `${capital(spokenRupees(d.amount, lang))} ${say.usualMonth(on)}${say.end}` };
  }
  if (d.as === 'versus') {
    if (d.gap) {
      const m = typeof d.gap === 'object' ? new Date(now.getFullYear(), now.getMonth() - d.gap.back, 1) : now;
      const from = typeof d.gap === 'object' ? d.gap.from : undefined;
      const note = d.gap === 'abroad' ? say.abroad : d.gap === 'no_time' ? say.noTime
        : from === undefined ? say.notSeen(monthName(m, lang)) : say.partSeen(monthName(m, lang), from > 4 ? longDate(new Date(m.getFullYear(), m.getMonth(), from), lang) : undefined);
      return { lead: plain, note, spoken: note };
    }
    const [mine, theirs] = d.slices;
    if (!mine.count && !theirs.count) return nothing;
    if (d.than !== 'last_month') return sideBySide(d, l, now, lang);
    const back = monthsBack(of, now) ?? 0;
    const month = new Date(now.getFullYear(), now.getMonth() - back - 1, 1);
    const lastDay = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
    const than = back ? monthName(month, lang) : longDate(new Date(month.getFullYear(), month.getMonth(), Math.min(d.till, lastDay)), lang);
    const by = sizeOf(mine, d.show) - sizeOf(theirs, d.show);
    const more = by > 0;
    const same = show ? 1 : SAME;
    const change = (m: Mover) => changeOf(m, d.show);
    const known = d.movers.filter((m) => m.key !== REST && change(m));
    // The reason goes the way the total went. What pulled the other way comes after it.
    const main = known.find((m) => (more ? change(m) > 0 : change(m) < 0));
    const next = known.find((m) => m !== main);
    const text = lead(by === 0 ? `${(show ? say.made : say.spent)(on, when)}, ${say.same(than, back > 0)}` : say.versus(more, on, than, back ? when : undefined, show));
    const form = (m: Mover) => (m.name ? undefined : say.kinds[m.kind ?? 'local'][1]);
    const difference = show ? '' : ` ${say.say.difference(spokenRupees(Math.abs(by), lang), more)}`;
    if (average) return { lead: plain, note: `${monthName(month, lang)}: ${rupees(sizeOf(theirs, d.show))}${say.end}`, spoken: `${capital(spokenRupees(sizeOf(mine, d.show), lang))}${say.end}` };
    if (Math.abs(by) < same && !known.some((m) => Math.abs(change(m)) >= same)) return { lead: text, note: say.aboutSame, spoken: say.aboutSame };
    if (!main || !by) return { lead: text, note: by ? say.spread : say.aboutSame, spoken: by ? `${say.say.spread(more)}${difference}` : say.aboutSame };
    const reasonFor = (m: Mover) => ({ more: change(m) > 0, count: m.nowCount, before: m.beforeCount });
    const name = (m: Mover) => partName(m, 'reason', l, lang);
    return {
      lead: text,
      note: [main, next].flatMap((m) => (!m ? [] : show ? `${name(m)}: ${say.often(reasonFor(m))}${say.end}` : m === main ? say.moved(name(m), form(m), Math.abs(change(m)), reasonFor(m)) : say.alsoMoved(name(m), form(m), Math.abs(change(m)), change(m) > 0))).join(' '),
      spoken: `${say.say.because(more, say.kinds[main.kind ?? 'local'][0], say.often(reasonFor(main), spokenTimes))}${difference}`,
    };
  }

  const count = d.as === 'list' ? d.ids.length : d.count;
  if (!count) return nothing;
  const { byId } = bookOf(l.spends);
  const nameOf = (id?: string) => { const e = byId.get(id ?? ''); return e && { amount: e.s.amount, name: e.name, date: longDate(new Date(e.ts), lang) }; };
  const amount = spokenRupees(d.amount, lang);
  const inPayments = capital(say.say.total(amount, times(count, lang), count === 1));

  if (d.as === 'list') {
    // One that was taken back since has no name any more.
    const first = d.ids.map(nameOf).find(Boolean);
    const largest = Math.max(...d.ids.map((id) => byId.get(id)?.s.amount ?? 0));
    return {
      lead: d.title ? `${d.title}, ${whereCopy[lang].times('local', count)}` : lead(d.top ? say.topOf(count, d.order === 'latest', on, when) : say.payments(count, on, when, of.above)),
      note: first ? (d.order === 'latest' ? say.latest : say.largest)(first.name, first.amount, first.date) : '',
      spoken: count === 1 ? inPayments : `${inPayments} ${say.say.largest(spokenRupees(largest, lang))}`,
    };
  }
  if (d.as === 'total') {
    // For a limit on each payment, the count explains the total better than last month.
    const by = threshold ? undefined : d.by;
    const until = longDate(new Date(now.getFullYear(), now.getMonth() - 1, Math.min(now.getDate(), new Date(now.getFullYear(), now.getMonth(), 0).getDate())), lang);
    if (show) return { lead: plain, note: [by && say.moreTimes(Math.abs(by), by > 0, until), say.cameTo(d.amount)].filter(Boolean).join(' '), spoken: inPayments };
    if (average) return { lead: plain, note: say.eachNote(count, d.amount), spoken: `${capital(spokenRupees(leading(d), lang))} ${say.each(on, when)}${say.end}` };
    const top = nameOf(d.top);
    // A stretch that began before the first payment isn't all of it, so he says where his begin.
    const begins = of.span && new Date(bookOf(l.spends).rows.reduce((t, e) => Math.min(t, e.ts), Infinity));
    const late = begins && dayKey(new Date(+begins - 7 * 86_400_000)) > of.span!.from ? say.knownFrom(longDate(begins, lang)) : '';
    return {
      lead: plain,
      note: late ? `${planCopy[lang].spentText(count)} ${late}` : by !== undefined && Math.abs(by) >= SAME ? say.more(Math.abs(by), by > 0, until) : planCopy[lang].spentText(count, top && `${top.name}, ${rupees(top.amount)}`),
      spoken: by === undefined ? inPayments : `${capital(say.say.inAll(amount))} ${Math.abs(by) >= SAME ? say.say.than(spokenRupees(Math.abs(by), lang), by > 0) : say.say.aboutSame}`,
    };
  }

  const top = d.parts[0];
  const share = top.amount / d.amount;
  const percent = Math.round(share * 100);
  const portion = (x: number) => say.shares[[0.9, 0.55, 0.45, 0.3, 0.2].findIndex((least) => x >= least)] as string | undefined;
  const total = say.say.inAll(amount);
  const text = plain;
  const payments = (kind: Kind | undefined, n: number) => whereCopy[lang].times(kind ?? 'local', n);
  if (d.by === 'day' || d.by === 'weekday' || d.by === 'hour' || d.by === 'month') {
    const at = d.by === 'month' ? say.inMonth(monthName(dated(`${top.key}-01`), lang)) : d.by === 'day' ? say.onDate(longDate(dated(top.key), lang)) : d.by === 'weekday' ? say.onWeekday(weekdayName(Number(top.key), lang)) : say.atHours[top.key as DayPart];
    if (show) return { lead: text, note: say.mostTimes(at, whereCopy[lang].times('local', top.count)), spoken: inPayments };
    return { lead: text, note: (share > 0.5 ? say.mostAt : say.biggestAt)(at, percent), spoken: `${say.say.at(at, portion(share))} ${total}` };
  }
  if (d.by === 'budget') {
    const budget = l.categories.find((x) => x.id === top.key);
    const to = say.to(partName(top, 'budget', l, lang), budget ? categoryWords(lang, budget).on : outside(top.key as Loose, lang)[1]);
    if (show) return { lead: text, note: say.mostTimes(budget ? categoryWords(lang, budget).on : lang === 'en-IN' ? say.names([to]) : to, whereCopy[lang].times('local', top.count)), spoken: inPayments };
    return { lead: text, note: say.most(to, percent), spoken: `${say.say.most(to, portion(share))} ${total}` };
  }
  if (d.parts.length === 1) return { lead: text, note: say.allOf(top.name, payments(top.kind, top.count)), spoken: inPayments };
  if (show) return { lead: text, note: say.mostTimes(say.names([top.name]), payments(top.kind, top.count)), spoken: inPayments };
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
