import { count, onDate } from '../core/format.ts';
import type { ShopItem } from '../core/shopping.ts';
import type { Lang } from '../core/types.ts';
import { productName, shoppingCopy } from './shopping.ts';
import { categoryWords, mr } from './words.ts';

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
type Rule = { title: string; note: string; may: string };
type Budget = 'groceries' | 'shopping';
const budget = (lang: Lang, id: Budget) => categoryWords(lang, { id, name: id === 'groceries' ? 'Groceries' : 'Shopping' });

/** Everything the shopping helper says when it speaks up by itself, and its own page. Amounts arrive written: "₹1,499". */
export type JobsCopy = {
  more: (n: number) => string;
  cards: {
    groceries: string; groceriesSample: string;
    due: (items: string, many: boolean) => string;
    every: (days: number, many: boolean) => string;
    cheapest: (shop: string, cost: string) => string;
    comesTo: (shop: string, cost: string, plusFees: boolean) => string;
    /** On a row, beside its button. */
    brief: (cost: string, shop: string, sample: boolean) => string; was: (cost: string, was: string | undefined, sample: boolean) => string;
    gotThem: (items: string, many: boolean) => string; gotThemNote: string;
    /** Said to the Ask screen, so it must read as the person's own words. */
    ask: (items: string) => string;
    listed: (days: number) => string; listedSample: (days: number) => string;
    /** Not `sure` while the shop hasn't said what delivery adds. */
    fits: (item: string, many: boolean, sure: boolean) => string;
    price: (cost: string, was: string | undefined, plusFees: boolean) => string;
    left: (left: string, id: Budget) => string;
    bought: (item: string) => string; boughtNote: string;
    notYet: string; notAnyMore: string; yes: string; open: (shop: string) => string; compare: string; see: string;
  };
  page: {
    title: string;
    /** What it is for, in one line. More can say it too. */
    does: string;
    none: string;
    /** Two things to say first, each one tap. The basket's sentence is `basketQuestion`. */
    start: { basket: string; watch: string; watchNote: string };
    at: (cost: string, shop: string, plusFees: boolean, checked: string) => string;
    checked: (hours: number) => string;
    unchecked: string;
    /** What a watch is waiting for. */
    waits: { limit: (max: string, inclusive: boolean) => string; date: (d: Date) => string; money: (id: Budget) => string; nothing: string; perhaps: string };
    /** Without the price, which stays hidden until it is a good time to buy. */
    seen: (checked: string) => string;
    stop: string; stopLabel: (item: string) => string; stopped: (item: string) => string; undo: string; paused: string; again: string;
    often: string; oftenNote: string;
    every: (days: number) => string; now: string; next: (day: string) => string;
    alone: string; rules: [look: Rule, cart: Rule, pay: Rule];
    sample: string;
  };
};

const en: JobsCopy = {
  more: (n) => `${n} more`,
  cards: {
    groceries: 'Groceries', groceriesSample: 'Groceries, with sample prices',
    due: (x, many) => `${cap(x)} ${many ? 'are' : 'is'} due`,
    every: (d, many) => `You buy ${many ? 'them' : 'it'} ${d === 1 ? 'about every day' : `about every ${d} days`}.`,
    cheapest: (shop, n) => `${shop} is cheapest today, at ${n} delivered.`,
    comesTo: (shop, n, plus) => `Today it comes to ${n} at ${shop}, ${plus ? 'before delivery' : 'delivered'}.`,
    gotThem: (x) => `Did you get ${x}?`, gotThemNote: 'Then I know when you’ll need more.',
    ask: (x) => `Which shop is cheapest for ${x}?`,
    listed: (d) => (d ? `On your list for ${count(d, 'day')}` : 'On your list since today'), listedSample: (d) => `On your list for ${count(d, 'day')}, sample price`,
    brief: (n, shop, sample) => `${n} at ${shop}${sample ? ', sample price' : ' today'}`, was: (n, was, sample) => [n, was && `was ${was}`, sample && 'sample price'].filter(Boolean).join(', '),
    fits: (x, many, sure) => `${cap(x)} ${sure ? (many ? 'fit' : 'fits') : 'may fit'} now`,
    price: (n, was, plus) => `${n}${plus ? ' before delivery' : ''}${was ? `, down from ${was}` : ''}.`,
    left: (n, id) => `You have ${n} ${budget('en-IN', id).for} this month.`,
    bought: (x) => `Did you buy the ${x}?`, boughtNote: 'If you did, I’ll stop watching the price.',
    notYet: 'Not yet', notAnyMore: 'Not any more', yes: 'Yes, I did', open: (shop) => `Open ${shop}`, compare: 'Compare prices', see: 'See my list',
  },
  page: {
    title: 'Shopping helper',
    does: 'I compare shops and watch prices for you',
    none: 'Nothing on your list yet',
    start: { basket: 'Every shop I can check, with delivery counted', watch: 'Tell me when running shoes are under 2,000', watchNote: 'I keep checking, and tell you once' },
    at: (n, shop, plus, checked) => `${n} at ${shop}${plus ? ' before delivery' : ''}, ${checked}`,
    checked: (h) => (h < 1 ? 'just now' : h < 24 ? `${count(h, 'hour')} ago` : `${count(Math.floor(h / 24), 'day')} ago`),
    unchecked: 'No price found yet',
    waits: {
      limit: (n, inclusive) => `I’ll tell you when it’s ${inclusive ? `${n} or less` : `under ${n}`}`,
      date: (d) => `I’ll tell you ${onDate(d, 'en-IN')}, if it still fits`,
      money: (id) => `The price is fine, but it doesn’t fit this month’s ${budget('en-IN', id).inline} money`,
      nothing: 'It fits this month',
      perhaps: 'It may fit, once delivery is added',
    },
    seen: (checked) => `Checked ${checked}`,
    stop: 'Stop', stopLabel: (x) => `Stop watching ${x}`, stopped: (x) => `Stopped: ${x}`, undo: 'Undo', paused: 'I won’t mention this one', again: 'Start again',
    often: 'What you buy often', oftenNote: 'I’ll tell you when one is running low.',
    every: (d) => (d === 1 ? 'About every day' : `About every ${d} days`), now: 'due now', next: (day) => `next ${day}`,
    alone: 'Without asking you',
    rules: [
      { title: 'Look up prices', note: 'I only read them', may: 'Yes' },
      { title: 'Fill a cart', note: 'I open the shop, and you choose', may: 'Never' },
      { title: 'Order or pay', note: 'You always do this', may: 'Never' },
    ],
    sample: 'This list, its history and its prices are made up for the sample month.',
  },
};

const hi: JobsCopy = {
  more: (n) => `${n} और चीज़ें`,
  cards: {
    groceries: 'किराना', groceriesSample: 'किराना, सैंपल दाम',
    due: (x) => `${x} लाने का वक़्त हो गया`,
    every: (d) => (d === 1 ? 'यह सामान करीब रोज़ आता है।' : `यह सामान करीब हर ${d} दिन में आता है।`),
    cheapest: (shop, n) => `आज ${shop} सबसे सस्ता है, डिलीवरी समेत ${n}।`,
    comesTo: (shop, n, plus) => `आज ${shop} पर ${plus ? `डिलीवरी के बिना ${n}` : `डिलीवरी समेत ${n}`} बनते हैं।`,
    gotThem: (x) => `${x} आ गया?`, gotThemNote: 'इससे पता रहेगा कि अगली बार कब चाहिए।',
    ask: (x) => `${x} सबसे सस्ता कहाँ मिलेगा?`,
    listed: (d) => (d ? `${d} दिन से आपकी लिस्ट में` : 'आज से आपकी लिस्ट में'), listedSample: (d) => `${d} दिन से आपकी लिस्ट में, सैंपल दाम`,
    brief: (n, shop, sample) => (sample ? `${shop} पर ${n}, सैंपल दाम` : `आज ${shop} पर ${n}`), was: (n, was, sample) => [n, was && `पहले ${was}`, sample && 'सैंपल दाम'].filter(Boolean).join(', '),
    fits: (x, _, sure) => (sure ? `अब ${x} ले सकते हैं` : `अब ${x} शायद बजट में आ जाए`),
    price: (n, was, plus) => `दाम ${n}${plus ? ', डिलीवरी अलग' : ''}${was ? `, पहले ${was} था` : ''}।`,
    left: (n, id) => `इस महीने ${budget('hi-IN', id).for} ${n} बाकी हैं।`,
    bought: (x) => `${x} की ख़रीदारी हो गई?`, boughtNote: 'हो गई हो तो दाम देखना बंद कर देंगे।',
    notYet: 'अभी नहीं', notAnyMore: 'अब नहीं चाहिए', yes: 'हाँ, हो गया', open: (shop) => `${shop} खोलें`, compare: 'दाम मिलाएँ', see: 'लिस्ट देखें',
  },
  page: {
    title: 'ख़रीदारी में मदद',
    does: 'दुकानों के दाम मिलाते हैं और दाम पर नज़र रखते हैं',
    none: 'लिस्ट में अभी कुछ नहीं',
    start: { basket: 'हर दुकान, डिलीवरी जोड़कर', watch: 'जब रनिंग जूते 2,000 से कम हों तब बताना', watchNote: 'दाम देखते रहेंगे, और एक बार बताएँगे' },
    at: (n, shop, plus, checked) => `${shop} पर ${n}${plus ? ', डिलीवरी अलग' : ''}, ${checked} देखा`,
    checked: (h) => (h < 1 ? 'अभी' : h < 24 ? `${h} ${h === 1 ? 'घंटा' : 'घंटे'} पहले` : `${Math.floor(h / 24)} दिन पहले`),
    unchecked: 'अभी कोई दाम नहीं मिला',
    waits: {
      limit: (n, inclusive) => (inclusive ? `दाम ${n} या उससे कम होते ही बताएँगे` : `दाम ${n} से कम होते ही बताएँगे`),
      date: (d) => `तब भी बजट में रहा तो ${onDate(d, 'hi-IN')} बताएँगे`,
      money: (id) => `दाम ठीक है, पर इस महीने ${budget('hi-IN', id).budgetOf} में इतने पैसे नहीं हैं`,
      nothing: 'इस महीने के बजट में है',
      perhaps: 'डिलीवरी जोड़कर भी शायद बजट में रहे',
    },
    seen: (checked) => `दाम ${checked} देखा`,
    stop: 'रोकें', stopLabel: (x) => `${x} पर नज़र रखना बंद करें`, stopped: (x) => `बंद किया: ${x}`, undo: 'वापस लाएँ', paused: 'इसके बारे में नहीं बताएँगे', again: 'फिर शुरू करें',
    often: 'जो अक्सर आता है', oftenNote: 'ख़त्म होने का वक़्त आते ही बता देंगे।',
    every: (d) => (d === 1 ? 'करीब रोज़' : `करीब हर ${d} दिन में`), now: 'अब चाहिए', next: (day) => `${day} चाहिए होगा`,
    alone: 'आपसे बिना पूछे',
    rules: [
      { title: 'दाम देखना', note: 'सिर्फ़ पढ़ते हैं', may: 'हाँ' },
      { title: 'कार्ट भरना', note: 'दुकान खुलेगी, चुनेंगे आप', may: 'कभी नहीं' },
      { title: 'ऑर्डर या पेमेंट करना', note: 'यह हमेशा आप ही करते हैं', may: 'कभी नहीं' },
    ],
    sample: 'यह लिस्ट, इसका इतिहास और इसके दाम सैंपल महीने के लिए बनाए गए हैं।',
  },
};

const mrCopy: JobsCopy = {
  more: (n) => (n === 1 ? 'अजून एक गोष्ट' : `अजून ${n} गोष्टी`),
  cards: {
    groceries: 'किराणा', groceriesSample: 'किराणा, नमुना किमती',
    due: (x) => `${x} आणायची वेळ झाली`,
    every: (d) => (d === 1 ? 'हे सामान साधारण रोज येतं.' : `हे सामान साधारण दर ${d} दिवसांनी येतं.`),
    cheapest: (shop, n) => `आज ${shop} सगळ्यात स्वस्त आहे, डिलिव्हरीसकट ${n}.`,
    comesTo: (shop, n, plus) => `आज ${mr(shop, 'वर')} ${plus ? `डिलिव्हरी सोडून ${n}` : `डिलिव्हरीसकट ${n}`} होतात.`,
    gotThem: (x) => `${x} आणून झालं का?`, gotThemNote: 'म्हणजे पुढच्या वेळी कधी लागेल ते कळेल.',
    ask: (x) => `${x} सगळ्यात स्वस्त कुठे मिळेल?`,
    listed: (d) => (d ? `${d} दिवसांपासून तुमच्या यादीत` : 'आजपासून तुमच्या यादीत'), listedSample: (d) => `${d} दिवसांपासून तुमच्या यादीत, नमुना किंमत`,
    brief: (n, shop, sample) => (sample ? `${mr(shop, 'वर')} ${n}, सॅम्पल किंमत` : `आज ${mr(shop, 'वर')} ${n}`), was: (n, was, sample) => [n, was && `आधी ${was}`, sample && 'सॅम्पल किंमत'].filter(Boolean).join(', '),
    fits: (x, _, sure) => (sure ? `आता ${x} घेता येईल` : `आता ${x} कदाचित बजेटमध्ये बसेल`),
    price: (n, was, plus) => `किंमत ${n}${plus ? ', डिलिव्हरी वेगळी' : ''}${was ? `, आधी ${was} होती` : ''}.`,
    left: (n, id) => `या महिन्यात ${budget('mr-IN', id).for} ${n} बाकी आहेत.`,
    bought: (x) => `${x} घेऊन झालं का?`, boughtNote: 'घेतलं असेल तर किंमत बघणं थांबवू.',
    notYet: 'अजून नाही', notAnyMore: 'आता नको', yes: 'हो, झालं', open: (shop) => `${shop} उघडा`, compare: 'किमती बघा', see: 'यादी बघा',
  },
  page: {
    title: 'खरेदीत मदत',
    does: 'दुकानांच्या किमती बघतो आणि किमतीवर लक्ष ठेवतो',
    none: 'यादीत सध्या काही नाही',
    start: { basket: 'प्रत्येक दुकान, डिलिव्हरी धरून', watch: 'रनिंग शूज 2,000 पेक्षा कमी झाले की मला सांग', watchNote: 'किंमत बघत राहू, आणि एकदाच सांगू' },
    at: (n, shop, plus, checked) => `${mr(shop, 'वर')} ${n}${plus ? ', डिलिव्हरी वेगळी' : ''}, ${checked} पाहिलं`,
    checked: (h) => (h < 1 ? 'आत्ताच' : h < 24 ? `${h} ${h === 1 ? 'तासापूर्वी' : 'तासांपूर्वी'}` : `${Math.floor(h / 24)} ${h < 48 ? 'दिवसापूर्वी' : 'दिवसांपूर्वी'}`),
    unchecked: 'अजून किंमत सापडली नाही',
    waits: {
      limit: (n, inclusive) => (inclusive ? `किंमत ${n} किंवा त्याहून कमी झाली की सांगू` : `किंमत ${n} पेक्षा कमी झाली की सांगू`),
      date: (d) => `तेव्हाही बजेटमध्ये असेल तर ${onDate(d, 'mr-IN')} सांगू`,
      money: (id) => `किंमत ठीक आहे, पण या महिन्यात ${budget('mr-IN', id).budgetOf}मध्ये तेवढे पैसे नाहीत`,
      nothing: 'या महिन्याच्या बजेटमध्ये आहे',
      perhaps: 'डिलिव्हरी धरूनही कदाचित बजेटमध्ये बसेल',
    },
    seen: (checked) => `किंमत ${checked} पाहिली`,
    stop: 'थांबवा', stopLabel: (x) => `${x}: लक्ष ठेवणं थांबवा`, stopped: (x) => `थांबवलं: ${x}`, undo: 'परत आणा', paused: 'याबद्दल सांगणार नाही', again: 'पुन्हा सुरू करा',
    often: 'जे नेहमी लागतं', oftenNote: 'संपत आलं की सांगू.',
    every: (d) => (d === 1 ? 'साधारण रोज' : `साधारण दर ${d} दिवसांनी`), now: 'आता लागेल', next: (day) => `${day} लागेल`,
    alone: 'तुम्हाला न विचारता',
    rules: [
      { title: 'किमती बघणं', note: 'फक्त वाचतो', may: 'हो' },
      { title: 'कार्ट भरणं', note: 'दुकान उघडेल, निवडणार तुम्ही', may: 'कधीच नाही' },
      { title: 'ऑर्डर किंवा पेमेंट करणं', note: 'हे नेहमी तुम्हीच करता', may: 'कधीच नाही' },
    ],
    sample: 'ही यादी, तिचा इतिहास आणि किमती सॅम्पल महिन्यासाठी बनवलेल्या आहेत.',
  },
};

export const jobsCopy: Record<Lang, JobsCopy> = { 'en-IN': en, 'hi-IN': hi, 'mr-IN': mrCopy };

/** "milk, eggs and bread". Past four, the rest are counted. */
export function listed(lang: Lang, items: ShopItem[]): string {
  const names = items.map((i) => productName(i.query, lang));
  return shoppingCopy[lang].list(names.length > 4 ? [...names.slice(0, 3), jobsCopy[lang].more(names.length - 3)] : names);
}
