import type { Lang } from '../core/types.ts';
import { nth } from './about.ts';

/** The first run: a goal, bank messages, the first true thing, payday and bills, and the phone's permissions. */
type RowId = 'name' | 'why' | 'amount' | 'by' | 'payday' | 'pay' | 'rent' | 'family' | 'emi';
export type StartCopy = {
  mix: string; about: string; peek: string; sample: string; own: string; skip: string; type: string; speak: string; done: string; back: string;
  listening: string; thinking: string; again: string; right: string; ok: string; first: string; next: string; add: string; remove: string; undo: string;
  micOff: string; missed: string;
  /** Read out for the two buttons beside a value. */
  less: string; more: string;
  row: Record<RowId, string>;
  day: (d: number | 'last') => string;
  friend: string; /** Where there is no voice to hear them. */ friendType: string; pick: string;
  /** What the button says, and the name the goal gets. */
  ideas: [label: string, name: string][];
  notSure: string; goalHint: string; unsure: string; unsureNote: string; fix: string; missedGoal: string; missedGoalNote: string;
  aMonth: (n: string) => string; weeks: (n: number) => string; months: (n: number) => string; howMuch: string; howMuchNote: string; byWhen: string; byWhenNote: string;
  money: string; moneyNote: string; moneyHint: string; missedMoney: string; missedMoneyNote: string; payIs: (n: string) => string; billsLater: string;
  each: string; rest: string; left: (n: string) => string; out: (n: string) => string; only: string; short: (n: string) => string;
  part: { rent: string; family: string; emi: string; sip: string; insurance: string };
  forGoal: (n: string, rest: string) => string; tight: (n: string) => string;
  ask: string; askNote: string; notNow: string; yes: string; example: string; exampleAt: string; keep: string; ignore: string;
  /** On the page for adding spending, when no statement or photo can be read. */
  spent: { title: string; note: string; add: string };
  /** The same first look, played with the sample month. */
  tour: { reading: string; month: string; note: string; skip: string };
  reading: string; found: (n: number) => string;
  from: (n: number) => string; span: string; hours: [string, string, string]; those: (n: number) => string; notMe: string; gone: string; goneNote: string;
  looksRight: string; foundNote: string; source: (n: number, day?: number | 'last') => string; changed: (day?: number | 'last') => string;
  who: (n: string, name: string) => string; whoRent: string; whoFamily: string; whoNeither: string; notBill: string; removed: string;
  show: string; showNote: { android: string; ios: string }; allow: string; later: string; last: string; enough: string; enoughNote: string; begin: string;
};

const en: StartCopy = {
  mix: 'You can mix them in one sentence.', about: 'I show what a purchase does to the rest of your month, before you pay.', peek: 'When a food app opens, what’s left for food sits beside the camera.', sample: 'Look around with a sample month', own: 'Start with my own money', skip: 'Skip this', type: 'Type', speak: 'Speak', done: 'Done', back: 'Back',
  listening: 'Listening', thinking: 'One second', again: 'Say it again', right: 'That’s right', ok: 'Continue', first: 'First', next: 'Next', add: 'Add', remove: 'Remove', undo: 'Undo',
  micOff: 'The microphone is off. You can type it here.', missed: 'I couldn’t hear that. You can type it here.',
  less: 'Less', more: 'More',
  row: { name: 'Saving for', why: 'In your words', by: 'By', amount: 'How much', payday: 'Salary day', pay: 'Salary', rent: 'Rent', family: 'Money for home', emi: 'EMI' },
  day: (d) => (d === 'last' ? 'Last working day' : nth(d)),
  friend: 'Say it the way you’d tell a friend.', friendType: 'Type it the way you’d tell a friend.', pick: 'Or start with one of these',
  ideas: [['A trip', 'Trip'], ['A phone', 'Phone'], ['Money for emergencies', 'Money for emergencies'], ['Something for home', 'Something for home']],
  notSure: 'Not sure yet', goalHint: 'A trip to Goa by February, 22,000', unsure: 'That’s fine. We’ll start without a goal.', unsureNote: 'You can add one any day.', fix: 'Tap anything to change it',
  missedGoal: 'I didn’t catch what it’s for.', missedGoalNote: 'Try a few words, like “a phone, twenty thousand, by June”.',
  aMonth: (n) => `${n} a month gets you there.`, weeks: (n) => `${n} ${n === 1 ? 'week' : 'weeks'}`, months: (n) => `${n} months`, howMuch: 'Roughly how much?', howMuchNote: 'A guess is fine. You can change it any day.', byWhen: 'By when?', byWhenNote: 'A month is enough.',
  money: 'What do you take home each month?', moneyNote: 'A rough number will do. I use it to show what’s left in your month.', moneyHint: '55,000, rent 12,000', missedMoney: 'I didn’t catch an amount.', missedMoneyNote: 'Try “55,000”, or “salary 55,000, rent 12,000”.', payIs: (n) => `${n} a month. That’s all I need for now.`, billsLater: 'Rent or a loan can wait. Add it below, or tell me any day.',
  each: 'Each month', rest: 'The rest', left: (n) => `${n} is left once these are paid.`, out: (n) => `${n} goes out before you spend anything.`, only: 'Got it. Your month runs from payday.', short: (n) => `That’s ${n} more than you earn.`,
  part: { rent: 'Rent', family: 'Home', emi: 'EMI', sip: 'SIP', insurance: 'Insurance' },
  forGoal: (n, rest) => `${n} of that goes to your goal, and ${rest} is for everything else.`, tight: (n) => `Your goal needs ${n} a month, which is more than that. You can move its date any day.`,
  ask: 'Can I read your bank’s payment messages?', askNote: 'Then you don’t have to type your spends, your payday or your bills.', notNow: 'Not now', yes: 'Yes, read them', example: 'For example', exampleAt: '23 Dec, 9:02 pm',
  keep: 'I keep the amount, who it went to or came from, the date and the payment reference.', ignore: 'I read them on this phone, and ignore balances, OTPs, adverts and personal messages. If I don’t know a shop, only its name goes to Sarvam to be sorted.',
  spent: { title: 'Tell me what you’ve spent', note: 'Type one at a time, like “lunch 180” or “chai 20 yesterday”. I can’t read statements or photos yet.', add: 'Add a spend' },
  tour: { reading: 'Reading the sample person’s bank messages', month: 'Sample month', note: 'From the sample messages. Tap one to change it.', skip: 'Go to the sample month' },
  reading: 'Reading your last three months', found: (n) => `${n} payments so far`,
  from: (n) => `From ${n} payments`, span: 'Last 60 days', hours: ['6 am', 'Noon', '8 pm'], those: (n) => `Those ${n} payments`, notMe: 'That’s not me', gone: 'Then I’ll leave it out.', goneNote: 'It won’t come back unless you bring it up.',
  looksRight: 'Looks right', foundNote: 'From your bank messages. Tap one to change it.',
  source: (n, d) => { const by = `${n} bank ${n === 1 ? 'message' : 'messages'}`; return d === undefined ? `From ${by}` : `On the ${d === 'last' ? 'last working day' : nth(d)}, from ${by}`; },
  changed: (d) => (d === undefined ? 'Changed by you' : `On the ${d === 'last' ? 'last working day' : nth(d)}, changed by you`),
  who: (n, name) => `${n} to ${name} every month. Is this rent?`, whoRent: 'Yes, rent', whoFamily: 'Money for home', whoNeither: 'Neither', notBill: 'I won’t count it as a bill.', removed: 'Removed.',
  show: 'Can I show what’s left when you open a shopping app?', showNote: { android: 'It sits beside the camera, so you see it before you pay.', ios: 'It sits at the top of the screen, so you see it before you pay.' }, allow: 'Allow', later: 'Later', last: 'Last',
  enough: 'That’s enough for today.', enoughNote: 'I’ll ask the rest only when it helps you, and never more than once a day.', begin: 'Start',
};

const hi: StartCopy = {
  mix: 'इन्हें एक ही वाक्य में मिला सकते हैं।', about: 'पैसे देने से पहले दिखाएँगे कि बाकी महीने पर क्या असर होगा।', peek: 'फ़ूड ऐप खुलते ही कैमरे के पास दिखता है कि खाने के लिए कितने पैसे बाकी हैं।', sample: 'सैंपल महीने के साथ देखें', own: 'अपने पैसों से शुरू करें', skip: 'इसे छोड़ें', type: 'लिखें', speak: 'बोलें', done: 'हो गया', back: 'पीछे',
  listening: 'सुन रहे हैं', thinking: 'एक पल', again: 'फिर से बोलें', right: 'सही है', ok: 'आगे बढ़ें', first: 'सबसे पहले', next: 'अब', add: 'जोड़ें', remove: 'हटाएँ', undo: 'वापस लें',
  micOff: 'माइक बंद है। यहाँ लिख सकते हैं।', missed: 'सुनाई नहीं दिया। यहाँ लिख सकते हैं।',
  less: 'कम करें', more: 'बढ़ाएँ',
  row: { name: 'किसके लिए', why: 'आपके शब्दों में', by: 'कब तक', amount: 'कितने', payday: 'सैलरी की तारीख', pay: 'सैलरी', rent: 'किराया', family: 'घर के लिए', emi: 'किस्त' },
  day: (d) => (d === 'last' ? 'आख़िरी कामकाजी दिन' : `${d} तारीख`),
  friend: 'वैसे ही बताइए जैसे किसी दोस्त को बताते हैं।', friendType: 'वैसे ही लिखिए जैसे किसी दोस्त को बताते हैं।', pick: 'या इनमें से कुछ चुनिए',
  ideas: [['कोई ट्रिप', 'ट्रिप'], ['फ़ोन', 'फ़ोन'], ['मुश्किल वक़्त के लिए', 'मुश्किल वक़्त'], ['घर का कुछ सामान', 'घर का सामान']],
  notSure: 'अभी पता नहीं', goalHint: 'फ़रवरी तक गोवा, 22,000', unsure: 'कोई बात नहीं। बिना लक्ष्य के शुरू करते हैं।', unsureNote: 'लक्ष्य कभी भी जोड़ सकते हैं।', fix: 'बदलने के लिए किसी पर भी टैप करें',
  missedGoal: 'किस चीज़ के लिए, यह समझ नहीं आया।', missedGoalNote: 'ऐसे बताकर देखिए: “फ़ोन, बीस हज़ार, जून तक”।',
  aMonth: (n) => `महीने के ${n} बचाएँ तो हो जाएगा।`, weeks: (n) => `${n} हफ़्ते`, months: (n) => `${n} महीने`, howMuch: 'करीब कितने पैसे?', howMuchNote: 'अंदाज़ा भी चलेगा। कभी भी बदल सकते हैं।', byWhen: 'कब तक?', byWhenNote: 'बस महीना बता दीजिए।',
  money: 'हर महीने हाथ में कितने पैसे आते हैं?', moneyNote: 'मोटा अंदाज़ा भी चलेगा। इसी से पता चलेगा कि महीने में कितना बाकी है।', moneyHint: '55,000, किराया 12,000', missedMoney: 'रकम समझ नहीं आई।', missedMoneyNote: 'ऐसे लिखकर देखिए: “55,000”, या “सैलरी 55,000, किराया 12,000”।', payIs: (n) => `महीने के ${n}। अभी के लिए इतना काफ़ी है।`, billsLater: 'किराया या किस्त बाद में भी चलेगा। नीचे जोड़ें, या कभी भी बता दें।',
  each: 'हर महीने', rest: 'बाकी', left: (n) => `यह सब देने के बाद ${n} बचते हैं।`, out: (n) => `खर्च से पहले ही ${n} निकल जाते हैं।`, only: 'ठीक है। महीना सैलरी के दिन से गिनेंगे।', short: (n) => `यह सैलरी से ${n} ज़्यादा है।`,
  part: { rent: 'किराया', family: 'घर', emi: 'किस्त', sip: 'निवेश', insurance: 'बीमा' },
  forGoal: (n, rest) => `इसमें से ${n} लक्ष्य के लिए, और ${rest} बाकी सब के लिए।`, tight: (n) => `लक्ष्य के लिए हर महीने ${n} चाहिए, जो इससे ज़्यादा है। तारीख कभी भी आगे बढ़ा सकते हैं।`,
  ask: 'क्या बैंक के पेमेंट वाले मैसेज पढ़ सकते हैं?', askNote: 'फिर खर्च, सैलरी की तारीख या किराया, कुछ भी लिखना नहीं पड़ेगा।', notNow: 'अभी नहीं', yes: 'हाँ, पढ़िए', example: 'एक उदाहरण', exampleAt: '23 दिसंबर, रात 9:02',
  keep: 'रकम, पैसे किसे गए या किससे आए, तारीख और पेमेंट का रेफ़रेंस नंबर रखते हैं।', ignore: 'मैसेज इसी फ़ोन पर पढ़ते हैं। बैलेंस, OTP, विज्ञापन और निजी मैसेज छोड़ देते हैं। जो दुकान समझ न आए, सिर्फ़ उसका नाम Sarvam को जाता है।',
  spent: { title: 'जो खर्च हो चुका है, बता दीजिए', note: 'एक-एक करके लिखिए, जैसे “चाय 20” या “कल लंच के 180 दिए”। स्टेटमेंट और फ़ोटो पढ़ना अभी चालू नहीं है।', add: 'खर्च लिखें' },
  tour: { reading: 'सैंपल बैंक मैसेज पढ़ रहे हैं', month: 'सैंपल महीना', note: 'सैंपल मैसेज से मिला। बदलने के लिए टैप करें।', skip: 'सैंपल महीने पर जाएँ' },
  reading: 'पिछले तीन महीने पढ़ रहे हैं', found: (n) => `अब तक ${n} पेमेंट`,
  from: (n) => `${n} पेमेंट से`, span: 'पिछले 60 दिन', hours: ['सुबह 6', 'दोपहर 12', 'रात 8'], those: (n) => `वे ${n} पेमेंट`, notMe: 'ऐसा नहीं है', gone: 'ठीक है, इसे हटा दिया।', goneNote: 'जब तक आप न कहें, यह वापस नहीं आएगा।',
  looksRight: 'सब सही है', foundNote: 'बैंक के मैसेज से मिला। बदलने के लिए टैप करें।',
  source: (n, d) => `${d === undefined ? '' : d === 'last' ? 'आख़िरी कामकाजी दिन, ' : `${d} तारीख को, `}बैंक के ${n} मैसेज से`,
  changed: (d) => `${d === undefined ? '' : d === 'last' ? 'आख़िरी कामकाजी दिन, ' : `${d} तारीख को, `}आपने बदला`,
  who: (n, name) => `हर महीने ${name} को ${n} जाते हैं। क्या यह किराया है?`, whoRent: 'हाँ, किराया', whoFamily: 'घर के लिए', whoNeither: 'कुछ और', notBill: 'इसे हर महीने का बिल नहीं गिनेंगे।', removed: 'हटा दिया।',
  show: 'शॉपिंग ऐप खुलते ही दिखाएँ कि कितने पैसे बाकी हैं?', showNote: { android: 'रकम कैमरे के पास दिखेगी, ताकि पैसे देने से पहले नज़र पड़े।', ios: 'रकम स्क्रीन पर सबसे ऊपर दिखेगी, ताकि पैसे देने से पहले नज़र पड़े।' }, allow: 'चालू करें', later: 'बाद में', last: 'आख़िरी बात',
  enough: 'आज के लिए इतना काफ़ी है।', enoughNote: 'बाकी तभी पूछेंगे जब आपके काम आए, और दिन में एक बार से ज़्यादा नहीं।', begin: 'शुरू करें',
};

const mr: StartCopy = {
  mix: 'एकाच वाक्यात मिसळल्या तरी चालेल.', about: 'पैसे देण्याआधी दाखवू, उरलेल्या महिन्यावर काय परिणाम होईल ते.', peek: 'फूड ॲप उघडताच खाण्यासाठी किती पैसे बाकी आहेत ते कॅमेऱ्याजवळ दिसतं.', sample: 'सॅम्पल महिना घेऊन बघा', own: 'माझ्या पैशांनी सुरुवात करा', skip: 'हे सोडा', type: 'लिहा', speak: 'बोला', done: 'झालं', back: 'मागे',
  listening: 'ऐकत आहोत', thinking: 'एक क्षण', again: 'पुन्हा सांगा', right: 'बरोबर आहे', ok: 'पुढे चला', first: 'सगळ्यात आधी', next: 'आता', add: 'जोडा', remove: 'काढून टाका', undo: 'रद्द करा',
  micOff: 'माइक बंद आहे. इथे लिहिता येईल.', missed: 'ऐकू आलं नाही. इथे लिहिता येईल.',
  less: 'कमी करा', more: 'वाढवा',
  row: { name: 'कशासाठी', why: 'तुमच्या शब्दांत', by: 'कधीपर्यंत', amount: 'किती', payday: 'पगाराची तारीख', pay: 'पगार', rent: 'भाडं', family: 'घरासाठी', emi: 'कर्जाचा हप्ता' },
  day: (d) => (d === 'last' ? 'शेवटचा कामाचा दिवस' : `${d} तारीख`),
  friend: 'मित्राला सांगाल तसंच सांगा.', friendType: 'मित्राला सांगाल तसंच लिहा.', pick: 'किंवा यातलं एक निवडा',
  ideas: [['एखादी ट्रिप', 'ट्रिप'], ['फोन', 'फोन'], ['अडचणीच्या वेळेसाठी', 'अडचणीची वेळ'], ['घरासाठी काहीतरी', 'घरासाठी']],
  notSure: 'अजून ठरलं नाही', goalHint: 'फेब्रुवारीपर्यंत गोवा, 22,000', unsure: 'हरकत नाही. ध्येयाशिवाय सुरुवात करू.', unsureNote: 'ध्येय कधीही जोडता येईल.', fix: 'बदलायचं असेल त्यावर टॅप करा',
  missedGoal: 'कशासाठी ते कळलं नाही.', missedGoalNote: 'असं सांगून बघा: “फोन, वीस हजार, जूनपर्यंत”.',
  aMonth: (n) => `महिन्याला ${n} वाचवले की जमेल.`, weeks: (n) => `${n} ${n === 1 ? 'आठवडा' : 'आठवडे'}`, months: (n) => `${n} महिने`, howMuch: 'साधारण किती पैसे?', howMuchNote: 'अंदाज चालेल. कधीही बदलता येईल.', byWhen: 'कधीपर्यंत?', byWhenNote: 'फक्त महिना सांगा.',
  money: 'दर महिन्याला हातात किती पैसे येतात?', moneyNote: 'साधारण आकडा चालेल. त्यावरून महिन्यात किती बाकी आहे ते कळेल.', moneyHint: '55,000, भाडं 12,000', missedMoney: 'रक्कम कळली नाही.', missedMoneyNote: 'असं लिहून बघा: “55,000”, किंवा “पगार 55,000, भाडं 12,000”.', payIs: (n) => `महिन्याला ${n}. सध्या एवढं पुरे.`, billsLater: 'भाडं किंवा हप्ता नंतर चालेल. खाली जोडा, किंवा कधीही सांगा.',
  each: 'दर महिन्याला', rest: 'बाकी', left: (n) => `हे सगळं दिल्यावर ${n} उरतात.`, out: (n) => `खर्चाआधीच ${n} जातात.`, only: 'ठीक आहे. महिना पगाराच्या दिवसापासून मोजू.', short: (n) => `हे पगारापेक्षा ${n} जास्त आहे.`,
  part: { rent: 'भाडं', family: 'घर', emi: 'हप्ता', sip: 'गुंतवणूक', insurance: 'विमा' },
  forGoal: (n, rest) => `यातले ${n} ध्येयासाठी, आणि ${rest} बाकी सगळ्यासाठी.`, tight: (n) => `ध्येयासाठी महिन्याला ${n} लागतील, जे यापेक्षा जास्त आहेत. तारीख कधीही पुढे नेता येईल.`,
  ask: 'बँकेचे पेमेंटचे मेसेज वाचू का?', askNote: 'मग खर्च, पगाराची तारीख किंवा भाडं, काहीच लिहावं लागणार नाही.', notNow: 'आत्ता नको', yes: 'हो, वाचा', example: 'एक उदाहरण', exampleAt: '23 डिसेंबर, रात्री 9:02',
  keep: 'रक्कम, पैसे कोणाला गेले किंवा कोणाकडून आले, तारीख आणि पेमेंटचा रेफरन्स नंबर ठेवतो.', ignore: 'मेसेज याच फोनवर वाचतो. शिल्लक, OTP, जाहिराती आणि खासगी मेसेज सोडून देतो. एखादं दुकान कळलं नाही तर फक्त त्याचं नाव Sarvam कडे जातं.',
  spent: { title: 'झालेला खर्च सांगा', note: 'एकेक करून लिहा, जसं “चहा 20” किंवा “काल जेवण 180”. स्टेटमेंट आणि फोटो वाचणं अजून सुरू नाही.', add: 'खर्च लिहा' },
  tour: { reading: 'नमुना बँक मेसेज वाचत आहोत', month: 'नमुना महिना', note: 'नमुना मेसेजमधून मिळालं. बदलायला टॅप करा.', skip: 'नमुना महिन्यावर जा' },
  reading: 'मागचे तीन महिने वाचत आहोत', found: (n) => `आतापर्यंत ${n} पेमेंट`,
  from: (n) => `${n} पेमेंटवरून`, span: 'मागचे 60 दिवस', hours: ['सकाळी 6', 'दुपारी 12', 'रात्री 8'], those: (n) => `ती ${n} पेमेंट`, notMe: 'असं नाही', gone: 'ठीक आहे, हे काढून टाकलं.', goneNote: 'तुम्ही सांगितल्याशिवाय परत येणार नाही.',
  looksRight: 'सगळं बरोबर आहे', foundNote: 'बँकेच्या मेसेजमधून मिळालं. बदलायला टॅप करा.',
  source: (n, d) => `${d === undefined ? '' : d === 'last' ? 'शेवटच्या कामाच्या दिवशी, ' : `${d} तारखेला, `}बँकेच्या ${n} मेसेजवरून`,
  changed: (d) => `${d === undefined ? '' : d === 'last' ? 'शेवटच्या कामाच्या दिवशी, ' : `${d} तारखेला, `}तुम्ही बदललं`,
  who: (n, name) => `दर महिन्याला ${name} यांना ${n} जातात. हे भाडं आहे का?`, whoRent: 'हो, भाडं', whoFamily: 'घरासाठी', whoNeither: 'दुसरं काही', notBill: 'हे दर महिन्याचं बिल धरणार नाही.', removed: 'काढून टाकलं.',
  show: 'शॉपिंग ॲप उघडताच किती पैसे बाकी आहेत ते दाखवू का?', showNote: { android: 'रक्कम कॅमेऱ्याजवळ दिसेल, म्हणजे पैसे देण्याआधी नजर जाईल.', ios: 'रक्कम स्क्रीनवर सगळ्यात वर दिसेल, म्हणजे पैसे देण्याआधी नजर जाईल.' }, allow: 'सुरू करा', later: 'नंतर', last: 'शेवटचं',
  enough: 'आजच्यासाठी एवढं पुरे.', enoughNote: 'बाकीचं तुमच्या उपयोगाचं असेल तेव्हाच विचारू, आणि दिवसातून एकदाच.', begin: 'सुरू करूया',
};

export const startCopy: Record<Lang, StartCopy> = { 'en-IN': en, 'hi-IN': hi, 'mr-IN': mr };
