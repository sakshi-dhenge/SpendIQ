import { count, onDate } from '../core/format.ts';
import type { Lang } from '../core/types.ts';
import { categoryWords, mr } from './words.ts';
import { inEvery } from './every.ts';

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
type Rule = { title: string; note: string; may: string };
type Budget = 'groceries' | 'shopping';
const budget = (lang: Lang, id: Budget) => categoryWords(lang, { id, name: id === 'groceries' ? 'Groceries' : 'Shopping' });

/** Everything the shopping helper says when it speaks up by itself, and its own page. Amounts arrive written: "₹1,499". */
export type JobsCopy = {
  cards: {
    listed: (days: number) => string; listedSample: (days: number) => string;
    /** On a row, beside its button. */
    was: (cost: string, was: string | undefined, sample: boolean) => string;
    /** Not `sure` while the shop hasn't said what delivery adds. */
    fits: (item: string, many: boolean, sure: boolean) => string;
    price: (cost: string, was: string | undefined, plusFees: boolean) => string;
    left: (left: string, id: Budget) => string;
    bought: (item: string) => string; boughtNote: string;
    notYet: string; notAnyMore: string; yes: string; open: (shop: string) => string; see: string;
  };
  page: {
    title: string;
    /** What it is for, in one line. The You tab says it too. */
    does: string;
    none: string;
    /** Two things to say first, each one tap. The basket's sentence is `idea` in `shopping.ts`. */
    start: { basket: string; watch: string; watchNote: string };
    at: (cost: string, shop: string, plusFees: boolean, checked: string) => string;
    checked: (hours: number) => string;
    unchecked: string;
    /** What a watch is waiting for. */
    waits: { limit: (max: string, inclusive: boolean) => string; date: (d: Date) => string; money: (id: Budget) => string; nothing: string; perhaps: string };
    /** Without the price, which stays hidden until it is a good time to buy. */
    seen: (checked: string) => string;
    stop: string; stopLabel: (item: string) => string; stopped: (item: string) => string; undo: string;
    alone: string; rules: [look: Rule, cart: Rule, pay: Rule];
    sample: string;
  };
};

const en: JobsCopy = {
  cards: {
    listed: (d) => (d ? `On your list for ${count(d, 'day')}` : 'On your list since today'), listedSample: (d) => `On your list for ${count(d, 'day')}, sample price`,
    was: (n, was, sample) => [n, was && `was ${was}`, sample && 'sample price'].filter(Boolean).join(', '),
    fits: (x, many, sure) => `${cap(x)} ${sure ? (many ? 'fit' : 'fits') : 'may fit'} now`,
    price: (n, was, plus) => `${n}${plus ? ' before delivery' : ''}${was ? `, down from ${was}` : ''}.`,
    left: (n, id) => `You have ${n} ${budget('en-IN', id).for} this month.`,
    bought: (x) => `Did you buy the ${x}?`, boughtNote: 'If you did, I’ll stop watching the price.',
    notYet: 'Not yet', notAnyMore: 'Not any more', yes: 'Yes, I did', open: (shop) => `Open ${shop}`, see: 'See my list',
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
    stop: 'Stop', stopLabel: (x) => `Stop watching ${x}`, stopped: (x) => `Stopped: ${x}`, undo: 'Undo',
    alone: 'Without asking you',
    rules: [
      { title: 'Look up prices', note: 'I only read them', may: 'Yes' },
      { title: 'Fill a cart', note: 'I open the shop, and you choose', may: 'Never' },
      { title: 'Order or pay', note: 'You always do this', may: 'Never' },
    ],
    sample: 'This list and its prices are made up for the sample month.',
  },
};

const hi: JobsCopy = {
  cards: {
    listed: (d) => (d ? `${d} दिन से आपकी लिस्ट में` : 'आज से आपकी लिस्ट में'), listedSample: (d) => `${d} दिन से आपकी लिस्ट में, सैंपल दाम`,
    was: (n, was, sample) => [n, was && `पहले ${was}`, sample && 'सैंपल दाम'].filter(Boolean).join(', '),
    fits: (x, _, sure) => (sure ? `अब ${x} ले सकते हैं` : `अब ${x} शायद बजट में आ जाए`),
    price: (n, was, plus) => `दाम ${n}${plus ? ', डिलीवरी अलग' : ''}${was ? `, पहले ${was} था` : ''}।`,
    left: (n, id) => `इस महीने ${budget('hi-IN', id).for} ${n} बाकी हैं।`,
    bought: (x) => `${x} की ख़रीदारी हो गई?`, boughtNote: 'हो गई हो तो दाम देखना बंद कर दूँगी।',
    notYet: 'अभी नहीं', notAnyMore: 'अब नहीं चाहिए', yes: 'हाँ, हो गया', open: (shop) => `${shop} खोलें`, see: 'लिस्ट देखें',
  },
  page: {
    title: 'ख़रीदारी में मदद',
    does: 'दुकानों के दाम मिलाती हूँ और दाम पर नज़र रखती हूँ',
    none: 'लिस्ट में अभी कुछ नहीं',
    start: { basket: 'हर दुकान, डिलीवरी जोड़कर', watch: 'जब रनिंग जूते 2,000 से कम हों तब बताना', watchNote: 'दाम देखती रहूँगी, और एक बार बताऊँगी' },
    at: (n, shop, plus, checked) => `${shop} पर ${n}${plus ? ', डिलीवरी अलग' : ''}, ${checked} देखा`,
    checked: (h) => (h < 1 ? 'अभी' : h < 24 ? `${h} ${h === 1 ? 'घंटा' : 'घंटे'} पहले` : `${Math.floor(h / 24)} दिन पहले`),
    unchecked: 'अभी कोई दाम नहीं मिला',
    waits: {
      limit: (n, inclusive) => (inclusive ? `दाम ${n} या उससे कम होते ही बताऊँगी` : `दाम ${n} से कम होते ही बताऊँगी`),
      date: (d) => `तब भी बजट में रहा तो ${onDate(d, 'hi-IN')} बताऊँगी`,
      money: (id) => `दाम ठीक है, पर इस महीने ${budget('hi-IN', id).budgetOf} में इतने पैसे नहीं हैं`,
      nothing: 'इस महीने के बजट में है',
      perhaps: 'डिलीवरी जोड़कर भी शायद बजट में रहे',
    },
    seen: (checked) => `दाम ${checked} देखा`,
    stop: 'रोकें', stopLabel: (x) => `${x} पर नज़र रखना बंद करें`, stopped: (x) => `बंद किया: ${x}`, undo: 'वापस लाएँ',
    alone: 'आपसे बिना पूछे',
    rules: [
      { title: 'दाम देखना', note: 'सिर्फ़ पढ़ती हूँ', may: 'हाँ' },
      { title: 'कार्ट भरना', note: 'दुकान खुलेगी, चुनना आपका काम', may: 'कभी नहीं' },
      { title: 'ऑर्डर या पेमेंट करना', note: 'यह हमेशा आपके हाथ में है', may: 'कभी नहीं' },
    ],
    sample: 'यह लिस्ट और इसके दाम सैंपल महीने के लिए बनाए गए हैं।',
  },
};

const mrCopy: JobsCopy = {
  cards: {
    listed: (d) => (d ? `${d} दिवसांपासून तुमच्या यादीत` : 'आजपासून तुमच्या यादीत'), listedSample: (d) => `${d} दिवसांपासून तुमच्या यादीत, नमुना किंमत`,
    was: (n, was, sample) => [n, was && `आधी ${was}`, sample && 'सॅम्पल किंमत'].filter(Boolean).join(', '),
    fits: (x, _, sure) => (sure ? `आता ${x} घेता येईल` : `आता ${x} कदाचित बजेटमध्ये बसेल`),
    price: (n, was, plus) => `किंमत ${n}${plus ? ', डिलिव्हरी वेगळी' : ''}${was ? `, आधी ${was} होती` : ''}.`,
    left: (n, id) => `या महिन्यात ${budget('mr-IN', id).for} ${n} बाकी आहेत.`,
    bought: (x) => `${x} घेऊन झालं का?`, boughtNote: 'घेतलं असेल तर किंमत बघणं थांबवेन.',
    notYet: 'अजून नाही', notAnyMore: 'आता नको', yes: 'हो, झालं', open: (shop) => `${shop} उघडा`, see: 'यादी बघा',
  },
  page: {
    title: 'खरेदीत मदत',
    does: 'दुकानांच्या किमती बघते आणि किमतीवर लक्ष ठेवते',
    none: 'यादीत सध्या काही नाही',
    start: { basket: 'प्रत्येक दुकान, डिलिव्हरी धरून', watch: 'रनिंग शूज 2,000 पेक्षा कमी झाले की मला सांग', watchNote: 'किंमत बघत राहीन, आणि एकदाच सांगेन' },
    at: (n, shop, plus, checked) => `${mr(shop, 'वर')} ${n}${plus ? ', डिलिव्हरी वेगळी' : ''}, ${checked} पाहिलं`,
    checked: (h) => (h < 1 ? 'आत्ताच' : h < 24 ? `${h} ${h === 1 ? 'तासापूर्वी' : 'तासांपूर्वी'}` : `${Math.floor(h / 24)} ${h < 48 ? 'दिवसापूर्वी' : 'दिवसांपूर्वी'}`),
    unchecked: 'अजून किंमत सापडली नाही',
    waits: {
      limit: (n, inclusive) => (inclusive ? `किंमत ${n} किंवा त्याहून कमी झाली की सांगेन` : `किंमत ${n} पेक्षा कमी झाली की सांगेन`),
      date: (d) => `तेव्हाही बजेटमध्ये असेल तर ${onDate(d, 'mr-IN')} सांगेन`,
      money: (id) => `किंमत ठीक आहे, पण या महिन्यात ${budget('mr-IN', id).budgetOf}मध्ये तेवढे पैसे नाहीत`,
      nothing: 'या महिन्याच्या बजेटमध्ये आहे',
      perhaps: 'डिलिव्हरी धरूनही कदाचित बजेटमध्ये बसेल',
    },
    seen: (checked) => `किंमत ${checked} पाहिली`,
    stop: 'थांबवा', stopLabel: (x) => `${x}: लक्ष ठेवणं थांबवा`, stopped: (x) => `थांबवलं: ${x}`, undo: 'मागे घ्या',
    alone: 'तुम्हाला न विचारता',
    rules: [
      { title: 'किमती बघणं', note: 'फक्त वाचते', may: 'हो' },
      { title: 'कार्ट भरणं', note: 'दुकान उघडेल, निवडणार तुम्ही', may: 'कधीच नाही' },
      { title: 'ऑर्डर किंवा पेमेंट करणं', note: 'हे नेहमी तुम्हीच करता', may: 'कधीच नाही' },
    ],
    sample: 'ही यादी आणि किमती सॅम्पल महिन्यासाठी बनवलेल्या आहेत.',
  },
};

export const jobsCopy = inEvery<JobsCopy>('jobsCopy', { 'en-IN': en, 'hi-IN': hi, 'mr-IN': mrCopy });
