import { rupees } from '../core/format.ts';
import type { Lang } from '../core/types.ts';

/** What she says without the AI when they ask for something she never does, doesn't know, or that needs no answer. */
const en = {
  pays: 'I never send money or order anything, so nothing was paid. Your UPI app does that. I can show what it would leave in your month.',
  owed: 'I can’t keep track of what others owe you yet, and nothing was added. I can remind you to ask.',
  askFor: (who: string | undefined, n: number) => `Remind me on Sunday to ask ${who ?? 'them'} for ${rupees(n)}`,
  live: 'I can’t look that up. What I know is your payments, budgets, bills and goal.',
  sample: 'These payments are invented, so you can look around safely. In your own month they come from bank messages, bank emails, statements and what you tell me, and they stay on this phone.',
  own: 'These are your own payments. They come from bank messages, bank emails, statements and what you told me, and they stay on this phone.',
  leave: 'Okay. Nothing was changed.',
};
type Copy = typeof en;
const hi: Copy = {
  pays: 'मैं न पैसे भेजती हूँ, न ऑर्डर करती हूँ, इसलिए कुछ नहीं कटा। वह आपके UPI ऐप से होता है। मैं दिखा सकती हूँ कि उसके बाद महीने में कितना बचेगा।',
  owed: 'किससे कितने पैसे लेने हैं, इसका हिसाब मैं अभी नहीं रख सकती, और कुछ जोड़ा नहीं है। माँगने की याद दिला सकती हूँ।',
  askFor: (who, n) => `रविवार को ${who ?? 'उन'}${who ? ' ' : ''}से ${rupees(n)} माँगने की याद दिलाना`,
  live: 'यह मैं नहीं देख सकती। मुझे आपके पेमेंट, बजट, बिल और लक्ष्य पता हैं।',
  sample: 'ये पेमेंट बनाए हुए हैं, ताकि आप आराम से देख सकें। आपके अपने महीने में ये बैंक के मैसेज, बैंक के ईमेल, स्टेटमेंट और आपकी बताई बातों से आते हैं, और इसी फोन पर रहते हैं।',
  own: 'ये आपके ही पेमेंट हैं। ये बैंक के मैसेज, बैंक के ईमेल, स्टेटमेंट और आपकी बताई बातों से आए हैं, और इसी फोन पर रहते हैं।',
  leave: 'ठीक है। कुछ नहीं बदला।',
};
const mr: Copy = {
  pays: 'मी पैसे पाठवत नाही आणि ऑर्डरही करत नाही, त्यामुळे काहीच कापलं गेलं नाही. ते तुमच्या UPI ॲपमधून होतं. त्यानंतर महिन्यात किती उरेल ते मी दाखवू शकते.',
  owed: 'कोणाकडून किती पैसे यायचे आहेत याचा हिशोब मी अजून ठेवू शकत नाही, आणि काहीही जोडलेलं नाही. मागायची आठवण करून देऊ शकते.',
  askFor: (who, n) => `रविवारी ${who ?? 'त्यां'}${who ? ' ' : ''}कडे ${rupees(n)} मागायची आठवण कर`,
  live: 'हे मला पाहता येत नाही. मला तुमची पेमेंट्स, बजेट, बिलं आणि ध्येय माहीत आहेत.',
  sample: 'ही पेमेंट्स तयार केलेली आहेत, म्हणजे तुम्ही निश्चिंतपणे पाहू शकता. तुमच्या स्वतःच्या महिन्यात ती बँकेचे मेसेज, बँकेचे ईमेल, स्टेटमेंट आणि तुम्ही सांगितलेलं यातून येतात, आणि याच फोनवर राहतात.',
  own: 'ही तुमचीच पेमेंट्स आहेत. ती बँकेचे मेसेज, बँकेचे ईमेल, स्टेटमेंट आणि तुम्ही सांगितलेलं यातून आली आहेत, आणि याच फोनवर राहतात.',
  leave: 'ठीक आहे. काहीच बदललं नाही.',
};
export const cantCopy: Record<Lang, Copy> = { 'en-IN': en, 'hi-IN': hi, 'mr-IN': mr };
