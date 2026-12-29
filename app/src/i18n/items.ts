import { WATCHABLE } from '../core/apps.ts';
import { isLater, type Lang, type Later } from '../core/langs.ts';
import { inEvery } from './every.ts';

/** Everyday things a payment is for. The ledger keeps them in English, so they are only turned as they are shown. */
export const itemNames = inEvery<Record<string, string>>('itemNames', {
  'en-IN': {
    auto: 'auto',
    breakfast: 'breakfast',
    coffee: 'coffee',
    dessert: 'dessert',
    dinner: 'dinner',
    'dinner order': 'dinner order',
    'dinner out': 'dinner out',
    'earphones case': 'earphones case',
    headphones: 'headphones',
    kurta: 'kurta',
    lunch: 'lunch',
    'lunch out': 'lunch out',
    'lunch thali': 'lunch thali',
    'milk and bread': 'milk and bread',
    'phone cover': 'phone cover',
    'phone emi': 'phone EMI',
    pizza: 'pizza',
    shirt: 'shirt',
    'snacks order': 'snacks order',
    sunglasses: 'sunglasses',
    'tea and snacks': 'tea and snacks',
    'term insurance': 'term insurance',
    'weekly groceries': 'weekly groceries',
  },
  'hi-IN': {
    auto: 'ऑटो',
    breakfast: 'नाश्ता',
    coffee: 'कॉफ़ी',
    dessert: 'मिठाई',
    dinner: 'रात का खाना',
    'dinner order': 'रात का ऑर्डर',
    'dinner out': 'बाहर रात का खाना',
    'earphones case': 'ईयरफ़ोन का केस',
    headphones: 'हेडफ़ोन',
    kurta: 'कुर्ता',
    lunch: 'दोपहर का खाना',
    'lunch out': 'बाहर दोपहर का खाना',
    'lunch thali': 'दोपहर की थाली',
    'milk and bread': 'दूध और ब्रेड',
    'phone cover': 'फ़ोन का कवर',
    'phone emi': 'फ़ोन की EMI',
    pizza: 'पिज़्ज़ा',
    shirt: 'शर्ट',
    'snacks order': 'स्नैक्स का ऑर्डर',
    sunglasses: 'धूप का चश्मा',
    'tea and snacks': 'चाय-नाश्ता',
    'term insurance': 'टर्म इंश्योरेंस',
    'weekly groceries': 'हफ़्ते का किराना',
  },
  'mr-IN': {
    auto: 'रिक्षा',
    breakfast: 'नाश्ता',
    coffee: 'कॉफी',
    dessert: 'गोड पदार्थ',
    dinner: 'रात्रीचं जेवण',
    'dinner order': 'रात्रीची ऑर्डर',
    'dinner out': 'बाहेर रात्रीचं जेवण',
    'earphones case': 'इअरफोनची केस',
    headphones: 'हेडफोन',
    kurta: 'कुर्ता',
    lunch: 'दुपारचं जेवण',
    'lunch out': 'बाहेर दुपारचं जेवण',
    'lunch thali': 'दुपारची थाळी',
    'milk and bread': 'दूध आणि ब्रेड',
    'phone cover': 'फोनचं कव्हर',
    'phone emi': 'फोनचा EMI',
    pizza: 'पिझ्झा',
    shirt: 'शर्ट',
    'snacks order': 'स्नॅक्सची ऑर्डर',
    sunglasses: 'गॉगल',
    'tea and snacks': 'चहा-नाश्ता',
    'term insurance': 'टर्म इन्शुरन्स',
    'weekly groceries': 'आठवड्याचा किराणा',
  },
});

/** A thing inside an English sentence: "Dinner" becomes "dinner", while "PVR movie" and a shop's name stay. */
export const low = (s: string) => (/^[A-Z][^A-Z]*$/.test(s) && !WATCHABLE.some((a) => a.name === s) ? s.charAt(0).toLowerCase() + s.slice(1) : s);

/** The two dishes our own questions name. In the later languages the phone answers the English question, so its item comes in English. */
const DISHES: Record<Later, { biryani: string; pizza: string }> = {
  'bn-IN': { biryani: 'বিরিয়ানি', pizza: 'পিৎজা' }, 'ta-IN': { biryani: 'பிரியாணி', pizza: 'பீட்சா' }, 'te-IN': { biryani: 'బిర్యానీ', pizza: 'పిజ్జా' }, 'kn-IN': { biryani: 'ಬಿರಿಯಾನಿ', pizza: 'ಪಿಜ್ಜಾ' },
  'ml-IN': { biryani: 'ബിരിയാണി', pizza: 'പിസ്സ' }, 'gu-IN': { biryani: 'બિરયાની', pizza: 'પિઝા' }, 'pa-IN': { biryani: 'ਬਿਰਯਾਨੀ', pizza: 'ਪੀਜ਼ਾ' }, 'od-IN': { biryani: 'ବିରିୟାନି', pizza: 'ପିଜ୍ଜା' },
};

/** What was bought, in their language when it is a common word, and as it was written when it isn't. */
export function itemWords(lang: Lang, item: string): string {
  if (lang === 'en-IN') return item;
  const low = item.toLowerCase();
  return itemNames[lang][low] ?? (isLater(lang) && (low === 'biryani' || low === 'pizza') ? DISHES[lang][low] : item);
}
