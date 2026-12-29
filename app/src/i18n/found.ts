import type { Facts } from '../brain/found/prove.ts';
import type { Subject, When } from '../brain/found/types.ts';
import { monthName, monthShort, rupees } from '../core/format.ts';
import type { Look } from '../core/screen.ts';
import type { Lang } from '../core/types.ts';
import type { Insight } from '../brain/insights/types.ts';
import { mr, type CategoryWords } from './words.ts';

export const foundCopy = {
  'en-IN': { noticed: 'Chanakya noticed', options: 'Options', dismiss: 'Not useful', quiet: 'I’ll leave this subject out', payments: 'These payments' },
  'hi-IN': { noticed: 'चाणक्य ने देखा', options: 'विकल्प', dismiss: 'यह काम का नहीं है', quiet: 'अब इस बारे में नहीं बताऊँगी', payments: 'ये पेमेंट' },
  'mr-IN': { noticed: 'चाणक्यला दिसलं', options: 'पर्याय', dismiss: 'हे उपयोगाचं नाही', quiet: 'यापुढे याबद्दल सांगणार नाही', payments: 'ही पेमेंट्स' },
};

type Asks = { where: (c: CategoryWords) => string; less: (c: CategoryWords) => string; versus: (c: CategoryWords) => string; shop: (name: string) => string; bill: string; plans: string };
/** Questions made of what is true today. The phone has to be able to answer every one by itself: `day.test.ts` asks them all. */
export const askCopy: Record<Lang, Asks> = {
  'en-IN': { where: (c) => `Where did my ${c.inline} money go this month?`, less: (c) => `How can I spend less ${c.on}?`, versus: (c) => `How does ${c.inline} compare with last month?`, shop: (name) => `How much did I spend on ${name} this month?`, bill: 'When is my card bill due?', plans: 'Which subscriptions am I paying for?' },
  'hi-IN': { where: (c) => `इस महीने ${c.on} पैसा कहाँ गया?`, less: (c) => `${c.on} खर्च कैसे कम करूँ?`, versus: (c) => `पिछले महीने के मुकाबले ${c.on} कितना खर्च हुआ?`, shop: (name) => `इस महीने ${name} पर कितना खर्च हुआ?`, bill: 'मेरा कार्ड का बिल कब भरना है?', plans: 'कौन-कौन से सब्सक्रिप्शन चल रहे हैं?' },
  'mr-IN': { where: (c) => `या महिन्यात ${c.on} पैसे कुठे गेले?`, less: (c) => `${c.on} खर्च कसा कमी करू?`, versus: (c) => `मागच्या महिन्याच्या तुलनेत ${c.on} किती खर्च झाला?`, shop: (name) => `या महिन्यात ${mr(name, 'वर')} किती खर्च झाला?`, bill: 'माझं कार्डचं बिल कधी भरायचं आहे?', plans: 'कोणकोणती सबस्क्रिप्शन्स सुरू आहेत?' },
};

const kinds: Record<Lang, Record<Subject, string>> = {
  'en-IN': { food_app: 'food delivery', eating_out: 'eating out', quick: 'grocery deliveries', grocery: 'grocery shops', cab: 'cabs', travel: 'travel', fuel: 'fuel', online: 'online shopping', store: 'in-store shopping', fun: 'entertainment' },
  'hi-IN': { food_app: 'बाहर से मँगाए खाने', eating_out: 'बाहर खाने', quick: 'घर मँगाए राशन', grocery: 'किराने की दुकानों', cab: 'कैब', travel: 'सफ़र', fuel: 'पेट्रोल और डीज़ल', online: 'ऑनलाइन खरीदारी', store: 'दुकानों में खरीदारी', fun: 'मनोरंजन' },
  'mr-IN': { food_app: 'बाहेरून मागवलेल्या जेवणावर', eating_out: 'बाहेर खाण्यावर', quick: 'घरपोच किराण्यावर', grocery: 'किराणा दुकानांत', cab: 'कॅबवर', travel: 'प्रवासावर', fuel: 'इंधनावर', online: 'ऑनलाइन खरेदीवर', store: 'दुकानांतल्या खरेदीवर', fun: 'मनोरंजनावर' },
};
const times: Record<Lang, Record<When, string>> = {
  'en-IN': { morning: 'in the morning', afternoon: 'in the afternoon', evening: 'in the evening', night: 'at night', weekends: 'on weekends', weekdays: 'on weekdays' },
  'hi-IN': { morning: 'सुबह', afternoon: 'दोपहर में', evening: 'शाम को', night: 'रात में', weekends: 'शनिवार और रविवार को', weekdays: 'सोमवार से शुक्रवार के बीच' },
  'mr-IN': { morning: 'सकाळी', afternoon: 'दुपारी', evening: 'संध्याकाळी', night: 'रात्री', weekends: 'शनिवारी आणि रविवारी', weekdays: 'सोमवार ते शुक्रवार' },
};
const hours: Record<When, string> = {
  morning: 'between 5 am and noon', afternoon: 'between noon and 5 pm', evening: 'between 5 and 9 pm',
  night: 'between 9 pm and 5 am', weekdays: 'Monday to Friday', weekends: 'on Saturdays and Sundays',
};
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function foundWords(f: Facts, lang: Lang) {
  const name = (s: string) => kinds[lang][s as Subject] ?? (lang === 'mr-IN' ? mr(s, 'वर') : s);
  const a = name(f.subject), b = f.other && name(f.other);
  const [total, last, earlier, average, before, other, was, part] =
    [f.total, f.last, f.earlier, f.average, f.lastAverage, f.otherTotal, f.otherLast, f.part].map(rupees);
  const { count, lastCount, partCount, through } = f;
  const all = count === partCount;
  /** Small deliveries in place of trips to the shop, which is said the way people say it. */
  const toDoor = f.subject === 'quick' && f.other === 'grocery';
  const time = f.when === 'all' ? '' : times[lang][f.when];
  const at = new Date(f.day + 'T00:00:00');
  const [m, prev, old] = [0, 1, 2].map(i => (lang === 'en-IN' ? monthShort : monthName)(new Date(at.getFullYear(), at.getMonth() - i, 1), lang));

  if (lang === 'hi-IN') {
    const by = through === at.getDate() ? 'इस महीने अब तक' : `${through} तारीख़ तक`;
    switch (f.shape) {
      case 'shift': return toDoor && f.perPayment ? { title: 'राशन अब ज़्यादा बार घर मँगाया जा रहा है', note: `${by} ${count} बार, पिछले महीने तब तक ${lastCount} बार। दुकान का औसत बिल ${was} से घटकर ${other} हुआ।` } : f.perPayment ? { title: `${a} पर ज़्यादा बार, ${b} पर छोटी रकम`, note: `${by} ${count} बार पेमेंट हुआ, पिछले महीने इसी तारीख़ तक ${lastCount} बार। ${b} पर औसत पेमेंट ${was} से घटकर ${other} हुआ।` } : { title: `${a} पर ज़्यादा, ${b} पर कम`, note: `${through} तारीख़ तक का खर्च पिछले महीने के मुक़ाबले ${a} पर ${last} से बढ़कर ${total} हुआ और ${b} पर ${was} से घटकर ${other}।` };
      case 'creep': return { title: `${a} पर हर बार औसतन ज़्यादा खर्च`, note: `${by} ${count} पेमेंट का औसत ${average} रहा। पिछले महीने इसी तारीख़ तक ${before} था।` };
      case 'more_for_less': return { title: `${a} पर ज़्यादा बार पेमेंट, फिर भी कम खर्च`, note: `${by} ${count} बार में ${total} गए। पिछले महीने इसी तारीख़ तक ${lastCount} बार में ${last} गए थे।` };
      case 'win': return { title: `${a} पर खर्च कम ही रहा`, note: `हर महीने की ${through} तारीख़ तक देखें तो ${old} में ${earlier}, ${prev} में ${last} और ${m} में ${total} खर्च हुए।` };
      case 'cluster': return { title: `${a} पर सबसे ज़्यादा खर्च ${time}`, note: `${by} ${all ? `पूरे ${total}` : `${total} में से ${part}`} ${time} खर्च हुए।` };
    }
  }
  if (lang === 'mr-IN') {
    const by = through === at.getDate() ? 'या महिन्यात आतापर्यंत' : `${through} तारखेपर्यंत`;
    switch (f.shape) {
      case 'shift': return toDoor && f.perPayment ? { title: 'किराणा आता जास्त वेळा घरपोच मागवला जातोय', note: `${by} ${count} वेळा, मागच्या महिन्यात तोपर्यंत ${lastCount} वेळा. दुकानातलं सरासरी बिल ${was} वरून ${other} झालं.` } : f.perPayment ? { title: `${a} जास्त वेळा, ${b} कमी रक्कम`, note: `${by} ${count} ${count === 1 ? 'पेमेंट झालं' : 'पेमेंट्स झाली'}. मागच्या महिन्यात याच तारखेपर्यंत ${lastCount} ${lastCount === 1 ? 'झालं होतं' : 'झाली होती'}. ${b} सरासरी रक्कम ${was} वरून ${other} झाली.` } : { title: `${a} जास्त, ${b} कमी`, note: `मागच्या महिन्याच्या तुलनेत ${through} तारखेपर्यंतचा खर्च ${a} ${last} वरून ${total} झाला, तर ${b} ${was} वरून ${other} झाला.` };
      case 'creep': return { title: `${a} प्रत्येक वेळी सरासरी जास्त खर्च`, note: `${by} ${count} पेमेंट्सची सरासरी ${average} आहे. मागच्या महिन्यात याच तारखेपर्यंत ती ${before} होती.` };
      case 'more_for_less': return { title: `${a} पेमेंट्स वाढली, खर्च कमी झाला`, note: `${by} ${count} ${count === 1 ? 'पेमेंटमध्ये' : 'पेमेंट्समध्ये'} ${total} गेले. मागच्या महिन्यात याच तारखेपर्यंत ${lastCount} ${lastCount === 1 ? 'पेमेंटमध्ये' : 'पेमेंट्समध्ये'} ${last} गेले होते.` };
      case 'win': return { title: `${a} खर्च याही महिन्यात कमीच आहे`, note: `दर महिन्याच्या ${through} तारखेपर्यंतचा खर्च पाहिला तर ${mr(old, 'मध्ये')} ${earlier}, ${mr(prev, 'मध्ये')} ${last} आणि ${mr(m, 'मध्ये')} ${total} गेले.` };
      case 'cluster': return { title: `${a} सर्वाधिक खर्च ${time}`, note: `${by} ${all ? `सगळे ${total}` : `${total} पैकी ${part}`} ${time} गेले.` };
    }
  }
  const by = through === at.getDate() ? 'so far this month' : `by ${through} ${m}`;
  switch (f.shape) {
    case 'shift': return f.perPayment ? { title: `More ${f.subject === 'quick' ? a : 'payments for ' + a}, smaller ${f.other === 'grocery' ? 'shop bills' : b + ' payments'}`, note: `${count} ${by}, up from ${lastCount} by now last month. ${f.other === 'grocery' ? 'The average shop bill' : `The average payment at ${b}`} fell from ${was} to ${other}.` } : { title: `More on ${a}, less on ${b}`, note: `By day ${through}, spending on ${a} went from ${last} last month to ${total} this month. On ${b} it fell from ${was} to ${other}.` };
    case 'creep': return { title: `${cap(a)} · ${rupees(f.average - f.lastAverage)} more per payment`, note: `Your ${count} payments ${by} averaged ${average}, up from ${before} by the same date last month.` };
    case 'more_for_less': return { title: `More payments, less spent on ${a}`, note: `${count} payments came to ${total} ${by}. By the same date last month, ${lastCount} came to ${last}.` };
    case 'win': return { title: `You’ve kept ${a} spending down`, note: `In the first ${through} days of each month, you spent ${earlier} in ${old}, ${last} in ${prev} and ${total} in ${m}.` };
    case 'cluster': return { title: `${cap(a)} ${f.subject === 'cab' ? 'cost' : 'costs'} you most ${time}`, note: `${all ? `All ${total}` : `${part} of ${total}`} ${by} went ${hours[f.when as When]}.` };
  }
}

/** The chat draws only this month's matching payments. The proof also holds both comparison months. */
export function foundOpening(x: Insight, lang: Lang) {
  const f = x.facts as Facts;
  const picture: Look = { as: 'picked', title: foundCopy[lang].payments, ids: x.proof.slice(0, f.partCount || f.count) };
  return { id: x.id, ...foundWords(f, lang), proof: x.proof, picture };
}
