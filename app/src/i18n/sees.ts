import { count, rupees } from '../core/format.ts';
import type { Lang } from '../core/types.ts';

type Line = { title: string; note: string };
const times = (n: number) => (n === 1 ? 'once' : `${n} times`);

/** The page that shows what a question sends. `ai` is who answers: Sarvam's AI, or a test model on a developer's computer. */
const en = {
  title: 'What AI sees', more: 'And what stays on your phone',
  sarvam: 'Sarvam’s AI', test: 'the test model',
  head: 'Names of people you pay stay here',
  /** Right under it, because it is the one way such a name leaves. */
  aloud: (ai: string) => `If you say a name aloud, it goes to ${ai} in the recording.`,
  sub: (ai: string) => `When you ask something, ${ai} gets your question and what you see below. It’s from your payments as they are now.`,
  use: (ai: string): Line => ({ title: `Use ${ai}`, note: 'For answers and sorting shops. At most once a day I also send a few sentences about your month, to choose what Home starts with.' }),
  off: 'Off. No question is sent.',
  none: 'Nothing is sent, because this copy of the app has no server. This page shows what a question would carry.',
  goes: 'What goes with a question',
  budgets: 'Your budgets', budget: (name: string, spent: number, limit: number) => `${name}: ${rupees(spent)} of ${rupees(limit)}`,
  places: 'Where you spent the most', placesNote: (n: number) => `${count(n, 'place')}. Last month is up to the same date`,
  place: (who: string, now: number, n: number, last: number, lastN: number) => `${who}: ${n ? `${rupees(now)}, ${times(n)}` : 'nothing yet'}${lastN ? `. Last month ${rupees(last)}, ${times(lastN)}` : ''}`,
  months: 'Earlier months', monthsNote: (n: number) => `The total of ${count(n, 'month')}`, month: (name: string, spent: number) => `${name}: ${rupees(spent)}`,
  goal: 'Your goal', goalNote: (name: string, saved: number, target: number) => `${name ? `${name}: ` : ''}${rupees(saved)} of ${rupees(target)}`,
  knows: 'What I know about you', knowsNote: (n: number) => `${count(n, 'thing')}, without people’s names`,
  day: { title: 'What goes once a day', note: (n: number) => `${count(n, 'sentence')} from your payments. I choose what Home, my first line and the banners say today` },
  found: { title: 'What I look up to answer', note: 'The result, such as “₹1,608 on Rapido, 14 rides”. If a question needs single payments, up to 40 at a time: the day, time, place and amount' } as Line,
  bank: { title: 'Your bank and pay', note: 'Only when a question needs them: the balance, the card bill and your pay, with the bank’s name and never an account number' } as Line,
  read: { title: 'Read every word', note: 'Exactly as your first question would send it' } as Line, question: 'Your question',
  hidden: 'Who is hidden', here: 'On your phone', there: 'What AI gets',
  web: { title: 'When I search the web', note: 'Only the words of the search go, through our server to Google. None of your amounts, and nobody you paid.' } as Line,
  never: { title: 'Never sent', note: 'Phone numbers, emails, UPI IDs, account and card numbers, and passwords or codes. People and health places go only as tags like “person_1”. An amount you say in a question goes with it. Your phone redraws bank statements with grey bars over private details. After you approve the copy, Sarvam reads only that copy, including dates, shops, amounts and balances.' } as Line,
  voice: (ai: string): Line => ({ title: 'When you speak', note: `The recording itself goes to ${ai} to be written down, with any name you say in it. On the price card and in the first setup, this happens with the switch off too. When it’s on, the names of your budgets and usual shops go along, so they are spelt right.` }),
};
export type SeesCopy = typeof en;

const hi: SeesCopy = {
  title: 'AI क्या देखता है', more: 'और क्या आपके फ़ोन पर ही रहता है',
  sarvam: 'Sarvam का AI', test: 'टेस्ट मॉडल',
  head: 'पेमेंट में लोगों के नाम यहीं रहते हैं',
  aloud: (ai) => `आप बोलकर कोई नाम लें, तो वह रिकॉर्डिंग में चला जाता है, जिसे ${ai} सुनता है।`,
  sub: (ai) => `सवाल पूछने पर आपका सवाल और नीचे लिखी बातें भेजी जाती हैं। जवाब ${ai} देता है। यह सब आपके अभी तक के पेमेंट से है।`,
  use: (ai) => ({ title: `${ai} इस्तेमाल करें`, note: 'जवाब देने और दुकानें पहचानने के लिए। दिन में ज़्यादा से ज़्यादा एक बार आपके महीने के बारे में कुछ वाक्य भी भेजती हूँ, जिनसे चुना जाता है कि होम पर सबसे ऊपर क्या आए।' }),
  off: 'बंद है। सवाल के लिए कुछ नहीं भेजा जाता।',
  none: 'ऐप की इस कॉपी में सर्वर नहीं है, इसलिए कुछ नहीं भेजा जाता। इस पेज पर वही है जो एक सवाल के साथ जाता।',
  goes: 'सवाल के साथ क्या जाता है',
  budgets: 'आपके बजट', budget: (name, spent, limit) => `${name}: ${rupees(limit)} में से ${rupees(spent)}`,
  places: 'सबसे ज़्यादा खर्च कहाँ हुआ', placesNote: (n) => `${count(n, 'जगह', 'जगहें')}। पिछला महीना इसी तारीख़ तक का है`,
  place: (who, now, n, last, lastN) => `${who}: ${n ? `${rupees(now)}, ${n} बार` : 'अभी कुछ नहीं'}${lastN ? `। पिछले महीने ${rupees(last)}, ${lastN} बार` : ''}`,
  months: 'पिछले महीने', monthsNote: (n) => `${count(n, 'महीने', 'महीनों')} का कुल खर्च`, month: (name, spent) => `${name}: ${rupees(spent)}`,
  goal: 'आपका लक्ष्य', goalNote: (name, saved, target) => `${name ? `${name}: ` : ''}${rupees(target)} में से ${rupees(saved)}`,
  knows: 'जो मुझे आपके बारे में पता है', knowsNote: (n) => `${count(n, 'बात', 'बातें')}, लोगों के नाम के बिना`,
  day: { title: 'दिन में एक बार क्या जाता है', note: (n) => `आपके पेमेंट से बने ${count(n, 'वाक्य', 'वाक्य')}। इन्हीं में से चुनती हूँ कि आज होम, मेरी पहली लाइन और बैनर क्या कहें` },
  found: { title: 'जवाब के लिए जो देखा जाता है', note: 'उसका नतीजा, जैसे “Rapido पर ₹1,608, 14 राइड”। ज़रूरत हो तो अलग-अलग पेमेंट भी, एक बार में ज़्यादा से ज़्यादा 40: दिन, समय, जगह और रकम' },
  bank: { title: 'बैंक और सैलरी', note: 'सिर्फ़ तब, जब सवाल के लिए ज़रूरी हो: बैलेंस, कार्ड का बिल और सैलरी। साथ में बैंक का नाम जाता है, खाते का नंबर कभी नहीं' },
  read: { title: 'हर शब्द पढ़ें', note: 'ठीक वैसा ही, जैसा पहले सवाल के साथ जाएगा' }, question: 'आपका सवाल',
  hidden: 'किसका नाम छिपा है', here: 'आपके फ़ोन पर', there: 'AI को क्या मिलता है',
  web: { title: 'जब वेब पर खोजा जाता है', note: 'सिर्फ़ खोज के शब्द जाते हैं, हमारे सर्वर से Google तक। आपकी कोई रकम नहीं, और न ही यह कि किसे पैसे दिए।' },
  never: { title: 'कभी नहीं भेजा जाता', note: 'फ़ोन नंबर, ईमेल, UPI ID, खाते और कार्ड के नंबर, पासवर्ड या OTP। लोगों और इलाज की जगहों के नाम की जगह “person_1” जैसा टैग जाता है। जो रकम आप खुद सवाल में बोलें, वह सवाल के साथ जाती है। फ़ोन स्टेटमेंट की निजी जानकारी ढककर नई कॉपी बनाता है। आपकी मंज़ूरी पर Sarvam सिर्फ़ वही कॉपी पढ़ता है, जिसमें तारीख़ें, दुकानें, रकम और बैलेंस हैं।' },
  voice: (ai) => ({ title: 'जब आप बोलें', note: `आपकी रिकॉर्डिंग लिखे जाने के लिए वैसी ही भेजी जाती है, उसमें लिए गए नामों के साथ। उसे ${ai} लिखता है। दाम वाले कार्ड पर और शुरुआती सेटअप में यह स्विच बंद होने पर भी होता है। स्विच चालू हो तो सही लिखने के लिए आपके बजट और दुकानों के नाम भी साथ जाते हैं।` }),
};

const mr: SeesCopy = {
  title: 'AI काय बघतं', more: 'आणि काय तुमच्या फोनवरच राहतं',
  sarvam: 'Sarvam चं AI', test: 'टेस्ट मॉडेल',
  head: 'पेमेंटमधली लोकांची नावं इथेच राहतात',
  aloud: (ai) => `तुम्ही बोलताना एखादं नाव घेतलंत, तर ते रेकॉर्डिंगमध्ये जातं, आणि ते ${ai} ऐकतं.`,
  sub: (ai) => `तुम्ही काही विचारता तेव्हा तुमचा प्रश्न आणि खाली दिलेली माहिती पाठवली जाते. उत्तर ${ai} देतं. हे सगळं तुमच्या आत्तापर्यंतच्या पेमेंट्समधून आहे.`,
  use: (ai) => ({ title: `${ai} वापरा`, note: 'उत्तरं द्यायला आणि दुकानं ओळखायला. दिवसातून जास्तीत जास्त एकदा तुमच्या महिन्याबद्दल काही वाक्यंही पाठवते, त्यातून होमवर सगळ्यात वर काय यावं ते निवडलं जातं.' }),
  off: 'बंद आहे. प्रश्नासाठी काहीही पाठवलं जात नाही.',
  none: 'ॲपच्या या कॉपीला सर्व्हर नाही, म्हणून काहीच पाठवलं जात नाही. एका प्रश्नासोबत काय गेलं असतं ते या पानावर आहे.',
  goes: 'प्रश्नासोबत काय जातं',
  budgets: 'तुमची बजेट्स', budget: (name, spent, limit) => `${name}: ${rupees(limit)} पैकी ${rupees(spent)}`,
  places: 'सगळ्यात जास्त खर्च कुठे झाला', placesNote: (n) => `${count(n, 'ठिकाण', 'ठिकाणं')}. मागचा महिना याच तारखेपर्यंतचा आहे`,
  place: (who, now, n, last, lastN) => `${who}: ${n ? `${rupees(now)}, ${n} वेळा` : 'अजून काही नाही'}${lastN ? `. मागच्या महिन्यात ${rupees(last)}, ${lastN} वेळा` : ''}`,
  months: 'आधीचे महिने', monthsNote: (n) => `${count(n, 'महिन्याचा', 'महिन्यांचा')} एकूण खर्च`, month: (name, spent) => `${name}: ${rupees(spent)}`,
  goal: 'तुमचं ध्येय', goalNote: (name, saved, target) => `${name ? `${name}: ` : ''}${rupees(target)} पैकी ${rupees(saved)}`,
  knows: 'मला तुमच्याबद्दल माहीत असलेलं', knowsNote: (n) => `${count(n, 'गोष्ट', 'गोष्टी')}, लोकांच्या नावांशिवाय`,
  day: { title: 'दिवसातून एकदा काय जातं', note: (n) => `तुमच्या पेमेंट्समधून तयार झालेली ${count(n, 'वाक्य', 'वाक्यं')}. आज होम, माझी पहिली ओळ आणि बॅनर काय म्हणतील ते यातूनच निवडते` },
  found: { title: 'उत्तरासाठी जे पाहिलं जातं', note: 'त्याचा हिशोब, जसं “Rapido वर ₹1,608, 14 राइड्स”. गरज असेल तर एकेक पेमेंटही, एका वेळी जास्तीत जास्त 40: दिवस, वेळ, ठिकाण आणि रक्कम' },
  bank: { title: 'बँक आणि पगार', note: 'प्रश्नासाठी गरज असेल तेव्हाच: बॅलन्स, कार्डचं बिल आणि पगार. सोबत बँकेचं नाव जातं, खात्याचा नंबर कधीच नाही' },
  read: { title: 'प्रत्येक शब्द वाचा', note: 'पहिल्या प्रश्नासोबत जसं जाईल अगदी तसंच' }, question: 'तुमचा प्रश्न',
  hidden: 'कोणाचं नाव लपवलं आहे', here: 'तुमच्या फोनवर', there: 'AI ला काय मिळतं',
  web: { title: 'वेबवर शोधलं जातं तेव्हा', note: 'फक्त शोधाचे शब्द जातात, आमच्या सर्व्हरवरून Google कडे. तुमची कुठलीही रक्कम नाही, आणि कोणाला पैसे दिले तेही नाही.' },
  never: { title: 'कधीच पाठवलं जात नाही', note: 'फोन नंबर, ईमेल, UPI ID, खात्याचे आणि कार्डचे नंबर, पासवर्ड किंवा OTP. लोक आणि उपचारांची ठिकाणं यांच्या नावाऐवजी “person_1” सारखा टॅग जातो. तुम्ही स्वतः प्रश्नात सांगितलेली रक्कम प्रश्नासोबत जाते. फोन स्टेटमेंटमधली खासगी माहिती झाकून नवी प्रत बनवतो. तुमच्या परवानगीनंतर Sarvam फक्त तीच प्रत वाचतं. त्यात तारखा, दुकानं, रकमा आणि शिल्लक असते.' },
  voice: (ai) => ({ title: 'तुम्ही बोलता तेव्हा', note: `तुमचं रेकॉर्डिंग लिहून घेण्यासाठी जसंच्या तसं पाठवलं जातं, त्यात घेतलेल्या नावांसकट. ते ${ai} लिहून घेतं. किमतीच्या कार्डवर आणि सुरुवातीच्या सेटअपमध्ये हे स्विच बंद असतानाही होतं. स्विच चालू असेल तर नीट लिहिता यावं म्हणून तुमच्या बजेटची आणि दुकानांची नावंही सोबत जातात.` }),
};

export const seesCopy: Record<Lang, SeesCopy> = { 'en-IN': en, 'hi-IN': hi, 'mr-IN': mr };
