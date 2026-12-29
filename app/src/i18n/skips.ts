import { count, rupees } from '../core/format.ts';
import type { How, SkipSum } from '../core/skips.ts';
import type { Lang, SkipRange } from '../core/types.ts';
import { mr } from './words.ts';
import { inEvery } from './every.ts';

const en = {
  on: (shop?: string) => (shop ? `Skipped on ${shop}` : 'Skipped'),
  ask: 'About how much was it?', leaveOut: 'Leave it out', typeIt: 'Type it', back: 'Back', save: 'Done',
  range: ({ from, to }: SkipRange) => (to === undefined ? `Over ${rupees(from)}` : `${rupees(from)} to ${rupees(to)}`),
  /** In a sentence or a list. */
  about: (n: string) => `about ${n}`, least: (n: string) => `${n} or more`,
  /** After a large amount, before what it is. */
  tail: { exact: '', about: 'or so', least: 'or more' } as Record<How, string>,
  /** Beside the large amount on the card. */
  beside: { exact: 'not spent', about: 'or so, not spent', least: 'or more, not spent' } as Record<How, string>,
  inMonth: (n: number, month: string) => `${count(n, 'skip')} in ${month}`,
  first: (month: string) => `Your first skip in ${month}`,
  together: (n: string) => `${n} together`,
  leave: (shop: string) => `Leave ${shop}`,
  title: 'Skips',
  notSpent: (month: string) => `not spent in ${month}`,
  none: (month: string) => `No skips in ${month}`,
  noneNote: 'When you leave a shop with “Skip it”, it shows up here.',
  nudges: (n: number, of: number) => `${n} of ${count(of, 'nudge')} ended in a skip`,
  skipped: (n: number) => `${n} skipped`, ordered: (n: number) => `${n} ordered`, neither: (n: number) => `${n} no payment`,
  noAmount: 'No amount', remove: 'Remove this skip',
  removed: 'Skip removed', changed: (name: string, n: string) => `${name}, ${n}`,
};

export const skipsCopy = inEvery<typeof en>('skipsCopy', {
  'en-IN': en,
  'hi-IN': {
    on: (shop) => (shop ? `${shop} पर छोड़ा` : 'छोड़ दिया'),
    ask: 'करीब कितने का था?', leaveOut: 'रकम रहने दें', typeIt: 'लिखकर बताएँ', back: 'वापस', save: 'हो गया',
    range: ({ from, to }) => (to === undefined ? `${rupees(from)} से ज़्यादा` : `${rupees(from)} से ${rupees(to)}`),
    about: (n) => `करीब ${n}`, least: (n) => `कम से कम ${n}`,
    tail: { exact: '', about: 'के आसपास', least: 'या ज़्यादा' },
    beside: { exact: 'खर्च नहीं हुए', about: 'के आसपास, खर्च नहीं हुए', least: 'या ज़्यादा, खर्च नहीं हुए' },
    inMonth: (n, month) => `${month} में ${n} बार छोड़ा`,
    first: (month) => `${month} में पहली बार छोड़ा`,
    together: (n) => `कुल ${n}`,
    leave: (shop) => `${shop} से बाहर जाएँ`,
    title: 'जो छोड़ा',
    notSpent: (month) => `${month} में खर्च नहीं हुए`,
    none: (month) => `${month} में कुछ नहीं छोड़ा`,
    noneNote: 'जब आप किसी दुकान के ऐप पर “छोड़ दें” चुनेंगे, वह यहाँ दिखेगा।',
    nudges: (n, of) => `${of} में से ${n} अलर्ट के बाद आपने छोड़ा`,
    skipped: (n) => `${n} छोड़े`, ordered: (n) => `${n} ऑर्डर`, neither: (n) => `${n} में पेमेंट नहीं`,
    noAmount: 'रकम नहीं बताई', remove: 'इसे सूची से हटाएँ',
    removed: 'सूची से हटा दिया', changed: (name, n) => `${name}, ${n}`,
  },
  'mr-IN': {
    on: (shop) => (shop ? `${shop} वर सोडलं` : 'सोडून दिलं'),
    ask: 'साधारण कितीचं होतं?', leaveOut: 'रक्कम राहू द्या', typeIt: 'टाइप करा', back: 'मागे', save: 'झालं',
    range: ({ from, to }) => (to === undefined ? `${rupees(from)} पेक्षा जास्त` : `${rupees(from)} ते ${rupees(to)}`),
    about: (n) => `साधारण ${n}`, least: (n) => `किमान ${n}`,
    tail: { exact: '', about: 'च्या आसपास', least: 'किंवा जास्त' },
    beside: { exact: 'खर्च झाले नाहीत', about: 'च्या आसपास, खर्च झाले नाहीत', least: 'किंवा जास्त, खर्च झाले नाहीत' },
    inMonth: (n, month) => `${mr(month, 'मध्ये')} ${n} वेळा सोडलं`,
    first: (month) => `${mr(month, 'मध्ये')} पहिल्यांदा सोडलं`,
    together: (n) => `एकूण ${n}`,
    leave: (shop) => `${shop} मधून बाहेर पडा`,
    title: 'जे सोडलं',
    notSpent: (month) => `${mr(month, 'मध्ये')} खर्च झाले नाहीत`,
    none: (month) => `${mr(month, 'मध्ये')} काही सोडलं नाही`,
    noneNote: 'दुकानाच्या ॲपवर तुम्ही “सोडून द्या” निवडलं, की ते इथे दिसेल.',
    nudges: (n, of) => `${of} पैकी ${n} अलर्टनंतर तुम्ही सोडलं`,
    skipped: (n) => `${n} सोडले`, ordered: (n) => `${n} ऑर्डर`, neither: (n) => `${n} मध्ये पेमेंट नाही`,
    noAmount: 'रक्कम सांगितली नाही', remove: 'हे यादीतून काढा',
    removed: 'यादीतून काढलं', changed: (name, n) => `${name}, ${n}`,
  },
});

/** An amount as well as it is known: "₹420", "about ₹400", "₹500 or more". */
export function skipAmount(lang: Lang, { amount, how = 'exact' }: { amount: number; how?: How }): string {
  const say = skipsCopy[lang];
  return how === 'exact' ? rupees(amount) : say[how](rupees(amount));
}
/** The same for words that stand after a large amount: "or so kept". */
export const withTail = (lang: Lang, how: How = 'exact', words: string) => [skipsCopy[lang].tail[how], words].filter(Boolean).join(' ');

/** "5 skips in December, about ₹1,540 together". Alone it would only repeat the amount above it. */
export function monthOfSkips(lang: Lang, sum: SkipSum, month: string): string {
  const say = skipsCopy[lang];
  if (sum.count === 1) return say.first(month);
  return [say.inMonth(sum.count, month), sum.amount && say.together(skipAmount(lang, sum))].filter(Boolean).join(', ');
}
