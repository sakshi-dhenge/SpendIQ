import { rupees } from '../core/format.ts';
import type { Pack, ShopItem } from '../core/shopping.ts';
import type { Lang } from '../core/types.ts';
import type { CategoryWords } from './words.ts';
import { inEvery } from './every.ts';

/** Product names in the catalogue are English, so a price can be looked up. This is how each is shown. */
export const productNames = inEvery<Record<string, string>>('productNames', {
  'en-IN': {
    milk: 'milk', eggs: 'eggs', bread: 'bread', atta: 'atta', rice: 'rice', dal: 'dal', paneer: 'paneer', curd: 'curd', butter: 'butter', oil: 'oil', sugar: 'sugar', tea: 'tea',
    coffee: 'coffee', salt: 'salt', onions: 'onions', potatoes: 'potatoes', tomatoes: 'tomatoes', bananas: 'bananas', apples: 'apples', poha: 'poha', soap: 'soap', detergent: 'detergent',
    biscuits: 'biscuits', pizza: 'pizza', shoes: 'shoes', headphones: 'headphones', earbuds: 'earbuds', phone: 'phone', shirt: 'shirt', backpack: 'backpack', running: 'running',
  },
  'hi-IN': {
    milk: 'दूध', eggs: 'अंडे', bread: 'ब्रेड', atta: 'आटा', rice: 'चावल', dal: 'दाल', paneer: 'पनीर', curd: 'दही', butter: 'मक्खन', oil: 'तेल', sugar: 'चीनी', tea: 'चाय पत्ती',
    coffee: 'कॉफ़ी', salt: 'नमक', onions: 'प्याज़', potatoes: 'आलू', tomatoes: 'टमाटर', bananas: 'केले', apples: 'सेब', poha: 'पोहा', soap: 'साबुन', detergent: 'डिटर्जेंट',
    biscuits: 'बिस्कुट', pizza: 'पिज़्ज़ा', shoes: 'जूते', headphones: 'हेडफ़ोन', earbuds: 'ईयरबड', phone: 'फ़ोन', shirt: 'शर्ट', backpack: 'बैग', running: 'रनिंग',
  },
  'mr-IN': {
    milk: 'दूध', eggs: 'अंडी', bread: 'ब्रेड', atta: 'पीठ', rice: 'तांदूळ', dal: 'डाळ', paneer: 'पनीर', curd: 'दही', butter: 'लोणी', oil: 'तेल', sugar: 'साखर', tea: 'चहा पावडर',
    coffee: 'कॉफी', salt: 'मीठ', onions: 'कांदे', potatoes: 'बटाटे', tomatoes: 'टोमॅटो', bananas: 'केळी', apples: 'सफरचंद', poha: 'पोहे', soap: 'साबण', detergent: 'डिटर्जंट',
    biscuits: 'बिस्किटं', pizza: 'पिझ्झा', shoes: 'शूज', headphones: 'हेडफोन', earbuds: 'इअरबड', phone: 'फोन', shirt: 'शर्ट', backpack: 'बॅग', running: 'रनिंग',
  },
});
const capital = (s: string) => s[0].toUpperCase() + s.slice(1);

/** "running shoes" → "running shoes", "रनिंग जूते". A brand stays as it is written. */
export function productName(query: string, lang: Lang): string {
  const words = query.split(' ');
  const product = words.pop()!;
  const names = productNames[lang];
  return [...words.map((w) => (w === 'running' ? names.running : capital(w))), names[product] ?? product].join(' ');
}

export const packUnits = inEvery<Record<Pack['unit'], readonly [small: string, large: string]>>('packUnits', {
  'en-IN': { g: ['g', 'kg'], ml: ['ml', 'litre'], pc: ['', ''] },
  'hi-IN': { g: ['ग्राम', 'किलो'], ml: ['मिली', 'लीटर'], pc: ['', ''] },
  'mr-IN': { g: ['ग्रॅम', 'किलो'], ml: ['मिली', 'लिटर'], pc: ['', ''] },
});
/** "1 litre", "400 g", "6". */
export function packText({ amount, unit }: Pack, lang: Lang) {
  const [small, large] = packUnits[lang][unit];
  if (unit === 'pc') return String(amount);
  return amount < 1000 ? `${amount} ${small}` : `${amount / 1000} ${large}${large === 'litre' && amount > 1000 ? 's' : ''}`;
}

/** "Milk, 1 litre", "6 eggs", "running shoes, size 9". */
export function itemText(i: ShopItem, lang: Lang): string {
  const name = productName(i.query, lang);
  if (i.size) return `${name}, ${shoppingCopy[lang].size(i.size)}`;
  if (!i.pack) return name;
  return `${packText(i.pack, lang)} ${name}`;
}

const list = (and: string) => (xs: string[]) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} ${and} ${xs.at(-1)}` : xs[0] ?? '');
type W = CategoryWords;

const en = {
  idea: 'Where are milk, eggs and bread cheapest?',
  list: list('and'),
  size: (s: string) => `size ${s}`,
  sample: 'Sample prices',
  live: 'Prices just now',
  choices: (n: number, from: number) => (n === 1 ? `I found one, for ${rupees(from)}.` : `${n} to choose from, starting at ${rupees(from)}.`),
  leftAt: (price: number, left: number, w: W) => `At ${rupees(price)}, ${rupees(left)} is left ${w.for}.`,
  checking: (n: number) => (n ? `Checking ${n} shops` : 'Checking the shops'),
  delivered: (shop: string, n: number) => `${shop}, ${rupees(n)} delivered.`,
  /** After an amount. */
  at: (shop: string, noFees: boolean) => `at ${shop}, ${noFees ? 'before fees' : 'delivered'}`,
  beforeFees: (shop: string, n: number) => `${shop}, ${rupees(n)} before fees.`,
  row: {
    waiting: 'checking',
    ready: 'price found',
    fees: (n: number) => `includes ${rupees(n)} in fees`,
    free: 'free delivery',
    noFees: 'fees not shown',
    missing: (items: string) => `no ${items}`,
    failed: 'couldn’t check',
    other: (size: string) => `only ${size}`,
  },
  dearerByFees: (shop: string) => `${shop} is cheaper before fees, not after.`,
  unknownFees: (shop: string) => `${shop} doesn’t show its fees, so it could still be less.`,
  leaves: (n: number, w: W) => `This leaves ${rupees(n)} ${w.for}.`,
  over: (n: number, w: W) => `That is ${rupees(n)} more than you have left ${w.for}.`,
  notNow: 'Not now',
  open: (shop: string) => `Open ${shop}`,
  opened: (shop: string) => `${shop} is open.`,
  openedNote: 'Tap each one to find it there. You check and pay in their app.',
  now: { title: 'Do you need this now?', body: (left: number, w: W, date: string) => `You have ${rupees(left)} ${w.for} till ${date}.`, wait: 'It can wait', need: 'I need it now' },
  later: { title: (month: string) => `${month} suits this better.`, body: 'I’ll keep checking the price, and tell you once when it fits your month.', no: 'No, thanks', watch: 'Watch for me' },
  watching: { title: (item: string) => `Watching ${item}.`, under: (n: number) => `under ${rupees(n)}`, body: 'I’ll tell you once, when it fits. Nothing for you to do till then.', see: 'See my list' },
  noneUnder: (n: number) => `Nothing under ${rupees(n)} yet.`,
  lowest: (shop: string, n: number) => `The lowest is ${rupees(n)} at ${shop}.`,
  notFound: (item: string) => `I couldn’t find ${item}.`,
  notHere: 'not there',
  notFoundNote: 'No shop I can check has it right now.',
  cannot: (item: string) => `I can’t check ${item} yet.`,
  cannotNote: 'I can compare groceries for now.',
  unclear: 'What should I look for?',
  unclearNote: 'Say it like “milk, eggs and bread” or “running shoes under 3,000”.',
  failed: 'I couldn’t reach the shops.',
  failedNote: 'Try again in a while.',
  again: 'Try again',
  done: 'Done',
};
export type ShoppingCopy = typeof en;

const hi: ShoppingCopy = {
  idea: 'दूध, अंडे और ब्रेड कहाँ सस्ते मिलेंगे?',
  list: list('और'),
  size: (s) => `साइज़ ${s}`,
  sample: 'सैंपल दाम',
  live: 'अभी के दाम',
  choices: (n, from) => (n === 1 ? `एक मिला, ${rupees(from)} का।` : `${n} मिले, ${rupees(from)} से शुरू।`),
  leftAt: (price, left, w) => `${rupees(price)} वाला लेंगे तो ${w.for} ${rupees(left)} बचेंगे।`,
  checking: (n) => (n ? `${n} दुकानों के दाम देख रही हूँ` : 'दुकानों के दाम देख रही हूँ'),
  delivered: (shop, n) => `${shop} पर ${rupees(n)}, डिलीवरी मिलाकर।`,
  at: (shop, noFees) => `${shop} पर, ${noFees ? 'फ़ीस अलग' : 'डिलीवरी मिलाकर'}`,
  beforeFees: (shop, n) => `${shop} पर ${rupees(n)}, फ़ीस अलग।`,
  row: {
    waiting: 'देख रही हूँ',
    ready: 'दाम मिल गया',
    fees: (n) => `इसमें ${rupees(n)} फ़ीस`,
    free: 'डिलीवरी फ़्री',
    noFees: 'फ़ीस नहीं दिखाई',
    missing: (items) => `${items} नहीं`,
    failed: 'देख नहीं पाई',
    other: (size) => `सिर्फ़ ${size}`,
  },
  dearerByFees: (shop) => `${shop} पर सामान सस्ता है, पर फ़ीस जोड़ें तो नहीं।`,
  unknownFees: (shop) => `${shop} फ़ीस नहीं दिखाता, इसलिए वहाँ और कम भी हो सकता है।`,
  leaves: (n, w) => `इसके बाद ${w.for} ${rupees(n)} बचेंगे।`,
  over: (n, w) => `${w.for} जितना बाकी है, यह उससे ${rupees(n)} ज़्यादा है।`,
  notNow: 'अभी नहीं',
  open: (shop) => `${shop} खोलें`,
  opened: (shop) => `${shop} खुल गया है।`,
  openedNote: 'हर चीज़ पर टैप करके उसे वहाँ ढूँढिए। देखना और पैसे देना उनके ऐप में होगा।',
  now: { title: 'यह अभी चाहिए?', body: (left, w, date) => `${date} तक ${w.for} ${rupees(left)} बाकी हैं।`, wait: 'रुक सकता है', need: 'अभी चाहिए' },
  later: { title: (month) => `इसके लिए ${month} बेहतर रहेगा।`, body: 'दाम देखती रहूँगी, और जब यह आपके महीने में बैठे तब एक बार बताऊँगी।', no: 'नहीं, रहने दें', watch: 'नज़र रखें' },
  watching: { title: (item) => `${item} पर नज़र है।`, under: (n) => `${rupees(n)} से कम`, body: 'जब यह आपके महीने में बैठेगा, एक बार बताऊँगी। तब तक आपको कुछ नहीं करना है।', see: 'मेरी लिस्ट' },
  noneUnder: (n) => `अभी ${rupees(n)} से कम में नहीं है।`,
  lowest: (shop, n) => `सबसे कम ${rupees(n)} है, ${shop} पर।`,
  notFound: (item) => `${item} नहीं मिला।`,
  notHere: 'नहीं मिला',
  notFoundNote: 'जिन दुकानों को देख पाती हूँ, उनमें यह अभी नहीं है।',
  cannot: (item) => `${item} के दाम अभी नहीं देख पाती।`,
  cannotNote: 'फ़िलहाल किराने के दाम मिला सकती हूँ।',
  unclear: 'क्या ढूँढना है?',
  unclearNote: 'ऐसे कहिए: “दूध, अंडे और ब्रेड” या “तीन हज़ार से कम में रनिंग जूते”।',
  failed: 'दुकानों तक पहुँच नहीं पाई।',
  failedNote: 'थोड़ी देर बाद फिर कोशिश कीजिए।',
  again: 'फिर कोशिश करें',
  done: 'हो गया',
};

const mrCopy: ShoppingCopy = {
  idea: 'दूध, अंडी आणि ब्रेड कुठे स्वस्त मिळतील?',
  list: list('आणि'),
  size: (s) => `साइज ${s}`,
  sample: 'नमुना किमती',
  live: 'आत्ताच्या किमती',
  choices: (n, from) => (n === 1 ? `एक सापडलं, ${rupees(from)} ला.` : `${n} सापडले, ${rupees(from)} पासून.`),
  leftAt: (price, left, w) => `${rupees(price)} चं घेतलं तर ${w.for} ${rupees(left)} उरतील.`,
  checking: (n) => (n ? `${n} दुकानांच्या किमती बघते आहे` : 'दुकानांच्या किमती बघते आहे'),
  delivered: (shop, n) => `${shop} वर ${rupees(n)}, डिलिव्हरी धरून.`,
  at: (shop, noFees) => `${shop} वर, ${noFees ? 'फी वेगळी' : 'डिलिव्हरीसह'}`,
  beforeFees: (shop, n) => `${shop} वर ${rupees(n)}, फी वेगळी.`,
  row: {
    waiting: 'बघते आहे',
    ready: 'किंमत मिळाली',
    fees: (n) => `यात ${rupees(n)} फी`,
    free: 'डिलिव्हरी फ्री',
    noFees: 'फी दाखवली नाही',
    missing: (items) => `${items} नाही`,
    failed: 'बघता आलं नाही',
    other: (size) => `फक्त ${size}`,
  },
  dearerByFees: (shop) => `${shop} वर सामान स्वस्त आहे, पण फी धरली तर नाही.`,
  unknownFees: (shop) => `${shop} फी दाखवत नाही, त्यामुळे तिथे अजून कमी असू शकतं.`,
  leaves: (n, w) => `यानंतर ${w.for} ${rupees(n)} उरतील.`,
  over: (n, w) => `${w.for} जेवढे बाकी आहेत, त्यापेक्षा हे ${rupees(n)} जास्त आहे.`,
  notNow: 'आत्ता नको',
  open: (shop) => `${shop} उघडा`,
  opened: (shop) => `${shop} उघडलं आहे.`,
  openedNote: 'प्रत्येक गोष्टीवर टॅप करून ती तिथे शोधा. बघणं आणि पैसे देणं त्यांच्या ॲपमध्ये होईल.',
  now: { title: 'हे आत्ताच हवंय का?', body: (left, w, date) => `${date} पर्यंत ${w.for} ${rupees(left)} बाकी आहेत.`, wait: 'थांबता येईल', need: 'आत्ताच हवंय' },
  later: { title: (month) => `यासाठी ${month} जास्त बरा.`, body: 'किमतीवर लक्ष ठेवेन, आणि तुमच्या महिन्यात बसेल तेव्हा एकदाच सांगेन.', no: 'नको, राहू दे', watch: 'लक्ष ठेवा' },
  watching: { title: (item) => `${item}, यावर लक्ष आहे.`, under: (n) => `${rupees(n)} पेक्षा कमी`, body: 'तुमच्या महिन्यात बसेल तेव्हा एकदाच सांगेन. तोपर्यंत तुम्हाला काही करायचं नाही.', see: 'माझी यादी' },
  noneUnder: (n) => `अजून ${rupees(n)} पेक्षा कमी किमतीत नाही.`,
  lowest: (shop, n) => `सगळ्यात कमी ${rupees(n)} आहे, ${shop} वर.`,
  notFound: (item) => `${item} मिळालं नाही.`,
  notHere: 'मिळालं नाही',
  notFoundNote: 'ज्या दुकानांच्या किमती बघता येतात, तिथे हे आत्ता नाही.',
  cannot: (item) => `${item}, याच्या किमती अजून बघता येत नाहीत.`,
  cannotNote: 'सध्या किराण्याच्या किमतींची तुलना करता येते.',
  unclear: 'काय शोधायचं?',
  unclearNote: 'असं सांगा: “दूध, अंडी आणि ब्रेड” किंवा “तीन हजारांच्या आत रनिंग शूज”.',
  failed: 'दुकानांपर्यंत पोहोचता आलं नाही.',
  failedNote: 'थोड्या वेळाने पुन्हा प्रयत्न करा.',
  again: 'पुन्हा प्रयत्न करा',
  done: 'झालं',
};

export const shoppingCopy = inEvery<ShoppingCopy>('shoppingCopy', { 'en-IN': en, 'hi-IN': hi, 'mr-IN': mrCopy });
