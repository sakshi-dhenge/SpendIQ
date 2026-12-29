import type { Way } from '../brain/ways.ts';
import type { Kind } from '../core/merchants.ts';
import { dueDay, monthName, rupees } from '../core/format.ts';
import type { Lang } from '../core/types.ts';
import { mr, type CategoryWords as W } from './words.ts';

type Job = 'music' | 'video' | 'storage' | 'ai';
type Words = { title: string; why: string };
/** One or two fewer of something they choose, a week or a month. */
type Less = (of: Kind, n: number, week: boolean) => string;

/** The page that says what could be kept, and each change on it. Titles say what to do, and the line under them why. */
const en = {
  title: 'Ways to save',
  keep: 'you could keep each month',
  sooner: (goal: string, days: number) => `Added to your virtual wallet, a month of that brings ${goal} ${days === 1 ? 'a day' : `${days} days`} closer.`,
  then: 'Then', also: 'Worth a look too',
  less: ((of, n, week) => {
    const [one, more] = ({ food_app: ['food order', 'food orders'], eating_out: ['meal out', 'meals out'], cab: ['ride', 'rides'], online: ['online order', 'online orders'], store: ['shopping trip', 'shopping trips'] } as Partial<Record<Kind, string[]>>)[of] ?? ['outing', 'outings'];
    return `${n === 1 ? `One fewer ${one}` : `Two fewer ${more}`} a ${week ? 'week' : 'month'}`;
  }) as Less,
  seen: (month: string, count: number, each: number) => `${count} in ${month}, about ${rupees(each)} each`,
  seenFees: (month: string, count: number, all: number, fees: number) => `${count} in ${month}, ${rupees(all)}. About ${rupees(fees)} was platform fees.`,
  card: (name: string, places: string[], month: string, missed: number): Words => ({ title: `Use ${name} ${places.length ? `on ${places.join(' and ')}` : 'online'}`, why: `${rupees(missed)} went another way in ${month}.` }),
  cabs: (month: string, count: number, each: number, fare: number): Words => ({ title: 'Metro for two cab rides', why: `${count} in ${month}, about ${rupees(each)} each. Metro is about ${rupees(fare)}.` }),
  twice: (job: Job, names: string, all: number, least: string): Words => ({ title: `Keep one ${{ music: 'music', video: 'streaming', storage: 'storage', ai: 'AI' }[job]} plan`, why: `${names}, ${rupees(all)} a month together. Letting go of ${least} keeps this much.` }),
  plan: (name: string, when: string): Words => ({ title: `Stop ${name}`, why: `Renews ${when}. Only if you no longer use it.` }),
  lower: (w: W, n: number) => `Lower ${w.inline} by ${rupees(n)}`,
  lowered: (w: W, limit: number) => `${w.budget} is ${rupees(limit)} a month now`,
  see: 'See them', plans: 'See both plans', theCard: 'See the card',
  later: 'Not now', laterSaid: 'Okay, not this month',
  none: { title: 'Nothing stands out yet', note: 'I look at your orders, rides and plans as the month goes on.' },
  /** Money already there, beside what a month could bring. */
  now: (n: number) => `Besides that, ${rupees(n)} is extra in your bank and could go to savings today.`,
  home: (n: number) => `You could keep ${rupees(n)} a month`,
  homeNote: (first: string, more: number) => (more ? `${first}, and ${more} more` : first),
  go: 'See the ways', choose: 'Choose one to start',
  start: { title: 'Which way to save should I start with?', note: 'Talk it over with Chanakya' },
};
export type WaysCopy = typeof en;

const hi: WaysCopy = {
  title: 'बचाने के तरीके',
  keep: 'हर महीने बच सकते हैं',
  sooner: (goal, days) => `वर्चुअल वॉलेट में डालें, तो ऐसा हर महीना ${goal} को ${days} दिन करीब लाएगा।`,
  then: 'इसके बाद', also: 'ये भी देख लें',
  less: (of, n, week) => {
    const [when, many] = [week ? 'हफ़्ते में' : 'महीने में', n === 1 ? 'एक' : 'दो'];
    return of === 'eating_out' ? `${when} ${many} बार कम बाहर खाना` : of === 'store' ? `${when} ${many} बार कम शॉपिंग` : of === 'food_app' ? `${when} खाने ${n === 1 ? 'का' : 'के'} ${many} ऑर्डर कम` : `${when} ${many} ${of === 'cab' ? 'राइड' : of === 'online' ? 'ऑनलाइन ऑर्डर' : 'आउटिंग'} कम`;
  },
  seen: (month, count, each) => `${month} में ${count}, हर बार करीब ${rupees(each)}`,
  seenFees: (month, count, all, fees) => `${month} में ${count}, कुल ${rupees(all)}। करीब ${rupees(fees)} प्लेटफ़ॉर्म फ़ीस।`,
  card: (name, places, month, missed) => ({ title: `${places.length ? `${places.join(' और ')} पर` : 'ऑनलाइन'} पेमेंट ${name} से`, why: `${month} में ${rupees(missed)} किसी और तरीके से गए।` }),
  cabs: (month, count, each, fare) => ({ title: 'दो कैब की जगह मेट्रो', why: `${month} में ${count}, एक करीब ${rupees(each)} की। मेट्रो करीब ${rupees(fare)}।` }),
  twice: (job, names, all, least) => ({ title: `एक ही ${{ music: 'म्यूज़िक', video: 'स्ट्रीमिंग', storage: 'स्टोरेज', ai: 'AI' }[job]} प्लान रखें`, why: `${names}, मिलाकर महीने के ${rupees(all)}। इनमें ${least} सबसे सस्ता है।` }),
  plan: (name, when) => ({ title: `${name} बंद करें`, why: `${when} रिन्यू होगा। सिर्फ़ तब, जब अब काम न आता हो।` }),
  lower: (w, n) => `${w.budget} ${rupees(n)} घटाएँ`,
  lowered: (w, limit) => `${w.budget} अब महीने का ${rupees(limit)} है`,
  see: 'पेमेंट देखें', plans: 'दोनों प्लान देखें', theCard: 'कार्ड देखें',
  later: 'अभी नहीं', laterSaid: 'ठीक है, इस महीने नहीं',
  none: { title: 'अभी कुछ ख़ास नहीं दिखा', note: 'महीना आगे बढ़ेगा तो ऑर्डर, राइड और प्लान देखती रहूँगी।' },
  now: (n) => `इसके अलावा बैंक में ${rupees(n)} अतिरिक्त हैं, जो आज ही बचत में जा सकते हैं।`,
  home: (n) => `महीने के ${rupees(n)} बच सकते हैं`,
  homeNote: (first, more) => (more ? `${first}, और ${more} तरीके` : first),
  go: 'तरीके देखें', choose: 'एक चुनकर शुरू करें',
  start: { title: 'बचत की शुरुआत किससे करूँ?', note: 'चाणक्य से बात करें' },
};

const mrCopy: WaysCopy = {
  title: 'वाचवायचे मार्ग',
  keep: 'दर महिन्याला वाचू शकतात',
  sooner: (goal, days) => `व्हर्च्युअल वॉलेटमध्ये टाकले, तर असा प्रत्येक महिना ${mr(goal, 'ला')} ${days} दिवस जवळ आणेल.`,
  then: 'त्यानंतर', also: 'हेही बघून घ्या',
  less: (of, n, week) => {
    const [when, many] = [week ? 'आठवड्यात' : 'महिन्यात', n === 1 ? 'एक' : 'दोन'];
    return of === 'eating_out' || of === 'store' ? `${when} ${n === 1 ? 'एकदा' : 'दोनदा'} कमी ${of === 'store' ? 'शॉपिंग' : 'बाहेर खाणं'}` : of === 'food_app' ? `${when} ${n === 1 ? 'जेवणाची' : 'जेवणाच्या'} ${many} ऑर्डर कमी` : `${when} ${many} ${of === 'cab' ? 'राइड' : of === 'online' ? 'ऑनलाइन ऑर्डर' : 'आउटिंग'} कमी`;
  },
  seen: (month, count, each) => `${mr(month, 'मध्ये')} ${count}, प्रत्येक वेळी सुमारे ${rupees(each)}`,
  seenFees: (month, count, all, fees) => `${mr(month, 'मध्ये')} ${count}, एकूण ${rupees(all)}. सुमारे ${rupees(fees)} प्लॅटफॉर्म फी.`,
  card: (name, places, month, missed) => ({ title: `${places.length ? mr(places.join(' आणि '), 'वर') : 'ऑनलाइन'} पेमेंट ${name} ने`, why: `${mr(month, 'मध्ये')} ${rupees(missed)} दुसऱ्या मार्गाने गेले.` }),
  cabs: (month, count, each, fare) => ({ title: 'दोन कॅबऐवजी मेट्रो', why: `${mr(month, 'मध्ये')} ${count}, एक सुमारे ${rupees(each)}. मेट्रो सुमारे ${rupees(fare)}.` }),
  twice: (job, names, all, least) => ({ title: `एकच ${{ music: 'म्युझिक', video: 'स्ट्रीमिंग', storage: 'स्टोरेज', ai: 'AI' }[job]} प्लॅन ठेवा`, why: `${names}, मिळून महिन्याला ${rupees(all)}. यात ${least} सगळ्यात स्वस्त आहे.` }),
  plan: (name, when) => ({ title: `${name} बंद करा`, why: `${when} रिन्यू होईल. आता वापरत नसाल तरच.` }),
  lower: (w, n) => `${w.budget} ${rupees(n)} कमी करा`,
  lowered: (w, limit) => `${w.budget} आता महिन्याला ${rupees(limit)} आहे`,
  see: 'पेमेंट्स बघा', plans: 'दोन्ही प्लॅन बघा', theCard: 'कार्ड बघा',
  later: 'आत्ता नको', laterSaid: 'ठीक आहे, या महिन्यात नाही',
  none: { title: 'अजून काही खास दिसलं नाही', note: 'महिना पुढे सरकेल तसं ऑर्डर, राइड आणि प्लॅन बघत राहीन.' },
  now: (n) => `याशिवाय बँकेत ${rupees(n)} जास्तीचे आहेत, ते आजच बचतीत जाऊ शकतात.`,
  home: (n) => `महिन्याला ${rupees(n)} वाचू शकतात`,
  homeNote: (first, more) => (more ? `${first}, आणि आणखी ${more}` : first),
  go: 'मार्ग बघा', choose: 'एक निवडून सुरू करा',
  start: { title: 'बचतीची सुरुवात कशापासून करू?', note: 'चाणक्यशी बोला' },
};

export const waysCopy: Record<Lang, WaysCopy> = { 'en-IN': en, 'hi-IN': hi, 'mr-IN': mrCopy };

/** A way in the person's language. */
export function wayWords(w: Way, lang: Lang): Words {
  const say = waysCopy[lang];
  const n = (k: string) => Number(w.facts[k]);
  const month = monthName(w.at, lang);
  if (w.kind === 'habit') return { title: say.less(w.facts.of as Kind, n('n'), w.facts.every === 'week'), why: w.facts.fees ? say.seenFees(month, n('count'), n('all'), n('fees')) : say.seen(month, n('count'), n('each')) };
  if (w.kind === 'card') return say.card(String(w.facts.name), w.facts.places ? String(w.facts.places).split('|') : [], month, n('missed'));
  if (w.kind === 'cabs') return say.cabs(month, n('count'), n('each'), n('fare'));
  if (w.kind === 'twice') return say.twice(w.facts.job as Job, String(w.facts.names), n('all'), String(w.facts.least));
  return say.plan(w.charge!.merchant, dueDay(w.charge!.inDays, w.charge!.on, lang));
}
