/** What a payment really was, by the words the app itself uses for a part of the month. */
export type Part = 'food' | 'groceries' | 'shopping' | 'travel' | 'health' | 'fun' | 'bills' | 'people' | 'cash' | 'local' | 'fees';
export type Shop = {
  name: string;
  part: Part;
  /** As a card message spells it: the legal name, joined, and cut at about 22 letters. */
  card: string[];
  /** As a UPI message spells it. */
  upi: string[];
  vpa: string;
};

const shop = (part: Part, name: string, card: string, upi: string, vpa: string): Shop => ({ part, name, card: card.split('|'), upi: upi.split('|'), vpa });

/** Large brands under the names banks use, and small shops that are all invented. */
const ALL: Shop[] = [
  shop('food', 'Swiggy', 'RAZ*Swiggy|SWIGGY|Swiggy Limited Bangalore', 'SWIGGY|Swiggy Limited', 'swiggyupi@axisbank'),
  shop('food', 'Zomato', 'ZOMATO LIMITED GURGAON|PAYU*ZOMATO|ZOMATO', 'ZOMATO|Zomato Limited', 'zomato-order@ptybl'),
  shop('food', 'Domino’s', 'JUBILANT FOODWORKS LTD|DOMINOS PIZZA', 'JUBILANT FOODWORKS LIMITED|Dominos Pizza', 'dominos.pay@hdfcbank'),
  shop('food', 'Third Wave Coffee', 'THIRDWAVECOFFEEROASTER|THIRD WAVE COFFEE HSR', 'THIRD WAVE COFFEE', 'thirdwavecoffee@ybl'),
  shop('food', 'McDonald’s', 'HARDCASTLE RESTAURANTS|MCDONALDS', 'McDonalds', 'mcdonalds.42@paytm'),
  shop('food', 'Malnad Meals', 'MALNADMEALSBANGALORE', 'MALNAD MEALS', 'malnadmeals@okaxis'),
  shop('food', 'Sri Krishna Bhavan', 'SRIKRISHNABHAVANBENGAL', 'SRI KRISHNA BHAVAN', 'q48120331@ybl'),
  shop('food', 'Anna Tiffin Centre', 'ANNATIFFINCENTRE', 'ANNA TIFFIN CENTRE', 'annatiffin@okhdfcbank'),
  shop('food', 'Sai Juice Corner', 'SAIJUICECORNER', 'SAI JUICE CORNER', 'paytmqr28100505@paytm'),
  shop('food', 'Kolhapuri Katta', 'KOLHAPURIKATTAPUNE', 'KOLHAPURI KATTA', 'kolhapurikatta@okicici'),
  shop('food', 'Ganesh Amruttulya', 'GANESHAMRUTTULYA', 'GANESH AMRUTTULYA', 'ganeshamruttulya@ybl'),
  shop('food', 'Baker Lane', 'BAKERLANEINDIRANAGAR', 'BAKER LANE', 'bakerlane.67@okaxis'),
  shop('groceries', 'Blinkit', 'BLINKIT|GROFERS INDIA PVT LTD|PAYU*BLINKIT', 'BLINKIT|Grofers India Private Limited', 'blinkit.rzp@hdfcbank'),
  shop('groceries', 'Zepto', 'ZEPTO MARKETPLACE PRIV|ZEPTONOW', 'ZEPTO|Zepto Marketplace Private Limited', 'zeptonow@axl'),
  shop('groceries', 'Swiggy Instamart', 'SWIGGY INSTAMART|INSTAMART', 'Swiggy Instamart', 'swiggyinstamart@icici'),
  shop('groceries', 'BigBasket', 'INNOVATIVE RETAIL CONC|BIGBASKET.COM', 'BIGBASKET', 'bigbasket@ybl'),
  shop('groceries', 'DMart', 'AVENUE SUPERMARTS LTD|DMART HSR LAYOUT', 'AVENUE SUPERMARTS LIMITED', 'dmart.pos@icici'),
  shop('groceries', 'Sri Lakshmi Provision Stores', 'SRILAKSHMIPROVISIONSTO', 'SRI LAKSHMI PROVISION STORES', 'q71920044@ybl'),
  shop('groceries', 'Om Sai Kirana', 'OMSAIKIRANASTORES', 'OM SAI KIRANA', 'omsaikirana@okaxis'),
  shop('groceries', 'Green Basket Vegetables', 'GREENBASKETVEGETABLES', 'GREEN BASKET VEGETABLES', 'greenbasketveg@ybl'),
  shop('groceries', 'Gokul Dairy', 'GOKULDAIRYKOTHRUD', 'GOKUL DAIRY', 'gokuldairy@oksbi'),
  shop('shopping', 'Amazon', 'AMAZON PAY INDIA PRIVA|AMAZON SELLER SERVICES|AMAZON PAY IN E COMMERC', 'Amazon India|AMAZON PAY INDIA PRIVATE LIMITED', 'amazon@apl'),
  shop('shopping', 'Flipkart', 'FLIPKART INTERNET PVT|FLIPKART PAYMENTS', 'FLIPKART|Flipkart Internet Private Limited', 'flipkart.payu@axisbank'),
  shop('shopping', 'Myntra', 'MYNTRA DESIGNS PVT LTD|RAZ*MYNTRA', 'MYNTRA|Myntra Designs Private Limited', 'myntra@axisbank'),
  shop('shopping', 'Decathlon', 'DECATHLON SPORTS INDIA', 'DECATHLON SPORTS INDIA PVT LTD', 'decathlon@icici'),
  shop('shopping', 'Croma', 'INFINITI RETAIL LTD|CROMA', 'CROMA', 'croma.pos@hdfcbank'),
  shop('shopping', 'Nykaa', 'FSN ECOMMERCE VENTURES|NYKAA', 'NYKAA', 'nykaa.rzp@icici'),
  shop('shopping', 'Lakshmi Silks', 'LAKSHMISILKSJAYANAGAR', 'LAKSHMI SILKS', 'lakshmisilks@okhdfcbank'),
  shop('shopping', 'Vidya Book Depot', 'VIDYABOOKDEPOT', 'VIDYA BOOK DEPOT', 'vidyabooks@okaxis'),
  shop('shopping', 'Quillory', 'QUILLORYBENGALURU', 'QUILLORY', 'quillory@okicici'),
  shop('travel', 'Uber', 'UBER INDIA SYSTEMS PVT|UBER *TRIP|UBERINDIA', 'UBER INDIA SYSTEMS PRIVATE LIMITED|Uber', 'uberrides@hdfcbank'),
  shop('travel', 'Ola', 'ANI TECHNOLOGIES PVT L|OLACABS', 'ANI TECHNOLOGIES PRIVATE LIMITED|OLA', 'olamoney@axisbank'),
  shop('travel', 'Rapido', 'ROPPEN TRANSPORTATION|RAPIDO', 'RAPIDO|ROPPEN TRANSPORTATION SERVICES', 'rapido.payu@hdfcbank'),
  shop('travel', 'Namma Metro', 'BMRCL|BANGALORE METRO RAIL C', 'BMRCL|BANGALORE METRO RAIL CORPORATION', 'bmrcl.pay@sbi'),
  shop('travel', 'IRCTC', 'IRCTC E TICKETING|IRCTC', 'IRCTC|IRCTC UTS', 'irctc@sbi'),
  shop('travel', 'IndianOil', 'INDIAN OIL CORPORATION', 'INDIAN OIL CORPORATION LTD', 'iocl.pump@sbi'),
  shop('travel', 'Balaji Fuels', 'SHREEBALAJIFUELS', 'SHREE BALAJI FUELS', 'balajifuels@ybl'),
  shop('health', 'Apollo Pharmacy', 'APOLLO PHARMACIES LTD|APOLLO PHARMACY', 'APOLLO PHARMACY', 'apollopharmacy@ybl'),
  shop('health', 'Sri Sai Medicals', 'SRISAIMEDICALS', 'SRI SAI MEDICALS', 'srisaimedicals@okaxis'),
  shop('health', 'Dentique', 'DENTIQUEINDIRANAGAR', 'DENTIQUE', 'dentique@okhdfcbank'),
  shop('fun', 'BookMyShow', 'BIGTREE ENTERTAINMENT|BOOKMYSHOW', 'BOOKMYSHOW|Bigtree Entertainment Pvt Ltd', 'bookmyshow@icici'),
  shop('fun', 'PVR INOX', 'PVR INOX LIMITED', 'PVR INOX LIMITED', 'pvrinox@hdfcbank'),
  shop('bills', 'Airtel', 'BHARTI AIRTEL LTD|AIRTEL PAYMENTS', 'Airtel Prepaid|BHARTI AIRTEL LIMITED', 'airtelprepaid@icici'),
  shop('bills', 'Jio', 'RELIANCE JIO INFOCOMM', 'Jio Prepaid|RELIANCE JIO INFOCOMM LIMITED', 'jio@citibank'),
  shop('bills', 'BESCOM', 'BESCOM', 'BESCOM|Bangalore Electricity Supply', 'bescom@billdesk'),
  shop('bills', 'Mahavitaran', 'MSEDCL', 'MAHAVITARAN|MSEDCL', 'msedcl@billdesk'),
  shop('bills', 'ACT Fibernet', 'ATRIA CONVERGENCE TECH', 'ACT FIBERNET', 'actfibernet@ybl'),
  shop('bills', 'Netflix', 'NETFLIX.COM|NETFLIX', 'NETFLIX ENTERTAINMENT SERVICES INDIA LLP|Netflix', 'netflixupi.payu@hdfcbank'),
  shop('bills', 'Spotify', 'SPOTIFY SI', 'Spotify India', 'spotify.bdsi@icici'),
  shop('bills', 'YouTube', 'GOOGLE YOUTUBE|GOOGLE*YOUTUBE', 'YouTube|Google India Digital', 'googleyoutube@axisbank'),
  shop('bills', 'JioHotstar', 'JIOHOTSTAR|NOVI DIGITAL ENTERTAIN', 'JioHotstar', 'jiohotstar@icici'),
  shop('local', 'Trimly Salon', 'TRIMLYSALONKORAMANGALA', 'TRIMLY SALON', 'trimlysalon@okaxis'),
  shop('local', 'Washmitra Laundry', 'WASHMITRALAUNDRY', 'WASHMITRA LAUNDRY', 'washmitra@ybl'),
];

/** For the people in more.ts. Big names as banks print them, picked without looking at which ones the app knows. */
ALL.push(
  shop('food', 'Sri Murugan Tea Stall', 'SRIMURUGANTEASTALL', 'SRI MURUGAN TEA STALL', 'paytmqr6tea21@ptys'),
  shop('food', 'Saravana Mess', 'SARAVANAMESSVELACHERY', 'SARAVANA MESS', 'saravanamess@okaxis'),
  shop('food', 'Haldiram’s', 'HALDIRAM SNACKS PVT LT|HALDIRAMS', 'HALDIRAM SNACKS PRIVATE LIMITED', 'haldirams.pos@icici'),
  shop('food', 'Theobroma', 'THEOBROMA FOODS PVT LT', 'THEOBROMA FOODS PRIVATE LIMITED', 'theobroma.pos@hdfcbank'),
  shop('food', 'Chaayos', 'SUNSHINE TEAHOUSE PVT|CHAAYOS', 'CHAAYOS', 'chaayos@hdfcbank'),
  shop('food', 'KFC', 'KFC SAPPHIRE FOODS|DEVYANI INTERNATIONAL', 'KFC', 'kfc.sapphire@icici'),
  shop('food', 'Burger King', 'RESTAURANT BRANDS ASIA|BURGER KING', 'BURGER KING', 'burgerking.pos@icici'),
  shop('food', 'Behrouz Biryani', 'REBEL FOODS PVT LTD', 'REBEL FOODS PRIVATE LIMITED', 'rebelfoods.rzp@icici'),
  shop('food', 'Baan Thai Kitchen', 'BAAN THAI KITCHEN PHUKET', 'BAAN THAI KITCHEN', 'baanthai@okaxis'),
  shop('food', 'The Copper Ladle', 'THECOPPERLADLEGURGAON', 'THE COPPER LADLE', 'copperladle@okicici'),
  shop('groceries', 'Country Delight', 'BEEJAPURI DAIRY PVT LT|COUNTRY DELIGHT', 'COUNTRY DELIGHT', 'countrydelight@ybl'),
  shop('groceries', 'Reliance Smart', 'RELIANCE RETAIL LTD|RELIANCE SMART BAZAAR', 'RELIANCE RETAIL LIMITED', 'relianceretail.pos@icici'),
  shop('groceries', 'Licious', 'DELIGHTFUL GOURMET PVT|LICIOUS', 'LICIOUS', 'licious@axisbank'),
  shop('groceries', 'Ratnadeep Supermarket', 'RATNADEEP RETAIL PVT', 'RATNADEEP RETAIL PRIVATE LIMITED', 'ratnadeep.pos@hdfcbank'),
  shop('groceries', '7-Eleven Thailand', '7-ELEVEN PHUKET', '7-ELEVEN', 'seveneleven@icici'),
  shop('shopping', 'Zudio', 'TRENT LIMITED ZUDIO|TRENT LTD', 'TRENT LIMITED', 'zudio.trent@icici'),
  shop('shopping', 'FirstCry', 'BRAINBEES SOLUTIONS PV|FIRSTCRY', 'FIRSTCRY', 'firstcry.payu@hdfcbank'),
  shop('shopping', 'Meesho', 'FASHNEAR TECHNOLOGIES|MEESHO', 'MEESHO', 'meesho@axl'),
  shop('shopping', 'Vijay Sales', 'VIJAY SALES INDIA PVT', 'VIJAY SALES', 'vijaysales.pos@icici'),
  shop('shopping', 'Lenskart', 'LENSKART SOLUTIONS PVT', 'LENSKART SOLUTIONS', 'lenskart.rzp@icici'),
  shop('travel', 'Hindustan Petroleum', 'HINDUSTAN PETROLEUM CO', 'HP PAY FUEL STATION', 'hpcl.pump@icici'),
  shop('travel', 'Delhi Metro', 'DMRC LTD|DELHI METRO RAIL CORP', 'DMRC LIMITED|DELHI METRO RAIL CORPORATION', 'dmrc@paytm'),
  shop('travel', 'Mumbai Metro', 'MUMBAI METRO ONE PVT', 'MUMBAI METRO ONE', 'mumbaimetro@paytm'),
  shop('travel', 'IndiGo', 'INTERGLOBE AVIATION LT|INDIGO', 'INTERGLOBE AVIATION LIMITED', 'indigo.payu@hdfcbank'),
  shop('travel', 'MakeMyTrip', 'MAKEMYTRIP INDIA PVT L|MAKEMYTRIP', 'MAKEMYTRIP', 'makemytrip@icici'),
  shop('travel', 'Agoda', 'AGODA.COM HOTEL RESERVAT', 'AGODA', 'agoda@icici'),
  shop('travel', 'Grab', 'GRAB BANGKOK', 'GRAB', 'grab@icici'),
  shop('travel', 'redBus', 'IBIBO GROUP PVT LTD|REDBUS', 'REDBUS', 'redbus.payu@hdfcbank'),
  shop('health', 'MedPlus', 'OPTIVAL HEALTH SOLUTION|MEDPLUS', 'MEDPLUS', 'medplus.pos@ybl'),
  shop('health', 'Tata 1mg', 'TATA 1MG TECHNOLOGIES', 'TATA 1MG', 'tata1mg@hdfcbank'),
  shop('health', 'Shree Sai Clinic', 'SHREESAICLINICNASHIK', 'SHREE SAI CLINIC', 'shreesaiclinic@okaxis'),
  shop('bills', 'JioSaavn', 'SAAVN MEDIA LTD', 'SAAVN MEDIA LIMITED', 'jiosaavn@icici'),
  shop('bills', 'ChatGPT', 'OPENAI *CHATGPT SUBSCR', 'OPENAI', 'openai@icici'),
  shop('bills', 'Claude', 'CLAUDE.AI SUBSCRIPTION', 'ANTHROPIC', 'anthropic@icici'),
  shop('bills', 'Google One', 'GOOGLE ONE', 'Google One', 'googleone@axisbank'),
  shop('bills', 'Adani Electricity', 'ADANI ELECTRICITY MUMB', 'ADANI ELECTRICITY MUMBAI LTD', 'adanielectricity@billdesk'),
  shop('bills', 'TGSPDCL', 'TGSPDCL', 'TGSPDCL', 'tgspdcl@billdesk'),
  shop('bills', 'MP Vidyut', 'MPPKVVCL INDORE', 'MPPKVVCL INDORE', 'mppkvvcl@billdesk'),
  shop('bills', 'HP Gas', 'HP GAS BOOKING', 'HP GAS', 'hpgas@billdesk'),
  shop('bills', 'Sunrise Demo Public School', 'SUNRISEDEMOPUBLICSCHOO', 'SUNRISE DEMO PUBLIC SCHOOL', 'sunrisedemoschool@icici'),
  shop('bills', 'Aamravan Vidyalaya', 'AAMRAVANVIDYALAYA', 'AAMRAVAN VIDYALAYA', 'aamravanvidyalaya@icici'),
  shop('bills', 'Shanti Society Maintenance', 'SHANTISOCIETY', 'SHANTI CO OP HOUSING SOCIETY', 'shantisociety@okhdfcbank'),
  shop('local', 'Urban Company', 'URBANCLAP TECHNOLOGIES|URBAN COMPANY', 'URBAN COMPANY', 'urbancompany@hdfcbank'),
  shop('local', 'Sri Balaji Bike Works', 'SRIBALAJIBIKEWORKS', 'SRI BALAJI BIKE WORKS', 'balajibikeworks@okaxis'),
);

export const shops = new Map(ALL.map((s) => [s.name, s]));
export const shopCalled = (name: string): Shop => {
  const s = shops.get(name);
  if (!s) throw Error(`No made-up shop is called ${name}`);
  return s;
};

/** Only these four have a budget in the app. */
export const budgetOf = (part: Part) => (['food', 'groceries', 'shopping', 'travel'].includes(part) ? part : 'other');
/** One name inside the other is the same place. */
/** Whether a name in a sentence is one this place goes by, with nothing else stuck to it. */
export const goesBy = (shown: string, really: string) => {
  const s = shops.get(really);
  const x = squash(shown);
  return x.length > 2 && [really, ...(s ? [...s.card, ...s.upi, s.vpa.split('@')[0]] : [])].some((n) => squash(n).includes(x));
};
export const samePlace = (shown: string, really: string) => {
  const [a, b] = [shown, really].map(squash);
  return a === b || (Math.min(a.length, b.length) >= 3 && (a.includes(b) || b.includes(a)));
};
/** Lower case letters and digits only, so spacing and capitals never decide a score. */
export const squash = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]/gu, '');
