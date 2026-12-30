import { isFinance, placeFor, placeOf, type Kind } from './merchants.ts';
import { products } from './shopJob.ts';
import { plain } from './subscriptions.ts';
import type { Spend } from './types.ts';
import { spelled } from './when.ts';

/** What somebody calls a thing, and how it shows up among their payments: by the kind of place, or by words in the name or the item. */
type Thing = { said: RegExp; kinds?: Kind[]; words?: string[]; not?: RegExp; /** Of those places, only the ones with this in the name. */ only?: RegExp };
const PHONE = /\bact\b|fib(?:er|re)|broadband|airtel|\bjio\b|\bvi\b|vodafone|bsnl|hathway|excitel|tata play|wi-?fi|internet|recharge|dth|postpaid|prepaid|mobile|रिचार्ज|वाईफाई|वायफाय/;
const POWER = /electric|power|vidyut|bijli|bescom|bses|msed|mahavitaran|mahadiscom|torrent|cesc|tneb|tangedco|kseb|pspcl|uppcl|discom|बिजली|वीज/;
const THINGS: Thing[] = [
  { said: /^(petrol|diesel|fuel|cng|पेट्रोल.*|डीजल.*|डिझेल.*)$/, kinds: ['fuel'] },
  { said: /^(dentists?|doctors?|dr|hospitals?|clinics?|medicines?|medical|pharmacy|chemist|dawai?|dava|daw[ae]kh?ana|health|डॉक्टर.*|दवा.*|औषध.*|अस्पताल.*|हॉस्पिटल.*|डेंटिस्ट.*|मेडिकल.*|आरोग्य.*|सेहत.*)$/, kinds: ['health'], not: /gym|fitness|yoga|जिम/ },
  { said: /^(movies?|films?|cinema|picture|pictures|fun|concerts?|मूवी.*|फिल्म.*|सिनेमा.*|पिक्चर.*|चित्रपट.*)$/, kinds: ['fun'] },
  { said: /^(cabs?|taxis?|rides?|कैब.*|कॅब.*|टैक्सी.*|टॅक्सी.*)$/, kinds: ['cab'] },
  { said: /^(electricity|bijli|light|बिजली.*|वीज.*|लाईट.*|लाइट.*)$/, kinds: ['bills'], only: POWER },
  { said: /^(internet|wifi|broadband|recharge|रिचार्ज.*|वायफाय.*|वाईफाई.*)$/, kinds: ['bills'], only: PHONE },
  { said: /^(bills?|बिल.*)$/, kinds: ['bills'] },
  { said: /^(insurance|bima|बीमा.*|बीमे.*|विमा(?!न).*|विम्य.*|इंश्योरेंस.*|इन्शुरन्स.*)$/, kinds: ['insurance'] },
  { said: /^(emis?|loans?|kist|hafta|hapta|ईएमआई.*|ईएमआय.*|इएमआय.*|लोन.*|कर्ज.*|किस्त.*|क़िस्त.*|हप्त.*)$/, kinds: ['loan'] },
  { said: /^(invest(?:ed|ing|ments?)?|nivesh|guntavanuk|निवेश.*|गुंतव.*|इन्वेस्ट.*|इंवेस्ट.*|इन्व्हेस्ट.*)$/, kinds: ['invest'] },
  { said: /^(subscriptions?|सब्सक्रिप्शन.*|सबस्क्रिप्शन.*)$/, kinds: ['subscription'] },
  { said: /^(cash|atm|nakad|नकद|रोख.*)$/, kinds: ['cash'] },
  { said: /^(salon|saloon|haircut|parlou?r|barber|naai|सैलून.*|सलून.*|हेयरकट|पार्लर.*)$/, words: ['salon', 'hair', 'parlour', 'parlor', 'barber', 'spa'] },
  { said: /^(clothes|clothing|clothe|kapd[eao]n?|kapade|कपड.*)$/, words: ['shirt', 'kurta', 'dress', 'jeans', 'tshirt', 'trouser', 'saree', 'jacket', 'clothes', 'कपड़े'] },
  { said: /^(sweets?|mitha+i|मिठाई.*|मिठाया.*)$/, words: ['sweet', 'mithai', 'halwai', 'मिठाई'] },
  { said: /^(vegetables?|veggies|sab[zj]i(?:yan)?|bhaji|सब्जी.*|सब्जि.*|भाजी.*|भाज्य.*)$/, words: ['vegetable', 'sabzi', 'bhaji', 'सब्जी', 'भाजी'] },
  { said: /^(auto|autos|rickshaw|riksha|ऑटो.*|रिक्श.*|रिक्षा.*)$/, words: ['auto', 'rickshaw', 'ऑटो', 'रिक्षा'] },
  { said: /^(metro|मेट्रो.*)$/, words: ['metro', 'मेट्रो'] },
  { said: /^(flights?|airlines?|plane|udaan|फ्लाइट.*|विमान.*)$/, words: ['indigo', 'air india', 'akasa', 'spicejet', 'vistara', 'flight', 'airlines', 'airways', 'interglobe'] },
  { said: /^(trains?|railways?|irctc|ट्रेन.*|रेल.*)$/, words: ['irctc', 'indian railways', 'railway', 'train'] },
  { said: /^(rent|kiraya|kiraaya|bhada|bhaada|किराय.*|भाड[ेंा].*)$/, words: ['rent', 'rental', 'rentals', 'landlord', 'किराया', 'भाडे'] },
  { said: /^(fees?|charges?|interest|penalt(?:y|ies)|byaj|vyaj|shulk|jurmana|ब्याज.*|व्याज.*|शुल्क.*|फीस.*|जुर्मान.*|दंड.*)$/, words: ['fee', 'fees', 'finance charge', 'charges', 'interest', 'penalty'] },
  { said: /^(gym|जिम.*)$/, words: ['gym', 'fitness', 'जिम'] },
  { said: /^(biryani|biriyani|बिरयानी.*|बिर्याणी.*)$/, words: ['biryani', 'बिरयानी'] },
];
/** Shop words already have every spelling: "doodh" and "दूध" are milk. */
const PRODUCTS: Thing[] = Object.values(products).map((all) => ({ said: new RegExp(`^(${all.split(' ').join('|')})$`), words: all.split(' ') }));
/** Kinds of place whose name is more than one word. They are read before single words, or "eating out" would be nothing and "food delivery" all of food. */
const PLACES: { said: string; kinds: Kind[] }[] = [
  { said: 'eating out|eat out|ate out|dining out|dine out|restaurants?|ba+ha*r (?:ka |ke )?kha+n[aei]|baher (?:khan\\w*|jevan\\w*)|बाहर (?:का |के )?खान[\\u0900-\\u097f]*|बाहेर[\\u0900-\\u097f]* (?:खाण|खाय|जेव)[\\u0900-\\u097f]*|रेस्टोरेंट[\\u0900-\\u097f]*|रेस्टॉरंट[\\u0900-\\u097f]*', kinds: ['eating_out'] },
  { said: '(?:food )?delivery apps?|food apps?|food deliver(?:y|ies)|(?:फूड )?डिलीवरी ऐप[\\u0900-\\u097f]*|फूड डिलि?ली?व्?हरी[\\u0900-\\u097f]*|फूड डिलीवरी', kinds: ['food_app'] },
  { said: 'quick (?:delivery|commerce)(?: apps?)?', kinds: ['quick'] },
];
/** The kinds of place a sentence names, each in the words it was said in. */
const inText = PLACES.map(({ said }) => new RegExp(`(?<=^| )(?:${said})(?= |$)`));
export const kindsSaid = (text: string): string[] => inText.flatMap((r) => r.exec(text)?.[0].replace(/^(?:eat|ate|din(?:e|ing)) out$/, 'eating out') ?? []);
export const withoutKinds = (text: string) => inText.reduce((t, r) => t.replace(r, ' '), text).replace(/ +/g, ' ').trim();
const placeKind = (name: string) => PLACES.find(({ said }) => new RegExp(`^(?:${said})$`).test(name.trim().toLowerCase()))?.kinds;
const thingFor = (word: string) => [...THINGS, ...PRODUCTS].find((t) => t.said.test(word));

/** A word for a thing we know by more than its name: "petrol", "doctor", "दूध". */
export const isThing = (word: string) => !!placeKind(word) || !!thingFor(spelled(word));

/** The three totals in “Kept apart”. A specific fund or shop is still looked up by name. */
export function financeWord(word: string) {
  const kind = thingFor(spelled(word))?.kinds?.[0];
  return isFinance(kind) ? kind : undefined;
}

const RELATION = /^(m[ou]m(my)?|mumm[yi]|maa|aai|aaji|papa|dad(dy)?|baba|bhai|bhaiya|didi|dada|tai|sister|brother|wife|husband|friends?|dosto?n?|dost|uncle|aunty?|chacha|mama|nani|nana|dadi|beta|roommate|flatmate|मम्मी.*|माँ|मां|आई|पापा|बाबा|भाई|भैया|दीदी|दादा|ताई|बहन|बहीण|भाऊ|भावा|बायको|नवरा|पत्नी|पति|दोस्त.*|मित्र.*|मैत्रिण.*)$/;
const BILL = /\b(electricity|bijli|recharge|broadband|(light|phone|mobile|wifi|internet|gas|water|paani|pani|dth|credit card|society) (ka |ke |ki )?bill)\b|बिजली|वीज|रिचार्ज|(फोन|मोबाइल|मोबाईल|पानी|पाणी|गैस|गॅस|लाईट|लाइट|वायफाय)( का| के)? ?(चं |चे )?बिल/;

/**
 * Money that no budget covers, from their own words: a person, a bill, the doctor. Undefined when it can go in a budget.
 * `to` is whoever the sentence says it was given to.
 */
export function looseKind(said: string, item: string | undefined, to: string | undefined): Kind | undefined {
  if (BILL.test(spelled(said))) return 'bills';
  const words = spelled([item, to].filter(Boolean).join(' ')).split(/\s+/);
  if (words.some((w) => RELATION.test(w))) return 'person';
  const kind = words.map((w) => thingFor(w)?.kinds?.[0]).find((k) => k === 'health' || k === 'fun' || k === 'bills' || isFinance(k) || k === 'cash');
  if (kind) return kind;
  if (words.some((w) => thingFor(w)?.words?.includes('salon'))) return 'local';
  // "Kavya ko 500 diye" is money to somebody. "Paid 500 to Decathlon" is a shop.
  return to && !placeOf(to)?.sure ? 'person' : undefined;
}

const starts = (text: string, word: string) => ` ${text}`.includes(` ${word}`);
/** The payments that are for something they named: a brand, a kind of place, or a word in the shop's name or the item. */
export function matching(name: string, spends: Spend[]): Spend[] {
  const kinds = placeKind(name);
  if (kinds) return spends.filter((s) => { const at = placeFor(s); return !!at && kinds.includes(at.kind); });
  const brand = placeOf(name);
  const byPlace = brand?.sure ? spends.filter((s) => placeFor(s)?.name === brand.name) : [];
  if (byPlace.length) return byPlace;
  const words = plain(spelled(name)).split(' ').filter((w) => w.length > 1);
  if (!words.length) return [];
  return spends.filter((s) => {
    const at = placeFor(s);
    const text = plain(spelled(`${s.merchant} ${at?.name ?? ''} ${s.item ?? ''}`));
    return words.every((w) => {
      const thing = thingFor(w);
      return (at && thing?.kinds?.includes(at.kind) && !thing.not?.test(text) && (!thing.only || thing.only.test(text))) || (thing?.words ?? [w]).some((x) => starts(text, plain(spelled(x))));
    });
  });
}
