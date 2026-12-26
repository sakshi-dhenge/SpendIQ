import { count, rupees } from '../core/format.ts';
import type { Item, Unit } from '../core/groceries.ts';
import type { Lang } from '../core/types.ts';
import { mr } from './words.ts';

/** A saving smaller than a twentieth of a day has no number worth showing. */
const some = (days: string) => days !== '0';

/** Text for comparing groceries. Shop names are names, so they stay as they are. */
const en = {
  title: 'Groceries',
  clear: 'Clear',
  clearLabel: 'Empty the basket',
  samplePrices: 'Sample prices',
  sampleNote: 'Sample prices from made-up shops',
  empty: 'What do you need?',
  emptyNote: 'Tap a few things below. I’ll find the cheapest way to get them.',
  start: 'Start with a usual basket',
  short: (n: number, shop: string) => `${rupees(n)} more and ${shop} will deliver`,
  shortNote: (goods: number) => `Your basket comes to ${rupees(goods)} there. If nothing else is running out, it can wait.`,
  orderBoth: (a: string, b: string) => `Order from ${a} and ${b}`,
  orderOnly: (shop: string) => `Only ${shop} delivers an order this small`,
  order: (shop: string) => `Order from ${shop}`,
  delivered: 'delivered',
  deliveredBoth: 'for both, delivered',
  less: (n: number, shop: string) => `${rupees(n)} less than ${shop}`,
  same: (shop: string) => `Same price at ${shop}`,
  /** `days` has one decimal at most, and is "0" when it is too small to count. */
  keepOnce: (goal: string, days: string) => `Keep it for ${goal} and you’re ${some(days) ? count(Number(days), 'day') : 'a little'} closer.`,
  keepWeekly: (goal: string, days: string) => `Do this every week and ${goal} is ${some(days) ? count(Number(days), 'day') : 'a little'} closer.`,
  basket: 'Your basket',
  unitPrice: (n: number, unit: string) => `${rupees(n)} a ${unit}`,
  lessOf: (item: string) => `Less ${item}`,
  moreOf: (item: string) => `More ${item}`,
  foot: 'These shops and prices are made up to show how it works. They aren’t live, and SpendIQ doesn’t place the order.',
  tip: {
    none: 'Nothing left to trim',
    noneNote: 'No pack size or extra item makes this cheaper.',
    pack: (item: string, packs: string) => `Get ${item.toLowerCase()} as ${packs}`,
    packNote: (n: number, shop: string) => `Same amount, ${rupees(n)} less at ${shop}.`,
    add: (item: string, saves: number) => `Add ${item.toLowerCase()}, pay ${rupees(saves)} less`,
    addMore: (item: string, amount: string, saves: number) => `Add ${amount} more ${item.toLowerCase()}, pay ${rupees(saves)} less`,
    addNote: (cost: number, fee: number) => `It’s ${rupees(cost)}, and it removes the ${rupees(fee)} delivery fee.`,
    switch: 'Switch',
    addButton: 'Add',
  },
  bill: {
    title: 'The whole bill',
    hint: 'Tap the shop you usually use to compare with it.',
    parts: (goods: number, delivery: number) => `${rupees(goods)} items${delivery ? ` + ${rupees(delivery)} delivery` : ', free delivery'}`,
    short: (n: number, min: number) => `${rupees(n)} short of its ${rupees(min)} minimum`,
    comparing: 'comparing with this',
    closed: 'Won’t deliver yet',
    two: 'Two orders',
    notWorth: (n: number) => `Not worth it. It wouldn’t save you even ${rupees(n)}.`,
    tooSmall: 'This basket is too small to divide.',
    items: 'Items',
    delivery: 'Delivery',
    kept: 'What you keep',
  },
};

export type GroceryCopy = typeof en;

const hi: GroceryCopy = {
  title: 'किराना',
  clear: 'खाली करें',
  clearLabel: 'टोकरी खाली करें',
  samplePrices: 'सैंपल दाम',
  sampleNote: 'काल्पनिक दुकानों के सैंपल दाम',
  empty: 'क्या-क्या चाहिए?',
  emptyNote: 'नीचे कुछ चीज़ें चुनिए। सबसे सस्ता तरीका ढूँढ देंगे।',
  start: 'रोज़मर्रा के सामान से शुरू करें',
  short: (n, shop) => `${rupees(n)} का और लें तो ${shop} डिलीवर करेगा`,
  shortNote: (n) => `वहाँ आपका सामान ${rupees(n)} का है। और कुछ ख़त्म नहीं हो रहा तो यह रुक सकता है।`,
  orderBoth: (a, b) => `${a} और ${b} से मँगाइए`,
  orderOnly: (shop) => `इतना छोटा ऑर्डर सिर्फ़ ${shop} लेता है`,
  order: (shop) => `${shop} से मँगाइए`,
  delivered: 'डिलीवरी समेत',
  deliveredBoth: 'दोनों मिलाकर, डिलीवरी समेत',
  less: (n, shop) => `${shop} से ${rupees(n)} कम`,
  same: (shop) => `${shop} पर भी यही दाम`,
  keepOnce: (g, d) => (some(d) ? `ये पैसे ${g} में डालें तो वह ${d} दिन और पास।` : `ये पैसे ${g} में डालें तो वह थोड़ा और पास।`),
  keepWeekly: (g, d) => (some(d) ? `हर हफ़्ते ऐसा करें तो ${g} ${d} दिन और पास।` : `हर हफ़्ते ऐसा करें तो ${g} थोड़ा और पास।`),
  basket: 'आपकी टोकरी',
  unitPrice: (n, unit) => `1 ${unit} ${rupees(n)} में`,
  lessOf: (x) => `${x} कम करें`,
  moreOf: (x) => `${x} बढ़ाएँ`,
  foot: 'ये दुकानें और दाम सिर्फ़ दिखाने के लिए बनाए गए हैं। ये असली दाम नहीं हैं, और SpendIQ ऑर्डर नहीं करता।',
  tip: {
    none: 'इससे सस्ता नहीं होगा',
    noneNote: 'पैक बदलने या कुछ और जोड़ने से दाम कम नहीं होंगे।',
    pack: (x, packs) => `${x} ${packs} के पैक में लें`,
    packNote: (n, shop) => `उतना ही सामान, ${shop} पर ${rupees(n)} कम में।`,
    add: (x, n) => `${x} जोड़ें, ${rupees(n)} कम दें`,
    addMore: (x, amount, n) => `${x} ${amount} और लें, ${rupees(n)} कम दें`,
    addNote: (cost, fee) => `इसके ${rupees(cost)} लगेंगे, पर ${rupees(fee)} का डिलीवरी चार्ज हट जाएगा।`,
    switch: 'बदलें',
    addButton: 'जोड़ें',
  },
  bill: {
    title: 'पूरा बिल',
    hint: 'अपनी रोज़ की दुकान पर टैप करके उससे तुलना कीजिए।',
    parts: (goods, delivery) => (delivery ? `सामान ${rupees(goods)} + डिलीवरी ${rupees(delivery)}` : `सामान ${rupees(goods)}, डिलीवरी मुफ़्त`),
    short: (n, min) => `कम से कम ${rupees(min)} का ऑर्डर चाहिए, ${rupees(n)} कम है`,
    comparing: 'इससे तुलना',
    closed: 'अभी डिलीवर नहीं करेगा',
    two: 'दो ऑर्डर',
    notWorth: (n) => `फ़ायदा नहीं। ${rupees(n)} भी नहीं बचेंगे।`,
    tooSmall: 'दो जगह बाँटने के लिए सामान कम है।',
    items: 'सामान',
    delivery: 'डिलीवरी',
    kept: 'आपकी बचत',
  },
};

const mrCopy: GroceryCopy = {
  title: 'किराणा',
  clear: 'रिकामी करा',
  clearLabel: 'पिशवी रिकामी करा',
  samplePrices: 'सॅम्पल भाव',
  sampleNote: 'काल्पनिक दुकानांचे सॅम्पल भाव',
  empty: 'काय काय हवंय?',
  emptyNote: 'खालच्या काही गोष्टी निवडा. सगळ्यात स्वस्त कसं पडेल ते शोधू.',
  start: 'नेहमीच्या सामानापासून सुरू करा',
  short: (n, shop) => `अजून ${rupees(n)} चं घेतलं तर ${shop} डिलिव्हरी देईल`,
  shortNote: (n) => `तिथे तुमचं सामान ${rupees(n)} चं होतं. बाकी काही संपत नसेल तर हे थांबू शकतं.`,
  orderBoth: (a, b) => `${a} आणि ${mr(b, 'मधून')} मागवा`,
  orderOnly: (shop) => `एवढी छोटी ऑर्डर फक्त ${shop} घेतं`,
  order: (shop) => `${mr(shop, 'मधून')} मागवा`,
  delivered: 'डिलिव्हरी धरून',
  deliveredBoth: 'दोन्ही मिळून, डिलिव्हरी धरून',
  less: (n, shop) => `${mr(shop, 'पेक्षा')} ${rupees(n)} कमी`,
  same: (shop) => `${mr(shop, 'मध्येही')} हाच भाव`,
  keepOnce: (g, d) => (some(d) ? `हे पैसे ${mr(g, 'साठी')} ठेवले तर ते ${d} दिवस जवळ.` : `हे पैसे ${mr(g, 'साठी')} ठेवले तर ते थोडं जवळ.`),
  keepWeekly: (g, d) => (some(d) ? `दर आठवड्याला असं केलं तर ${g} ${d} दिवस जवळ.` : `दर आठवड्याला असं केलं तर ${g} थोडं जवळ.`),
  basket: 'तुमची पिशवी',
  unitPrice: (n, unit) => `1 ${unit} ${rupees(n)} ला`,
  lessOf: (x) => `${x} कमी करा`,
  moreOf: (x) => `${x} वाढवा`,
  foot: 'ही दुकानं आणि भाव फक्त दाखवण्यासाठी बनवलेले आहेत. हे खरे भाव नाहीत, आणि SpendIQ ऑर्डर देत नाही.',
  tip: {
    none: 'यापेक्षा स्वस्त होणार नाही',
    noneNote: 'पॅक बदलून किंवा अजून काही घेऊन बिल कमी होत नाही.',
    pack: (x, packs) => `${x} ${packs} च्या पॅकमध्ये घ्या`,
    packNote: (n, shop) => `तेवढंच सामान, ${mr(shop, 'मध्ये')} ${rupees(n)} कमी.`,
    add: (x, n) => `${x} घ्या, ${rupees(n)} कमी द्या`,
    addMore: (x, amount, n) => `${x} अजून ${amount} घ्या, ${rupees(n)} कमी द्या`,
    addNote: (cost, fee) => `याचे ${rupees(cost)} लागतील, पण ${rupees(fee)} डिलिव्हरी चार्ज वाचेल.`,
    switch: 'बदला',
    addButton: 'घ्या',
  },
  bill: {
    title: 'पूर्ण बिल',
    hint: 'तुमच्या नेहमीच्या दुकानावर टॅप करा, त्याच्याशी तुलना दिसेल.',
    parts: (goods, delivery) => (delivery ? `सामान ${rupees(goods)} + डिलिव्हरी ${rupees(delivery)}` : `सामान ${rupees(goods)}, डिलिव्हरी फ्री`),
    short: (n, min) => `किमान ${rupees(min)} ची ऑर्डर लागते, ${rupees(n)} कमी आहेत`,
    comparing: 'याच्याशी तुलना',
    closed: 'अजून डिलिव्हरी नाही',
    two: 'दोन ऑर्डर्स',
    notWorth: (n) => `फायदा नाही. ${rupees(n)} सुद्धा वाचणार नाहीत.`,
    tooSmall: 'दोन ठिकाणी विभागायला सामान कमी आहे.',
    items: 'सामान',
    delivery: 'डिलिव्हरी',
    kept: 'तुमची बचत',
  },
};

export const groceryCopy: Record<Lang, GroceryCopy> = { 'en-IN': en, 'hi-IN': hi, 'mr-IN': mrCopy };

const HI_ITEMS = {
  milk: 'दूध', bread: 'ब्रेड', eggs: 'अंडे', atta: 'आटा', rice: 'चावल', toor: 'अरहर दाल', moong: 'मूंग दाल', oil: 'सनफ़्लावर तेल', onion: 'प्याज़', potato: 'आलू',
  tomato: 'टमाटर', banana: 'केले', curd: 'दही', paneer: 'पनीर', sugar: 'चीनी', salt: 'नमक', tea: 'चायपत्ती', poha: 'पोहा', soap: 'नहाने का साबुन', detergent: 'डिटर्जेंट',
};
const MR_ITEMS: typeof HI_ITEMS = {
  milk: 'दूध', bread: 'ब्रेड', eggs: 'अंडी', atta: 'गव्हाचं पीठ', rice: 'तांदूळ', toor: 'तूर डाळ', moong: 'मूग डाळ', oil: 'सूर्यफूल तेल', onion: 'कांदे', potato: 'बटाटे',
  tomato: 'टोमॅटो', banana: 'केळी', curd: 'दही', paneer: 'पनीर', sugar: 'साखर', salt: 'मीठ', tea: 'चहा पावडर', poha: 'पोहे', soap: 'अंघोळीचा साबण', detergent: 'डिटर्जंट',
};
const ITEM_NAMES: Record<Exclude<Lang, 'en-IN'>, Record<string, string>> = { 'hi-IN': HI_ITEMS, 'mr-IN': MR_ITEMS };
export const itemName = (i: Item, lang: Lang) => (lang === 'en-IN' ? i.name : ITEM_NAMES[lang][i.id] ?? i.name);

/** The unit prices are quoted in: a kilo, a litre or one piece. */
export const UNIT_NAME: Record<Lang, Record<Unit, string>> = {
  'en-IN': { g: 'kg', ml: 'litre', pc: 'piece' },
  'hi-IN': { g: 'किलो', ml: 'लीटर', pc: 'पीस' },
  'mr-IN': { g: 'किलो', ml: 'लिटर', pc: 'नग' },
};
/** Short units beside an amount. */
export const UNITS: Record<Lang, { kg: string; g: string; l: string; ml: string; pc: (n: number) => string }> = {
  'en-IN': { kg: 'kg', g: 'g', l: 'L', ml: 'ml', pc: (n) => (n === 1 ? 'pc' : 'pcs') },
  'hi-IN': { kg: 'किलो', g: 'ग्राम', l: 'लीटर', ml: 'मिली', pc: () => 'पीस' },
  'mr-IN': { kg: 'किलो', g: 'ग्रॅम', l: 'लिटर', ml: 'मिली', pc: () => 'नग' },
};
