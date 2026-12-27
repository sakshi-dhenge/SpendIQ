import { readAmount, tokens } from '../services/parse.ts';
import type { Pack, ShopItem, ShopJob } from './shopping.ts';

// Only catalogue terms can become third-party searches, even if the model echoes a name or an address.
export const products: Record<string, string> = {
  milk: 'milk doodh dudh दूध', eggs: 'egg eggs anda ande अंडे अंडा अंडी अंड्यांचा', bread: 'bread ब्रेड',
  atta: 'atta aata आटा पीठ कणीक', rice: 'rice chawal चावल तांदूळ', dal: 'dal daal दाल डाळ',
  paneer: 'paneer पनीर', curd: 'curd dahi दही', butter: 'butter मक्खन लोणी', oil: 'oil tel तेल',
  sugar: 'sugar chini चीनी साखर', tea: 'tea chai चाय चहा', coffee: 'coffee कॉफी', salt: 'salt namak नमक मीठ',
  onions: 'onion onions pyaz pyaaz प्याज कांदे कांदा', potatoes: 'potato potatoes aloo आलू बटाटा बटाटे',
  tomatoes: 'tomato tomatoes tamatar टमाटर टोमॅटो', bananas: 'banana bananas kela केले केळी',
  apples: 'apple apples seb सेब सफरचंद', poha: 'poha पोहे पोहा', soap: 'soap साबुन साबण',
  detergent: 'detergent डिटर्जेंट', biscuits: 'biscuit biscuits बिस्कुट बिस्किट', pizza: 'pizza पिज्जा पिझ्झा',
  shoes: 'shoes shoe joote jute जूते शूज बूट', headphones: 'headphones headphone हेडफोन', earbuds: 'earbuds',
  phone: 'phone mobile फोन मोबाइल', shirt: 'shirt शर्ट', backpack: 'backpack bag बॅग बैग',
};
export const qualifiers = 'amul taaza gold toned cow buffalo full cream organic brown white whole wheat salted unsalted mother dairy britannia modern harvest aashirvaad tata basmati sunflower toor moong running nike adidas puma'.split(' ');
export const colours: Record<string, string> = {
  black: 'black kala kaale काले काळे काळा', blue: 'blue neela नीले निळे', red: 'red lal लाल', white: 'white safed सफेद पांढरे',
  green: 'green हरे हिरवे', pink: 'pink गुलाबी', grey: 'grey gray', yellow: 'yellow पीले पिवळे',
};
const SIZE = /^(?:[1-9]\d?(?:\.5)?|xxs|xs|s|m|l|xl|xxl)$/i;
export const MAX_ITEMS = 5;
export const unknown: ShopJob = { kind: 'unknown', items: [] };

/** Undefined for an amount no shop sells. */
const sane = (p: Pack) => (Number.isInteger(p.amount) && p.amount >= 1 && p.amount <= 100_000 ? p : undefined);

export function readPack(text: string): Pack | undefined {
  const raw = text.toLowerCase().trim();
  const count = /^(?:pack of )?(\d+)\s*(?:pcs?|pieces?|units?|nos?\.?|eggs?|pack|pairs?)?$/.exec(raw);
  if (count) return sane({ amount: Number(count[1]), unit: 'pc' });
  const m = /^(\d+(?:\.\d+)?)\s*(kg|g|gms?|grams?|ml|l|ltr|litres?|liters?|किलो|ग्राम|लीटर|लिटर)$/.exec(raw);
  if (!m) return;
  const unit = /^(ml|l|लीटर|लिटर)/.test(m[2]) ? 'ml' : 'g';
  const amount = Number(m[1]) * (/^(kg|किलो|l|लीटर|लिटर)/.test(m[2]) ? 1000 : 1);
  return sane({ amount, unit });
}

export function limit(text: string): ShopJob['limit'] {
  const cleaned = text.replace(/(?:size|uk|साइज|साइज़|साईज)\s*\d+(?:\.5)?/gi, '')
    .replace(/\d+(?:\.\d+)?\s*(?:kg|g|ml|litres?|l|pcs?)\b/gi, '');
  if (!/₹|\b(under|below|within|upto|up to|less than|at most|rupees?|rs|andar|kam|budget)\b|रुप|पेक्षा|अंदर|से कम|पर्यंत|खाली|च्या आत/i.test(cleaned)) return;
  const rupees = readAmount(cleaned);
  if (rupees > 0 && rupees <= 10_000_000) {
    return { paise: rupees * 100, inclusive: !/\b(under|below|less than|kam)\b|से कम|पेक्षा कमी|खाली/i.test(cleaned) };
  }
}

const lookup = (dictionary: Record<string, string>, word: string) =>
  Object.keys(dictionary).find((key) => dictionary[key].split(' ').includes(word));

export function offlineJob(heard: string): ShopJob {
  const text = heard.toLowerCase().replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - 0x966));
  // Preserve item boundaries so "milk, 6 eggs" never becomes six pieces of milk.
  const words = tokens(text.replace(/,(?!\d)|(?<!\d),/g, ' and ').replace(/रनिंग|धावण्याचे/g, 'running'));
  const items: ShopItem[] = [];
  words.forEach((word, i) => {
    const product = lookup(products, word);
    if (!product) return;
    const mods: string[] = [];
    const wearable = product === 'shoes' || product === 'shirt';
    for (let j = i - 1; j >= 0 && mods.length < 4; j--) {
      if (wearable && lookup(colours, words[j])) continue;
      if (!qualifiers.includes(words[j])) break;
      mods.unshift(words[j]);
    }
    const item: ShopItem = { query: [...mods, product].join(' ') };
    if (wearable) {
      const match = text.match(/(?:size|uk|साइज|साइज़|साईज)\s*([\w.]+)/i);
      const value = match?.[1].replace(/\.$/, '');
      if (value && SIZE.test(value)) item.size = value;
      const colour = words.map((w) => lookup(colours, w)).find(Boolean);
      if (colour) item.colour = colour;
    } else {
      const before = i >= 2 ? readPack(words.slice(i - 2, i).join(' ')) : undefined;
      const after = i + 2 < words.length && !lookup(products, words[i + 2]) ? readPack(words.slice(i + 1, i + 3).join(' ')) : undefined;
      const count = product === 'eggs' && /^\d+$/.test(words[i - 1]) ? readPack(words[i - 1]) : undefined;
      const quantity = before ?? after ?? count;
      if (quantity) item.pack = quantity;
    }
    items.push(item);
  });
  if (!items.length || items.length > MAX_ITEMS) return unknown;
  // "Batana" alone only means "tell me", so asking to be told needs a when.
  const watch = /\b(watch|track|alert|notify|let me know)\b|\b(tell|remind|ping) me (when|if|once)\b|नज़र|नजर|कळव|सूचित/.test(text)
    || (/\b(bata|batao|batana)\b|बता|सांग/.test(text) && /\b(jab|jaise|hote hi|ho jaye|ho to)\b|जब|जैसे ही|होते ही|हो तो|हो जाए|जेव्हा|झाल|झाली|आला|आली/.test(text));
  const kind = watch ? 'watch_price' : items.length > 1 ? 'compare_basket' : 'find_product';
  return { kind, items, limit: limit(text) };
}

const ABOUT_THEIR_MONEY = /\b(spent|spend|spending|left|budget|kharch|kharcha|bacha|bache)\b|खर्च|बचा|बचे|शिल्लक|बाकी|बजेट|बजट/;
const WANTS_PRICES = /\b(cheap|cheaper|cheapest|price|prices|compare|sasta|saste|sasti|where|kahan|kaha|find|buy|need|want|chahiye|under|below|andar|watch|track|when|jab|get)\b|सस्त|स्वस्त|कहाँ|कहां|कुठे|चाहिए|पाहिजे|हवेत|हवे|हवा|दाम|किंमत|भाव|जब|झाल/;

/** "Where is milk cheapest?" is a job for the shops. "How much did I spend on milk?" is a question about their own money. */
export function isShopping(text: string): boolean {
  const t = text.toLowerCase();
  if (ABOUT_THEIR_MONEY.test(t)) return false;
  const { items, kind, limit: most } = offlineJob(text);
  return items.length > 1 || (items.length === 1 && (kind === 'watch_price' || !!most || WANTS_PRICES.test(t)));
}
