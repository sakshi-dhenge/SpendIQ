import type { AskRoute } from '../core/ask.ts';
import type { Intent } from '../core/types.ts';
import type { CategoryHint } from './types.ts';

const WORDS: Record<string, string[]> = {
  food: ['biryani', 'pizza', 'burger', 'dosa', 'thali', 'coffee', 'chai', 'tea', 'cake', 'dinner', 'lunch', 'snack', 'momos', 'chocolate', 'brownie', 'dessert', 'paneer', 'khana', 'food', 'बिरयानी', 'खाना', 'खाने', 'पिज़्ज़ा', 'चाय', 'जेवण', 'बिर्याणी'],
  shopping: ['shoe', 'shirt', 'kurta', 'jacket', 'phone', 'earphone', 'headphone', 'watch', 'sunglass', 'bag', 'dress', 'jeans', 'shopping', 'जूते', 'शर्ट', 'कपड़े', 'शूज'],
  groceries: ['milk', 'atta', 'rice', 'dal', 'vegetable', 'grocer', 'bread', 'egg', 'दूध', 'आटा', 'चावल', 'सब्ज़ी', 'राशन', 'किराणा'],
  travel: ['cab', 'auto', 'metro', 'uber', 'ola', 'taxi', 'petrol', 'bus', 'train', 'travel', 'ऑटो', 'टैक्सी', 'प्रवास'],
};

const UNITS: Record<string, number> = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90,
  ek: 1, do: 2, teen: 3, char: 4, chaar: 4, paanch: 5, panch: 5, chhe: 6, saat: 7, aath: 8, nau: 9, das: 10,
  एक: 1, दो: 2, तीन: 3, चार: 4, पांच: 5, पाँच: 5, छह: 6, सात: 7, आठ: 8, नौ: 9, दस: 10,
  दोन: 2, पाच: 5, सहा: 6, नऊ: 9, दहा: 10,
};
const SCALE: Record<string, number> = { hundred: 100, sau: 100, सौ: 100, शंभर: 100, thousand: 1000, hazaar: 1000, hazar: 1000, हज़ार: 1000, हजार: 1000, k: 1000 };
const MONEY = new Set(['rupees', 'rupee', 'rupaye', 'rs', '₹', 'रुपये', 'रुपए', 'रुपयांची', 'rupay', 'for', 'of', 'the', 'a', 'and', 'ka', 'ki', 'ke', 'का', 'की', 'के']);

/** Drops thousands commas, and full stops that aren't decimal points, so "Rs.500" and "500." read as 500. */
const tidy = (s: string) => s.replace(/(\d),(?=\d)/g, '$1').replace(/\.(?!\d)|(?<!\d)\./g, ' ');

const tokens = (s: string) =>
  tidy(s).toLowerCase().replace(/₹/g, ' ₹ ').replace(/(\d)(k)\b/g, '$1 $2').split(/[^\p{L}\p{M}\p{N}₹.]+/u).filter(Boolean);

const wordValue = (w: string) => (/^\d+(\.\d+)?$/.test(w) ? Number(w) : UNITS[w]);

export function readAmount(text: string): number {
  let best = 0;
  let total = 0;
  let part = 0;
  let open = false;
  const close = () => {
    if (open) best = Math.max(best, total + part);
    total = 0;
    part = 0;
    open = false;
  };
  for (const w of tokens(text)) {
    const v = wordValue(w);
    const s = SCALE[w];
    if (v !== undefined) {
      part += v;
      open = true;
    } else if (s) {
      const n = (part || 1) * s;
      if (s === 1000) {
        total += n;
        part = 0;
      } else part = n;
      open = true;
    } else if (w !== 'and') close();
  }
  close();
  return Math.round(best);
}

export function guessCategory(text: string, cats: CategoryHint[]): string | undefined {
  const t = text.toLowerCase();
  const named = cats.find((c) => t.includes(c.name.toLowerCase()));
  if (named) return named.id;
  const said = t.split(/[^\p{L}\p{M}]+/u);
  // Match from the start of a word, so "ola" doesn't match "chocolate". Very short words must match whole.
  const hit = (w: string) => said.some((x) => (w.length <= 3 ? x === w || x === `${w}s` : x.startsWith(w)));
  return cats.find((c) => WORDS[c.id]?.some(hit))?.id;
}

/** Offline reading of a typed or transcribed purchase. Used by the mock and as the live fallback. */
export function parsePurchase(text: string, cats: CategoryHint[], fallbackCategory = cats[0].id): Intent {
  const item = tidy(text)
    .split(/[^\p{L}\p{M}\p{N}₹.]+/u)
    .filter((w) => {
      const l = w.toLowerCase().replace(/\.$/, '');
      return l && wordValue(l) === undefined && !SCALE[l] && !MONEY.has(l) && !/^₹|^\d+k?$/.test(l);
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

export function routeQuestion(text: string, cats: CategoryHint[]): AskRoute {
  const t = text.toLowerCase();
  if (/most|highest|sabse|zyada|सबसे|ज़्यादा|जास्त/.test(t)) return { kind: 'top_category' };
  if (/goal|goa|trip|far|kitna door|गोवा|लक्ष्य|कितनी दूर|किती दूर|ध्येय/.test(t)) return { kind: 'goal' };
  if (/leaves|debit|autopay|mandate|subscription|due next|katega|कटेगा|कटने|कापले/.test(t)) return { kind: 'next_debit' };
  const categoryId = guessCategory(t, cats);
  if (categoryId) return { kind: 'category_left', categoryId };
  return /today|aaj|आज/.test(t) ? { kind: 'today' } : { kind: 'unknown' };
}
