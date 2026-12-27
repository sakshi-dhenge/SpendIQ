import { readName, SHOP_WORDS, withoutEndings } from './payeeName.ts';
import { plain, serviceFor } from './subscriptions.ts';
import type { Spend } from './types.ts';

/** Money that left but fits none of the starting budgets: bills, cash, people. It never counts against one. */
export const NO_BUDGET = 'other';

export type Finance = 'invest' | 'loan' | 'insurance';
export type Purpose = Finance | 'bills';
export type Apart = Finance | 'subscription';
export const isFinance = (kind?: Kind): kind is Finance => kind === 'invest' || kind === 'loan' || kind === 'insurance';

export type Kind = 'food_app' | 'eating_out' | 'quick' | 'grocery' | 'online' | 'store' | 'cab' | 'travel' | 'fuel' | 'health'
  | 'fun' | 'subscription' | Purpose | 'person' | 'cash' | 'local';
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
  ['bills', 'Vodafone Idea', 'vodafone', 'vi prepaid', 'vi postpaid', 'vil prepaid', 'vil postpaid'],
  ['bills', 'BSNL'],
  ['bills', 'ACT Fibernet'],
  ['bills', 'Tata Play', 'tata sky'],
  ['bills', 'Dish TV'],
  ['bills', 'BESCOM'],
  ['bills', 'Mahavitaran', 'msedcl', 'mahadiscom'],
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
  ['bills', 'Indraprastha Gas', 'igl online'],
  ['bills', 'BWSSB'],
  ['bills', 'Delhi Jal Board', 'djb bill'],
  ['bills', 'KSEB'],
  ['bills', 'TANGEDCO', 'tneb'],
  ['bills', 'UPPCL'],
  ['bills', 'NoBroker', 'nobrokerhood'],
  ['bills', 'MyGate'],
  ['bills', 'MSEB'],
  ['bills', 'BSES Rajdhani', 'brpl'],
  ['bills', 'BSES Yamuna', 'bypl'],
  ['bills', 'Madhya Kshetra Vidyut Vitaran', 'mpmkvvcl'],
  ['bills', 'CESC'],
  ['bills', 'WBSEDCL'],
  ['bills', 'DGVCL'],
  ['bills', 'PGVCL'],
  ['bills', 'UGVCL'],
  ['bills', 'DHBVN'],
  ['bills', 'UHBVN'],
  ['bills', 'PSPCL'],
  ['bills', 'JVVNL'],
  ['bills', 'TSSPDCL', 'tgspdcl'],
  ['bills', 'APSPDCL'],
  ['bills', 'MESCOM'],
  ['bills', 'HESCOM'],
  ['bills', 'Hyderabad Water Board', 'hmwssb'],
  ['bills', 'Gujarat Gas'],
  ['bills', 'Airtel Digital TV'],
  ['bills', 'ACT Broadband', 'atria convergence'],
  ['bills', 'JioFiber', 'jio airfiber'],
  ['bills', 'D2H', 'videocon d2h'],
  ['bills', 'Asianet Broadband'],
  ['bills', 'Mahanagar Telephone Nigam', 'mtnl'],
  ['bills', 'ApartmentADDA'],
  ['bills', 'MGL Gas'],
  ['bills', 'IGL Gas'],
  ['bills', 'Airtel Xstream'],
  ['bills', 'Sun Direct'],
  ['bills', 'Tata Power Delhi Distribution', 'tpddl'],
  ['bills', 'Bangalore Water Supply'],
  ['bills', 'Bangalore Electricity Supply'],
];

// Statement names, including the companies that collect on behalf of funds and brokers.
// Short names need whole words. A bank's name alone never identifies the product.
const institutions: [kind: Finance, name: string, ...aliases: string[]][] = [
  ['invest', 'BSE StAR MF', 'bse star mutual fund', 'bse mf', 'bse limited star', 'bse star'],
  ['invest', 'NSE Clearing', 'national securities clearing corporation', 'nse mutual funds', 'nse mf', 'nsemf invest', 'nse mf invest', 'nse mfss', 'nse nmf', 'nsccl'],
  ['invest', 'Indian Clearing Corporation', 'indian clearing', 'iccl mf', 'iccl mutual funds', 'ind clearing corp', 'indian clearing corp', 'indian clearing cor', 'iccl', 'bse clearing'],
  ['invest', 'KFintech', 'kfin', 'kfintech mf', 'kfin tech pvt', 'karvy mf', 'kfin technologies', 'kfin tech', 'karvy fintech', 'karvy computershare'],
  ['invest', 'CAMS', 'cams services', 'cams mf services', 'camspay mf', 'computer age management services', 'cams online', 'cams mf', 'camsfinserv mf', 'mycams'],
  ['invest', 'Franklin Templeton', 'franklin templeton mf'],
  ['invest', 'Bandhan Mutual Fund', 'bandhan amc', 'bandhan mf', 'idfc mf'],
  ['invest', 'Canara Robeco Mutual Fund', 'canara robeco', 'canara robeco mf'],
  ['invest', 'Edelweiss Mutual Fund', 'edelweiss mf', 'edelweiss amc'],
  ['invest', 'Motilal Oswal Mutual Fund', 'motilal oswal mf', 'motilal oswal amc', 'moamc'],
  ['invest', 'Invesco Mutual Fund', 'invesco mf'],
  ['invest', 'HSBC Mutual Fund', 'hsbc mf', 'hsbc amc'],
  ['invest', 'Navi Mutual Fund', 'navi mf', 'navi amc'],
  ['invest', 'Scripbox'],
  ['invest', 'Fyers', 'fyers securities'],
  ['invest', 'Choice Equity Broking'],
  ['invest', 'Geojit Financial Services'],
  ['invest', 'IIFL Securities'],
  ['invest', 'Axis Securities', 'axis direct'],
  ['invest', 'SBI Securities', 'sbicap securities'],
  ['invest', 'Angel One', 'angelone broking', 'angel one client', 'angel broking'],
  ['invest', 'NPS Trust', 'nps contribution', 'nps tier', 'nps cra', 'protean cra', 'nsdl cra', 'nps lite', 'national pension system', 'national pension scheme', 'enps'],
  ['invest', 'Digital gold', 'phonepe gold', 'paytm gold', 'google pay gold', 'jar gold'],
  ['invest', 'MF Central'],
  ['invest', 'MF Utilities', 'mfu india'],
  ['invest', 'HDFC Mutual Fund', 'hdfc mf', 'hdfc amc', 'hdfc asset management'],
  ['invest', 'SBI Mutual Fund', 'sbi mf', 'sbi funds management'],
  ['invest', 'ICICI Prudential Mutual Fund', 'icici prudential mf', 'icici pru mf', 'ipru mf', 'icici prudential asset management'],
  ['invest', 'Axis Mutual Fund', 'axis mf', 'axis amc', 'axis asset management'],
  ['invest', 'Kotak Mutual Fund', 'kotak mf', 'kotak mahindra mf', 'kotak mahindra mutual fund'],
  ['invest', 'Nippon India Mutual Fund', 'nippon india mf', 'nippon mf', 'nippon life india asset management'],
  ['invest', 'Aditya Birla Sun Life Mutual Fund', 'absl mf', 'birla sun life mf', 'aditya birla sun life amc'],
  ['invest', 'Parag Parikh Mutual Fund', 'ppfas', 'ppfas mf', 'parag parikh flexi cap'],
  ['invest', 'Mirae Asset Mutual Fund', 'mirae asset mf', 'mirae asset investment managers'],
  ['invest', 'UTI Mutual Fund', 'uti mf', 'uti amc', 'uti asset management'],
  ['invest', 'DSP Mutual Fund', 'dsp mf', 'dsp amc'],
  ['invest', 'Quant Mutual Fund', 'quant mf', 'quant money managers'],
  ['invest', 'Tata Mutual Fund', 'tata mf', 'tata amc'],
  ['invest', 'Sundaram Mutual Fund', 'sundaram mf'],
  ['invest', 'Zerodha', 'zerodha broking', 'zerodha coin'],
  ['invest', 'Groww', 'groww invest tech', 'nextbillion technology'],
  ['invest', 'Upstox', 'rksv securities', 'upstox securities'],
  ['invest', 'Kotak Securities'],
  ['invest', 'HDFC Securities'],
  ['invest', 'ICICI Securities', 'icici direct'],
  ['invest', 'Motilal Oswal', 'motilal oswal financial services'],
  ['invest', 'Sharekhan'],
  ['invest', '5paisa', '5paisa capital'],
  ['invest', 'Dhan', 'raise securities', 'moneylicious securities'],
  ['invest', 'INDmoney', 'finzoom investment advisors'],
  ['invest', 'Kuvera', 'arevuk advisory services'],
  ['invest', 'ET Money'],
  ['invest', 'SafeGold', 'digital gold india'],
  ['invest', 'MMTC-PAMP'],
  ['invest', 'Augmont Gold', 'augmont'],
  ['insurance', 'LIC', 'lic premium', 'lic india premium', 'lic of india premium', 'lic online', 'lic prem', 'lic payment', 'lic of india', 'life insurance corporation', 'licindia'],
  ['insurance', 'PMJJBY', 'pm jjby', 'pm jeevan jyoti bima yojana', 'pradhan mantri jeevan jyoti bima yojana'],
  ['insurance', 'PMSBY', 'pm sby', 'pm suraksha bima yojana', 'pradhan mantri suraksha bima yojana'],
  ['insurance', 'IndiaFirst Life'],
  ['insurance', 'Canara HSBC Life'],
  ['insurance', 'PNB MetLife', 'metlife india'],
  ['insurance', 'Aditya Birla Health Insurance', 'aditya birla health', 'abhi insurance'],
  ['insurance', 'Reliance Nippon Life'],
  ['insurance', 'Bajaj Allianz', 'bajaj allianz life', 'bajaj allianz general', 'bajaj alliance', 'bajaj life insurance', 'bajaj general insurance'],
  ['insurance', 'Royal Sundaram'],
  ['insurance', 'IFFCO Tokio'],
  ['insurance', 'Future Generali'],
  ['insurance', 'Generali Central'],
  ['insurance', 'Go Digit', 'go digit general', 'digit general'],
  ['insurance', 'Oriental Insurance', 'oriental ins'],
  ['insurance', 'United India Insurance', 'uiic', 'united india ins'],
  ['insurance', 'National Insurance', 'national ins co'],
  ['insurance', 'New India Assurance', 'new india assur', 'new india assu', 'newindiaassurance'],
  ['insurance', 'SBI General', 'sbi general ins'],
  ['insurance', 'ManipalCigna', 'cigna ttk'],
  ['insurance', 'Star Union Dai-ichi Life', 'sud life'],
  ['insurance', 'Aditya Birla Sun Life Insurance', 'absli', 'birla sun life insurance'],
  ['insurance', 'HDFC Life', 'hdfc standard life'],
  ['insurance', 'HDFC ERGO'],
  ['insurance', 'SBI Life'],
  ['insurance', 'SBI General Insurance'],
  ['insurance', 'ICICI Prudential Life', 'icici pru life', 'ipru life'],
  ['insurance', 'ICICI Lombard'],
  ['insurance', 'Star Health', 'star health and allied'],
  ['insurance', 'Care Health Insurance', 'religare health insurance'],
  ['insurance', 'Niva Bupa', 'max bupa'],
  ['insurance', 'Tata AIA'],
  ['insurance', 'Tata AIG'],
  ['insurance', 'Axis Max Life', 'max life'],
  ['insurance', 'Kotak Life'],
  ['insurance', 'Go Digit General Insurance', 'digit insurance'],
  ['insurance', 'ACKO', 'acko general'],
  ['insurance', 'Policybazaar', 'policybazaar insurance brokers'],
  ['loan', 'Bajaj Finance', 'bajaj finserv', 'bajajfin', 'bajaj housing finance', 'bajfinance', 'bajfinserv', 'bajaj finsv', 'bajaj fin', 'bfl emi'],
  ['loan', 'Tata Capital', 'tata capital financial services', 'tata capital housing finance'],
  ['loan', 'LIC Housing Finance', 'lichfl'],
  ['loan', 'L&T Finance', 'l and t finance', 'lt finance', 'ltfs', 'l t financial services'],
  ['loan', 'Mahindra Finance', 'mahindra mahindra financial services'],
  ['loan', 'Shriram Finance', 'shriram transport finance'],
  ['loan', 'Muthoot Finance'],
  ['loan', 'Manappuram Finance'],
  ['loan', 'Cholamandalam Finance', 'chola finance', 'cholamandalam investment and finance'],
  ['loan', 'Aditya Birla Finance'],
  ['loan', 'Piramal Finance', 'piramal capital housing finance'],
  ['loan', 'HDB Financial Services', 'hdbfs'],
  ['loan', 'Axis Finance'],
  ['loan', 'ICICI Home Finance', 'icici hfc'],
  ['loan', 'Kotak Mahindra Prime', 'kotak prime'],
  ['loan', 'Kotak Mahindra Investments'],
  ['loan', 'SBI Global Factors'],
  ['loan', 'Hero FinCorp'],
  ['loan', 'TVS Credit', 'tvs credit services'],
  ['loan', 'Home Credit'],
  ['loan', 'Lendingkart'],
  ['loan', 'KreditBee', 'krazybee services'],
  ['loan', 'Moneyview', 'whizdm finance'],
  ['loan', 'Fibe', 'earlysalary'],
  ['loan', 'Axio', 'capfloat', 'capfloat financial services'],
  ['loan', 'Amazon Pay Later'],
  ['loan', 'Flipkart Pay Later'],
  ['loan', 'LazyPay'],
  ['loan', 'Simpl Pay Later', 'get simpl'],
  ['loan', 'Paytm Postpaid'],
  ['loan', 'HDFC Credila', 'credila financial services'],
  ['loan', 'IDFC First Loans', 'idfc loan', 'capital first'],
  ['loan', 'Sundaram Finance'],
  ['loan', 'PNB Housing Finance', 'pnb hfl'],
  ['loan', 'Can Fin Homes'],
  ['loan', 'Indiabulls Housing Finance', 'sammaan capital'],
  ['loan', 'Tata Motors Finance'],
  ['loan', 'Aditya Birla Capital'],
  ['loan', 'SMFG India Credit', 'fullerton india credit'],
  ['loan', 'Muthoot FinCorp'],
  ['loan', 'Navi Finserv', 'navi loans'],
  ['loan', 'IIFL Finance'],
  ['loan', 'Clix Capital'],
  ['loan', 'DMI Finance'],
  ['loan', 'IDFC First Pay Later'],
  ['loan', 'ZestMoney'],
  ['loan', 'Simpl', 'one sigma technologies'],
  ['loan', 'CASHe', 'bhanix finance'],
  ['loan', 'Kissht', 'onemi technology solutions'],
  ['loan', 'SmartCoin'],
  ['loan', 'FlexiLoans'],
  ['loan', 'Faircent'],
];

const institutionNames = new Map(institutions.flatMap(([kind, name, ...aliases]) =>
  [name, ...aliases].map((alias) => [plain(alias).replaceAll(' ', ''), { kind, name }] as const)));

// Card terminals join words and clip names. A distinctive prefix plus a legal or product suffix is
// useful, but a partial match on “Angel”, “Max”, “Capital” or a bank's name is not.
const STATEMENT_END = /(?:clients?(?:bank)?(?:account|ac)?|collections?|sip|mandate|pay(?:ments?)?|prem(?:ium)?|emi|upi|autopay|india|online|funds|rzp|cybs|\d+|(?:life|general|gen|health)?ins(?:u(?:r(?:a(?:n(?:ce?)?)?)?)?)?(?:co)?|broking|securities|mutualfund|amc|ltd|limited)$/;
const SHOP = /\b(?:clinic|hospital|pharmacy|medicals?|camera|cafe|bakery|restaurant|dine|dining|foods?|fashion|electronics|school|stationery|jewellers?|colony|road|store|shop|supermarket|general stores?|motors garage|hardware|furniture|traders|books?|appliances|mart|garments|textiles|departmental|kitchen|garages?|sports|tailors?|salon|repair|tea|shoes|grocery|mobile shop|mobiles|studio|gym|fitness|hotel|lodge|sweets?|snacks|juice|bakers|caterers|dhaba|bar|lounge|spa|boutique|sarees?|laundry|opticals?|petrol|motors)\b/;
const clipped = new Map<string, { name: string; kind: Finance } | null>();
for (const [key, firm] of institutionNames) {
  for (let i = 10; i < key.length; i++) {
    if (key.slice(0, i).endsWith('bank') || key.slice(0, i).endsWith('bankl')) continue;
    const prefix = key.slice(0, i);
    const previous = clipped.get(prefix);
    clipped.set(prefix, previous === null || previous && previous.name !== firm.name ? null : firm);
  }
}

function institution(said: string, masked = false) {
  if (SHOP.test(said)) return;
  const words = said.split(' ');
  const descriptor = words.join('');
  let best: { kind: Finance; name: string } | undefined;
  let length = 0;
  for (let i = 0; i < words.length; i++) {
    let joined = '';
    for (const word of words.slice(i, i + 7)) {
      joined += word;
      if (joined.length <= length) continue;
      const bare = withoutEndings(joined);
      const key = bare.replace(STATEMENT_END, '');
      const found = institutionNames.get(joined) ?? institutionNames.get(bare) ?? institutionNames.get(key) ??
        (masked || (i === 0 && joined === descriptor || word.length >= 12) && bare.length >= 12 ? clipped.get(bare) : undefined);
      if (!found) continue;
      if (found.name === 'Dhan' && !/\b(?:client|broker|trading|securities|demat)\b/.test(said)) continue;
      if (found.name === 'Simpl' && !/\b(?:simpl|getsimpl)(?:pay|credit|bill|repay|$)|\b(?:repayment|bill|dues|autopay|mandate|nach)\b/.test(said)) continue;
      best = found;
      length = joined.length;
    }
  }
  return best;
}

/** A collection rail alone says nothing about what was paid. */
export const mandate = /\b(?:auto[- ]?pay|auto[- ]?debit|(?:e[- ]?)?mandate|umrn|standing instructions?|recurring payment|si[- /](?:dr|debit|payment|transfer)|(?:e[- ]?)?nach|ach|ecs|ech)\b/i;
const LENDER = /\b(?:finance|finserv|fincorp|nbfc|financial services)\b/;
export const possibleLender = (name: string) => LENDER.test(plain(name)) && !/\b(?:bank|small finance|capital market|securities|broking|insurance)\b/.test(plain(name));

// Product words must refer to this payment. “Premium” can be a subscription and “SIP” a café.
const OFFER = /\b(?:no cost emi|emi (?:available|option|facility|offers?|eligible|conversion|music|records)|convert (?:to|into) emi|(?:bounce|return|brokerage) charges?|processing fee)\b/;
const PURPOSES: [Purpose, RegExp][] = [
  ['loan', /\b(?:equated monthly instal+ment|(?:home|housing|vehicle|auto|car|personal|education|student|gold|consumer|business|two wheeler|mobile|phone) loans?|(?:housing|home) finance)\b/],
  ['loan', /\b(?:loans? (?:a c|ac|account|no|number|id|emi|repay\w*|instal+ment|payment|recovery|closure|prepayment)|(?:repayment|instal+ment|payment) (?:of |for )?(?:your )?loan|(?:bnpl|pay ?later) (?:dues?|repay\w*|payment|bill)|(?:repayment|payment) (?:for |to )?(?:bnpl|pay ?later))\b/],
  ['loan', /\b(?:emi(?:s|\d+)?|loanemi|loanrepayment|loanac|loanaccount|paylater|bnpl)\b|कर्जाचा हप्ता|ईएमआई|ईएमआय|किस्त/],
  ['insurance', /\b(?:insurance|(?:life|general|gen|health|motor|car|term|medical) (?:ins(?:u?r(?:ance)?)?|assurance)|policy (?:no|number|premium|renewal|id)|(?:term|mediclaim|policy|life|health|motor) premium|premium (?:for|against|of) (?:your )?policy|mediclaim)\b/],
  ['insurance', /(?:life|general|gen|health|motor)ins(?:ur\w*|co\w*)?\b|insurance(?:brok\w*|co\w*|premium|renewal|ltd|limited)\b|(?:^| )(?:बीमा|विमा)(?: |$)/],
  ['invest', /\b(?:mutual ?funds?|asset management (?:co|company|ltd|limited)|systematic investment plan|(?:sip|folio) (?:of|no|number|instal+ment|debit|payment|purchase|amount|id|units?|investment)|folio [a-z]*\d+)\b/],
  ['invest', /\b(?:(?:monthly|mf|fund|towards|for|to) sip(?:$| (?=of|in |on |for |to |via |from |umrn|ref|rs|inr|\d))|(?:flexi|multi|large|small|mid) cap fund|(?:index|equity|elss|liquid|debt|hybrid|arbitrage) fund)\b/],
  ['invest', /\b(?:(?:stock|share) ?brok(?:ing|ers?)|(?:trading|demat) (?:account|a c|ac)|(?:shares?|stocks?|units?) purchase|purchase of (?:shares?|stocks?|units?)|securities (?:ltd|limited|client)|(?:broker|broking) client)\b/],
  ['invest', /(?:securities|stockbroking|mutualfund|assetmanagement|clearingcorp(?:oration)?)(?:ltd|limited|pvt|priv\w*|sip|clients?\w*|upi|india|payments?)?\b/],
  ['invest', /\b(?:(?:fixed|recurring|term) deposits?|(?:e ?fd|fd|rd|ppf|ssy|nps) (?:trust|a c|account|ac|instal+ment|opening|booking|payment|contribution|deposit|investment|scheme|tier)|(?:to|towards|for|opening|open|your) (?:e ?fd|fd|rd|ppf|ssy|nps)(?:$| (?=on|ref|via|from|umrn|rs|inr|\d)))\b/],
  ['invest', /\b(?:public provident fund|sukanya samriddhi|digital gold|sovereign gold bonds?|gold (?:etf|savings? scheme|investment)|national pension (?:system|scheme)|nps ?trust|nps ?contribution)\b|^(?:sip|ppf|nps|fd|rd|ssy)$|म्यूचुअल फंड|म्युच्युअल फंड|एसआयपी|एसआईपी/],
  ['bills', /\b(?:(?:electricity|water|gas|phone|mobile|internet|wifi|broadband|dth|postpaid|utility|landline|telecom) bills?|electricity|power distribution|water supply|jal board|gas distribution|piped gas|lpg (?:refill|cylinder)|broadband|recharge|dth|postpaid|prepaid mobile|vidyut (?:vitran|vitaran)|discom)\b/],
  ['bills', /\b(?:(?:income|property|municipal|professional|advance|road|house|water) tax|gst payment|tax payment|municipal corporation|(?:school|college|tuition|university|education|exam|admission|semester|institution|academic|course) fees?|(?:tuition|fees?) (?:payment|for (?:school|college|university))|(?:school|college|university) (?:of|fee collection)|(?:society|apartment|housing|monthly) maintenance|(?:housing|residents? welfare) (?:society|association)|(?:co op|co operative) hsg soc|hsg (?:soc|society)|chs(?:l| ltd| limited)|rwa (?:dues|fees?)|society dues|maintenance charges?)\b/],
  ['bills', /\b(?:(?:public|high|international|primary|secondary|senior|central|english|grammar|convent) school|(?:engineering|degree|medical|junior) college|(?:school|college) (?:tuition|admission)|(?:school|college|society) (?:payment|dues))\b(?! (?:road|rd|canteen|uniforms?|books?|stores?|stationery|supplies|shop)\b)/],
  ['bills', /(?:schoolfees?|collegefees?|electricitybill|broadband|propertytax|societymaintenance|gasbill|waterbill|mobilerecharge)\b/],
];

function purposeIn(s: string): Purpose | undefined {
  // A toll tag is travel, though it is paid like a phone recharge.
  if (OFFER.test(s) || /\bfastag\b/.test(s)) return;
  if (/\b(?:school|college|university|housing society|chs|hsg soc)(?:$| (?=ref|on \d|via|upi|bill|nach|ltd|school fees|fees?|tuition))/.test(s) && !/\b(?:shop|canteen|stores?|road|uniforms?|books?|stationery)\b/.test(s)) return 'bills';
  if (/\b(?:emi|bnpl|home finance|paylater)\b/.test(s) && (SHOP.test(s) || /\bemi (?:enterprises|motors)\b/.test(s)) && !/\b(?:emi (?:paid|instal+ment|billed|payment)|loan (?:repayment|a c|account))\b/.test(s)) return;
  return PURPOSES.find(([, pattern]) => pattern.test(s))?.[0];
}

/** Payee descriptors in both statements and bank messages. */
export function paymentPlace(text: string): Place | undefined {
  const said = plain(text);
  // Narrations such as NEFT/<ref>/<name>/PPF can name the account holder before the scheme.
  const product = /\/\s*(?:ppf|ssy|nps|rd|fd|sip|mf|mutual funds?|elss|pension fund|nps tier [12])\s*(?:\/|$|[;.]|\b(?:ref|on|ac|a\/c)\b)/i.test(text);
  const purpose = product ? 'invest' : purposeIn(said);
  const firm = institution(said, /\*[x*\d]{3,}/i.test(text));
  if (purpose && purpose !== firm?.kind) return place(text, purpose, false);
  if (firm) return place(firm.name, firm.kind, true);
  if (mandate.test(text) && possibleLender(text) && !SHOP.test(said)) return place(text, 'loan', false);
}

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

/** A biller may follow several slash-separated references. Keep full bank messages out of the payee cache. */
export function billerIn(text: string) {
  const brand = brandOf(plain(text));
  return brand?.kind === 'bills' && !/\bpayments? bank\b/i.test(text) ? brand.name : undefined;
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
  ['bills', / (?:gas agency|वीज बिल|बिजली बिल|रिचार्ज) /],
  ['subscription', / (?:subscription|video streaming|music plan|cloud storage) /],
  ...SHOP_WORDS.map(([kind, words]): [Kind, RegExp] => [kind, new RegExp(` (?:${words.replaceAll(' ', '|')}) `)]),
  // In India "Hotel" on a sign is a place to eat about three times in four.
  ['travel', / hotel .*(?:inn|grand|international|regency|suites|stay) | (?:inn|stays?) /],
  ['eating_out', / hotels? /],
  ['eating_out', / (?:veg|hut) /],
  ['store', / (?:कपड़े|कापड|मोबाइल शॉप|इलेक्ट्रॉनिक्स) /],
  ['fun', / (?:सिनेमा|चित्रपटगृह) /],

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
  const payment = paymentPlace(said);
  if (payment) return payment.sure ? payment : place(source, payment.kind, false);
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

type Described = Pick<Spend, 'merchant' | 'place' | 'purpose'>;

/** A correction wins over the bank. AI only fills in places the rules could not identify. */
export function placeFor(s: Described): Place | undefined {
  const told = s.place;
  const known = placeOf(s.merchant);
  // Earlier versions stored a single “finance” label. Re-read the name without guessing a product.
  if (told?.by === 'you') return place(told.name, String(told.kind) === 'finance' ? known?.kind ?? 'local' : told.kind, true);
  if (s.purpose) return place(known?.kind === s.purpose ? known.name : s.merchant, s.purpose, true);
  if (!told || known?.sure || isFinance(known?.kind) || known?.kind === 'bills' || String(told.kind) === 'finance') return known;
  return place(told.name, told.kind, false);
}

/** A single premium belongs here too. A monthly electricity bill still belongs under Bills. */
export function keptApart(s: Spend): Apart | undefined {
  const kind = placeFor(s)?.kind;
  if (s.needsReview === false && s.categoryId !== NO_BUDGET) return;
  if (isFinance(kind)) return kind;
  if (s.repeats && kind !== 'bills') return 'subscription';
}

/** The month's actual outgoings, including uncategorised payments. */
export const countsAsSpent = (s: Spend) => s.source !== 'plan' && s.amount > 0 && !keptApart(s);

/** Only recognised brands are evidence for automatic payment matching. */
export function knownPayee(payee: string): { name: string; categoryId: string } | undefined {
  const match = placeOf(payee);
  if (match?.sure) return { name: match.name, categoryId: match.categoryId };
}
