import { rupees } from '../../core/format.ts';
import type { packUnits as Units, productNames as Names, shoppingCopy as Copy } from '../shopping.ts';
import { listed, te } from './ends.ts';

export const productNames: (typeof Names)['en-IN'] = {
  milk: 'పాలు', eggs: 'గుడ్లు', bread: 'బ్రెడ్', atta: 'గోధుమపిండి', rice: 'బియ్యం', dal: 'పప్పు', paneer: 'పనీర్', curd: 'పెరుగు', butter: 'వెన్న', oil: 'నూనె', sugar: 'పంచదార', tea: 'టీ పొడి',
  coffee: 'కాఫీ', salt: 'ఉప్పు', onions: 'ఉల్లిపాయలు', potatoes: 'బంగాళదుంపలు', tomatoes: 'టమాటాలు', bananas: 'అరటిపళ్లు', apples: 'యాపిల్స్', poha: 'అటుకులు', soap: 'సబ్బు', detergent: 'డిటర్జెంట్',
  biscuits: 'బిస్కెట్లు', pizza: 'పిజ్జా', shoes: 'షూస్', headphones: 'హెడ్‌ఫోన్స్', earbuds: 'ఇయర్‌బడ్స్', phone: 'ఫోన్', shirt: 'షర్ట్', backpack: 'బ్యాగ్', running: 'రన్నింగ్',
};
export const packUnits: (typeof Units)['en-IN'] = { g: ['గ్రా', 'కిలో'], ml: ['మి.లీ', 'లీటర్'], pc: ['', ''] };

export const shoppingCopy: (typeof Copy)['en-IN'] = {
  idea: 'పాలు, గుడ్లు, బ్రెడ్ ఎక్కడ చవక?',
  list: (xs) => listed(xs),
  size: (s) => `సైజ్ ${s}`,
  sample: 'శాంపిల్ ధరలు',
  live: 'ఇప్పటి ధరలు',
  choices: (n, from) => (n === 1 ? `ఒకటి దొరికింది, ${rupees(from)}.` : `${n} దొరికాయి, ${rupees(from)} నుంచి మొదలు.`),
  leftAt: (price, left, w) => `${te(rupees(price), 'కి')} కొంటే, ${w.for} ${rupees(left)} మిగులుతుంది.`,
  checking: (n) => (n ? `${n} షాపులు చూస్తున్నాను` : 'షాపులు చూస్తున్నాను'),
  delivered: (shop, n) => `${shop}, డెలివరీతో ${rupees(n)}.`,
  at: (shop, noFees) => `${te(shop, 'లో')}, ${noFees ? 'ఛార్జీలు కాకుండా' : 'డెలివరీతో'}`,
  beforeFees: (shop, n) => `${shop}, ఛార్జీలు కాకుండా ${rupees(n)}.`,
  row: {
    waiting: 'చూస్తున్నాను',
    ready: 'ధర దొరికింది',
    fees: (n) => `ఛార్జీలు ${rupees(n)} కలిపి`,
    free: 'ఫ్రీ డెలివరీ',
    noFees: 'ఛార్జీలు చూపించలేదు',
    missing: (items) => `${items} లేవు`,
    failed: 'చూడలేకపోయాను',
    other: (size) => `${size} మాత్రమే ఉంది`,
  },
  dearerByFees: (shop) => `ఛార్జీలకి ముందు ${te(shop, 'లో')} తక్కువ, కలిపాక కాదు.`,
  unknownFees: (shop) => `${shop} ఛార్జీలు చూపించదు, కాబట్టి అక్కడ ఇంకా తక్కువ ఉండొచ్చు.`,
  leaves: (n, w) => `కొంటే ${w.for} ${rupees(n)} మిగులుతుంది.`,
  over: (n, w) => `${w.for} మిగిలినదాని కంటే ఇది ${rupees(n)} ఎక్కువ.`,
  notNow: 'ఇప్పుడు కాదు',
  open: (shop) => `${shop} తెరవండి`,
  opened: (shop) => `${shop} తెరిచి ఉంది.`,
  openedNote: 'ఒక్కోదాన్ని ట్యాప్ చేస్తే అక్కడ కనిపిస్తుంది. చూసుకుని, వాళ్ల యాప్‌లోనే పే చేయండి.',
  now: { title: 'ఇది ఇప్పుడే కావాలా?', body: (left, w, date) => `${date} దాకా ${w.for} ${rupees(left)} ఉంది.`, wait: 'ఆగొచ్చు', need: 'ఇప్పుడే కావాలి' },
  later: { title: (month) => `దీనికి ${month} అయితే మంచిది.`, body: 'ధర చూస్తూ ఉంటాను, ఈ నెల బడ్జెట్‌లో సరిపోయినప్పుడు ఒక్కసారి చెప్తాను.', no: 'వద్దు', watch: 'చూస్తూ ఉండండి' },
  watching: { title: (item) => `${item} ధర చూస్తున్నాను.`, under: (n) => `${rupees(n)} లోపు`, body: 'సరిపోయినప్పుడు ఒక్కసారి చెప్తాను. అప్పటిదాకా మీరు ఏమీ చేయక్కర్లేదు.', see: 'నా లిస్ట్ చూడండి' },
  noneUnder: (n) => `${rupees(n)} లోపు ఇంకా ఏదీ లేదు.`,
  lowest: (shop, n) => `అన్నిటికంటే తక్కువ ${te(shop, 'లో')}, ${rupees(n)}.`,
  notFound: (item) => `${item} దొరకలేదు.`,
  notHere: 'అక్కడ లేదు',
  notFoundNote: 'నేను చూడగలిగే ఏ షాపులోనూ ఇప్పుడు లేదు.',
  cannot: (item) => `${item} ధర ఇంకా చూడలేను.`,
  cannotNote: 'ప్రస్తుతానికి కిరాణా ధరలు పోల్చగలను.',
  unclear: 'ఏం వెతకాలి?',
  unclearNote: '“పాలు, గుడ్లు, బ్రెడ్” లేదా “3,000 లోపు రన్నింగ్ షూస్” లాగా చెప్పండి.',
  failed: 'షాపులకి కనెక్ట్ కాలేకపోయాను.',
  failedNote: 'కాసేపు ఆగి మళ్లీ ప్రయత్నించండి.',
  again: 'మళ్లీ ప్రయత్నించండి',
  done: 'అయింది',
};
