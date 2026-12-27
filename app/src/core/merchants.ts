import { readName, SHOP_WORDS, withoutEndings } from './payeeName.ts';
import { plain, serviceFor } from './subscriptions.ts';
import type { Spend } from './types.ts';

/** Money that left but fits none of the starting budgets: bills, cash, people. It never counts against one. */
export const NO_BUDGET = 'other';

export type Kind = 'food_app' | 'eating_out' | 'quick' | 'grocery' | 'online' | 'store' | 'cab' | 'travel' | 'fuel' | 'health'
  | 'fun' | 'subscription' | 'bills' | 'finance' | 'person' | 'cash' | 'local';
export type Place = { name: string; kind: Kind; categoryId: string; sure: boolean };

const budgets: Partial<Record<Kind, string>> = {
  food_app: 'food', eating_out: 'food', quick: 'groceries', grocery: 'groceries',
  online: 'shopping', store: 'shopping', cab: 'travel', travel: 'travel', fuel: 'travel',
};

// More specific services come before their parent, including in joined UPI names.
const brands: [kind: Kind, name: string, ...aliases: string[]][] = [
  ['quick', 'DMart Ready', 'avenue ecommerce'],
  ['quick', 'Swiggy Instamart', 'instamart', 'swiggyinsta', 'इंस्टामार्ट', 'इन्स्टामार्ट'],
  ['quick', 'Blinkit', 'grofers', 'blink commerce', 'blinkcomm', 'blinkmerce', 'ब्लिंकिट'],
  ['quick', 'Zepto', 'kiranakart', 'जेप्टो', 'झेप्टो'],
  ['quick', 'BigBasket', 'innovative retail', 'bbnow', 'supermarket grocery supplies'],
  ['quick', 'JioMart'],
  ['quick', 'Flipkart Minutes'],
  ['quick', 'Amazon Fresh'],
  ['quick', 'Licious', 'delightful gourmet'],
  ['quick', 'Country Delight'],
  ['quick', 'Milkbasket'],
  ['grocery', 'DMart', 'avenue supermarts'],
  ['grocery', 'Reliance Fresh'],
  ['grocery', 'Reliance Smart', 'smart bazaar'],
  ['grocery', 'Star Bazaar'],
  ['grocery', 'Nature’s Basket', 'natures basket'],
  ['grocery', 'Spencer’s', 'spencers'],
  ['grocery', 'Ratnadeep'],
  ['grocery', 'Mother Dairy'],
  ['grocery', 'More Supermarket', 'more retail', 'more megastore'],
  ['grocery', 'LuLu Hypermarket'],
  ['grocery', 'Spar Hypermarket'],

  ['food_app', 'Swiggy', 'bundl technologies', 'bundl tech', 'स्विगी', 'स्विग्गी'],
  ['eating_out', 'District Dining'],
  ['fun', 'District by Zomato', 'district tickets', 'district movies', 'district events'],
  ['food_app', 'Zomato', 'eternal limited', 'eternal ltd', 'जोमैटो', 'जोमेटो', 'झोमॅटो', 'झोमाटो'],
  ['food_app', 'EatClub'],
  ['food_app', 'magicpin'],
  ['food_app', 'EatFit'],
  ['food_app', 'BOX8'],
  ['food_app', 'Faasos'],
  ['food_app', 'Behrouz Biryani', 'behrouz'],
  ['food_app', 'EatSure', 'rebel foods'],
  ['food_app', 'FreshMenu'],
  ['eating_out', 'Domino’s', 'dominos', 'domino s', 'domino pizza', 'jubilant foodworks'],
  ['eating_out', 'McDonald’s', 'mcdonalds', 'mcdonald', 'hardcastle restaurants'],
  ['eating_out', 'KFC'],
  ['eating_out', 'Burger King', 'restaurant brands asia'],
  ['eating_out', 'Pizza Hut'],
  ['eating_out', 'Subway'],
  ['eating_out', 'Starbucks'],
  ['eating_out', 'Chaayos'],
  ['eating_out', 'Chai Point'],
  ['eating_out', 'Café Coffee Day', 'cafe coffee day'],
  ['eating_out', 'Third Wave Coffee'],
  ['eating_out', 'Blue Tokai'],
  ['eating_out', 'Haldiram’s', 'haldiram', 'haldirams'],
  ['eating_out', 'Wow! Momo'],
  ['eating_out', 'Barbeque Nation'],
  ['eating_out', 'Biryani By Kilo'],
  ['eating_out', 'Paradise Biryani'],
  ['eating_out', 'La Pino’z', 'la pinos'],
  ['eating_out', 'Oven Story'],
  ['eating_out', 'MOJO Pizza'],
  ['eating_out', 'Taco Bell'],
  ['eating_out', 'California Burrito'],
  ['eating_out', 'Theobroma'],
  ['eating_out', 'Baskin Robbins', 'baskin robins'],
  ['eating_out', 'Monginis'],
  ['eating_out', 'Naturals Ice Cream', 'natural ice cream'],
  ['eating_out', 'NIC Ice Creams'],
  ['eating_out', 'Belgian Waffle'],
  ['eating_out', 'Chai Sutta Bar'],
  ['eating_out', 'Costa Coffee'],
  ['eating_out', 'Bikanervala'],
  ['eating_out', 'Saravana Bhavan'],

  ['online', 'Amazon', 'amzn', 'amazonpay', 'amznmktp', 'अमेजॉन', 'अमेझॉन'],
  ['online', 'Flipkart', 'फ्लिपकार्ट'],
  ['online', 'Myntra', 'मिंत्रा', 'मिन्त्रा'],
  ['online', 'AJIO'],
  ['online', 'Nykaa', 'fsn e commerce'],
  ['online', 'Meesho', 'fashnear technologies', 'मीशो'],
  ['online', 'Tata CLiQ'],
  ['online', 'Snapdeal'],
  ['online', 'FirstCry', 'brainbees solutions'],
  ['online', 'Tata Neu'],
  ['online', 'Urban Company', 'urbanclap'],
  ['online', 'Pepperfry'],
  ['online', 'Urban Ladder'],
  ['online', 'Bewakoof'],
  ['online', 'The Souled Store'],
  ['online', 'Purplle'],
  ['online', 'Mamaearth'],
  ['online', 'boAt Lifestyle', 'imagine marketing'],
  ['online', 'Ferns N Petals', 'ferns and petals'],
  ['online', 'Cashify'],
  ['online', 'Shopsy'],
  ['store', 'Croma', 'infiniti retail'],
  ['store', 'Decathlon'],
  ['store', 'IKEA'],
  ['store', 'Lifestyle Stores', 'lifestyle international'],
  ['store', 'Westside'],
  ['store', 'Zudio'],
  ['store', 'Pantaloons'],
  ['store', 'Shoppers Stop'],
  ['store', 'Max Fashion'],
  ['store', 'Reliance Digital'],
  ['store', 'Reliance Trends'],
  ['store', 'Vijay Sales'],
  ['store', 'Lenskart'],
  ['store', 'Uniqlo'],
  ['store', 'Miniso'],
  ['store', 'Marks & Spencer', 'marks and spencer'],
  ['store', 'Zara', 'inditex trent'],
  ['store', 'Fabindia'],
  ['store', 'Manyavar', 'vedant fashions'],
  ['store', 'Bata'],
  ['store', 'Skechers'],
  ['store', 'Adidas'],
  ['store', 'Puma'],
  ['store', 'Nike'],
  ['store', 'Levi’s', 'levis'],
  ['store', 'Allen Solly'],
  ['store', 'Van Heusen'],
  ['store', 'Peter England'],
  ['store', 'Tanishq'],
  ['store', 'Titan Company'],
  ['store', 'Malabar Gold'],
  ['store', 'Kalyan Jewellers'],
  ['store', 'Sangeetha Mobiles'],
  ['store', 'H&M', 'h and m'],
  ['store', 'Apple Store', 'apple retail'],
  ['store', 'Mr DIY'],
  ['store', 'Samsung Store', 'samsung smart'],

  ['travel', 'FASTag'],
  ['cab', 'Uber', 'uberraides', 'uberrides', 'uber trip', 'उबर', 'ऊबर'],
  ['cab', 'Ola', 'olacabs', 'ani technologies', 'olamoney', 'ओला'],
  ['cab', 'Rapido', 'roppen', 'रैपिडो', 'रॅपिडो'],
  ['cab', 'Namma Yatri'],
  ['cab', 'inDrive'],
  ['cab', 'Porter', 'smartshift logistics'],
  ['quick', 'Dunzo'],
  ['travel', 'IRCTC'],
  ['travel', 'Indian Railways', 'uts'],
  ['travel', 'redBus'],
  ['travel', 'AbhiBus'],
  ['travel', 'MakeMyTrip'],
  ['travel', 'Goibibo'],
  ['travel', 'ixigo'],
  ['travel', 'Cleartrip'],
  ['travel', 'EaseMyTrip'],
  ['travel', 'IndiGo', 'interglobe aviation', 'interglobe'],
  ['travel', 'Air India'],
  ['travel', 'Akasa Air'],
  ['travel', 'Delhi Metro', 'dmrc'],
  ['travel', 'Mumbai Metro'],
  ['travel', 'Namma Metro', 'bmrcl'],
  ['travel', 'BMTC'],
  ['travel', 'MSRTC'],
  ['travel', 'KSRTC'],
  ['travel', 'Hyderabad Metro', 'ltmrhl'],
  ['travel', 'Chennai Metro', 'cmrl'],
  ['travel', 'Pune Metro', 'maha metro'],
  ['travel', 'Chalo App', 'chalo mobility'],
  ['travel', 'PMPML'],
  ['travel', 'TGSRTC', 'tsrtc'],
  ['travel', 'Yatra.com', 'yatra online'],
  ['travel', 'Booking.com'],
  ['travel', 'Airbnb'],
  ['travel', 'Agoda'],
  ['travel', 'OYO Rooms', 'oyo hotels', 'oravel stays', 'oyo'],
  ['travel', 'Zostel'],
  ['travel', 'ConfirmTkt'],
  ['travel', 'RailYatri'],
  ['travel', 'SpiceJet'],
  ['travel', 'Zoomcar'],
  ['travel', 'Yulu Bikes'],
  ['fuel', 'IndianOil', 'iocl'],
  ['fuel', 'Bharat Petroleum', 'bpcl'],
  ['fuel', 'Hindustan Petroleum', 'hpcl'],
  ['fuel', 'Jio-bp', 'reliance bp mobility'],
  ['fuel', 'Nayara Energy'],
  ['fuel', 'Shell India', 'shell petrol'],

  ['health', 'Apollo Pharmacy', 'apollo pharmacies', 'apollo 24 7', 'apollo247'],
  ['health', 'Apollo Hospitals', 'apollo hospital'],
  ['health', 'Tata 1mg', '1mg'],
  ['health', 'PharmEasy', 'api holdings'],
  ['health', 'Netmeds'],
  ['health', 'MedPlus', 'optival health'],
  ['health', 'Practo'],
  ['health', 'HealthKart'],
  ['health', 'Dr Lal PathLabs', 'lal pathlabs'],
  ['health', 'Metropolis Healthcare'],
  ['health', 'Thyrocare'],
  ['health', 'Fortis Healthcare', 'fortis hospital'],
  ['health', 'Cult.fit', 'curefit'],
  ['fun', 'BookMyShow', 'bigtree entertainment', 'bookmysho'],
  ['fun', 'PVR INOX', 'pvr', 'inox'],
  ['fun', 'Cinépolis', 'cinepolis'],
  ['fun', 'Paytm Insider', 'insider in'],
  ['fun', 'Playo'],
  ['fun', 'Wonderla'],
  ['fun', 'PlayStation', 'sony interactive entertainment'],
  ['fun', 'Xbox'],
  ['subscription', 'JioSaavn'],
  ['subscription', 'Audible'],
  ['subscription', 'Crunchyroll'],
  ['subscription', 'Microsoft 365', 'office 365'],
  ['subscription', 'ChatGPT', 'openai'],
  ['subscription', 'Canva Pro'],
  ['bills', 'Airtel', 'bharti airtel', 'airtelprepaid', 'airtelpostpaid'],
  ['bills', 'Jio', 'reliance jio', 'jio infocomm', 'jiofiber', 'jiopay'],
  ['bills', 'Vodafone Idea', 'vodafone', 'vi prepaid', 'vi postpaid'],
  ['bills', 'BSNL'],
  ['bills', 'ACT Fibernet'],
  ['bills', 'Tata Play', 'tata sky'],
  ['bills', 'Dish TV'],
  ['bills', 'BESCOM'],
  ['bills', 'Mahavitaran', 'msedcl'],
  ['bills', 'Tata Power'],
  ['bills', 'Adani Electricity'],
  ['bills', 'Adani Gas'],
  ['bills', 'BSES'],
  ['bills', 'Torrent Power'],
  ['bills', 'Mahanagar Gas'],
  ['bills', 'Indane'],
  ['bills', 'Hathway'],
  ['bills', 'Excitel'],
  ['bills', 'HP Gas'],
  ['bills', 'Bharatgas'],
  ['bills', 'Indraprastha Gas'],
  ['bills', 'BWSSB'],
  ['bills', 'Delhi Jal Board'],
  ['bills', 'KSEB'],
  ['bills', 'TANGEDCO', 'tneb'],
  ['bills', 'UPPCL'],
  ['bills', 'NoBroker'],
  ['bills', 'MyGate'],
  ['finance', 'LIC', 'life insurance corporation'],
  ['finance', 'HDFC Life'],
  ['finance', 'Star Health'],
  ['finance', 'Policybazaar'],
  ['finance', 'Bajaj Finserv', 'bajaj finance'],
  ['finance', 'CRED', 'dreamplug technologies'],
];

const payees = brands.map(([kind, name, ...aliases]) => ({
  kind, name, keys: [name, ...aliases].map((s) => plain(s).replaceAll(' ', '')),
}));

export const budgetOfKind = (kind: Kind): string => budgets[kind] ?? NO_BUDGET;

function place(name: string, kind: Kind, sure: boolean): Place {
  return { name, kind, categoryId: budgetOfKind(kind), sure };
}

/** What may follow a short brand in a joined name. Without it, "Olavakkodstores" would be Ola. */
const FOLLOWS = /^(?:india|systems?|technolog|digital|online|orders?|upi|pay|payments?|pvt|priv|ltd|limited|cabs?|rides?|trips?|eats|money|e?retail|marketplace|tech|services?|web|internet|mobile|tourism|hotels?|flights?|trains?|bus|restaurants?|cinemas?|rooms|recharge|prepaid|postpaid|foods?|stores?|outlet|showroom|\d)/;
/** Longer brands that also start ordinary words or people's names: "Handmade", "Tanishqsharma". */
const ORDINARY = new Set(['subway', 'porter', 'indigo', 'handm', 'playo', 'audible', 'tanishq', 'ratnadeep']);

function startsBrand(joined: string, key: string) {
  if (!joined.startsWith(key)) return joined.length >= 12 && key.startsWith(joined);
  const rest = joined.slice(key.length);
  return !rest || FOLLOWS.test(rest) || (key.length >= 5 && !ORDINARY.has(key));
}

// Match whole words or whole runs ("D MART", "bigbasket"), then the start of a name that was joined or cut.
function brandOf(said: string) {
  const words = said.split(' ');
  const keys = new Set<string>();
  for (let i = 0; i < words.length; i++) {
    let key = '';
    for (const word of words.slice(i, i + 5)) {
      key += word;
      keys.add(key);
      keys.add(key.replace(/(?:upi|online|orders?|payments?|(?:india)?pvtltd|limited|india)\d*$/, ''));
    }
  }
  const joined = withoutEndings(words.join(''));
  return payees.find((b) => b.keys.some((key) => keys.has(key))) ??
    payees.flatMap((b) => b.keys.filter((key) => startsBrand(joined, key)).map((key) => ({ b, key }))).sort((x, y) => y.key.length - x.key.length)[0]?.b;
}

// Surround Devanagari words with spaces too. JavaScript's \b only works for ASCII here.
const shops: [Kind, RegExp][] = [
  ['health', / (?:मेडिकल्स|मेडिकल|औषधालय|दवाखाना|अस्पताल|रुग्णालय|फार्मसी|हॉस्पिटल) /],
  ['health', / (?:eye|skin|health|heart) (?:care|clinic|hospital|institute|cent(?:re|er)) /],
  ['health', /^ dr (?=\S+ \S)|^ dr\S* (?:\S+ )?(?:agarwal|agrawal|desai|deshmukh|deshpande|gupta|iyer|jain|joshi|kulkarni|mehta|patel|patil|rao|reddy|shah|sharma|singh|verma) /],
  ['fuel', / (?:पेट्रोल|पेट्रोलपंप|डिझेल|डीजल) /],
  ['eating_out', / (?:pa?av bhaji|pani puri) /],
  ['travel', / boutique hotel /],
  ['grocery', / (?:super market|mini market|dry fruits?|general stores?|किराना|किराणा|जनरल स्टोअर्स|डेअरी|दूध|सब्जी|भाजीपाला|भाजी) /],
  ['food_app', / (?:(?:lunch|dinner|food|snacks) (?:delivery|order)) /],
  ['eating_out', / (?:tea|ice cream|fast food|pure veg|café|चाय|चहा|अमृततुल्य|ढाबा|मिठाई|स्वीट्स|खानावळ|नाश्ता|भोजनालय|बेकरी|वडापाव|उपहारगृह|हॉटेल) /],
  ['cab', / (?:cabs?|taxi|(?:auto ?)?rickshaw|रिक्षा|रिक्शा|टॅक्सी) /],
  ['travel', / (?:guest house|service apartments?|bus ticket|toll plaza|मेट्रो|रेल्वे|पार्किंग) /],
  ['bills', / (?:water bill|gas agency|वीज बिल|बिजली बिल|रिचार्ज) /],
  ['subscription', / (?:subscription|video streaming|music plan|cloud storage) /],
  ...SHOP_WORDS.map(([kind, words]): [Kind, RegExp] => [kind, new RegExp(` (?:${words.replaceAll(' ', '|')}) `)]),
  // In India "Hotel" on a sign is a place to eat about three times in four.
  ['travel', / hotel .*(?:inn|grand|international|regency|suites|stay) | (?:inn|stays?) /],
  ['eating_out', / hotels? /],
  ['eating_out', / (?:veg|hut) /],
  ['store', / (?:कपड़े|कापड|मोबाइल शॉप|इलेक्ट्रॉनिक्स) /],
  ['fun', / (?:सिनेमा|चित्रपटगृह) /],
  ['finance', / (?:emi|विमा|बीमा) /],
  ['local', / (?:beauty parlou?r|pvt|ltd|limited|सैलून|सलून|दुकान|स्टोअर्स|स्टोर|लॉन्ड्री) /],
];

const FIRST = /^(?:ravi|rahul|asha|ramesh|suresh|priya|sneha|anjali|amit|rohit|pooja|neha|vikas|aakash|akash|aditya|arjun|रवि|रवी|अमित|अंजली|प्रिया|राहुल)(?: [\p{L}\p{M}]+){0,2}$/u;
const PERSON = /^(?:mr|mrs|ms|smt|श्रीमती) | (?:singh|shah|patel|patil|kumar|kumari|sharma|reddy|iyer|joshi|verma|das|gupta|mehta|jain|more|khan|nair|kulkarni|deshmukh|jadhav|shinde|pawar|चौधरी|पाटील|शर्मा|सिंह|शिंदे|मोरे|जोशी|कुमार)$/;
const QR = /\b(?:paytm[-.]|paytmqr|bharatpe[.-]|gpay-|phonepeqr|q\d{4,}|bqr\d)\S*|@(?:okbizaxis|paytmmerchant|pnbmerchant)\b/i;
const GATEWAY = /^(?:(?:raz|razorpay|payu|pyu|ccavenue|paytm|cashfree)[*\/\s-]+)+/i;

const read = new Map<string, Place | undefined>();
/** What the name alone says. Remembered, because every screen asks about the same few hundred names. */
export function placeOf(merchant: string): Place | undefined {
  if (!read.has(merchant)) {
    if (read.size > 2000) read.clear();
    read.set(merchant, placeByRule(merchant));
  }
  return read.get(merchant);
}

/** Bank narrations can carry the transfer type and a reference before the payee. Neither belongs in its name. */
function placeByRule(merchant: string): Place | undefined {
  const raw = merchant.trim().replace(/^(?:vpa|upi id)[\s:]+/i, '');
  const narration = raw.match(/^(?:(?:upi|imps)[/-])?(p2pm|p2m|p2a|p2p)[/-](?:\d+[/-])?([^/]+)/i);
  const source = narration?.[2] ?? raw;
  const said = plain(source.replace(/(\S)@[\w.-]+/g, '$1'));
  if (!said) return;
  const service = serviceFor(said);
  if (service) return place(service.id === 'apple' ? 'Apple Services' : service.name, 'subscription', true);

  const qr = raw.match(QR)?.[0];
  const isShop = /^(?:p2m|p2pm)$/i.test(narration?.[1] ?? '') || !!qr;
  const label = source.replace(/\S+@\S+/g, '').trim();
  const handle = source.split('@')[0];
  const name = (label || handle.replace(/[._-]+/g, ' ').replace(/\d+(?=\s|$)/g, ''))
    .replace(GATEWAY, '').replace(/\b\S*\d{4,}\S*/g, '').trim();
  const apart = readName(name);
  const words = plain(apart.words);
  const person = apart.person || (/^[\p{L}\p{M} .'-]+$/u.test(name) && (FIRST.test(words) || PERSON.test(words)));
  const brand = brandOf(said);
  // Initials and first names can look exactly like shop names.
  const initials = brand?.name === 'H&M' && !/h\s*(?:&|and)\s*m/i.test(source) && said !== 'h m';
  const namesake = person && /^(Zara|Tanishq|Ratnadeep|Bata|Ola)$/.test(brand?.name ?? '');
  if (brand && !initials && !namesake) {
    return place(brand.name, brand.kind, true);
  }
  if (words === 'eternal') return place('Zomato', 'food_app', true);
  if (words === 'lifestyle') return place('Lifestyle Stores', 'store', true);
  if (/^(?:atm(?: cash)?$|(?:atm|nwd|cash)\b.*\b(?:wdl|withdrawal)\b)/.test(said)) return place('ATM cash', 'cash', false);
  if (said === 'cash') return place('Cash', 'cash', false);
  // Euronet processes a range of recharges and bills. It does not identify the actual biller.
  if (/^euronet(?:gpay)?\b/.test(said)) return place('Euronet', 'bills', false);
  if (!name || qr === source) return isShop || source.includes('@') ? place('Unknown payee', 'local', false) : undefined;
  if (words === 'auto') return place(name, 'cab', false);
  const shop = shops.find(([, pattern]) => pattern.test(' ' + words + ' '));
  if (shop) return place(apart.name, shop[0], false);
  if (!isShop && (narration || person)) return place(apart.name, 'person', false);
  if (isShop || source.includes('@')) return place(label ? apart.name : 'Unknown payee', 'local', false);
}

/** Where a payment went, for every screen: what the person or AI said about it first, then the rules. */
export function placeFor(s: Pick<Spend, 'merchant' | 'place'>): Place | undefined {
  return s.place ? place(s.place.name, s.place.kind, s.place.by === 'you') : placeOf(s.merchant);
}

/** Only recognised brands are evidence for automatic payment matching. */
export function knownPayee(payee: string): { name: string; categoryId: string } | undefined {
  const match = placeOf(payee);
  if (match?.sure) return { name: match.name, categoryId: match.categoryId };
}
