import { rupees } from '../core/format.ts';
import type { Rate } from '../core/cards.ts';
import type { Lang } from '../core/types.ts';
import { mr } from './words.ts';
import { inEvery } from './every.ts';

/** What their own card gives back. It only tells, and never cheers for buying. */
const en = {
  /** After "Buy it", on the card over a shopping app. */
  pay: (card: string, back: number) => `Pay with ${card}. About ${rupees(back)} back.`,
  which: (bank: string) => `Which ${bank} is this?`,
  whichNote: 'Then I can tell you what it gives back.',
  other: 'Another one', another: (bank: string) => `Another ${bank}`, unknown: 'I don’t know what this one gives back.',
  gives: 'What it gives back',
  where: { online: 'Online', shops: 'In shops', eat: 'Food and groceries', rest: 'Everything else' } as Record<Exclude<Rate['where'], 'named'>, string>,
  upTo: (n: number) => `Up to ${rupees(n)} a month`, from: (n: number) => `Orders from ${rupees(n)}`,
  none: 'Nothing extra where you shop.',
  source: (site: string, when: string, bank: boolean) => (bank ? `From ${site}, checked in ${when}.` : `From ${site}, not the bank. Checked in ${when}.`),
};
export type CardsCopy = typeof en;

const hi: CardsCopy = {
  pay: (card, back) => `${card} से पेमेंट करें। करीब ${rupees(back)} वापस।`,
  which: (bank) => `यह कौन सा ${bank} है?`,
  whichNote: 'फिर बता पाऊँगी कि इससे कितना वापस मिलता है।',
  other: 'कोई और', another: (bank) => `कोई और ${bank}`, unknown: 'इससे कितना वापस मिलता है, यह पता नहीं।',
  gives: 'कितना वापस मिलता है',
  where: { online: 'ऑनलाइन', shops: 'दुकानों में', eat: 'खाना और किराना', rest: 'बाकी सब पर' },
  upTo: (n) => `महीने में ${rupees(n)} तक`, from: (n) => `${rupees(n)} या उससे ज़्यादा के ऑर्डर पर`,
  none: 'जहाँ आपका खर्च होता है, वहाँ कुछ एक्स्ट्रा नहीं मिलता।',
  source: (site, when, bank) => (bank ? `${site} से, ${when} में देखा।` : `${site} से, बैंक की अपनी साइट से नहीं। ${when} में देखा।`),
};

const mrCopy: CardsCopy = {
  pay: (card, back) => `${card} ने पेमेंट करा. सुमारे ${rupees(back)} परत.`,
  which: (bank) => `हे कोणतं ${bank} आहे?`,
  whichNote: 'मग यातून किती परत मिळतं ते सांगेन.',
  other: 'दुसरं', another: (bank) => `दुसरं ${bank}`, unknown: 'यातून किती परत मिळतं ते माहीत नाही.',
  gives: 'किती परत मिळतं',
  where: { online: 'ऑनलाइन', shops: 'दुकानांत', eat: 'जेवण आणि किराणा', rest: 'बाकी सगळ्यावर' },
  upTo: (n) => `महिन्याला ${rupees(n)} पर्यंत`, from: (n) => `${rupees(n)} किंवा जास्तीच्या ऑर्डरवर`,
  none: 'तुम्ही जिथे खरेदी करता तिथे वेगळं काही मिळत नाही.',
  source: (site, when, bank) => (bank ? `${site} वरून, ${mr(when, 'मध्ये')} बघितलं.` : `${site} वरून, बँकेच्या साइटवरून नाही. ${mr(when, 'मध्ये')} बघितलं.`),
};
export const cardsCopy = inEvery<CardsCopy>('cardsCopy', { 'en-IN': en, 'hi-IN': hi, 'mr-IN': mrCopy });

/** "SBI Cashback ••82", with the dots its picture has. */
export const cardTitle = (name: string, digits?: string) => (digits ? `${name} ••${digits}` : name);
export const cardWord = inEvery<string>('cardWord', { 'en-IN': 'card', 'hi-IN': 'कार्ड', 'mr-IN': 'कार्ड' });
/** "HDFC card", in their language. A bank whose name says so already is left alone. */
export const bankCard = (bank: string, lang: Lang) => (/card/i.test(bank) ? bank : `${bank} ${cardWord[lang]}`);
