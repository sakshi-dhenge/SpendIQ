import { plain, serviceFor } from './subscriptions.ts';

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
  ['quick', 'Blinkit', 'grofers', 'blink commerce', 'blinkcomm', 'ब्लिंकिट'],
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
  ['fun', 'District by Zomato', 'district tickets'],
  ['food_app', 'Zomato', 'eternal limited', 'eternal ltd', 'जोमैटो', 'जोमेटो', 'झोमॅटो', 'झोमाटो'],
  ['food_app', 'EatClub'],
  ['food_app', 'magicpin'],
  ['food_app', 'EatFit'],
  ['food_app', 'BOX8'],
  ['food_app', 'Faasos'],
  ['food_app', 'Behrouz Biryani', 'behrouz'],
  ['food_app', 'EatSure', 'rebel foods'],
  ['food_app', 'FreshMenu'],
  ['eating_out', 'Domino’s', 'dominos', 'jubilant foodworks'],
  ['eating_out', 'McDonald’s', 'mcdonalds', 'hardcastle restaurants'],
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
  ['eating_out', 'Baskin Robbins'],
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
  ['store', 'Samsung Store', 'samsung smart'],

  ['travel', 'FASTag'],
  ['cab', 'Uber', 'uberrides', 'uber trip', 'उबर', 'ऊबर'],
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

function place(name: string, kind: Kind, sure: boolean): Place {
  return { name, kind, categoryId: budgets[kind] ?? NO_BUDGET, sure };
}

// Match whole words or whole runs ("D MART", "bigbasket"). Short prefixes would turn Uberoi into Uber.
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
  return payees.find((b) => b.keys.some((key) => keys.has(key)));
}

// Surround Devanagari words with spaces too. JavaScript's \b only works for ASCII here.
const shops: [Kind, RegExp][] = [
  ['health', / (?:medicals?|medical ?store|chemists?|pharmacy|pharma|hospital|clinic|dental|diagnostics?|pathology|opticals|gym|fitness|healthcare) /],
  ['health', / (?:मेडिकल्स|मेडिकल|औषधालय|दवाखाना|अस्पताल|रुग्णालय|फार्मसी|हॉस्पिटल) /],
  ['fuel', / (?:petrol|petroleum|petrolpump|diesel|fuel|cng|filling station) /],
  ['fuel', / (?:पेट्रोल|पेट्रोलपंप|डिझेल|डीजल) /],
  ['grocery', / (?:kirana|kiraana|grocery|groceries|super ?market|provisions?|general stores?|vegetables?|fruits?|dairy|milk|sabji|sabzi|bhaji) /],
  ['grocery', / (?:किराना|किराणा|जनरल स्टोअर्स|डेअरी|दूध|सब्जी|भाजीपाला|भाजी) /],
  ['food_app', / (?:(?:lunch|dinner|food|snacks) (?:delivery|order)) /],
  ['eating_out', / (?:tea|teastall|chai|chaha|coffee|cafe|café|juice|juicecorner|bakery|bakers|dhaba|dhaaba|restaurant|resto|canteen|tiffins?|mess|farsan|namkeen|sweets?|mithai|snacks?) /],
  ['eating_out', / (?:breakfast|lunch|dinner|thali|biryani|fast ?food|dosa|idli|vada pav|pizza|momos?|ice cream) /],
  ['eating_out', / (?:चाय|चहा|अमृततुल्य|ढाबा|मिठाई|स्वीट्स|खानावळ|नाश्ता|भोजनालय|बेकरी|वडापाव|उपहारगृह|हॉटेल) /],
  ['cab', / (?:cabs?|taxi|rickshaw|auto ?rickshaw|रिक्षा|रिक्शा|टॅक्सी) /],
  ['travel', / (?:metro|railways?|travels|bus ticket|parking|toll plaza|मेट्रो|रेल्वे|पार्किंग) /],
  ['store', / (?:garments|clothing|footwear|textiles|electronics|electricals|hardware|furniture|mobiles|toys|book ?store|stationery|jewellers|मोबाइल शॉप|कपड़े|कापड|इलेक्ट्रॉनिक्स) /],
  ['fun', / (?:cinema|multiplex|theatre|सिनेमा|चित्रपटगृह) /],
  ['bills', / (?:broadband|electricity|recharge|water bill|gas agency|वीज बिल|बिजली बिल|रिचार्ज) /],
  ['subscription', / (?:subscription|video streaming|music plan|cloud storage) /],
  ['finance', / (?:insurance|life assurance|finance|loans?|emi|विमा|बीमा) /],
  ['local', / (?:salon|saloon|barber|haircut|beauty parlou?r|laundry|tailors?|xerox|stores?|shops?|traders|enterprises|services|pvt|ltd|limited) /],
  ['local', / (?:सैलून|सलून|दुकान|स्टोअर्स|स्टोर|लॉन्ड्री) /],
];

const FIRST = /^(?:ravi|rahul|asha|ramesh|suresh|priya|sneha|anjali|amit|rohit|pooja|neha|vikas|aakash|akash|aditya|arjun|रवि|रवी|अमित|अंजली|प्रिया|राहुल)(?: [\p{L}\p{M}]+){0,2}$/u;
const PERSON = /^(?:mr|mrs|ms|smt|श्रीमती) | (?:singh|shah|patel|patil|kumar|kumari|sharma|reddy|iyer|joshi|verma|das|gupta|mehta|jain|more|khan|nair|kulkarni|deshmukh|jadhav|shinde|pawar|चौधरी|पाटील|शर्मा|सिंह|शिंदे|मोरे|जोशी|कुमार)$/;
const QR = /\b(?:paytm[-.]|paytmqr|bharatpe[.-]|gpay-|phonepeqr|q\d{4,}|bqr\d)\S*|@(?:okbizaxis|paytmmerchant|pnbmerchant)\b/i;
const GATEWAY = /^(?:(?:raz|razorpay|payu|pyu|ccavenue|paytm|cashfree)[*\/\s-]+)+/i;

/** Bank narrations can carry the transfer type and a reference before the payee. Neither belongs in its name. */
export function placeOf(merchant: string): Place | undefined {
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
  const words = plain(name);
  const person = /^[\p{L}\p{M} .'-]+$/u.test(name) && (FIRST.test(words) || PERSON.test(words));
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
  if (shop) return place(name, shop[0], false);
  if (!isShop && (narration || person)) return place(name, 'person', false);
  if (isShop || source.includes('@')) return place(label ? name : 'Unknown payee', 'local', false);
}

/** Only recognised brands are evidence for automatic payment matching. */
export function knownPayee(payee: string): { name: string; categoryId: string } | undefined {
  const match = placeOf(payee);
  if (match?.sure) return { name: match.name, categoryId: match.categoryId };
}
