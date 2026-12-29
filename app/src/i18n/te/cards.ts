import { rupees } from '../../core/format.ts';
import type { cardWord as Word, cardsCopy as Copy } from '../cards.ts';
import { te } from './ends.ts';

export const cardWord: (typeof Word)['en-IN'] = 'కార్డ్';
export const cardsCopy: (typeof Copy)['en-IN'] = {
  pay: (card, back) => `${te(card, 'తో')} కట్టండి. సుమారు ${rupees(back)} తిరిగి వస్తుంది.`,
  which: (bank) => `ఇది ఏ ${bank}?`,
  whichNote: 'అప్పుడు అది ఏం తిరిగి ఇస్తుందో చెప్పగలను.',
  other: 'వేరేది', another: (bank) => `వేరే ${bank}`, unknown: 'ఇది ఏం తిరిగి ఇస్తుందో నాకు తెలియదు.',
  gives: 'ఇది తిరిగి ఇచ్చేది',
  where: { online: 'ఆన్‌లైన్', shops: 'షాపుల్లో', eat: 'ఫుడ్, కిరాణా', rest: 'మిగతావన్నీ' },
  upTo: (n) => `నెలకి ${rupees(n)} దాకా`, from: (n) => `${rupees(n)} నుంచి ఆర్డర్లకి`,
  none: 'మీరు కొనే చోట్ల అదనంగా ఏమీ లేదు.',
  source: (site, when, bank) => (bank ? `${site} నుంచి, ${te(when, 'లో')} చూసింది.` : `${site} నుంచి, బ్యాంక్ నుంచి కాదు. ${te(when, 'లో')} చూసింది.`),
};
