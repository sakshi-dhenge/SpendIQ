import { rupees } from '../core/format.ts';
import type { Lang } from '../core/types.ts';
import { mr } from './words.ts';

/** Short questions about the fixed parts of a month: the rent, the pay, and whether the money lasts. */
const en = {
  rent: { after: 'goes every month, likely your rent', next: (date: string) => `The next is around ${date}.`, share: (percent: number) => `That is ${percent}% of your pay.`, none: 'I haven’t seen a rent payment yet.', noneText: 'It shows up here after it was paid twice.' },
  pay: { after: 'is your pay in a month', leaves: (n: number) => `A usual month leaves ${rupees(n)} of it.`, short: (n: number) => `A usual month takes ${rupees(n)} more than that.`, none: 'I don’t know your pay yet.', noneText: 'Add it in What I know about you, and I can plan your months.' },
  lasts: {
    yes: 'Yes, it lasts till payday.', yesMonth: 'Yes, it lasts the month.', no: (n: number) => `Not quite: ${rupees(n)} is missing.`,
    due: (n: number, date: string) => `${rupees(n)} of bills and regular payments leave before ${date}.`, nothing: (date: string) => `No bill leaves before ${date}.`,
    stays: (n: number) => `After those and your budgets, ${rupees(n)} stays in the bank.`, extra: (n: number) => `After your card, what renews and your budgets, ${rupees(n)} stays in the bank.`,
    cut: 'Spend less than the budgets allow, and pay the bills first.',
  },
};
type Copy = typeof en;
const hi: Copy = {
  rent: { after: 'हर महीने जाते हैं, शायद किराया', next: (date) => `अगला ${date} के आसपास।`, share: (percent) => `यह आपकी सैलरी का ${percent}% है।`, none: 'अभी तक किराए का कोई पेमेंट नहीं दिखा।', noneText: 'दो बार देने के बाद यह यहाँ दिखने लगेगा।' },
  pay: { after: 'महीने की सैलरी है', leaves: (n) => `आम महीने में इसमें से ${rupees(n)} बचते हैं।`, short: (n) => `आम महीने में इससे ${rupees(n)} ज़्यादा खर्च होते हैं।`, none: 'आपकी सैलरी अभी पता नहीं है।', noneText: '“मैं आपके बारे में क्या जानती हूँ” में जोड़ दीजिए, फिर मैं महीने का प्लान बना सकूँगी।' },
  lasts: {
    yes: 'हाँ, सैलरी तक चल जाएगा।', yesMonth: 'हाँ, महीना चल जाएगा।', no: (n) => `पूरा नहीं पड़ेगा: ${rupees(n)} कम हैं।`,
    due: (n, date) => `${date} से पहले ${rupees(n)} के बिल और तय पेमेंट जाएँगे।`, nothing: (date) => `${date} से पहले कोई बिल नहीं है।`,
    stays: (n) => `इनके और बजट के बाद बैंक में ${rupees(n)} बचेंगे।`, extra: (n) => `कार्ड, रिन्यू होने वाली चीज़ों और बजट के बाद बैंक में ${rupees(n)} बचेंगे।`,
    cut: 'बजट से कम खर्च कीजिए, और बिल सबसे पहले भरिए।',
  },
};
const mrCopy: Copy = {
  rent: { after: 'दर महिन्याला जातात, बहुतेक भाडं', next: (date) => `पुढचं ${mr(date, 'च्या')} आसपास.`, share: (percent) => `हे तुमच्या पगाराच्या ${percent}% आहे.`, none: 'भाड्याचं पेमेंट अजून दिसलं नाही.', noneText: 'दोनदा दिल्यावर ते इथे दिसेल.' },
  pay: { after: 'हा महिन्याचा पगार आहे', leaves: (n) => `नेहमीच्या महिन्यात त्यातले ${rupees(n)} उरतात.`, short: (n) => `नेहमीच्या महिन्यात त्यापेक्षा ${rupees(n)} जास्त खर्च होतात.`, none: 'तुमचा पगार अजून माहीत नाही.', noneText: '“मला तुमच्याबद्दल काय माहीत आहे” मध्ये तो टाका, मग मी महिन्याचा प्लॅन करू शकेन.' },
  lasts: {
    yes: 'हो, पगारापर्यंत पुरतील.', yesMonth: 'हो, महिनाभर पुरतील.', no: (n) => `पूर्ण पुरणार नाहीत: ${rupees(n)} कमी आहेत.`,
    due: (n, date) => `${mr(date, 'पूर्वी')} ${rupees(n)} ची बिलं आणि ठरलेली पेमेंट्स जातील.`, nothing: (date) => `${mr(date, 'पूर्वी')} कोणतंही बिल नाही.`,
    stays: (n) => `ती आणि बजेट वजा केल्यावर बँकेत ${rupees(n)} उरतील.`, extra: (n) => `कार्ड, रिन्यू होणारी पेमेंट्स आणि बजेट वजा केल्यावर बँकेत ${rupees(n)} उरतील.`,
    cut: 'बजेटपेक्षा कमी खर्च करा, आणि बिलं आधी भरा.',
  },
};
export const plainFactCopy: Record<Lang, Copy> = { 'en-IN': en, 'hi-IN': hi, 'mr-IN': mrCopy };
