import { clock, exactly, longDate, rupees } from '../core/format.ts';
import type { Lang } from '../core/types.ts';
import { mr as joined, type CategoryWords } from './words.ts';

/** What Savvy says while she works, for what she did, and when only the phone can answer. */

const and = (xs: string[], word: string) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} ${word} ${xs.at(-1)}`);
const day = (key: string, lang: Lang) => longDate(new Date(`${key}T00:00:00`), lang);
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const en = {
  opening: {
    charges: 'Repeat charges', payments: 'Related payments', changed: 'This has changed since the alert',
    month: (c: CategoryWords) => `${c.name} this month`,
    over: (c: CategoryWords, n: number) => `${c.name} went ${rupees(n)} over`,
    room: (c: CategoryWords) => `${c.name} has room for it.`,
    move: (n: number, from: CategoryWords, to: CategoryWords) => `Move ${rupees(n)} from ${from.name} to ${to.name}`,
    why: (c: CategoryWords) => `Why is ${c.inline} over?`,
    stop: (name: string) => `How do I stop ${name}?`, keep: 'Is it worth keeping?', enough: 'Do I have enough for it?', less: 'How could I spend less on this?',
    typical: (name: string, group: string, amount: number) => `${group}, mostly. ${rupees(amount)} of what you spent on ${name}s this month went there.`,
    weekday: (name: string) => `${name}s this month`,
  },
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
    several: (n: number) => `Added ${n} payments`, just: 'added just now', amended: (what: string, n: number, was: number) => `${cap(what)} is ${rupees(n)} now, not ${rupees(was)}`,
    added: (n: number, what: string, on?: string) => `Added ${rupees(n)} for ${what}${on ? ` on ${day(on, 'en-IN')}` : ''}`, aside: (n: number, what: string) => `Kept ${rupees(n)} aside for ${what}`,
    moved: (n: number, from: CategoryWords, to: CategoryWords) => `Moved ${rupees(n)} from ${from.name} to ${to.name}`, limit: (what: CategoryWords, n: number) => `${cap(what.name)} is ${rupees(n)} a month now`,
    goal: (name: string, n: number) => `Your goal is ${name}, ${rupees(n)}`, quiet: (what: string | CategoryWords) => `I won’t bring up ${typeof what === 'string' ? what : what.inline}`, knows: 'I’ll remember that', note: (words: string) => `I’ll tell you: “${words}”`,
    watch: (what: string, n: number) => `I’ll tell you when ${what} reaches ${rupees(n)}`,
    remind: (on: string, at?: Date) => `${day(on, 'en-IN')}${at ? `, ${clock(at, 'en-IN')}` : ''}`,
    back: (line: string) => `Taken back: ${line}`, nothing: 'There’s nothing here to take back.', share: 'Your message is ready', open: (site: string) => `Opens ${site}`,
  },
  each: 'Each of you pays', puts: 'You’d put in', grows: 'It could become', whichCard: { best: (card: string, percent: number, most?: number) => `**${card}** gives the most back here: ${percent}%${most ? `, up to ${rupees(most)} a month` : ''}.`, none: 'None of your cards gives anything back here, so UPI is as good.', bill: 'Pay your card bill first. Until then, UPI is better than any card.' },
  share: { each: (n: number, what: string) => `Hi! Your share for ${what} is ${exactly(n)}.`, pay: (link: string) => `You can pay here: ${link}` },
  food: { title: 'Your own orders', none: 'You haven’t ordered from a food app yet, and I can’t see today’s menu prices.', say: 'These are your own orders. I can’t see today’s menu prices.' },
  /** The way out of a regular charge. */
  stop: { page: (what: string) => `${what}’s own cancel page`, unseen: (what: string) => `I don’t see a regular payment to **${what}** in your month. If you pay for it another way, its own page is where it stops.`,
    go: (what: string) => `Take me to cancel ${what}`, next: (n: string, date: string) => `${n} goes next on ${date}`, say: (what: string, n: string, date: string) => `You can cancel **${what}** from here. Do it before ${date}, when the next ${n} goes.` },
  noShop: 'No shop answered just now, so I have no price for it.',
  noWeb: 'I couldn’t find a page I trust for this.',
  /** Nothing could be worked out, and there is nothing to show. */
  noReply: 'The answer didn’t arrive. Tap your question to try again.',
  privateNames: 'I can’t reveal the names behind private tags. You can ask about a specific payment.',
  repeatList: 'I haven’t added anything. Could you say each item with its price?',
  sorry: 'I can’t answer that one right now. I can still tell you about your payments, budgets and goal.',
  /** This copy of the app has no AI behind it, as in the web demo. */
  noAI: 'That one needs my AI, and this demo runs without it. Ask me about the payments, the budgets or the goal.',
  unread: 'I can’t see that in your payments.',
  private: 'It’s on your screen.',
};
export type AgentCopy = typeof en;
const hi: AgentCopy = {
  opening: {
    charges: 'बार-बार होने वाले पेमेंट', payments: 'इससे जुड़े पेमेंट', changed: 'इस सूचना के बाद हिसाब बदल गया है',
    month: c => `इस महीने ${c.on} खर्च`,
    over: (c, n) => `${c.budgetOf} से ${rupees(n)} ज़्यादा खर्च हुए`,
    room: c => `${c.budgetOf} में इतनी जगह है।`,
    move: (n, from, to) => `${from.budgetOf} से ${rupees(n)} ${to.budgetOf} में डाल दीजिए`,
    why: c => `${c.on} बजट से ज़्यादा खर्च क्यों हुआ?`,
    stop: name => `${name} कैसे बंद करूँ?`, keep: 'इसे रखना ठीक रहेगा?', enough: 'क्या इसके लिए मेरे पास काफ़ी पैसे हैं?', less: 'इस पर खर्च कैसे कम हो सकता है?',
    typical: (name, group, amount) => `सबसे ज़्यादा ${group}। इस महीने ${name} के खर्च में से ${rupees(amount)} इसी पर गए।`,
    weekday: name => `इस महीने हर ${name} का खर्च`,
  },
  working: {
    look: 'आपके पेमेंट देख रही हूँ', lookAt: (names) => `${and(names, 'और')} के पेमेंट देख रही हूँ`, compare: 'दोनों को साथ रखकर देख रही हूँ', repeats: 'हर महीने कटने वाले पेमेंट देख रही हूँ', odd: 'कुछ अजीब तो नहीं, देख रही हूँ',
    forecast: 'महीना कहाँ रुकेगा, हिसाब लगा रही हूँ', work: 'हिसाब लगा रही हूँ', status: 'कितना बाकी है, देख रही हूँ', bank: 'आपके खाते देख रही हूँ', knows: 'आपने जो बताया था, याद कर रही हूँ', bills: 'क्या कटने वाला है, देख रही हूँ',
    shops: (what) => `दुकानों से ${what} के दाम पूछ रही हूँ`, food: 'आपके अपने ऑर्डर देख रही हूँ', web: 'इसके बारे में पढ़ रही हूँ', do: 'कर रही हूँ', ready: 'तैयार कर रही हूँ', think: 'सोच रही हूँ',
  },
  did: {
    look: (found) => `आपके पेमेंट देखे: ${found}`, rows: (n) => `${n} ${n === 1 ? 'पेमेंट पढ़ा' : 'पेमेंट पढ़े'}`, status: (found) => `देखा: ${found}`,
    shops: (names) => (names.length ? `${and(names, 'और')} से दाम पूछे` : 'दुकानों से पूछा, किसी ने जवाब नहीं दिया'), web: (sites) => (sites.length ? `${and(sites, 'और')} पर पढ़ा` : 'वेब पर देखा, भरोसे लायक कुछ नहीं मिला'),
  },
  work: {
    emi: (p, r, n) => `${rupees(p)} पर साल का ${r}%, ${n} महीने`,
    left: (e, r, n) => `${rupees(e)} की ${n} EMI बाकी, साल का ${r}%`,
    early: (x, n) => `अभी ${rupees(x)} भरने पर ${n} ${n === 1 ? 'EMI बचेगी' : 'EMI बचेंगी'}`,
    deposit: (p, r, n) => `${rupees(p)} पर साल का ${r}%, ${n} महीने, ब्याज हर तिमाही जुड़ता है`,
    saving: (p, n, r, x) => `हर महीने ${rupees(p)}, ${n} महीने${r ? `, साल का ${r}%` : ', बिना ब्याज जोड़े'}${x ? `, और ${rupees(x)} पहले से` : ''}`,
    months: (left, p, r) => `${rupees(left)} और चाहिए, हर महीने ${rupees(p)}${r ? `, साल का ${r}%` : ''}`,
    price: (p, r, n) => `आज ${rupees(p)}, ${n} महीने तक दाम साल के ${r}% बढ़ें तो`,
  },
  done: {
    several: (n) => `${n} पेमेंट जोड़ दिए`, just: 'अभी जोड़े', amended: (what, n, was) => `${what}: ${rupees(was)} की जगह ${rupees(n)} कर दिया`,
    added: (n, what, on) => `${on ? `${day(on, 'hi-IN')} के खर्च में ` : ''}${what} के ${rupees(n)} जोड़ दिए`, aside: (n, what) => `${what} के लिए ${rupees(n)} अलग रख दिए`,
    moved: (n, from, to) => `${from.budgetOf} से ${rupees(n)} ${to.budgetOf} में डाल दिए`, limit: (what, n) => `${what.budget} अब महीने का ${rupees(n)} है`,
    goal: (name, n) => `आपका लक्ष्य: ${name}, ${rupees(n)}`, quiet: (what) => `${typeof what === 'string' ? what : what.owner} की बात अब मैं खुद नहीं छेड़ूँगी`, knows: 'मैं याद रखूँगी', note: (words) => `मैं याद दिलाऊँगी: “${words}”`,
    watch: (what, n) => `${what} ${rupees(n)} तक पहुँचते ही बताऊँगी`,
    remind: (on, at) => `${day(on, 'hi-IN')}${at ? `, ${clock(at, 'hi-IN')}` : ''}`,
    back: (line) => `वापस ले लिया: ${line}`, nothing: 'यहाँ वापस लेने को कुछ नहीं है।', share: 'आपका मैसेज तैयार है', open: (site) => `${site} खुलेगा`,
  },
  each: 'हर एक का हिस्सा', puts: 'आप जमा करेंगे', grows: 'इतना हो सकता है', whichCard: { best: (card, percent, most) => `यहाँ सबसे ज़्यादा **${card}** से वापस मिलता है: ${percent}%${most ? `, महीने में ${rupees(most)} तक` : ''}।`, none: 'आपके किसी कार्ड से यहाँ कुछ वापस नहीं मिलता, इसलिए UPI भी उतना ही अच्छा है।', bill: 'पहले कार्ड का बिल भर दीजिए। तब तक किसी भी कार्ड से UPI बेहतर है।' },
  share: { each: (n, what) => `${what} में आपका हिस्सा ${exactly(n)} है।`, pay: (link) => `यहाँ से दे सकते हैं: ${link}` },
  food: { title: 'आपके अपने ऑर्डर', none: 'आपने अभी तक किसी फ़ूड ऐप से ऑर्डर नहीं किया है, और आज के मेन्यू के दाम मुझे नहीं दिखते।', say: 'ये आपके अपने ऑर्डर हैं। आज के मेन्यू के दाम मुझे नहीं दिखते।' },
  stop: { page: (what) => `${what} का अपना कैंसल पेज`, unseen: (what) => `आपके महीने में **${what}** का नियमित पेमेंट नहीं दिखता। पैसे किसी और तरह से जाते हों, तो वह इसके अपने पेज पर बंद होगा।`,
    go: (what) => `${what} बंद करने चलें`, next: (n, date) => `${date} को अगले ${n} जाएँगे`, say: (what, n, date) => `**${what}** यहीं से बंद हो सकता है। ${date} से पहले कर लीजिए, तब अगले ${n} नहीं जाएँगे।` },
  noShop: 'अभी किसी दुकान ने जवाब नहीं दिया, इसलिए इसका दाम मेरे पास नहीं है।',
  noWeb: 'इसके लिए भरोसे लायक पेज नहीं मिला।',
  noReply: 'जवाब नहीं आया। फिर से पूछने के लिए अपने सवाल पर टैप कीजिए।',
  privateNames: 'मैं निजी टैग के पीछे के नाम नहीं बता सकती। किसी खास पेमेंट के बारे में पूछिए।',
  repeatList: 'मैंने कुछ नहीं जोड़ा। हर चीज़ के साथ उसकी कीमत बताइए।',
  sorry: 'इसका जवाब अभी नहीं दे पा रही। आपके पेमेंट, बजट और लक्ष्य के बारे में बता सकती हूँ।',
  noAI: 'इसके लिए मेरा AI चाहिए, और यह डेमो उसके बिना चल रहा है। पेमेंट, बजट या लक्ष्य के बारे में पूछिए।',
  unread: 'आपके पेमेंट में यह नहीं दिखा।',
  private: 'यह आपकी स्क्रीन पर है।',
};
const mr: AgentCopy = {
  opening: {
    charges: 'नियमित पेमेंट्स', payments: 'यासंबंधीची पेमेंट्स', changed: 'सूचना आल्यापासून हिशोब बदलला आहे',
    month: c => `या महिन्यात ${c.on} खर्च`,
    over: (c, n) => `${c.budgetOf}पेक्षा ${rupees(n)} जास्त खर्च झाला`,
    room: c => `${c.budgetOf}मध्ये तेवढे पैसे आहेत.`,
    move: (n, from, to) => `${from.budgetOf}मधून ${rupees(n)} ${to.budgetOf}मध्ये टाका`,
    why: c => `${c.on} बजेटपेक्षा जास्त खर्च का झाला?`,
    stop: name => `${name} कसं बंद करू?`, keep: 'हे ठेवणं योग्य आहे का?', enough: 'यासाठी माझ्याकडे पुरेसे पैसे आहेत का?', less: 'यावरचा खर्च कसा कमी करता येईल?',
    typical: (name, group, amount) => `सगळ्यात जास्त ${group}. या महिन्यात ${name}च्या खर्चापैकी ${rupees(amount)} यावर गेले.`,
    weekday: name => `या महिन्यातला ${name}चा खर्च`,
  },
  working: {
    look: 'तुमची पेमेंट्स बघतेय', lookAt: (names) => `${and(names, 'आणि')} ची पेमेंट्स बघतेय`, compare: 'दोन्ही शेजारी ठेवून बघतेय', repeats: 'दर महिन्याला कापली जाणारी पेमेंट्स बघतेय', odd: 'काही वेगळं आहे का ते बघतेय',
    forecast: 'महिना कुठे थांबेल याचा हिशोब करतेय', work: 'हिशोब करतेय', status: 'किती उरलंय ते बघतेय', bank: 'तुमची खाती बघतेय', knows: 'तुम्ही सांगितलेलं आठवतेय', bills: 'काय कापलं जाणार आहे ते बघतेय',
    shops: (what) => `दुकानांना ${what} ची किंमत विचारतेय`, food: 'तुमच्याच ऑर्डर्स बघतेय', web: 'याबद्दल वाचतेय', do: 'करतेय', ready: 'तयार करतेय', think: 'विचार करतेय',
  },
  did: {
    look: (found) => `तुमची पेमेंट्स बघितली: ${found}`, rows: (n) => `${n} ${n === 1 ? 'पेमेंट वाचलं' : 'पेमेंट्स वाचली'}`, status: (found) => `बघितलं: ${found}`,
    shops: (names) => (names.length ? `${and(names, 'आणि')} ला किंमत विचारली` : 'दुकानांना विचारलं, कोणी उत्तर दिलं नाही'), web: (sites) => (sites.length ? `${and(sites, 'आणि')} वर वाचलं` : 'वेबवर बघितलं, विश्वास ठेवण्यासारखं काही मिळालं नाही'),
  },
  work: {
    emi: (p, r, n) => `${rupees(p)}, वर्षाला ${r}%, ${n} महिने`,
    left: (e, r, n) => `${rupees(e)} चे ${n} EMI बाकी, वर्षाला ${r}%`,
    early: (x, n) => `आता ${rupees(x)} भरले तर ${n} ${n === 1 ? 'EMI उरतो' : 'EMI उरतात'}`,
    deposit: (p, r, n) => `${rupees(p)}, वर्षाला ${r}%, ${n} महिने, व्याज दर तिमाहीला जमा`,
    saving: (p, n, r, x) => `दर महिन्याला ${rupees(p)}, ${n} महिने${r ? `, वर्षाला ${r}%` : ', व्याज न धरता'}${x ? `, आणि ${rupees(x)} आधीच आहेत` : ''}`,
    months: (left, p, r) => `अजून ${rupees(left)} हवेत, दर महिन्याला ${rupees(p)}${r ? `, वर्षाला ${r}%` : ''}`,
    price: (p, r, n) => `आज ${rupees(p)}, ${n} महिने किमती वर्षाला ${r}% वाढल्या तर`,
  },
  done: {
    several: (n) => `${n} पेमेंट्स जोडली`, just: 'आत्ता जोडली', amended: (what, n, was) => `${what}: ${rupees(was)} ऐवजी ${rupees(n)} केले`,
    added: (n, what, on) => `${on ? `${day(on, 'mr-IN')} च्या खर्चात ` : ''}${joined(what, 'साठी')} ${rupees(n)} जोडले`, aside: (n, what) => `${joined(what, 'साठी')} ${rupees(n)} बाजूला ठेवले`,
    moved: (n, from, to) => `${from.budgetOf}मधले ${rupees(n)} ${to.budgetOf}मध्ये टाकले`, limit: (what, n) => `${what.budget} आता महिन्याला ${rupees(n)} आहे`,
    goal: (name, n) => `तुमचं ध्येय: ${name}, ${rupees(n)}`, quiet: (what) => `${typeof what === 'string' ? joined(what, 'चा') : `${what.budgetOf}चा`} विषय आता मी स्वतःहून काढणार नाही`, knows: 'मी लक्षात ठेवेन', note: (words) => `मी आठवण करून देईन: “${words}”`,
    watch: (what, n) => `${what} ${rupees(n)} पर्यंत पोहोचताच सांगेन`,
    remind: (on, at) => `${day(on, 'mr-IN')}${at ? `, ${clock(at, 'mr-IN')}` : ''}`,
    back: (line) => `मागे घेतलं: ${line}`, nothing: 'इथे मागे घेण्यासारखं काही नाही.', share: 'तुमचा मेसेज तयार आहे', open: (site) => `${site} उघडेल`,
  },
  each: 'प्रत्येकाचा वाटा', puts: 'तुम्ही जमा कराल', grows: 'इतकं होऊ शकतं', whichCard: { best: (card, percent, most) => `इथे सगळ्यात जास्त **${card}** वर परत मिळतं: ${percent}%${most ? `, महिन्याला ${rupees(most)} पर्यंत` : ''}.`, none: 'तुमच्या कोणत्याही कार्डवर इथे काही परत मिळत नाही, त्यामुळे UPI तितकंच चांगलं.', bill: 'आधी कार्डचं बिल भरा. तोपर्यंत कोणत्याही कार्डपेक्षा UPI बरं.' },
  share: { each: (n, what) => `${what} मधला तुमचा वाटा ${exactly(n)} आहे.`, pay: (link) => `इथून देता येतील: ${link}` },
  food: { title: 'तुमच्याच ऑर्डर्स', none: 'तुम्ही अजून कुठल्याही फूड ॲपवरून ऑर्डर केलेलं नाही, आणि आजच्या मेन्यूच्या किमती मला दिसत नाहीत.', say: 'या तुमच्याच ऑर्डर्स आहेत. आजच्या मेन्यूच्या किमती मला दिसत नाहीत.' },
  stop: { page: (what) => `${what} चं स्वतःचं कॅन्सल पेज`, unseen: (what) => `तुमच्या महिन्यात **${what}** चं नियमित पेमेंट दिसत नाही. पैसे दुसऱ्या मार्गाने जात असतील, तर ते त्याच्या स्वतःच्या पेजवर बंद होईल.`,
    go: (what) => `${what} बंद करायला चला`, next: (n, date) => `${joined(date, 'ला')} पुढचे ${n} जातील`, say: (what, n, date) => `**${what}** इथूनच बंद करता येईल. ${joined(date, 'च्या')} आधी करा, म्हणजे पुढचे ${n} जाणार नाहीत.` },
  noShop: 'आत्ता कुठल्याही दुकानाने उत्तर दिलं नाही, त्यामुळे याची किंमत माझ्याकडे नाही.',
  noWeb: 'यासाठी विश्वास ठेवण्यासारखं पान मिळालं नाही.',
  noReply: 'उत्तर आलं नाही. पुन्हा विचारण्यासाठी तुमच्या प्रश्नावर टॅप करा.',
  privateNames: 'मी खासगी टॅगमागची नावं सांगू शकत नाही. एखाद्या पेमेंटबद्दल विचारा.',
  repeatList: 'मी काहीही जोडलं नाही. प्रत्येक वस्तूसोबत तिची किंमत सांगाल का?',
  sorry: 'हे आत्ता सांगता आलं नाही. तुमच्या पेमेंट्सबद्दल, बजेटबद्दल किंवा ध्येयाबद्दल विचारा.',
  noAI: 'त्यासाठी माझं AI लागतं, आणि हा डेमो त्याशिवाय चालतोय. पेमेंट्स, बजेट किंवा ध्येयाबद्दल विचारा.',
  unread: 'तुमच्या पेमेंट्समध्ये हे दिसलं नाही.',
  private: 'हे तुमच्या स्क्रीनवर आहे.',
};
export const agentCopy: Record<Lang, AgentCopy> = { 'en-IN': en, 'hi-IN': hi, 'mr-IN': mr };
