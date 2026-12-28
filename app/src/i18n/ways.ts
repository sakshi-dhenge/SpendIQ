import type { Way } from '../brain/ways.ts';
import { dueDay, monthName, rupees } from '../core/format.ts';
import type { Lang } from '../core/types.ts';
import { mr, type CategoryWords as W } from './words.ts';

type Job = 'music' | 'video' | 'storage' | 'ai';
type Words = { title: string; why: string };

/** The page that says what could be kept, and each change on it. Titles say what to do, and the line under them why. */
const en = {
  title: 'Ways to save',
  keep: 'you could keep each month',
  sooner: (goal: string, days: number) => `Each month of that brings ${goal} ${days === 1 ? 'a day' : `${days} days`} closer.`,
  then: 'Then', also: 'Worth a look too',
  orders: (month: string, count: number, each: number): Words => ({ title: 'Two fewer food orders', why: `${count} in ${month}, about ${rupees(each)} each` }),
  ordersFees: (month: string, count: number, all: number, fees: number): Words => ({ title: 'Two fewer food orders', why: `${count} in ${month}, ${rupees(all)}. About ${rupees(fees)} was platform fees.` }),
  card: (name: string, places: string[], month: string, missed: number): Words => ({ title: `Use ${name} ${places.length ? `on ${places.join(' and ')}` : 'online'}`, why: `${rupees(missed)} went another way in ${month}.` }),
  cabs: (month: string, count: number, each: number, fare: number): Words => ({ title: 'Metro for two cab rides', why: `${count} in ${month}, about ${rupees(each)} each. Metro is about ${rupees(fare)}.` }),
  twice: (job: Job, names: string, all: number, least: string): Words => ({ title: `Keep one ${{ music: 'music', video: 'streaming', storage: 'storage', ai: 'AI' }[job]} plan`, why: `${names}, ${rupees(all)} a month together. Letting go of ${least} keeps this much.` }),
  plan: (name: string, when: string): Words => ({ title: `Stop ${name}`, why: `Renews ${when}. Only if you no longer use it.` }),
  lower: (w: W, n: number) => `Lower ${w.inline} by ${rupees(n)}`,
  lowered: (w: W, limit: number) => `${w.budget} is ${rupees(limit)} a month now`,
  see: 'See them', plans: 'See both plans', theCard: 'See the card',
  later: 'Not now', laterSaid: 'Okay, not this month',
  none: { title: 'Nothing stands out yet', note: 'I look at your orders, rides and plans as the month goes on.' },
  home: (n: number) => `You could keep ${rupees(n)} a month`,
  homeNote: (first: string, more: number) => (more ? `${first}, and ${more} more` : first),
  go: 'See the ways',
  start: { title: 'Which way to save should I start with?', note: 'Talk it over with Savvy' },
};
export type WaysCopy = typeof en;

const hi: WaysCopy = {
  title: 'बचाने के तरीके',
  keep: 'हर महीने बच सकते हैं',
  sooner: (goal, days) => `ऐसा हर महीना ${goal} को ${days} दिन करीब लाएगा।`,
  then: 'इसके बाद', also: 'ये भी देख लें',
  orders: (month, count, each) => ({ title: 'खाने के दो ऑर्डर कम', why: `${month} में ${count}, हर बार करीब ${rupees(each)}` }),
  ordersFees: (month, count, all, fees) => ({ title: 'खाने के दो ऑर्डर कम', why: `${month} में ${count}, कुल ${rupees(all)}। करीब ${rupees(fees)} प्लेटफ़ॉर्म फ़ीस।` }),
  card: (name, places, month, missed) => ({ title: `${places.length ? `${places.join(' और ')} पर` : 'ऑनलाइन'} पेमेंट ${name} से`, why: `${month} में ${rupees(missed)} किसी और तरीके से गए।` }),
  cabs: (month, count, each, fare) => ({ title: 'दो कैब की जगह मेट्रो', why: `${month} में ${count}, एक करीब ${rupees(each)} की। मेट्रो करीब ${rupees(fare)}।` }),
  twice: (job, names, all, least) => ({ title: `एक ही ${{ music: 'म्यूज़िक', video: 'स्ट्रीमिंग', storage: 'स्टोरेज', ai: 'AI' }[job]} प्लान रखें`, why: `${names}, मिलाकर महीने के ${rupees(all)}। इनमें ${least} सबसे सस्ता है।` }),
  plan: (name, when) => ({ title: `${name} बंद करें`, why: `${when} रिन्यू होगा। सिर्फ़ तब, जब अब काम न आता हो।` }),
  lower: (w, n) => `${w.budget} ${rupees(n)} घटाएँ`,
  lowered: (w, limit) => `${w.budget} अब महीने का ${rupees(limit)} है`,
  see: 'पेमेंट देखें', plans: 'दोनों प्लान देखें', theCard: 'कार्ड देखें',
  later: 'अभी नहीं', laterSaid: 'ठीक है, इस महीने नहीं',
  none: { title: 'अभी कुछ ख़ास नहीं दिखा', note: 'महीना आगे बढ़ेगा तो ऑर्डर, राइड और प्लान देखती रहूँगी।' },
  home: (n) => `महीने के ${rupees(n)} बच सकते हैं`,
  homeNote: (first, more) => (more ? `${first}, और ${more} तरीके` : first),
  go: 'तरीके देखें',
  start: { title: 'बचत की शुरुआत किससे करूँ?', note: 'Savvy से बात करें' },
};

const mrCopy: WaysCopy = {
  title: 'वाचवायचे मार्ग',
  keep: 'दर महिन्याला वाचू शकतात',
  sooner: (goal, days) => `असा प्रत्येक महिना ${mr(goal, 'ला')} ${days} दिवस जवळ आणेल.`,
  then: 'त्यानंतर', also: 'हेही बघून घ्या',
  orders: (month, count, each) => ({ title: 'जेवणाच्या दोन ऑर्डर कमी', why: `${mr(month, 'मध्ये')} ${count}, प्रत्येक वेळी सुमारे ${rupees(each)}` }),
  ordersFees: (month, count, all, fees) => ({ title: 'जेवणाच्या दोन ऑर्डर कमी', why: `${mr(month, 'मध्ये')} ${count}, एकूण ${rupees(all)}. सुमारे ${rupees(fees)} प्लॅटफॉर्म फी.` }),
  card: (name, places, month, missed) => ({ title: `${places.length ? mr(places.join(' आणि '), 'वर') : 'ऑनलाइन'} पेमेंट ${name} ने`, why: `${mr(month, 'मध्ये')} ${rupees(missed)} दुसऱ्या मार्गाने गेले.` }),
  cabs: (month, count, each, fare) => ({ title: 'दोन कॅबऐवजी मेट्रो', why: `${mr(month, 'मध्ये')} ${count}, एक सुमारे ${rupees(each)}. मेट्रो सुमारे ${rupees(fare)}.` }),
  twice: (job, names, all, least) => ({ title: `एकच ${{ music: 'म्युझिक', video: 'स्ट्रीमिंग', storage: 'स्टोरेज', ai: 'AI' }[job]} प्लॅन ठेवा`, why: `${names}, मिळून महिन्याला ${rupees(all)}. यात ${least} सगळ्यात स्वस्त आहे.` }),
  plan: (name, when) => ({ title: `${name} बंद करा`, why: `${when} रिन्यू होईल. आता वापरत नसाल तरच.` }),
  lower: (w, n) => `${w.budget} ${rupees(n)} कमी करा`,
  lowered: (w, limit) => `${w.budget} आता महिन्याला ${rupees(limit)} आहे`,
  see: 'पेमेंट्स बघा', plans: 'दोन्ही प्लॅन बघा', theCard: 'कार्ड बघा',
  later: 'आत्ता नको', laterSaid: 'ठीक आहे, या महिन्यात नाही',
  none: { title: 'अजून काही खास दिसलं नाही', note: 'महिना पुढे सरकेल तसं ऑर्डर, राइड आणि प्लॅन बघत राहीन.' },
  home: (n) => `महिन्याला ${rupees(n)} वाचू शकतात`,
  homeNote: (first, more) => (more ? `${first}, आणि आणखी ${more}` : first),
  go: 'मार्ग बघा',
  start: { title: 'बचतीची सुरुवात कशापासून करू?', note: 'Savvy शी बोला' },
};

export const waysCopy: Record<Lang, WaysCopy> = { 'en-IN': en, 'hi-IN': hi, 'mr-IN': mrCopy };

/** A way in the person's language. */
export function wayWords(w: Way, lang: Lang): Words {
  const say = waysCopy[lang];
  const n = (k: string) => Number(w.facts[k]);
  const month = monthName(w.at, lang);
  if (w.kind === 'orders') return w.facts.fees ? say.ordersFees(month, n('count'), n('all'), n('fees')) : say.orders(month, n('count'), n('each'));
  if (w.kind === 'card') return say.card(String(w.facts.name), w.facts.places ? String(w.facts.places).split('|') : [], month, n('missed'));
  if (w.kind === 'cabs') return say.cabs(month, n('count'), n('each'), n('fare'));
  if (w.kind === 'twice') return say.twice(w.facts.job as Job, String(w.facts.names), n('all'), String(w.facts.least));
  return say.plan(w.charge!.merchant, dueDay(w.charge!.inDays, w.charge!.on, lang));
}
