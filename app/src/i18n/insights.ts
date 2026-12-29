import { foundWords } from './found.ts';
import type { Facts as FoundFacts } from '../brain/found/prove.ts';
import type { Insight } from '../brain/insights/types.ts';
import { longDate, rupees } from '../core/format.ts';
import type { Lang } from '../core/types.ts';
import { categoryWords, mr } from './words.ts';
import { inEvery } from './every.ts';

export type InsightWords = { title: string; /** One line of why, with the real numbers. */ note: string; /** What a tap on it does. */ action?: string };
type Budget = { budget: string; budgetName: string };
/** The facts each rule in `brain/insights` hands over. */
type Facts = {
  double: { place: string; amount: number; minutes: number; on: string };
  short: { need: number; leaves: number; has: number; /** Empty when they typed the balance themselves. */ bank: string; by: string };
  part_paid: { left: number; card: string; due: string; late: number; interest: number };
  fees: { all: number; count: number; name: string; most: number; on: string };
  twice: { job: 'music' | 'video' | 'storage' | 'ai'; count: number; names: string; all: number; least: string; saves: number };
  price_up: { name: string; was: number; now: number; more: number; year: number };
  orders: { count: number; all: number; each: number; fewer: number; saves: number };
  baskets: { count: number; all: number; each: number };
  /** Times an app was opened in a week, and times they paid there. */
  visits: { app: string; opened: number; paid: number };
  cabs: { count: number; all: number; each: number; fare: number; swaps: number; keeps: number };
  big_one: Budget & { place: string; amount: number; without: number; on: string };
  month: Budget & { way: 'less' | 'more'; by: number; spent: number; usual: number };
  free: { amount: number; /** All that is free to save, which this is a part of. */ of: number; goal: string; days: number; all: number };
  ahead: { goal: string; days: number; extra: number; by: string };
  refund: Budget & { amount: number; place: string };
};
const times = (n: number) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`);
type Copy = { [K in keyof Facts]: (f: Facts[K]) => InsightWords };

export const date = (day: string, lang: Lang) => longDate(new Date(`${day}T00:00:00`), lang);
export const words = (lang: Lang, b: Budget) => categoryWords(lang, { id: b.budget, name: b.budgetName });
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
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const en: Copy = {
  double: (f) => ({ title: `Paid twice at ${f.place}?`, note: `${rupees(f.amount)} each, ${f.minutes === 1 ? 'a minute' : `${f.minutes} minutes`} apart on ${date(f.on, 'en-IN')}. If one was a mistake, ask for it back.`, action: 'See the payment' }),
  short: (f) => ({ title: `${rupees(f.need)} more needed by ${date(f.by, 'en-IN')}`, note: `${rupees(f.leaves)} leaves ${f.bank || 'your bank'} by then, and it has ${rupees(f.has)} now.`, action: 'See what leaves' }),
  part_paid: (f) => ({ title: `${rupees(f.left)} of your card bill is left`, note: `${f.card}, ${f.late ? 'was due' : 'due'} ${date(f.due, 'en-IN')}. Left till the next bill, it adds about ${rupees(f.interest)} in interest.`, action: 'See the card' }),
  fees: (f) => ({ title: `${rupees(f.all)} went in bank fees`, note: `${f.count === 1 ? `${cap(feeFor(f.name, 'en-IN'))}, ${date(f.on, 'en-IN')}.` : `${f.count} charges lately. The largest was ${rupees(f.most)}, ${feeFor(f.name, 'en-IN')}.`} You can ask the bank to return it.`, action: 'See the payment' }),
  twice: (f) => ({ title: `${f.count === 2 ? 'Two' : f.count} ${{ music: 'music', video: 'streaming', storage: 'storage', ai: 'AI' }[f.job]} plans at once`, note: `${f.names}: ${rupees(f.all)} a month. Without ${f.least} you’d keep ${rupees(f.saves)} of it.`, action: 'See repeat charges' }),
  price_up: (f) => ({ title: `${f.name} went up by ${rupees(f.more)}`, note: `It was ${rupees(f.was)} and is ${rupees(f.now)} now. Over a year that’s ${rupees(f.year)} more.`, action: 'See repeat charges' }),
  orders: (f) => ({ title: `${f.count} food orders this month`, note: `${rupees(f.all)} in all, about ${rupees(f.each)} each. Two fewer next month would keep about ${rupees(f.saves)}.`, action: 'See food' }),
  visits: (f) => ({ title: `Opened ${f.app} ${times(f.opened)}, paid ${f.paid ? times(f.paid) : 'nothing'}`, note: 'In the last 7 days, from the payments I can see.', action: 'See the payments' }),
  baskets: (f) => ({ title: `${f.count} small grocery deliveries`, note: `About ${rupees(f.each)} each this month. Each can carry its own fees, and one bigger basket pays them once.`, action: 'See groceries' }),
  cabs: (f) => ({ title: `${f.count} cab rides, ${rupees(f.all)}`, note: `About ${rupees(f.each)} a ride, and your metro trips are about ${rupees(f.fare)}. Swapping two would keep ${rupees(f.keeps)}.`, action: 'See travel' }),
  big_one: (f) => ({ title: `One payment took ${words('en-IN', f).inline} over`, note: `${f.place}, ${rupees(f.amount)}. ${f.without ? `Without it, ${rupees(f.without)} would still be left.` : 'Without it, you’d be right on budget.'}`, action: 'See the budget' }),
  month: (f) => ({ title: `${rupees(f.by)} ${f.way} ${words('en-IN', f).on} than usual`, note: `${f.spent ? rupees(f.spent) : 'Nothing'} so far. By this day in the last two months it was about ${rupees(f.usual)}.`, action: 'See the budget' }),
  free: (f) => ({ title: `${rupees(f.amount)} can go to ${f.goal} now`, note: `That’s ${f.all ? 'all it still needs' : f.days === 1 ? 'a day sooner' : `${f.days} days sooner`}${f.of > f.amount ? `, out of the ${rupees(f.of)} free to save` : ''}. Your card, renewals and budgets are already kept aside.`, action: 'See how' }),
  ahead: (f) => ({ title: `${f.goal} is ${f.days} days ahead`, note: `You skipped or added ${rupees(f.extra)} on top of the plan. It’s likely by ${date(f.by, 'en-IN')} now.`, action: 'See the goal' }),
  refund: (f) => ({ title: `${rupees(f.amount)} came back from ${f.place}`, note: f.budget ? `It’s back in your ${words('en-IN', f).budgetOf}.` : 'It no longer counts as spent.', action: 'See the payment' }),
};

const hi: Copy = {
  double: (f) => ({ title: `${f.place} पर दो बार पेमेंट?`, note: `${date(f.on, 'hi-IN')} को ${f.minutes} मिनट के अंदर दो बार ${rupees(f.amount)}। एक ग़लती से हुआ हो तो वापस माँग सकते हैं।`, action: 'पेमेंट देखें' }),
  short: (f) => ({ title: `${date(f.by, 'hi-IN')} तक ${rupees(f.need)} और चाहिए`, note: `तब तक ${f.bank || 'बैंक'} से ${rupees(f.leaves)} कटेंगे, और अभी वहाँ ${rupees(f.has)} हैं।`, action: 'क्या कटेगा, देखें' }),
  part_paid: (f) => ({ title: `कार्ड बिल के ${rupees(f.left)} बाकी हैं`, note: `${f.card}, आख़िरी तारीख़ ${date(f.due, 'hi-IN')}${f.late ? ' थी' : ''}। अगले बिल तक छोड़ें तो करीब ${rupees(f.interest)} ब्याज लगेगा।`, action: 'कार्ड देखें' }),
  fees: (f) => ({ title: `बैंक के चार्ज में ${rupees(f.all)} गए`, note: `${f.count === 1 ? `${feeFor(f.name, 'hi-IN')}, ${date(f.on, 'hi-IN')}।` : `हाल में ${f.count} बार। सबसे बड़ा ${rupees(f.most)}, ${feeFor(f.name, 'hi-IN')}।`} बैंक से इसे लौटाने को कह सकते हैं।`, action: 'पेमेंट देखें' }),
  twice: (f) => ({ title: `एक साथ ${f.count} ${{ music: 'म्यूज़िक', video: 'स्ट्रीमिंग', storage: 'स्टोरेज', ai: 'AI' }[f.job]} प्लान`, note: `${f.names}: महीने के ${rupees(f.all)}। ${f.least} न रखें तो इसमें से ${rupees(f.saves)} बचेंगे।`, action: 'हर महीने के पेमेंट देखें' }),
  price_up: (f) => ({ title: `${f.name} ${rupees(f.more)} महँगा हुआ`, note: `पहले ${rupees(f.was)} था, अब ${rupees(f.now)} है। साल भर में ${rupees(f.year)} ज़्यादा।`, action: 'हर महीने के पेमेंट देखें' }),
  orders: (f) => ({ title: `इस महीने खाने के ${f.count} ऑर्डर`, note: `कुल ${rupees(f.all)}, हर बार करीब ${rupees(f.each)}। अगले महीने दो कम हों तो करीब ${rupees(f.saves)} बचेंगे।`, action: 'खाने का खर्च देखें' }),
  visits: (f) => ({ title: `${f.app} ${f.opened} बार खोला, ${f.paid ? `पेमेंट ${f.paid} बार` : 'पेमेंट एक भी नहीं'}`, note: 'पिछले 7 दिनों में, जितने पेमेंट मुझे दिखे।', action: 'पेमेंट देखें' }),
  baskets: (f) => ({ title: `किराने की ${f.count} छोटी डिलीवरी`, note: `इस महीने हर बार करीब ${rupees(f.each)}। हर ऑर्डर पर अलग चार्ज लग सकता है, एक बड़े ऑर्डर पर एक ही बार।`, action: 'किराना देखें' }),
  cabs: (f) => ({ title: `${f.count} कैब राइड, ${rupees(f.all)}`, note: `एक राइड करीब ${rupees(f.each)} की, और मेट्रो करीब ${rupees(f.fare)} की। दो बार मेट्रो लें तो ${rupees(f.keeps)} बचेंगे।`, action: 'सफ़र का खर्च देखें' }),
  big_one: (f) => ({ title: `एक पेमेंट से ${words('hi-IN', f).budget} पार`, note: `${f.place}, ${rupees(f.amount)}। ${f.without ? `यह न होता तो ${rupees(f.without)} बाकी रहते।` : 'यह न होता तो बजट पूरा-पूरा रहता।'}`, action: 'बजट देखें' }),
  month: (f) => ({ title: `${words('hi-IN', f).on} ${rupees(f.by)} ${f.way === 'less' ? 'कम' : 'ज़्यादा'} खर्च`, note: `${f.spent ? `अब तक ${rupees(f.spent)}` : 'अब तक कुछ नहीं'}। पिछले दो महीनों में इस तारीख़ तक करीब ${rupees(f.usual)} हुए थे।`, action: 'बजट देखें' }),
  free: (f) => ({ title: `${f.goal} के लिए ${rupees(f.amount)} बचा सकते हैं`, note: `${f.all ? 'बस इतना ही बाकी है।' : `यह ${f.days} दिन पहले पूरा हो जाएगा।`}${f.of > f.amount ? ` कुल ${rupees(f.of)} बच सकते हैं, यह उसी में से है।` : ''} कार्ड, बजट और कटने वाले पेमेंट के पैसे अलग हैं।`, action: 'कैसे, देखें' }),
  ahead: (f) => ({ title: `${f.goal} ${f.days} दिन आगे है`, note: `आपने प्लान से ऊपर ${rupees(f.extra)} बचाए। अब यह ${date(f.by, 'hi-IN')} तक हो सकता है।`, action: 'लक्ष्य देखें' }),
  refund: (f) => ({ title: `${f.place} से ${rupees(f.amount)} वापस आए`, note: f.budget ? `यह रकम ${words('hi-IN', f).budgetOf} में वापस जुड़ गई है।` : 'यह रकम अब खर्च में नहीं गिनी जाती।', action: 'पेमेंट देखें' }),
};

const mrCopy: Copy = {
  double: (f) => ({ title: `${mr(f.place, 'ला')} दोनदा पेमेंट?`, note: `${date(f.on, 'mr-IN')}, ${f.minutes} मिनिटांत दोनदा ${rupees(f.amount)}. एक चुकून झालं असेल तर परत मागता येईल.`, action: 'पेमेंट बघा' }),
  short: (f) => ({ title: `${mr(date(f.by, 'mr-IN'), 'पर्यंत')} आणखी ${rupees(f.need)} हवेत`, note: `तोपर्यंत ${f.bank ? mr(f.bank, 'मधून') : 'बँकेतून'} ${rupees(f.leaves)} जातील, आणि आता तिथे ${rupees(f.has)} आहेत.`, action: 'काय कापलं जाईल ते बघा' }),
  part_paid: (f) => ({ title: `कार्ड बिलाचे ${rupees(f.left)} बाकी आहेत`, note: `${f.card}, शेवटची तारीख ${date(f.due, 'mr-IN')}${f.late ? ' होती' : ''}. पुढच्या बिलापर्यंत ठेवलं तर सुमारे ${rupees(f.interest)} व्याज लागेल.`, action: 'कार्ड बघा' }),
  fees: (f) => ({ title: `बँकेच्या चार्जमध्ये ${rupees(f.all)} गेले`, note: `${f.count === 1 ? `${feeFor(f.name, 'mr-IN')}, ${date(f.on, 'mr-IN')}.` : `अलीकडे ${f.count} वेळा. सगळ्यात मोठा ${rupees(f.most)}, ${feeFor(f.name, 'mr-IN')}.`} बँकेला ते परत करायला सांगता येतं.`, action: 'पेमेंट बघा' }),
  twice: (f) => ({ title: `एकाच वेळी ${f.count} ${{ music: 'म्युझिक', video: 'स्ट्रीमिंग', storage: 'स्टोरेज', ai: 'AI' }[f.job]} प्लॅन`, note: `${f.names}: महिन्याला ${rupees(f.all)}. ${f.least} नसेल तर त्यातले ${rupees(f.saves)} वाचतील.`, action: 'दर महिन्याची पेमेंट्स बघा' }),
  price_up: (f) => ({ title: `${f.name} ${rupees(f.more)} महाग झालं`, note: `आधी ${rupees(f.was)} होतं, आता ${rupees(f.now)} आहे. वर्षभरात ${rupees(f.year)} जास्त.`, action: 'दर महिन्याची पेमेंट्स बघा' }),
  orders: (f) => ({ title: `या महिन्यात जेवणाच्या ${f.count} ऑर्डर`, note: `एकूण ${rupees(f.all)}, प्रत्येक वेळी सुमारे ${rupees(f.each)}. पुढच्या महिन्यात दोन कमी केल्या तर सुमारे ${rupees(f.saves)} वाचतील.`, action: 'खाण्याचा खर्च बघा' }),
  visits: (f) => ({ title: `${f.app} ${f.opened} वेळा उघडलं, ${f.paid ? `पेमेंट ${f.paid} वेळा` : 'पेमेंट एकही नाही'}`, note: 'गेल्या 7 दिवसांत, मला दिसलेल्या पेमेंटनुसार.', action: 'पेमेंट पाहा' }),
  baskets: (f) => ({ title: `किराण्याच्या ${f.count} छोट्या डिलिव्हरी`, note: `या महिन्यात प्रत्येक वेळी सुमारे ${rupees(f.each)}. प्रत्येक ऑर्डरला वेगळा चार्ज लागू शकतो, एका मोठ्या ऑर्डरला एकदाच.`, action: 'किराणा बघा' }),
  cabs: (f) => ({ title: `${f.count} कॅब राइड, ${rupees(f.all)}`, note: `एक राइड सुमारे ${rupees(f.each)}, आणि मेट्रो सुमारे ${rupees(f.fare)}. दोन वेळा मेट्रोने गेलात तर ${rupees(f.keeps)} वाचतील.`, action: 'प्रवासाचा खर्च बघा' }),
  big_one: (f) => ({ title: `एका पेमेंटमुळे ${words('mr-IN', f).budget} ओलांडलं`, note: `${f.place}, ${rupees(f.amount)}. ${f.without ? `ते नसतं तर ${rupees(f.without)} बाकी असते.` : 'ते नसतं तर बजेट अगदी बरोबर असतं.'}`, action: 'बजेट बघा' }),
  month: (f) => ({ title: `${words('mr-IN', f).on} ${rupees(f.by)} ${f.way === 'less' ? 'कमी' : 'जास्त'} खर्च`, note: `${f.spent ? `आतापर्यंत ${rupees(f.spent)}` : 'आतापर्यंत काही नाही'}. मागच्या दोन महिन्यांत या तारखेपर्यंत सुमारे ${rupees(f.usual)} झाले होते.`, action: 'बजेट बघा' }),
  free: (f) => ({ title: `${mr(f.goal, 'साठी')} ${rupees(f.amount)} ठेवता येतील`, note: `${f.all ? 'फक्त एवढेच बाकी आहेत.' : `ते ${f.days} दिवस आधी पूर्ण होईल.`}${f.of > f.amount ? ` एकूण ${rupees(f.of)} वाचवता येतील, हे त्यातलेच आहेत.` : ''} कार्ड, पेमेंट्स आणि बजेट्सचे पैसे वेगळे आहेत.`, action: 'कसं ते बघा' }),
  ahead: (f) => ({ title: `${f.goal} ${f.days} दिवस पुढे आहे`, note: `तुम्ही प्लॅनपेक्षा ${rupees(f.extra)} जास्त वाचवले. आता हे ${mr(date(f.by, 'mr-IN'), 'पर्यंत')} होऊ शकतं.`, action: 'ध्येय बघा' }),
  refund: (f) => ({ title: `${mr(f.place, 'कडून')} ${rupees(f.amount)} परत आले`, note: f.budget ? `ही रक्कम ${words('mr-IN', f).budgetOf}मध्ये परत आली आहे.` : 'ही रक्कम आता खर्चात मोजली जात नाही.', action: 'पेमेंट बघा' }),
};

export const insightCopy = inEvery<Copy>('insightCopy', { 'en-IN': en, 'hi-IN': hi, 'mr-IN': mrCopy });

/** An insight in the person's language. The rule decides what is true, and this only says it. */
export function insightWords(insight: Pick<Insight, 'kind' | 'facts'>, lang: Lang): InsightWords {
  if (insight.kind === 'found') return foundWords(insight.facts as FoundFacts, lang);
  const say = insightCopy[lang][insight.kind as keyof Facts] as (f: Insight['facts']) => InsightWords;
  const { title, note, action } = say(insight.facts);
  return { title: cap(title), note, action };
}
