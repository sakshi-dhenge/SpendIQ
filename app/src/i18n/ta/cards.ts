import type { cardsCopy as Copy, cardWord as Word } from '../cards.ts';
import { rupees } from '../../core/format.ts';

export const cardsCopy: (typeof Copy)['en-IN'] = {
  pay: (card, back) => `${card} மூலம் கட்டினால் சுமார் ${rupees(back)} திரும்ப வரும்.`,
  which: (bank) => `இது எந்த ${bank} கார்டு?`,
  whichNote: 'அப்போது எவ்வளவு திரும்பத் தரும் என்று சொல்ல முடியும்.',
  other: 'வேறு ஒன்று', another: (bank) => `வேறு ${bank} கார்டு`, unknown: 'இது எவ்வளவு திரும்பத் தரும் என்று எனக்குத் தெரியாது.',
  gives: 'இது திரும்பத் தருவது',
  where: { online: 'ஆன்லைன்', shops: 'கடைகளில்', eat: 'சாப்பாடு, மளிகை', rest: 'மற்ற எல்லாம்' },
  upTo: (n) => `மாதம் ${rupees(n)} வரை`, from: (n) => `${rupees(n)} அல்லது அதற்கு மேல் ஆர்டர் செய்தால்`,
  none: 'நீங்கள் வாங்கும் இடங்களில் கூடுதலாக எதுவும் இல்லை.',
  source: (site, when, bank) => (bank ? `தகவல்: ${site}, பார்த்தது ${when}.` : `தகவல் ${site} தளத்திலிருந்து, பேங்க்கிலிருந்து அல்ல. பார்த்தது ${when}.`),
};
export const cardWord: (typeof Word)['en-IN'] = 'கார்டு';
