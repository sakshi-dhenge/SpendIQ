import { rupees } from '../core/format.ts';
import type { Lang } from '../core/types.ts';
import { mr, type CategoryWords as W } from './words.ts';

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
  over: { none: 'None of your budgets is over.', after: 'over budget this month', left: (name: string, n: number) => `${name}: ${rupees(n)} left`, by: (name: string, n: number) => `${name}: ${rupees(n)} over` },
  onCard: { after: 'of your spending went on a card this month', none: 'Nothing was spent on a card this month.', made: (n: number, rows: string) => `${n === 1 ? 'One payment' : `${n} payments`}: ${rows}.` },
  newEmi: { after: 'a month would go to EMIs', aYear: (n: number) => `a month for a year, which is ${rupees(n)} before any interest`, others: (n: number) => `${rupees(n)} a month goes to other EMIs already.`, already: (n: number) => `${rupees(n)} of that goes already.`, fits: (left: number) => `A usual month would still have ${rupees(left)} over after it.`, short: (n: number) => `That is ${rupees(n)} more than a usual month has over.` },
  aDay: { after: 'a day on average this month', before: 'a day on average last month', from: (spent: number, days: number, n: number) => `${rupees(spent)} over ${days} ${days === 1 ? 'day' : 'days'}, in ${n} ${n === 1 ? 'payment' : 'payments'}. Days differ a lot, so the month tells you more.` },
  cushion: { range: (low: number, high: number) => `${rupees(low)} to ${rupees(high)}`, after: 'is a good emergency fund for you', from: (month: number) => `That is three to six of your usual months, at about ${rupees(month)} each with bills and EMIs. Keep it in the bank or an FD, where you can reach it.` },
  arrived: { title: 'I don’t keep track of when your pay arrives.', text: (n: number) => `It is ${rupees(n)} a month, as far as I know.` },
  due: { after: (date: string) => `due by ${date}`, none: (date: string) => `Nothing regular is due by ${date}.`, card: 'Card bill', cardNext: (n: number, date: string) => `The card bill, ${rupees(n)}, is due on ${date}.` },
  remindCard: (date: string) => `Pay the card bill by ${date}`, remindBill: (name: string, date: string) => `${name}, due on ${date}`,
  topBill: { card: 'the card bill', after: (name: string) => `for ${name}, the biggest one coming`, on: (date: string) => `It is due on ${date}.`, then: (name: string, n: number) => `After it comes ${name}, ${rupees(n)}.` },
  year: 'subscriptions for a year',
  charged: { after: (n: number) => `charged this month, ${n} ${n === 1 ? 'subscription' : 'subscriptions'}`, none: 'No subscription was charged this month.', line: (name: string, n: number, date: string) => `${name}, ${rupees(n)}, on ${date}`, next: (name: string, n: number, date: string) => `Still to come: ${name}, ${rupees(n)}, around ${date}.` },
  nextOne: { after: (name: string) => `goes to ${name} each time`, next: (date: string) => `The next one is around ${date}.`, all: (n: number) => `in ${n} regular payments`, line: (name: string, n: number, date: string) => `${name}, ${rupees(n)}, next around ${date}` },
  ifLimit: { left: (w: W) => `would be left ${w.for}`, over: (w: W) => `over: ${w.inline} has already passed that`, spent: (n: number) => `${rupees(n)} is spent so far.`, stays: (n: number) => `The budget stays ${rupees(n)} until you ask me to change it.` },
  skipped: { after: (w: W) => `kept by skipping ${w.inline} this month`, none: (w: W) => `None of it was ${w.inline}.`, line: (item: string, n: number) => `${item}, ${rupees(n)}` },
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
  over: { none: 'कोई बजट पार नहीं हुआ है।', after: 'इस महीने बजट से ज़्यादा', left: (name, n) => `${name}: ${rupees(n)} बाकी`, by: (name, n) => `${name}: ${rupees(n)} ज़्यादा` },
  onCard: { after: 'इस महीने कार्ड से खर्च', none: 'इस महीने कार्ड से कुछ खर्च नहीं हुआ।', made: (n, rows) => `${n} पेमेंट: ${rows}।` },
  newEmi: { after: 'हर महीने EMI में जाएँगे', aYear: (n) => `हर महीने, एक साल तक। यह ब्याज के बिना ${rupees(n)} है`, others: (n) => `दूसरी EMI में हर महीने ${rupees(n)} पहले से जाते हैं।`, already: (n) => `इनमें से ${rupees(n)} अभी भी जाते हैं।`, fits: (left) => `उसके बाद भी आम महीने में ${rupees(left)} बचेंगे।`, short: (n) => `आम महीने में जितना बचता है, यह उससे ${rupees(n)} ज़्यादा है।` },
  aDay: { after: 'इस महीने औसतन एक दिन में', before: 'पिछले महीने औसतन एक दिन में', from: (spent, days, n) => `${days} दिनों में ${rupees(spent)}, ${n} पेमेंट में। हर दिन अलग होता है, इसलिए पूरा महीना ज़्यादा बताता है।` },
  cushion: { range: (low, high) => `${rupees(low)} से ${rupees(high)}`, after: 'आपके लिए सही इमरजेंसी फंड है', from: (month) => `यह आपके तीन से छह आम महीनों जितना है। बिल और EMI मिलाकर एक महीना करीब ${rupees(month)} का है। इसे बैंक या FD में रखिए, जहाँ से तुरंत निकल सके।` },
  arrived: { title: 'सैलरी कब आई, यह मैं नहीं देखती।', text: (n) => `जहाँ तक मुझे पता है, यह महीने की ${rupees(n)} है।` },
  due: { after: (date) => `${date} तक जाने हैं`, none: (date) => `${date} तक कोई तय पेमेंट नहीं है।`, card: 'कार्ड का बिल', cardNext: (n, date) => `कार्ड का बिल ${date} तक भरना है: ${rupees(n)}।` },
  remindCard: (date) => `कार्ड का बिल ${date} तक भरना है`, remindBill: (name, date) => `${name}, ${date} को भरना है`,
  topBill: { card: 'कार्ड का बिल', after: (name) => `${name}, आने वाला सबसे बड़ा पेमेंट`, on: (date) => `${date} को जाएगा।`, then: (name, n) => `उसके बाद ${name}, ${rupees(n)}।` },
  year: 'साल भर के सब्सक्रिप्शन',
  charged: { after: (n) => `इस महीने कट चुके हैं, ${n} सब्सक्रिप्शन`, none: 'इस महीने कोई सब्सक्रिप्शन नहीं कटा।', line: (name, n, date) => `${name}, ${rupees(n)}, ${date}`, next: (name, n, date) => `अभी बाकी: ${name}, ${rupees(n)}, ${date} के आसपास।` },
  nextOne: { after: (name) => `हर बार ${name} को जाते हैं`, next: (date) => `अगला पेमेंट ${date} के आसपास है।`, all: (n) => `${n} तय पेमेंट में`, line: (name, n, date) => `${name}, ${rupees(n)}, अगला ${date} के आसपास` },
  ifLimit: { left: (w) => `${w.for} बचेंगे`, over: (w) => `ज़्यादा: ${w.on} खर्च पहले ही इससे ऊपर है`, spent: (n) => `अभी तक ${rupees(n)} खर्च हुए हैं।`, stays: (n) => `जब तक आप न कहें, बजट ${rupees(n)} ही रहेगा।` },
  skipped: { after: (w) => `इस महीने ${w.on} खर्च न करके बचे`, none: (w) => `इसमें से ${w.on} कुछ नहीं बचा।`, line: (item, n) => `${item}, ${rupees(n)}` },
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
  over: { none: 'कोणतंही बजेट ओलांडलेलं नाही.', after: 'या महिन्यात बजेटपेक्षा जास्त', left: (name, n) => `${name}: ${rupees(n)} बाकी`, by: (name, n) => `${name}: ${rupees(n)} जास्त` },
  onCard: { after: 'या महिन्यात कार्डने खर्च', none: 'या महिन्यात कार्डने काही खर्च झाला नाही.', made: (n, rows) => `${n} ${n === 1 ? 'पेमेंट' : 'पेमेंट्स'}: ${rows}.` },
  newEmi: { after: 'दर महिन्याला EMI मध्ये जातील', aYear: (n) => `दर महिन्याला, वर्षभर. व्याज सोडून हे ${rupees(n)} आहेत`, others: (n) => `इतर EMI मध्ये दर महिन्याला ${rupees(n)} आताही जातात.`, already: (n) => `यातले ${rupees(n)} आताही जातात.`, fits: (left) => `त्यानंतरही नेहमीच्या महिन्यात ${rupees(left)} उरतील.`, short: (n) => `नेहमीच्या महिन्यात जेवढं उरतं त्यापेक्षा हे ${rupees(n)} जास्त आहे.` },
  aDay: { after: 'या महिन्यात सरासरी एका दिवसाला', before: 'गेल्या महिन्यात सरासरी एका दिवसाला', from: (spent, days, n) => `${days} दिवसांत ${rupees(spent)}, ${n} पेमेंट्समध्ये. प्रत्येक दिवस वेगळा असतो, म्हणून पूर्ण महिना जास्त सांगतो.` },
  cushion: { range: (low, high) => `${rupees(low)} ते ${rupees(high)}`, after: 'एवढा इमर्जन्सी फंड तुमच्यासाठी योग्य आहे', from: (month) => `हे तुमच्या नेहमीच्या तीन ते सहा महिन्यांएवढं आहे. बिलं आणि EMI धरून एक महिना साधारण ${rupees(month)} चा आहे. तो बँकेत किंवा FD मध्ये ठेवा, म्हणजे लगेच काढता येईल.` },
  arrived: { title: 'पगार कधी आला ते मी पाहत नाही.', text: (n) => `मला माहीत आहे त्याप्रमाणे तो महिन्याला ${rupees(n)} आहे.` },
  due: { after: (date) => `${mr(date, 'पर्यंत')} जाणार`, none: (date) => `${mr(date, 'पर्यंत')} कोणतंही ठरलेलं पेमेंट नाही.`, card: 'कार्डचं बिल', cardNext: (n, date) => `कार्डचं बिल ${mr(date, 'पर्यंत')} भरायचं आहे: ${rupees(n)}.` },
  remindCard: (date) => `कार्डचं बिल ${mr(date, 'पर्यंत')} भरायचं आहे`, remindBill: (name, date) => `${name}, ${mr(date, 'ला')} भरायचं आहे`,
  topBill: { card: 'कार्डचं बिल', after: (name) => `${name}, येणारं सगळ्यात मोठं पेमेंट`, on: (date) => `${mr(date, 'ला')} जाणार आहे.`, then: (name, n) => `त्यानंतर ${name}, ${rupees(n)}.` },
  year: 'वर्षभराची सबस्क्रिप्शन्स',
  charged: { after: (n) => `या महिन्यात कापले गेले, ${n} सबस्क्रिप्शन${n === 1 ? '' : 'साठी'}`, none: 'या महिन्यात कोणत्याही सबस्क्रिप्शनचे पैसे गेले नाहीत.', line: (name, n, date) => `${name}, ${rupees(n)}, ${date}`, next: (name, n, date) => `अजून बाकी: ${name}, ${rupees(n)}, ${mr(date, 'च्या')} आसपास.` },
  nextOne: { after: (name) => `दर वेळी ${mr(name, 'ला')} जातात`, next: (date) => `पुढचं पेमेंट ${mr(date, 'च्या')} आसपास आहे.`, all: (n) => `${n} ठरलेल्या पेमेंट्समध्ये`, line: (name, n, date) => `${name}, ${rupees(n)}, पुढचं ${mr(date, 'च्या')} आसपास` },
  ifLimit: { left: (w) => `${w.for} उरतील`, over: (w) => `जास्त: ${w.on} खर्च आधीच त्यापेक्षा जास्त आहे`, spent: (n) => `आत्तापर्यंत ${rupees(n)} खर्च झाले आहेत.`, stays: (n) => `तुम्ही सांगेपर्यंत बजेट ${rupees(n)} च राहील.` },
  skipped: { after: (w) => `या महिन्यात ${w.on} खर्च न करून वाचले`, none: (w) => `त्यात ${w.on} काही वाचलं नाही.`, line: (item, n) => `${item}, ${rupees(n)}` },
};
export const plainFactCopy: Record<Lang, Copy> = { 'en-IN': en, 'hi-IN': hi, 'mr-IN': mrCopy };
