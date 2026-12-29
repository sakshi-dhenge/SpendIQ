import { WATCHABLE } from '../core/apps.ts';
import type { Lang } from '../core/types.ts';

/** Everyday things a payment is for, in [Hindi, Marathi]. The ledger keeps them in English, so they are only turned as they are shown. */
const WORDS: Record<string, [string, string]> = {
  auto: ['ऑटो', 'रिक्षा'],
  breakfast: ['नाश्ता', 'नाश्ता'],
  coffee: ['कॉफ़ी', 'कॉफी'],
  dessert: ['मिठाई', 'गोड पदार्थ'],
  dinner: ['रात का खाना', 'रात्रीचं जेवण'],
  'dinner order': ['रात का ऑर्डर', 'रात्रीची ऑर्डर'],
  'dinner out': ['बाहर रात का खाना', 'बाहेर रात्रीचं जेवण'],
  'earphones case': ['ईयरफ़ोन का केस', 'इअरफोनची केस'],
  headphones: ['हेडफ़ोन', 'हेडफोन'],
  kurta: ['कुर्ता', 'कुर्ता'],
  lunch: ['दोपहर का खाना', 'दुपारचं जेवण'],
  'lunch out': ['बाहर दोपहर का खाना', 'बाहेर दुपारचं जेवण'],
  'lunch thali': ['दोपहर की थाली', 'दुपारची थाळी'],
  'milk and bread': ['दूध और ब्रेड', 'दूध आणि ब्रेड'],
  'phone cover': ['फ़ोन का कवर', 'फोनचं कव्हर'],
  'phone emi': ['फ़ोन की EMI', 'फोनचा EMI'],
  pizza: ['पिज़्ज़ा', 'पिझ्झा'],
  shirt: ['शर्ट', 'शर्ट'],
  'snacks order': ['स्नैक्स का ऑर्डर', 'स्नॅक्सची ऑर्डर'],
  sunglasses: ['धूप का चश्मा', 'गॉगल'],
  'tea and snacks': ['चाय-नाश्ता', 'चहा-नाश्ता'],
  'term insurance': ['टर्म इंश्योरेंस', 'टर्म इन्शुरन्स'],
  'weekly groceries': ['हफ़्ते का किराना', 'आठवड्याचा किराणा'],
};

/** A thing inside an English sentence: "Dinner" becomes "dinner", while "PVR movie" and a shop's name stay. */
export const low = (s: string) => (/^[A-Z][^A-Z]*$/.test(s) && !WATCHABLE.some((a) => a.name === s) ? s.charAt(0).toLowerCase() + s.slice(1) : s);

/** What was bought, in their language when it is a common word, and as it was written when it isn't. */
export function itemWords(lang: Lang, item: string): string {
  const [hindi, marathi] = WORDS[item.toLowerCase()] ?? [];
  return (lang === 'hi-IN' ? hindi : lang === 'mr-IN' ? marathi : undefined) ?? item;
}
