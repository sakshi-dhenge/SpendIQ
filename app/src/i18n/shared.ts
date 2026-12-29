import { rupees } from '../core/format.ts';
import { mr } from './words.ts';
import { inEvery } from './every.ts';

export const findProduct = (item: string, price?: number) => price ? `Find ${item} up to ${rupees(price)}` : `Find ${item}`;

export const shareCopy = inEvery('shareCopy', {
  'en-IN': {
    compare: (item: string, price?: number) => price ? `At ${rupees(price)} · Compare similar ${item}` : `Compare prices for ${item}`,
    lowest: 'That’s the lowest I found.',
    others: (n: number, shop: string) => `The nearest is ${rupees(n)} at ${shop}.`,
    less: (n: number) => `That’s ${rupees(n)} less than the price you shared.`,
    ask: 'What are you looking at, and how much is it?',
  },
  'hi-IN': {
    compare: (item: string, price?: number) => price ? `${rupees(price)} में · ऐसे ही ${item} के दाम` : `${item} के दाम`,
    lowest: 'इससे कम कहीं नहीं मिला।',
    others: (n: number, shop: string) => `सबसे पास का दाम ${shop} पर ${rupees(n)} है।`,
    less: (n: number) => `आपने जो दाम भेजा था, उससे ${rupees(n)} कम।`,
    ask: 'क्या देख रहे हैं और कितने का है?',
  },
  'mr-IN': {
    compare: (item: string, price?: number) => price ? `${rupees(price)} मध्ये · अशाच ${mr(item, 'च्या')} किमती` : `${mr(item, 'च्या')} किमती`,
    lowest: 'यापेक्षा कमी कुठेच मिळालं नाही.',
    others: (n: number, shop: string) => `सगळ्यात जवळची किंमत ${mr(shop, 'वर')} ${rupees(n)} आहे.`,
    less: (n: number) => `तुम्ही पाठवलेल्या किमतीपेक्षा ${rupees(n)} कमी.`,
    ask: 'काय बघताय आणि किंमत किती आहे?',
  },
});
