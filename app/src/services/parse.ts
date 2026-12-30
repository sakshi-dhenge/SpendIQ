import type { Intent } from '../core/types.ts';
import type { CategoryHint } from './types.ts';

const WORDS: Record<string, string[]> = {
  food: ['डिनर', 'लंच', 'नाश्ता', 'जेवण', 'खाण', 'biryani', 'pizza', 'burger', 'dosa', 'thali', 'coffee', 'chai', 'tea', 'cake', 'dinner', 'lunch', 'snack', 'momos', 'chocolate', 'brownie', 'dessert', 'paneer', 'khana', 'khane', 'khaya', 'khayi', 'khaye', 'food', 'restaurant', 'ate', 'बिरयानी', 'खाना', 'खाने', 'खाया', 'खाल्ल', 'जेवल', 'पिज़्ज़ा', 'पिज्जा', 'पिझ्झा', 'चाय', 'चहा', 'समोस', 'वडापाव', 'कॉफ़ी', 'कॉफी', 'बिर्याणी', 'samosa', 'vada', 'breakfast', 'nashta', 'juice', 'chaha', 'jevan', 'jewan', 'jevn', 'jewn', 'khany', 'swiggy', 'zomato', 'idli', 'paratha', 'sandwich', 'noodle', 'maggi', 'icecream', 'coke', 'pepsi', 'cola', 'popcorn', 'shawarma', 'kebab', 'fries', 'lassi', 'sushi', 'pasta', 'mithai', 'poha', 'misal', 'डोसा', 'इडली', 'बर्गर', 'केक', 'पराठ', 'मिठाई', 'आइसक्रीम', 'आईस्क्रीम', 'पोहे', 'मिसळ'],
  shopping: ['शॉपिंग', 'खरेदी', 'shoe', 'shirt', 'kurta', 'jacket', 'phone', 'earphone', 'headphone', 'watch', 'sunglass', 'bag', 'dress', 'jeans', 'shopping', 'जूते', 'शर्ट', 'कपड़े', 'शूज', 'kharedi', 'kharidi', 'जूत', 'कपड़', 'चप्पल', 'बूट', 'साड़ी', 'कुर्त', 'घड़ी', 'घड्याळ', 'हेडफ़ोन', 'बैग', 'बॅग', 'joota', 'joote', 'kapda', 'kapde', 'chappal', 'sandal', 'sneaker', 'tshirt', 'saree', 'kurti', 'airpod', 'earbud', 'laptop', 'tablet', 'ipad', 'macbook', 'ps5', 'playstation', 'xbox', 'camera', 'fridge', 'television', 'tv', 'sofa', 'perfume', 'makeup', 'hoodie', 'trouser', 'wallet'],
  groceries: ['milk', 'atta', 'rice', 'dal', 'vegetable', 'grocer', 'bread', 'egg', 'दूध', 'आटा', 'चावल', 'सब्ज़ी', 'राशन', 'किराणा', 'किराना', 'किराने', 'किराण्या', 'भाजी', 'sabzi', 'sabji', 'fruit', 'kiran', 'rashan', 'ration', 'doodh', 'onion', 'potato', 'tomato', 'sugar', 'अंडे', 'अंडी', 'ब्रेड', 'चीनी', 'साखर', 'प्याज', 'कांद', 'आलू', 'बटाट', 'टमाटर', 'सब्ज़ि', 'भाज्य'],
  travel: ['सफ़र', 'सफर', 'safar', 'pravas', 'cab', 'auto', 'metro', 'uber', 'ola', 'taxi', 'petrol', 'bus', 'train', 'travel', 'ऑटो', 'टैक्सी', 'प्रवास', 'कैब', 'कॅब', 'रिक्श', 'रिक्षा', 'मेट्रो', 'पेट्रोल', 'rickshaw', 'riksha', 'rapido', 'parking', 'fuel', 'flight', 'toll', 'ट्रेन', 'डीज़ल', 'diesel'],
};

// One row per decade, starting at zero. Slashes separate common spellings.
const units = new Map<string, number>();
const key = (w: string) => w.normalize('NFD').replace(/़/g, '').replace(/ँ/g, 'ं').replace(/aa/g, 'a').replace(/ee/g, 'i').replace(/oo/g, 'u');

function numbers(rows: string[]) {
  rows.forEach((row, tens) => row.split(' ').forEach((cell, ones) => {
    for (const word of cell.split('/')) units.set(key(word), tens * 10 + ones);
  }));
}

const spoken = (rows: string[]) => rows.flatMap((row) => row.split(' ').map((cell) => cell.split('/')[0]));

numbers([
  'zero one two three four five six seven eight nine',
  'ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen',
]);
const tens = 'twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
tens.forEach((w, i) => units.set(key(w), (i + 2) * 10));

const HINDI = [
  'शून्य एक दो तीन चार पाँच छह/छः/छे सात आठ नौ',
  'दस ग्यारह बारह तेरह चौदह पंद्रह/पन्द्रह सोलह सत्रह अठारह उन्नीस',
  'बीस इक्कीस बाईस तेईस चौबीस पच्चीस छब्बीस सत्ताईस अट्ठाईस/अट्ठाइस उनतीस',
  'तीस इकतीस/इकत्तीस बत्तीस तैंतीस/तैतीस चौंतीस/चौतीस पैंतीस/पैतीस छत्तीस सैंतीस अड़तीस उनतालीस',
  'चालीस इकतालीस बयालीस/बयालिस तैंतालीस चवालीस/चौवालीस पैंतालीस छियालीस सैंतालीस अड़तालीस उनचास',
  'पचास इक्यावन/इकावन बावन तिरपन चौवन पचपन छप्पन सत्तावन अट्ठावन/अठावन उनसठ',
  'साठ इकसठ बासठ तिरसठ चौंसठ पैंसठ छियासठ सड़सठ अड़सठ उनहत्तर',
  'सत्तर इकहत्तर बहत्तर तिहत्तर चौहत्तर पचहत्तर छिहत्तर सतहत्तर अठहत्तर उन्नासी',
  'अस्सी इक्यासी बयासी तिरासी चौरासी पचासी छियासी सत्तासी अट्ठासी नवासी',
  'नब्बे इक्यानवे बानवे तिरानवे चौरानवे पचानवे छियानवे सत्तानवे अट्ठानवे निन्यानवे/निनानवे',
];
numbers(HINDI);
numbers([
  'shunya ek do teen char panch chhe/chhah/chhey/che/chha/chah/chheh saat ath nau/nav',
  'das gyarah/gyara barah/bara terah/tera chaudah/chauda pandrah/pandra solah/sola satrah/satra atharah/athara unnis/unis',
  'bis ikkis/ikis/ekkis bais/baiis teis/teyis/tevis chaubis pachis/pachchis/pacchis/paccis chhabbis/chabbis sattais/satais atthais/athais untis',
  'tis iktis/ikattis battis/batis taintis/taitis chauntis/chautis paintis/paitis chhattis/chattis/chatis saintis/saitis adtis/artis/adhtis untalis',
  'chalis/challis iktalis/ektalis bayalis/byalis taintalis/taitalis chavalis/chawalis/chauvalis/chaualis paintalis/paitalis chhiyalis/chiyalis saintalis/saitalis adtalis/artalis unchas',
  'pachas ikyavan/ikyawan/ikavan bavan/bawan tirpan chauvan/chawan/chauwan pachpan chhappan/chappan/chhapan sattavan/sattawan atthavan/athavan/atthawan unsath',
  'saath iksath basath tirsath chaunsath/chausath painsath/paisath chhiyasath/chiyasath sadsath/sarsath adsath/arsath unhattar/unhatar',
  'sattar/satar ikhattar/ikhatar bahattar tihattar chauhattar pachhattar/pachattar chhihattar/chihattar satahattar/sathattar athhattar/athattar unnasi/unasi',
  'assi/asi ikyasi/ikasi bayasi/byasi tirasi chaurasi pachasi chhiyasi/chiyasi sattasi atthasi/athasi navasi/nawasi',
  'nabbe/nabey ikyanve/ikyanwe/ikyanway banve/banwe tiranve/tiranwe chauranve/chauranwe pachanve/pachanwe chhiyanve/chiyanve/chhiyanwe sattanve/sattanwe atthanve/atthanwe/athanve ninyanve/ninyanwe/ninnanve/ninyanvey/ninnanwe',
]);
const MARATHI = [
  'शून्य एक दोन तीन चार पाच सहा सात आठ नऊ',
  'दहा अकरा बारा तेरा चौदा पंधरा सोळा सतरा अठरा एकोणीस',
  'वीस एकवीस बावीस तेवीस चोवीस पंचवीस सव्वीस/सविस सत्तावीस अठ्ठावीस एकोणतीस',
  'तीस एकतीस बत्तीस तेहतीस/तेहेतीस चौतीस पस्तीस छत्तीस सदतीस अडतीस एकोणचाळीस',
  'चाळीस एकेचाळीस बेचाळीस त्रेचाळीस चव्वेचाळीस पंचेचाळीस सेहेचाळीस/शेहेचाळीस/सेचाळीस सत्तेचाळीस अठ्ठेचाळीस एकोणपन्नास',
  'पन्नास एकावन्न बावन्न त्रेपन्न चोपन्न/चौपन्न पंचावन्न छप्पन्न सत्तावन्न अठ्ठावन्न एकोणसाठ',
  'साठ एकसष्ट बासष्ट त्रेसष्ट चौसष्ट पासष्ट सहासष्ट सदुसष्ट/सदुसष्ठ अडुसष्ट/अडुसष्ठ एकोणसत्तर',
  'सत्तर एकाहत्तर बहात्तर त्र्याहत्तर चौऱ्याहत्तर पंच्याहत्तर शहात्तर सत्याहत्तर/सत्त्याहत्तर अठ्ठ्याहत्तर एकोणऐंशी',
  'ऐंशी एक्याऐंशी ब्याऐंशी त्र्याऐंशी चौऱ्याऐंशी पंच्याऐंशी शहाऐंशी सत्त्याऐंशी/सत्याऐंशी अठ्ठ्याऐंशी एकोणनव्वद',
  'नव्वद एक्याण्णव ब्याण्णव त्र्याण्णव चौऱ्याण्णव पंच्याण्णव शहाण्णव सत्त्याण्णव अठ्ठ्याण्णव नव्याण्णव',
];
numbers(MARATHI);
/** 0 to 99 as each is written: `numerals.hi[12]` is "बारह". */
export const numerals = { hi: spoken(HINDI), mr: spoken(MARATHI) };

for (const w of ['डेढ', 'दीड', 'dedh', 'derh']) units.set(w, 1.5);
for (const w of ['ढाई', 'अडीच', 'dhai', 'adich']) units.set(w, 2.5);
const half = new Set(['साढे', 'साडे', 'sadhe', 'sade', 'sarhe', 'sadhey']);
// Keep unsupported fractions in the phrase so "sava teen sau" can't become 300.
const unsupported = new Set(['sava', 'sawa', 'सवा', 'सव्वा', 'paune', 'paun', 'पौने', 'पावणे', 'half', 'quarter']);
const scales = new Map<string, number>();
for (const w of ['hundred', 'sau', 'सौ', 'शे']) scales.set(w, 100);
for (const w of ['thousand', 'k', 'hazar', 'hajar', 'hzar', 'हजार']) scales.set(w, 1000);
for (const w of ['lakh', 'lakhs', 'lac', 'लाख']) scales.set(w, 100_000);
for (const w of ['crore', 'crores', 'karod', 'karor', 'करोड', 'कोटी']) scales.set(w, 10_000_000);
/** The same in the other languages, by how the word begins: endings such as "to" and "of" are joined to it. In English letters some of these are names too, so they count only after a number. */
const FAR_SCALES: [RegExp, number][] = [
  [/^(?:শো|શો|સો$|ਸੌ|ଶହ|நூறு|நூற்|వంద|ನೂರ|നൂറ)/u, 100], [/^(?:হাজার|હજાર|ਹਜ਼ਾਰ|ਹਜਾਰ|ହଜାର|ஆயிர|వేల|వేయి|వెయ్యి|ಸಾವಿರ|ആയിര)/u, 1000],
  [/^(?:লাখ|লক্ষ|લાખ|ਲੱਖ|ଲକ୍ଷ|ଲାଖ|லட்ச|லக்ஷ|లక్ష|ಲಕ್ಷ|ലക്ഷ)(?![\u094d\u09cd\u0a4d\u0acd\u0b4d\u0bcd\u0c4d\u0ccd\u0d4d])/u, 100_000], [/^(?:কোটি|કરોડ|ਕਰੋੜ|କୋଟି|கோடி|కోటి|కోట్ల|ಕೋಟಿ|കോടി)/u, 10_000_000],
];
const TYPED_SCALES: [RegExp, number][] = [[/^(?:sau?vira|savra|a?a?yira|h[ao]j[ao]r|velu?$|veyy?i|thous)/, 1000], [/^(?:lak(?:h|k)?s(?:h|ha|ham|hal\w*)?$|lat?cham$)/, 100_000], [/^(?:koti|kodi)$/, 10_000_000]];
const scaleOf = (w: string, after = false) => scales.get(w) ?? [...FAR_SCALES, ...(after ? TYPED_SCALES : [])].find(([x]) => x.test(w))?.[1];

const currency = new Set(['rupees', 'rupee', 'rupaye', 'rs', 'inr', '₹', 'रुपये', 'रुपए', 'रुपयांची', 'रुपयांचा', 'रुपयांचे', 'रु', 'rupay', 'bucks'].map(key));
/** Words that usually sit next to a price: "for 500", "500 ka", "पाचशे ला". */
const beforePrice = new Set(['for', 'at', 'worth', 'cost', 'costs']);
const afterPrice = new Set(['ka', 'ki', 'ke', 'mein', 'me', 'wala', 'wali', 'wale', 'का', 'की', 'के', 'में', 'वाला', 'वाली', 'वाले', 'ला'].map(key));
const fillers = new Set(['for', 'over', 'during', 'of', 'the', 'a', 'and', 'ka', 'ki', 'ke', 'का', 'की', 'के', '"']);
/** Marathi joins these to the number: हजारला, पाचशेची, हजारात, हजारांच्या. */
const joined = /(?:ां|ा)?(ला|ची|चा|चे|चं|च्या|मध्ये|पर्यंत|त)$/;

const tidy = (s: string) => s.replace(/(?=[\u0900-\u0d7f])\p{Nd}/gu, (d) => String((d.charCodeAt(0) & 0x7f) - 0x66))
  .replace(/(\d),(?=\d)/g, '$1').replace(/\.(?!\d)|(?<!\d)\./g, ' ')
  .replace(/["“”]/g, ' " ').replace(/₹/g, ' ₹ ').replace(/(\d)(?=\p{L})/gu, '$1 ');

export const tokens = (s: string) => tidy(s).split(/[^\p{L}\p{M}\p{N}₹."_]+/u).filter(Boolean);

function value(w: string) {
  if (/^\d+(\.\d+)?$/.test(w)) return Number(w);
  return units.get(w);
}

/** After these a number is an hour or a count of days: "after 10pm", "last 7 days". */
const NOT_MONEY = /^(am|pm|baje|bje|बजे|वाजता|वाजल.*|oclock|days?|din|dino|दिन|दिनों|दिवस.*|weeks?|months?|hours?|minutes?)$/;

/** A single number as people say it: "दो", "twelve", "dedh". */
export const numberWord = (w: string) => value(key(w));

// Read Marathi compound hundreds with the same rules as separate words.
function expand(w: string): string[] {
  if (w === 'शंभर') return ['एक', 'शे'];
  if (w.startsWith('साडे') && w.length > 4) return ['साडे', ...expand(w.slice(4))];
  const prefix = w.slice(0, -2);
  if (w.endsWith('शे') && units.has(prefix)) return [prefix, 'शे'];
  const stem = w.replace(joined, '');
  if (stem !== w && !numeric(w)) {
    const parts = expand(stem);
    if (parts.every((x) => numeric(x))) return [...parts, 'ला'];
  }
  return [w];
}
const numeric = (w: string, after = false) => w !== undefined && (value(w) !== undefined || scaleOf(w, after) !== undefined || half.has(w) || unsupported.has(w));

/** Each term must fit below the previous scale. Never keep just the understood part. */
function phrase(words: string[]) {
  if (scaleOf(words[0])) words.unshift('one');
  let total = 0;
  let limit = Infinity;
  let i = 0;
  while (i < words.length) {
    if (i && words[i] === 'and') i++;
    const plusHalf = half.has(words[i]);
    if (plusHalf) i++;
    const word = words[i++];
    let n = value(word);
    if (!n) return 0;
    const next = value(words[i]);
    if (tens.includes(word) && next && next < 10) {
      n += next;
      i++;
    }
    if (plusHalf) {
      if (!Number.isInteger(n)) return 0;
      n += 0.5;
    }

    const scale = i < words.length ? scaleOf(words[i], true) : undefined;
    if (scale) {
      if (scale >= limit || n * scale >= limit) return 0;
      total += n * scale;
      limit = scale;
      i++;
    } else {
      if (i !== words.length || n >= limit || plusHalf || (!Number.isInteger(n) && !/^\d/.test(word))) return 0;
      total += n;
    }
  }
  const rounded = Math.round(total);
  return Number.isSafeInteger(rounded) ? rounded : 0;
}

/** Romanised numbers that are also everyday words: "tera" is 13 and "your", "bara" is 12 and "big". */
const doubtful = new Set(['tera', 'bara', 'sath']);

/** What stands before "saath" when it means "with": "ke saath", "aapke saath", "mere saath". */
const WITH = /ke$|^(mere|hamare|tum?hare|apne)$/;

/** `sure` is 2 beside a currency word, 1 beside a price word and 0 on its own. */
type Amount = { value: number; sure: 0 | 1 | 2; doubt: boolean };

/** "What is 80C?": the name of a rule about tax, and no price. */
const TAX_RULE = /\b(?:80 ?(?:cc[cdeg](?: ?\(?[12]b?\)?)?|c|dd?b?|eea?|gg?a?|tt[ab])|87 ?a|24 ?\(b\)|10 ?\(13a\)|194 ?[a-z]{1,2}|115 ?bac)\b|\b(?:section|sec\.?|u\/s)\s*\d+|(?:धारा|सेक्शन|कलम)\s*\d+|80 ?(?:सीसीडी|सी|डी|ई|जी)(?![\p{L}\p{M}])/giu;

/** Every number that could be a price. Undefined when one of them can't be read safely. */
function amounts(text: string): Amount[] | undefined {
  const words = tokens(text.replace(TAX_RULE, ' ')).map((w) => key(w.toLowerCase())).flatMap(expand);
  const found: Amount[] = [];
  for (let i = 0; i < words.length;) {
    // "Coke ke saath" means "with a coke", not sixty.
    if (!numeric(words[i]) || (words[i] === 'sath' && WITH.test(words[i - 1] ?? ''))) {
      i++;
      continue;
    }
    const start = i++;
    while (numeric(words[i], true) || (words[i] === 'and' && numeric(words[i + 1]))) i++;
    const part = words.slice(start, i);
    const [before, after] = [words[start - 1], words[i]];
    // "Half biryani" is a portion.
    if (part.every((w) => unsupported.has(w))) continue;
    if (after === 'and' && i === words.length - 1) return undefined;
    const value = phrase([...part]);
    if (!value) return undefined;
    const sure = currency.has(before) || currency.has(after) ? 2 : beforePrice.has(before) || afterPrice.has(after) ? 1 : 0;
    if (sure < 2 && (NOT_MONEY.test(after ?? '') || (value < 60 && NOT_MONEY.test(words[i + 1] ?? '') && numeric(after ?? '')))) continue;
    // A small number with no currency beside it is a count, a size or a time: "do pizza", "7 baje".
    if (sure === 2 || value >= 10) found.push({ value, sure, doubt: part.length === 1 && doubtful.has(part[0]) });
  }
  return found;
}

/** Every price that was really said, so a model's answer can be checked against it. */
export const saidPrices = (text: string) => amounts(text)?.map((a) => a.value) ?? [];

/** The price, or 0 when none was said or when it isn't clear which number it is. The app then asks. */
export function readAmount(text: string): number {
  const all = amounts(text) ?? [];
  const only = (xs: Amount[]) => (new Set(xs.map((a) => a.value)).size === 1 ? xs[0].value : 0);
  for (const sure of [2, 1] as const) {
    const near = all.filter((a) => a.sure === sure);
    if (near.length) return only(near);
  }
  const clear = all.filter((a) => !a.doubt);
  return only(clear.length ? clear : all);
}

/** "Can I eat out tonight?" names food by what they do, and in no word of its own. */
export const EATS_OUT = /\b(?:eat|dine) out\b|\bbaa?ha?r (?:kha|jaa?kar kha|khan)\w*|बाहर (?:खा|जाकर खा)|बाहेर (?:खा|जेव)/i;
export function guessCategory(text: string, cats: CategoryHint[]): string | undefined {
  const t = text.toLowerCase();
  const named = cats.find((c) => t.includes(c.name.toLowerCase()));
  if (named) return named.id;
  const said = t.split(/[^\p{L}\p{M}]+/u);
  // "Khaane" and "khane" are one word, so a long vowel is written once on both sides.
  const spellings = said.map(key);
  // Match from the start of a word, so "ola" doesn't match "chocolate". Very short words must match whole, but in Hindi and
  // Marathi three letters already say a word, and its ending follows: "खाण्यात".
  const hit = (w: string) => (w.length <= 3 && /^[a-z]/.test(w) ? said.some((x) => x === w || x === `${w}s`) : spellings.some((x) => x.startsWith(key(w))));
  return cats.find((c) => WORDS[c.id]?.some(hit))?.id;
}

/** Words for a whole budget rather than a thing in it. */
export const GENERAL = /^(food|khaa?n(aa?|ey?|ya\w*)|je[vw]a?n\w*|खान[ेा]|खाण\S*|जेवण\S*|shopping|kharee?di|शॉपिंग\S*|खरेदी\S*|grocer\S*|kiraa?n(aa?|ey?|ya\w*)|किराण\S*|किरान\S*|rasha?n|राशन|travel|safar|pravaa?s\w*|सफ़र|सफर|प्रवास\S*)$/;
/** The word that says what they mean to buy: "dinner". Nothing when they only named the budget. */
export function itemIn(text: string, cats: CategoryHint[]): string | undefined {
  const said = text.split(/[^\p{L}\p{M}]+/u).filter(Boolean);
  return said.find((w) => w.length > 2 && !GENERAL.test(w.toLowerCase()) && guessCategory(w, cats));
}

/** Offline reading of a typed or transcribed purchase. Used by the mock and as the live fallback. */
export function parsePurchase(text: string, cats: CategoryHint[], fallbackCategory = cats[0]?.id ?? 'other'): Intent {
  const item = tokens(text)
    .filter((w) => {
      const l = key(w.toLowerCase());
      return !numeric(expand(l)[0]) && !currency.has(l) && !fillers.has(l);
    })
    .join(' ')
    .trim();
  return {
    heard: text,
    item: item ? item[0].toUpperCase() + item.slice(1) : 'This purchase',
    amount: readAmount(text),
    categoryId: guessCategory(text, cats) ?? fallbackCategory,
  };
}

/** Where a threshold ends, for the words before it: "500 se upar", "पाचशेच्या वर". */
const OVER_IT = /(?: ?(?:se|च्या|से) (?:upar|uper|zyaa?da|jyaa?da|bad[ae]|ऊपर|ज्यादा|बड[ेी])| ?(?:chya|च्या) (?:var|वर[\u0900-\u097f]*)| ?(?:peksha|पेक्षा) (?:jaa?st|moth[ey]|जास्त|मोठ[\u0900-\u097f]*)|(?:च्या|पेक्षा) (?:वर|जास्त|मोठ)[\u0900-\u097f]*| or more)(?= |$)/;
const OVER = /\b(?:above|over|more than|greater than|bigger than|larger than)(?= )/;

const UNDER = /\b(?:under|below|less than|smaller than)(?= )/;
const UNDER_IT = /(?: ?(?:se|से) (?:kam|nee?che|niche|कम|नीचे)| ?(?:peksha|पेक्षा) (?:kami|कमी[\u0900-\u097f]*)| ?(?:chya|च्या) (?:khali|खाली[\u0900-\u097f]*))(?= |$)/;

/** The amount each payment must be above or below, and the words without it. */
export function thresholdIn(text: string): { text: string; above?: number; below?: number } {
  const join = (words: string[]) => words.join(' ').trim();
  const [under, underIt] = [UNDER.exec(text), UNDER_IT.exec(text)];
  const [after, before] = [under ?? OVER.exec(text), underIt ?? OVER_IT.exec(text)];
  if (after) {
    const words = text.slice(after.index + after[0].length).trim().split(' ');
    for (const n of [4, 3, 2, 1]) if (n <= words.length && readAmount(join(words.slice(0, n))) && /[\d\p{L}]/u.test(words[n - 1])) {
      const least = [1, 2, 3, 4].find((k) => readAmount(join(words.slice(0, k))) === readAmount(join(words.slice(0, n))))!;
      return { [under ? 'below' : 'above']: readAmount(join(words.slice(0, n))), text: join([text.slice(0, after.index).trim(), ...words.slice(least)]) };
    }
  }
  if (before) {
    const words = text.slice(0, before.index).trim().split(' ');
    for (const n of [4, 3, 2, 1]) if (n <= words.length && readAmount(join(words.slice(-n)))) {
      const amount = readAmount(join(words.slice(-n)));
      const least = [1, 2, 3, 4].find((k) => readAmount(join(words.slice(-k))) === amount)!;
      return { [underIt ? 'below' : 'above']: amount, text: join([...words.slice(0, -least), text.slice(before.index + before[0].length).trim()]) };
    }
  }
  return { text };
}
