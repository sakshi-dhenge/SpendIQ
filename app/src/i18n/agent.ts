import { longDate, rupees } from '../core/format.ts';
import type { Lang } from '../core/types.ts';
import { mr as joined } from './words.ts';

/** What Savvy says while she works, for what she did, and when only the phone can answer. */

const and = (xs: string[], word: string) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} ${word} ${xs.at(-1)}`);
const day = (key: string, lang: Lang) => longDate(new Date(`${key}T00:00:00`), lang);
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const en = {
  working: {
    look: 'Looking at your payments', lookAt: (names: string[]) => `Looking at ${and(names, 'and')}`, compare: 'Putting the two side by side', repeats: 'Looking at what comes back every month', odd: 'Looking for anything odd',
    forecast: 'Working out where the month is heading', work: 'Doing the sums', status: 'Checking what is left', bank: 'Checking your accounts', knows: 'Remembering what you told me', bills: 'Checking what is due',
    shops: (what: string) => `Asking the shops about ${what}`, food: 'Looking at your own orders', web: 'Reading about it', do: 'Getting that done', ready: 'Getting it ready', think: 'Thinking',
  },
  /** One line of how she got there, for each tool. */
  did: {
    look: (found: string) => `Looked at your payments: ${found}`, rows: (n: number) => `Read ${n === 1 ? 'one payment' : `${n} payments`}`, status: (found: string) => `Checked: ${found}`,
    shops: (names: string[]) => (names.length ? `Asked ${and(names, 'and')}` : 'Asked the shops, and none answered'), web: (sites: string[]) => (sites.length ? `Read ${and(sites, 'and')}` : 'Searched the web and found nothing to use'),
  },
  work: {
    emi: (p: number, r: number, n: number) => `${rupees(p)} at ${r}% a year, over ${n} months`,
    left: (e: number, r: number, n: number) => `${n} EMIs of ${rupees(e)} left, at ${r}% a year`,
    early: (x: number, n: number) => `Paying ${rupees(x)} now leaves ${n === 1 ? 'one EMI' : `${n} EMIs`}`,
    deposit: (p: number, r: number, n: number) => `${rupees(p)} at ${r}% a year, over ${n} months, with interest added every quarter`,
    saving: (p: number, n: number, r?: number, x?: number) => `${rupees(p)} a month over ${n} months${r ? ` at ${r}% a year` : ', with no interest counted'}${x ? `, and ${rupees(x)} already there` : ''}`,
    months: (left: number, p: number, r?: number) => `${rupees(left)} still needed, at ${rupees(p)} a month${r ? ` and ${r}% a year` : ''}`,
    price: (p: number, r: number, n: number) => `${rupees(p)} today, with prices rising ${r}% a year for ${n} months`,
  },
  done: {
    added: (n: number, what: string, on?: string) => `Added ${rupees(n)} for ${what}${on ? ` on ${day(on, 'en-IN')}` : ''}`, aside: (n: number, what: string) => `Kept ${rupees(n)} aside for ${what}`,
    moved: (n: number, from: string, to: string) => `Moved ${rupees(n)} from ${from} to ${to}`, limit: (what: string, n: number) => `${cap(what)} is ${rupees(n)} a month now`,
    goal: (name: string, n: number) => `Your goal is ${name}, ${rupees(n)}`, quiet: (what: string) => `I won’t bring up ${what}`, knows: 'I’ll remember that', note: (words: string) => `I’ll tell you: “${words}”`,
    watch: (what: string, n: number) => `I’ll tell you when ${what} reaches ${rupees(n)}`,
    remind: (what: string, on: string) => `${cap(what)}, ${day(on, 'en-IN')}`, share: 'Your message is ready', open: (site: string) => `Opens ${site}`,
  },
  share: { each: (n: number, what: string) => `Hi! Your share for ${what} is ${rupees(n)}.`, pay: (link: string) => `You can pay here: ${link}` },
  food: { title: 'Your own orders', none: 'You haven’t ordered from a food app yet, and I can’t see today’s menu prices.', say: 'These are your own orders. I can’t see today’s menu prices.' },
  noShop: 'No shop answered just now, so I have no price for it.',
  noWeb: 'I couldn’t find a page I trust for this.',
  /** Nothing could be worked out, and there is nothing to show. */
  sorry: 'I couldn’t work that one out just now. Ask me about your payments, your budgets or your goal.',
  unread: 'I can’t see that in your payments.',
  private: 'It’s on your screen.',
};
export type AgentCopy = typeof en;
const hi: AgentCopy = {
  working: {
    look: 'आपके पेमेंट देख रही हूँ', lookAt: (names) => `${and(names, 'और')} के पेमेंट देख रही हूँ`, compare: 'दोनों को साथ रखकर देख रही हूँ', repeats: 'हर महीने कटने वाले पेमेंट देख रही हूँ', odd: 'कुछ अजीब तो नहीं, देख रही हूँ',
    forecast: 'महीना कहाँ रुकेगा, हिसाब लगा रही हूँ', work: 'हिसाब लगा रही हूँ', status: 'कितना बाकी है, देख रही हूँ', bank: 'आपके खाते देख रही हूँ', knows: 'आपने जो बताया था, याद कर रही हूँ', bills: 'क्या कटने वाला है, देख रही हूँ',
    shops: (what) => `दुकानों से ${what} के दाम पूछ रही हूँ`, food: 'आपके अपने ऑर्डर देख रही हूँ', web: 'इसके बारे में पढ़ रही हूँ', do: 'कर रही हूँ', ready: 'तैयार कर रही हूँ', think: 'सोच रही हूँ',
  },
  did: {
    look: (found) => `आपके पेमेंट देखे: ${found}`, rows: (n) => `${n} पेमेंट पढ़े`, status: (found) => `देखा: ${found}`,
    shops: (names) => (names.length ? `${and(names, 'और')} से दाम पूछे` : 'दुकानों से पूछा, किसी ने जवाब नहीं दिया'), web: (sites) => (sites.length ? `${and(sites, 'और')} पर पढ़ा` : 'वेब पर देखा, भरोसे लायक कुछ नहीं मिला'),
  },
  work: {
    emi: (p, r, n) => `${rupees(p)} पर साल का ${r}%, ${n} महीने`,
    left: (e, r, n) => `${rupees(e)} की ${n} EMI बाकी, साल का ${r}%`,
    early: (x, n) => `अभी ${rupees(x)} भरने पर ${n} EMI बचेंगी`,
    deposit: (p, r, n) => `${rupees(p)} पर साल का ${r}%, ${n} महीने, ब्याज हर तिमाही जुड़ता है`,
    saving: (p, n, r, x) => `हर महीने ${rupees(p)}, ${n} महीने${r ? `, साल का ${r}%` : ', बिना ब्याज जोड़े'}${x ? `, और ${rupees(x)} पहले से` : ''}`,
    months: (left, p, r) => `${rupees(left)} और चाहिए, हर महीने ${rupees(p)}${r ? `, साल का ${r}%` : ''}`,
    price: (p, r, n) => `आज ${rupees(p)}, ${n} महीने तक दाम साल के ${r}% बढ़ें तो`,
  },
  done: {
    added: (n, what, on) => `${on ? `${day(on, 'hi-IN')} के खर्च में ` : ''}${what} के ${rupees(n)} जोड़ दिए`, aside: (n, what) => `${what} के लिए ${rupees(n)} अलग रख दिए`,
    moved: (n, from, to) => `${from} से ${rupees(n)} ${to} में डाल दिए`, limit: (what, n) => `${what} का बजट अब महीने का ${rupees(n)} है`,
    goal: (name, n) => `आपका लक्ष्य: ${name}, ${rupees(n)}`, quiet: (what) => `${what} की बात अब मैं खुद नहीं छेड़ूँगी`, knows: 'मैं याद रखूँगी', note: (words) => `मैं याद दिलाऊँगी: “${words}”`,
    watch: (what, n) => `${what} ${rupees(n)} तक पहुँचते ही बताऊँगी`,
    remind: (what, on) => `${what}, ${day(on, 'hi-IN')}`, share: 'आपका मैसेज तैयार है', open: (site) => `${site} खुलेगा`,
  },
  share: { each: (n, what) => `${what} में आपका हिस्सा ${rupees(n)} है।`, pay: (link) => `यहाँ से दे सकते हैं: ${link}` },
  food: { title: 'आपके अपने ऑर्डर', none: 'आपने अभी तक किसी फ़ूड ऐप से ऑर्डर नहीं किया है, और आज के मेन्यू के दाम मुझे नहीं दिखते।', say: 'ये आपके अपने ऑर्डर हैं। आज के मेन्यू के दाम मुझे नहीं दिखते।' },
  noShop: 'अभी किसी दुकान ने जवाब नहीं दिया, इसलिए इसका दाम मेरे पास नहीं है।',
  noWeb: 'इसके लिए भरोसे लायक पेज नहीं मिला।',
  sorry: 'यह अभी नहीं बता पाई। अपने पेमेंट, बजट या लक्ष्य के बारे में पूछिए।',
  unread: 'आपके पेमेंट में यह नहीं दिखा।',
  private: 'यह आपकी स्क्रीन पर है।',
};
const mr: AgentCopy = {
  working: {
    look: 'तुमची पेमेंट्स बघतेय', lookAt: (names) => `${and(names, 'आणि')} ची पेमेंट्स बघतेय`, compare: 'दोन्ही शेजारी ठेवून बघतेय', repeats: 'दर महिन्याला कापली जाणारी पेमेंट्स बघतेय', odd: 'काही वेगळं आहे का ते बघतेय',
    forecast: 'महिना कुठे थांबेल याचा हिशोब करतेय', work: 'हिशोब करतेय', status: 'किती उरलंय ते बघतेय', bank: 'तुमची खाती बघतेय', knows: 'तुम्ही सांगितलेलं आठवतेय', bills: 'काय कापलं जाणार आहे ते बघतेय',
    shops: (what) => `दुकानांना ${what} ची किंमत विचारतेय`, food: 'तुमच्याच ऑर्डर्स बघतेय', web: 'याबद्दल वाचतेय', do: 'करतेय', ready: 'तयार करतेय', think: 'विचार करतेय',
  },
  did: {
    look: (found) => `तुमची पेमेंट्स बघितली: ${found}`, rows: (n) => `${n} पेमेंट्स वाचली`, status: (found) => `बघितलं: ${found}`,
    shops: (names) => (names.length ? `${and(names, 'आणि')} ला किंमत विचारली` : 'दुकानांना विचारलं, कोणी उत्तर दिलं नाही'), web: (sites) => (sites.length ? `${and(sites, 'आणि')} वर वाचलं` : 'वेबवर बघितलं, विश्वास ठेवण्यासारखं काही मिळालं नाही'),
  },
  work: {
    emi: (p, r, n) => `${rupees(p)}, वर्षाला ${r}%, ${n} महिने`,
    left: (e, r, n) => `${rupees(e)} चे ${n} EMI बाकी, वर्षाला ${r}%`,
    early: (x, n) => `आता ${rupees(x)} भरले तर ${n} EMI उरतात`,
    deposit: (p, r, n) => `${rupees(p)}, वर्षाला ${r}%, ${n} महिने, व्याज दर तिमाहीला जमा`,
    saving: (p, n, r, x) => `दर महिन्याला ${rupees(p)}, ${n} महिने${r ? `, वर्षाला ${r}%` : ', व्याज न धरता'}${x ? `, आणि ${rupees(x)} आधीच आहेत` : ''}`,
    months: (left, p, r) => `अजून ${rupees(left)} हवेत, दर महिन्याला ${rupees(p)}${r ? `, वर्षाला ${r}%` : ''}`,
    price: (p, r, n) => `आज ${rupees(p)}, ${n} महिने किमती वर्षाला ${r}% वाढल्या तर`,
  },
  done: {
    added: (n, what, on) => `${on ? `${day(on, 'mr-IN')} च्या खर्चात ` : ''}${joined(what, 'साठी')} ${rupees(n)} जोडले`, aside: (n, what) => `${joined(what, 'साठी')} ${rupees(n)} बाजूला ठेवले`,
    moved: (n, from, to) => `${from} मधले ${rupees(n)} ${to} मध्ये टाकले`, limit: (what, n) => `${what} चं बजेट आता महिन्याला ${rupees(n)} आहे`,
    goal: (name, n) => `तुमचं ध्येय: ${name}, ${rupees(n)}`, quiet: (what) => `${what} चा विषय आता मी स्वतःहून काढणार नाही`, knows: 'मी लक्षात ठेवेन', note: (words) => `मी आठवण करून देईन: “${words}”`,
    watch: (what, n) => `${what} ${rupees(n)} पर्यंत पोहोचताच सांगेन`,
    remind: (what, on) => `${what}, ${day(on, 'mr-IN')}`, share: 'तुमचा मेसेज तयार आहे', open: (site) => `${site} उघडेल`,
  },
  share: { each: (n, what) => `${what} मधला तुमचा वाटा ${rupees(n)} आहे.`, pay: (link) => `इथून देता येतील: ${link}` },
  food: { title: 'तुमच्याच ऑर्डर्स', none: 'तुम्ही अजून कुठल्याही फूड ॲपवरून ऑर्डर केलेलं नाही, आणि आजच्या मेन्यूच्या किमती मला दिसत नाहीत.', say: 'या तुमच्याच ऑर्डर्स आहेत. आजच्या मेन्यूच्या किमती मला दिसत नाहीत.' },
  noShop: 'आत्ता कुठल्याही दुकानाने उत्तर दिलं नाही, त्यामुळे याची किंमत माझ्याकडे नाही.',
  noWeb: 'यासाठी विश्वास ठेवण्यासारखं पान मिळालं नाही.',
  sorry: 'हे आत्ता सांगता आलं नाही. तुमच्या पेमेंट्सबद्दल, बजेटबद्दल किंवा ध्येयाबद्दल विचारा.',
  unread: 'तुमच्या पेमेंट्समध्ये हे दिसलं नाही.',
  private: 'हे तुमच्या स्क्रीनवर आहे.',
};
export const agentCopy: Record<Lang, AgentCopy> = { 'en-IN': en, 'hi-IN': hi, 'mr-IN': mr };
