import type { Facts } from '../brain/found/prove.ts';
import type { Subject, When } from '../brain/found/types.ts';
import { monthName, monthShort, rupees } from '../core/format.ts';
import type { Look } from '../core/screen.ts';
import type { Lang } from '../core/types.ts';
import type { Insight } from '../brain/insights/types.ts';
import { mr, type CategoryWords } from './words.ts';
import { inEvery } from './every.ts';

export const foundCopy = inEvery('foundCopy', {
  'en-IN': { noticed: 'Chanakya noticed', options: 'Options', dismiss: 'Not useful', quiet: 'I’ll leave this subject out', payments: 'These payments' },
  'hi-IN': { noticed: 'चाणक्य ने देखा', options: 'विकल्प', dismiss: 'यह काम का नहीं है', quiet: 'अब इस बारे में नहीं बताऊँगा', payments: 'ये पेमेंट' },
  'mr-IN': { noticed: 'चाणक्यला दिसलं', options: 'पर्याय', dismiss: 'हे उपयोगाचं नाही', quiet: 'यापुढे याबद्दल सांगणार नाही', payments: 'ही पेमेंट्स' },
});

type Asks = { where: (c: CategoryWords) => string; less: (c: CategoryWords) => string; versus: (c: CategoryWords) => string; shop: (name: string) => string; bill: string; plans: string };
/** Questions made of what is true today. The phone has to be able to answer every one by itself: `day.test.ts` asks them all. */
export const askCopy = inEvery<Asks>('askCopy', {
  'en-IN': { where: (c) => `Where did my ${c.inline} money go this month?`, less: (c) => `How can I spend less ${c.on}?`, versus: (c) => `How does ${c.inline} compare with last month?`, shop: (name) => `How much did I spend on ${name} this month?`, bill: 'When is my card bill due?', plans: 'Which subscriptions am I paying for?' },
  'hi-IN': { where: (c) => `इस महीने ${c.on} पैसा कहाँ गया?`, less: (c) => `${c.on} खर्च कैसे कम करूँ?`, versus: (c) => `पिछले महीने के मुकाबले ${c.on} कितना खर्च हुआ?`, shop: (name) => `इस महीने ${name} पर कितना खर्च हुआ?`, bill: 'मेरा कार्ड का बिल कब भरना है?', plans: 'कौन-कौन से सब्सक्रिप्शन चल रहे हैं?' },
  'mr-IN': { where: (c) => `या महिन्यात ${c.on} पैसे कुठे गेले?`, less: (c) => `${c.on} खर्च कसा कमी करू?`, versus: (c) => `मागच्या महिन्याच्या तुलनेत ${c.on} किती खर्च झाला?`, shop: (name) => `या महिन्यात ${mr(name, 'वर')} किती खर्च झाला?`, bill: 'माझं कार्डचं बिल कधी भरायचं आहे?', plans: 'कोणकोणती सबस्क्रिप्शन्स सुरू आहेत?' },
});

export const foundKinds = inEvery<Record<Subject, string>>('foundKinds', {
  'en-IN': { food_app: 'food delivery', eating_out: 'eating out', quick: 'grocery deliveries', grocery: 'grocery shops', cab: 'cabs', travel: 'travel', fuel: 'fuel', online: 'online shopping', store: 'in-store shopping', fun: 'entertainment' },
  'hi-IN': { food_app: 'बाहर से मँगाए खाने', eating_out: 'बाहर खाने', quick: 'घर मँगाए राशन', grocery: 'किराने की दुकानों', cab: 'कैब', travel: 'सफ़र', fuel: 'पेट्रोल और डीज़ल', online: 'ऑनलाइन खरीदारी', store: 'दुकानों में खरीदारी', fun: 'मनोरंजन' },
  'mr-IN': { food_app: 'बाहेरून मागवलेल्या जेवणावर', eating_out: 'बाहेर खाण्यावर', quick: 'घरपोच किराण्यावर', grocery: 'किराणा दुकानांत', cab: 'कॅबवर', travel: 'प्रवासावर', fuel: 'इंधनावर', online: 'ऑनलाइन खरेदीवर', store: 'दुकानांतल्या खरेदीवर', fun: 'मनोरंजनावर' },
});
export const foundTimes = inEvery<Record<When, string>>('foundTimes', {
  'en-IN': { morning: 'in the morning', afternoon: 'in the afternoon', evening: 'in the evening', night: 'at night', weekends: 'on weekends', weekdays: 'on weekdays' },
  'hi-IN': { morning: 'सुबह', afternoon: 'दोपहर में', evening: 'शाम को', night: 'रात में', weekends: 'शनिवार और रविवार को', weekdays: 'सोमवार से शुक्रवार के बीच' },
  'mr-IN': { morning: 'सकाळी', afternoon: 'दुपारी', evening: 'संध्याकाळी', night: 'रात्री', weekends: 'शनिवारी आणि रविवारी', weekdays: 'सोमवार ते शुक्रवार' },
});
const hours: Record<When, string> = {
  morning: 'between 5 am and noon', afternoon: 'between noon and 5 pm', evening: 'between 5 and 9 pm',
  night: 'between 9 pm and 5 am', weekdays: 'Monday to Friday', weekends: 'on Saturdays and Sundays',
};
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** What a finding has to say, with names in the form of `foundKinds` and amounts written out. */
type Said = {
  /** What it is about, and what it is held against. */
  a: string; b: string; kind: Facts['subject']; than?: Facts['other'];
  total: string; last: string; earlier: string; average: string; before: string; other: string; was: string; part: string; /** What each payment is more by. */ more: string;
  count: number; lastCount: number;
  /** The day of the month it was counted to, and whether that is today. */
  through: number; today: boolean;
  /** Whether everything fell in that part of the day or week, and its words. */
  all: boolean; time: string; when: Facts['when'];
  /** Each payment is meant, and not the whole. */
  perPayment: boolean;
  /** Small deliveries in place of trips to the shop, which is said the way people say it. */
  toDoor: boolean;
  /** This month, the one before and the one before that. */
  m: string; prev: string; old: string;
};
type Line = { title: string; note: string };
/** One sentence for each shape a finding can have. `on` turns a shop's or a budget's name into the form `foundKinds` has. */
export type FoundLines = Record<Facts['shape'], (f: Said) => Line> & { on: (name: string) => string };
const byEn = (f: Said) => (f.today ? 'so far this month' : `by ${f.through} ${f.m}`);
const byHi = (f: Said) => (f.today ? 'इस महीने अब तक' : `${f.through} तारीख़ तक`);
const byMr = (f: Said) => (f.today ? 'या महिन्यात आतापर्यंत' : `${f.through} तारखेपर्यंत`);
export const foundLines = inEvery<FoundLines>('foundLines', {
  'en-IN': {
    on: (x) => x,
    shift: (f) => (f.perPayment ? { title: `More ${f.kind === 'quick' ? f.a : 'payments for ' + f.a}, smaller ${f.than === 'grocery' ? 'shop bills' : f.b + ' payments'}`, note: `${f.count} ${byEn(f)}, up from ${f.lastCount} by now last month. ${f.than === 'grocery' ? 'The average shop bill' : `The average payment at ${f.b}`} fell from ${f.was} to ${f.other}.` } : { title: `More on ${f.a}, less on ${f.b}`, note: `By day ${f.through}, spending on ${f.a} went from ${f.last} last month to ${f.total} this month. On ${f.b} it fell from ${f.was} to ${f.other}.` }),
    creep: (f) => ({ title: `${cap(f.a)} · ${f.more} more per payment`, note: `Your ${f.count} payments ${byEn(f)} averaged ${f.average}, up from ${f.before} by the same date last month.` }),
    more_for_less: (f) => ({ title: `More payments, less spent on ${f.a}`, note: `${f.count} payments came to ${f.total} ${byEn(f)}. By the same date last month, ${f.lastCount} came to ${f.last}.` }),
    win: (f) => ({ title: `You’ve kept ${f.a} spending down`, note: `In the first ${f.through} days of each month, you spent ${f.earlier} in ${f.old}, ${f.last} in ${f.prev} and ${f.total} in ${f.m}.` }),
    cluster: (f) => ({ title: `${cap(f.a)} ${f.kind === 'cab' ? 'cost' : 'costs'} you most ${f.time}`, note: `${f.all ? `All ${f.total}` : `${f.part} of ${f.total}`} ${byEn(f)} went ${hours[f.when as When]}.` }),
  },
  'hi-IN': {
    on: (x) => x,
    shift: (f) => (f.toDoor && f.perPayment ? { title: 'राशन अब ज़्यादा बार घर मँगाया जा रहा है', note: `${byHi(f)} ${f.count} बार, पिछले महीने तब तक ${f.lastCount} बार। दुकान का औसत बिल ${f.was} से घटकर ${f.other} हुआ।` } : f.perPayment ? { title: `${f.a} पर ज़्यादा बार, ${f.b} पर छोटी रकम`, note: `${byHi(f)} ${f.count} बार पेमेंट हुआ, पिछले महीने इसी तारीख़ तक ${f.lastCount} बार। ${f.b} पर औसत पेमेंट ${f.was} से घटकर ${f.other} हुआ।` } : { title: `${f.a} पर ज़्यादा, ${f.b} पर कम`, note: `${f.through} तारीख़ तक का खर्च पिछले महीने के मुक़ाबले ${f.a} पर ${f.last} से बढ़कर ${f.total} हुआ और ${f.b} पर ${f.was} से घटकर ${f.other}।` }),
    creep: (f) => ({ title: `${f.a} पर हर बार औसतन ज़्यादा खर्च`, note: `${byHi(f)} ${f.count} पेमेंट का औसत ${f.average} रहा। पिछले महीने इसी तारीख़ तक ${f.before} था।` }),
    more_for_less: (f) => ({ title: `${f.a} पर ज़्यादा बार पेमेंट, फिर भी कम खर्च`, note: `${byHi(f)} ${f.count} बार में ${f.total} गए। पिछले महीने इसी तारीख़ तक ${f.lastCount} बार में ${f.last} गए थे।` }),
    win: (f) => ({ title: `${f.a} पर खर्च कम ही रहा`, note: `हर महीने की ${f.through} तारीख़ तक देखें तो ${f.old} में ${f.earlier}, ${f.prev} में ${f.last} और ${f.m} में ${f.total} खर्च हुए।` }),
    cluster: (f) => ({ title: `${f.a} पर सबसे ज़्यादा खर्च ${f.time}`, note: `${byHi(f)} ${f.all ? `पूरे ${f.total}` : `${f.total} में से ${f.part}`} ${f.time} खर्च हुए।` }),
  },
  'mr-IN': {
    on: (x) => mr(x, 'वर'),
    shift: (f) => (f.toDoor && f.perPayment ? { title: 'किराणा आता जास्त वेळा घरपोच मागवला जातोय', note: `${byMr(f)} ${f.count} वेळा, मागच्या महिन्यात तोपर्यंत ${f.lastCount} वेळा. दुकानातलं सरासरी बिल ${f.was} वरून ${f.other} झालं.` } : f.perPayment ? { title: `${f.a} जास्त वेळा, ${f.b} कमी रक्कम`, note: `${byMr(f)} ${f.count} ${f.count === 1 ? 'पेमेंट झालं' : 'पेमेंट्स झाली'}. मागच्या महिन्यात याच तारखेपर्यंत ${f.lastCount} ${f.lastCount === 1 ? 'झालं होतं' : 'झाली होती'}. ${f.b} सरासरी रक्कम ${f.was} वरून ${f.other} झाली.` } : { title: `${f.a} जास्त, ${f.b} कमी`, note: `मागच्या महिन्याच्या तुलनेत ${f.through} तारखेपर्यंतचा खर्च ${f.a} ${f.last} वरून ${f.total} झाला, तर ${f.b} ${f.was} वरून ${f.other} झाला.` }),
    creep: (f) => ({ title: `${f.a} प्रत्येक वेळी सरासरी जास्त खर्च`, note: `${byMr(f)} ${f.count} पेमेंट्सची सरासरी ${f.average} आहे. मागच्या महिन्यात याच तारखेपर्यंत ती ${f.before} होती.` }),
    more_for_less: (f) => ({ title: `${f.a} पेमेंट्स वाढली, खर्च कमी झाला`, note: `${byMr(f)} ${f.count} ${f.count === 1 ? 'पेमेंटमध्ये' : 'पेमेंट्समध्ये'} ${f.total} गेले. मागच्या महिन्यात याच तारखेपर्यंत ${f.lastCount} ${f.lastCount === 1 ? 'पेमेंटमध्ये' : 'पेमेंट्समध्ये'} ${f.last} गेले होते.` }),
    win: (f) => ({ title: `${f.a} खर्च याही महिन्यात कमीच आहे`, note: `दर महिन्याच्या ${f.through} तारखेपर्यंतचा खर्च पाहिला तर ${mr(f.old, 'मध्ये')} ${f.earlier}, ${mr(f.prev, 'मध्ये')} ${f.last} आणि ${mr(f.m, 'मध्ये')} ${f.total} गेले.` }),
    cluster: (f) => ({ title: `${f.a} सर्वाधिक खर्च ${f.time}`, note: `${byMr(f)} ${f.all ? `सगळे ${f.total}` : `${f.total} पैकी ${f.part}`} ${f.time} गेले.` }),
  },
});

export function foundWords(f: Facts, lang: Lang) {
  const say = foundLines[lang];
  const name = (s: string) => foundKinds[lang][s as Subject] ?? say.on(s);
  const [total, last, earlier, average, before, other, was, part, more] =
    [f.total, f.last, f.earlier, f.average, f.lastAverage, f.otherTotal, f.otherLast, f.part, f.average - f.lastAverage].map(rupees);
  const at = new Date(f.day + 'T00:00:00');
  const [m, prev, old] = [0, 1, 2].map(i => (lang === 'en-IN' ? monthShort : monthName)(new Date(at.getFullYear(), at.getMonth() - i, 1), lang));
  return say[f.shape]({
    a: name(f.subject), b: f.other ? name(f.other) : '', kind: f.subject, than: f.other, total, last, earlier, average, before, other, was, part, more,
    count: f.count, lastCount: f.lastCount, through: f.through, today: f.through === at.getDate(), all: f.count === f.partCount,
    time: f.when === 'all' ? '' : foundTimes[lang][f.when], when: f.when, perPayment: !!f.perPayment, toDoor: f.subject === 'quick' && f.other === 'grocery', m, prev, old,
  });
}

/** The chat draws only this month's matching payments. The proof also holds both comparison months. */
export function foundOpening(x: Insight, lang: Lang) {
  const f = x.facts as Facts;
  const picture: Look = { as: 'picked', title: foundCopy[lang].payments, ids: x.proof.slice(0, f.partCount || f.count) };
  return { id: x.id, ...foundWords(f, lang), proof: x.proof, picture };
}
