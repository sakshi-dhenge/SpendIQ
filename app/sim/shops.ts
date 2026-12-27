/** What a payment really was, by the words the app itself uses for a part of the month. */
export type Part = 'food' | 'groceries' | 'shopping' | 'travel' | 'health' | 'fun' | 'bills' | 'people' | 'cash' | 'local';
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

export const shops = new Map(ALL.map((s) => [s.name, s]));
export const shopCalled = (name: string): Shop => {
  const s = shops.get(name);
  if (!s) throw Error(`No made-up shop is called ${name}`);
  return s;
};

/** Only these four have a budget in the app. */
export const budgetOf = (part: Part) => (['food', 'groceries', 'shopping', 'travel'].includes(part) ? part : 'other');
/** Lower case letters and digits only, so spacing and capitals never decide a score. */
export const squash = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]/gu, '');
