import type { Lang } from '../core/types.ts';

/** Reading the bank's emails: the question, what is opened, and the way out. */
const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const en = {
  title: 'Bank emails',
  row: {
    off: 'Banks can stop texting small payments in January. They still email them.',
    on: (time: string) => `Last read at ${time}`,
    reading: 'Reading your bank’s emails',
    lapsed: 'Gmail stopped sharing', failed: 'I couldn’t read them. I’ll try again soon.',
    connect: 'Connect', again: 'Reconnect',
  },
  ask: {
    home: 'Add your bank’s emails',
    homeNote: 'Texts for small payments may stop in January',
    title: 'Can I read your bank’s emails?',
    why: 'From 1 January, banks can stop texting payments of ₹500 or less. They still have to email them.',
    points: [
      ['Only mail from banks', 'Nothing else in your inbox is opened.'],
      ['Read on this phone', 'About once an hour, even while the app is closed. No email goes to a server, or to any AI.'],
      ['The email isn’t kept', 'Only the amount, who was paid, how and when, the order and reference numbers, the balance and the card bill.'],
    ] as [string, string][],
    google: 'Google will say I can see all your email, because it offers no smaller choice, and that this app isn’t checked yet. Every email I open is counted here.',
    choose: 'Choose Gmail account', sample: 'Try a sample inbox', no: 'Not now',
    trouble: {
      closed: () => 'Gmail isn’t connected yet, and nothing was read. Choose the account again, and allow it on Google’s page.',
      setup: (code: string) => `Google doesn’t know this copy of SpendIQ yet, so it didn’t ask you. (Google ${code})`,
      other: (code: string) => `Google didn’t let me in. Try again, and tick the box for reading email if it shows one.${code && ` (Google ${code})`}`,
    },
  },
  reading: 'Reading your bank’s emails',
  opened: (n: number) => `${count(n, 'email')} opened`,
  /** "I opened 10 emails: IDFC First 6, SBI Card 3." */
  all: (n: number, banks: string) => `I opened ${count(n, 'email')}: ${banks}. Nothing else.`,
  added: (n: number) => (n ? `${count(n, 'payment')} added that your texts missed` : 'Your texts had missed nothing'),
  later: 'From January, the small ones will come from here.',
  hourly: 'I look about once an hour, even while the app is closed.',
  forged: (n: number) => (n === 1 ? '1 email only pretended to be from a bank' : `${n} emails only pretended to be from a bank`),
  unsure: 'fake', forgedNote: 'Google’s check failed, so I didn’t use it.',
  google: 'See this in your Google account',
  lapsed: { title: 'Gmail stopped sharing', note: 'Google asks you to say yes again every few days while this app is new. Small payments since then may be missing.' },
  another: 'Add another Gmail', anotherNote: 'For a bank that writes to a different address',
  stop: 'Stop reading', remove: 'Stop and remove what it added',
  stopped: 'I no longer read your email', removed: (n: number) => (n ? `Stopped, and ${count(n, 'payment')} removed` : 'I no longer read your email'),
};
export type MailCopy = typeof en;

const hi: MailCopy = {
  title: 'बैंक के ईमेल',
  row: {
    off: 'जनवरी से बैंक छोटे पेमेंट का SMS बंद कर सकते हैं। ईमेल फिर भी आएगा।',
    on: (time) => `${time} बजे देखा था`,
    reading: 'बैंक के ईमेल पढ़ रही हूँ',
    lapsed: 'Gmail से आना बंद हो गया', failed: 'ईमेल पढ़े नहीं जा सके। थोड़ी देर में फिर कोशिश होगी।',
    connect: 'जोड़ें', again: 'फिर जोड़ें',
  },
  ask: {
    home: 'बैंक के ईमेल जोड़ें',
    homeNote: 'जनवरी से छोटे पेमेंट का SMS बंद हो सकता है',
    title: 'क्या मैं आपके बैंक के ईमेल पढ़ूँ?',
    why: '1 जनवरी से बैंक ₹500 या उससे कम के पेमेंट का SMS बंद कर सकते हैं। ईमेल उन्हें फिर भी भेजना होगा।',
    points: [
      ['सिर्फ़ बैंक के ईमेल', 'इनबॉक्स का और कुछ नहीं खुलता।'],
      ['इसी फ़ोन पर पढ़े जाते हैं', 'लगभग हर घंटे, ऐप बंद हो तब भी। कोई ईमेल सर्वर या AI को नहीं जाता।'],
      ['ईमेल रखा नहीं जाता', 'सिर्फ़ रकम, पैसे किसे, कैसे और कब गए, ऑर्डर और रेफ़रेंस नंबर, बैलेंस और कार्ड का बिल।'],
    ],
    google: 'Google कहेगा कि ऐप सारे ईमेल देख सकता है, क्योंकि उसके पास छोटा विकल्प नहीं है, और यह भी कि ऐप की जाँच अभी बाकी है। खुले हर ईमेल की गिनती यहाँ दिखेगी।',
    choose: 'Gmail अकाउंट चुनें', sample: 'सैंपल इनबॉक्स देखें', no: 'अभी नहीं',
    trouble: {
      closed: () => 'Gmail अभी जुड़ा नहीं है, और कुछ पढ़ा नहीं गया। अकाउंट फिर चुनें, और Google के पेज पर इजाज़त दें।',
      setup: (code) => `Google अभी इस SpendIQ को नहीं पहचानता, इसलिए उसने इजाज़त नहीं माँगी। (Google ${code})`,
      other: (code) => `Google ने इजाज़त नहीं दी। फिर कोशिश करें, और ईमेल पढ़ने का बॉक्स दिखे तो उस पर टिक करें।${code && ` (Google ${code})`}`,
    },
  },
  reading: 'बैंक के ईमेल पढ़ रही हूँ',
  opened: (n) => `${n} ईमेल खोले`, all: (n, banks) => `${n} ईमेल खोले: ${banks}। और कुछ नहीं।`,
  added: (n) => (n ? `${n} पेमेंट जुड़े, जिनका SMS नहीं आया था` : 'SMS से कुछ नहीं छूटा था'),
  later: 'जनवरी से छोटे पेमेंट यहीं से आएँगे।',
  hourly: 'ऐप बंद हो तब भी लगभग हर घंटे ईमेल देखे जाते हैं।',
  forged: (n) => `${n} ईमेल ने बैंक का होने का दिखावा किया`,
  unsure: 'नकली', forgedNote: 'Google की जाँच में फ़ेल हुआ, इसलिए उसे नहीं लिया।',
  google: 'अपने Google अकाउंट में देखें',
  lapsed: { title: 'Gmail से आना बंद हो गया', note: 'ऐप नया है, इसलिए Google हर कुछ दिन में फिर से हाँ माँगता है। इस बीच के छोटे पेमेंट छूट सकते हैं।' },
  another: 'एक और Gmail जोड़ें', anotherNote: 'अगर कोई बैंक दूसरे पते पर ईमेल भेजता है',
  stop: 'पढ़ना बंद करें', remove: 'बंद करें और इससे जुड़ा सब हटाएँ',
  stopped: 'अब आपके ईमेल नहीं पढ़े जाते', removed: (n) => (n ? `बंद किया, और ${n} पेमेंट हटाए` : 'अब आपके ईमेल नहीं पढ़े जाते'),
};

const mr: MailCopy = {
  title: 'बँकेचे ईमेल',
  row: {
    off: 'जानेवारीपासून बँका छोट्या पेमेंटचा SMS बंद करू शकतात. ईमेल तरीही येईल.',
    on: (time) => `${time} वाजता पाहिलं`,
    reading: 'बँकेचे ईमेल वाचते आहे',
    lapsed: 'Gmail कडून येणं थांबलं', failed: 'ईमेल वाचता आले नाहीत. थोड्या वेळाने पुन्हा प्रयत्न होईल.',
    connect: 'जोडा', again: 'पुन्हा जोडा',
  },
  ask: {
    home: 'बँकेचे ईमेल जोडा',
    homeNote: 'जानेवारीपासून छोट्या पेमेंटचा SMS बंद होऊ शकतो',
    title: 'मी तुमच्या बँकेचे ईमेल वाचू का?',
    why: '1 जानेवारीपासून बँका ₹500 किंवा त्यापेक्षा कमी पेमेंटचा SMS बंद करू शकतात. ईमेल मात्र त्यांना पाठवावाच लागेल.',
    points: [
      ['फक्त बँकेचे ईमेल', 'इनबॉक्समधलं बाकी काही उघडत नाही.'],
      ['याच फोनवर वाचले जातात', 'साधारण दर तासाला, ॲप बंद असलं तरी. कोणताही ईमेल सर्व्हरकडे किंवा AI कडे जात नाही.'],
      ['ईमेल ठेवला जात नाही', 'फक्त रक्कम, पैसे कोणाला, कसे आणि कधी गेले, ऑर्डर आणि रेफरन्स नंबर, बॅलन्स आणि कार्डचं बिल.'],
    ],
    google: 'Google म्हणेल की ॲप सगळे ईमेल पाहू शकतं, कारण त्यापेक्षा छोटा पर्याय नाही, आणि ॲपची तपासणी अजून बाकी आहे. उघडलेल्या प्रत्येक ईमेलची मोजणी इथे दिसेल.',
    choose: 'Gmail अकाउंट निवडा', sample: 'सॅम्पल इनबॉक्स बघा', no: 'आत्ता नको',
    trouble: {
      closed: () => 'Gmail अजून जोडलेलं नाही, आणि काहीही वाचलं नाही. अकाउंट पुन्हा निवडा, आणि Google च्या पेजवर परवानगी द्या.',
      setup: (code) => `Google अजून या SpendIQ ला ओळखत नाही, म्हणून त्याने परवानगी मागितली नाही. (Google ${code})`,
      other: (code) => `Google ने परवानगी दिली नाही. पुन्हा प्रयत्न करा, आणि ईमेल वाचण्याचा बॉक्स दिसला तर त्यावर टिक करा.${code && ` (Google ${code})`}`,
    },
  },
  reading: 'बँकेचे ईमेल वाचते आहे',
  opened: (n) => `${n} ईमेल उघडले`, all: (n, banks) => `${n} ईमेल उघडले: ${banks}. बाकी काही नाही.`,
  added: (n) => (n ? (n === 1 ? 'SMS न आलेलं 1 पेमेंट जोडलं' : `SMS न आलेली ${n} पेमेंट्स जोडली`) : 'SMS मधून काही सुटलं नव्हतं'),
  later: 'जानेवारीपासून छोटी पेमेंट्स इथूनच येतील.',
  hourly: 'ॲप बंद असलं तरी साधारण दर तासाला ईमेल पाहिले जातात.',
  forged: (n) => (n === 1 ? '1 ईमेल बँकेचा असल्याचं भासवत होता' : `${n} ईमेल बँकेचे असल्याचं भासवत होते`),
  unsure: 'खोटा', forgedNote: 'Google च्या तपासणीत नापास झाला, म्हणून तो घेतला नाही.',
  google: 'तुमच्या Google अकाउंटमध्ये बघा',
  lapsed: { title: 'Gmail कडून येणं थांबलं', note: 'ॲप नवीन आहे, म्हणून Google दर काही दिवसांनी पुन्हा होकार मागतं. मधली छोटी पेमेंट्स राहिली असतील.' },
  another: 'आणखी एक Gmail जोडा', anotherNote: 'एखादी बँक दुसऱ्या पत्त्यावर ईमेल पाठवत असेल तर',
  stop: 'वाचणं थांबवा', remove: 'थांबवा आणि यातून आलेलं सगळं काढा',
  stopped: 'आता तुमचे ईमेल वाचले जात नाहीत', removed: (n) => (n ? `थांबवलं, आणि ${n === 1 ? '1 पेमेंट काढलं' : `${n} पेमेंट्स काढली`}` : 'आता तुमचे ईमेल वाचले जात नाहीत'),
};
export const mailCopy: Record<Lang, MailCopy> = { 'en-IN': en, 'hi-IN': hi, 'mr-IN': mr };
