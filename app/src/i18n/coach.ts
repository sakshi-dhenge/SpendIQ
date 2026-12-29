import { rupees } from '../core/format.ts';
import type { Lang } from '../core/types.ts';
import { VOICE_NAME } from './talk.ts';
import { mr, type CategoryWords } from './words.ts';

type W = CategoryWords;

/** Everything the coach says about the ledger: the cards on Home, the traits it has learned, and its answers. */
const en = {
  greeting: { over: 'Over budget', morning: 'Good morning', day: 'Good afternoon', evening: 'Good evening', night: 'Good evening' },
  /** The offline reader in `services/parse.ts` must be able to route every one of these. */
  ideas: {
    left: 'How much is left this month?',
    next: 'What leaves my account next?',
    goal: (goal: string) => `How far is my ${goal}?`,
    most: 'Where did I spend the most?',
    /** These need the AI. */
    carry: (month: string) => `What can I carry into ${month}?`, save: 'Where could I save the most?', paid: 'Yesterday auto 60, tea 20',
  },
  cards: {
    learn: {
      whySome: 'Something is missing',
      whyNone: 'Let’s get to know your month',
      title: 'What’s already gone?',
      body: 'Add what you’ve spent so far this month. Then I can tell you what’s really left, what repeats and where your money goes.',
      action: 'Add my spending',
    },
    wish: {
      why: 'You waited 24 hours',
      title: (item: string) => `Still want the ${item.toLowerCase()}?`,
      body: (n: number) => `If you skip it, you keep ${rupees(n)}.`,
      action: 'Decide',
    },
    debit: {
      title: (merchant: string) => `${merchant} renews tomorrow`,
      takes: (n: number, card: boolean) => `${rupees(n)} will likely ${card ? 'go on your card' : 'leave your bank'}`,
      /** Said only when the phone knows. `days` counts whole days, 0 for today. */
      opened: (days: number) =>
        days < 1 ? 'You opened it today.' : days === 1 ? 'You last opened it yesterday.' : `You last opened it on this phone ${days < 14 ? `${days} days` : days < 60 ? `${Math.floor(days / 7)} weeks` : `${Math.floor(days / 30)} months`} ago.`,
      body: 'Still using it? There is time to stop it.',
      /** A loan, insurance or a bill: it has to be paid, so the card only says to be ready. */
      leaves: (merchant: string) => `${merchant} goes out tomorrow`,
      ready: 'Keep enough in your account for it.',
      action: 'See repeat charges',
      keep: 'Keep it',
      cancel: 'Take me to cancel',
      /** When there is no page to open, only steps. */
      stop: 'How to stop it',
      name: (merchant: string, n: number) => `${merchant}, ${rupees(n)}`,
      asked: 'Did you cancel it?',
      askedBody: 'I can’t see that from here. If you did, I’ll stop reminding you.',
      notYet: 'Not yet',
      done: 'Yes, I did',
      how: 'Stop it where you set it up.',
      howBody: (merchant: string) => `If it’s UPI AutoPay, open your UPI app, then your profile, then Autopay, and find ${merchant}. If a card pays for it, look in your bank’s app.`,
      back: 'Back',
      openApp: (app: string) => `Open ${app}`,
      cancelled: 'I’ve cancelled it',
    },
    over: {
      why: 'This month',
      title: (w: W, by: number) => `${w.name} is ${rupees(by)} over`,
      cover: (from: W, free: number) => `${from.name} has ${rupees(free)} free. Use some of it and your month stays on plan.`,
      /** The month as a whole is already over, so nothing is said about it. */
      covers: (from: W, free: number) => `${from.name} has ${rupees(free)} free, enough to cover this one.`,
      part: (from: W, free: number) => `${from.name} has ${rupees(free)} free.`,
      coverFrom: (from: W) => `Cover it from ${from.name}`,
      coverPart: (from: W, amount: number) => `Cover ${rupees(amount)} of it from ${from.name}`,
    },
    /** A budget that is low, said in the hours most of it goes. What is left is all we know, so nothing is said about what they are about to do. */
    risk: {
      low: (w: W, n: number) => `${rupees(n)} left ${w.for}`,
      why: 'This month',
      left: (till: string) => `${till.charAt(0).toUpperCase()}${till.slice(1)}. Tell me a price and I’ll show what it leaves.`,
      lastNight: 'The month ends tonight.',
      usedUp: (w: W) => `${w.name} is used up for this month`,
      room: (monthLeft: number) => `Your month still has ${rupees(monthLeft)}. Ask me before the next one and we’ll find room.`,
      order: 'I’m about to order',
      buy: 'I want to buy something',
    },
    review: {
      why: 'I wasn’t sure',
      title: (merchant: string) => `Where does ${merchant} belong?`,
      body: (n: number, on: string) => `${rupees(n)} ${on}. One tap and I’ll remember it.`,
      action: 'Sort it',
    },
    /** Two rows that may be one payment. */
    same: {
      why: 'Counted twice?',
      title: 'Is this one payment?',
      body: (a: string, b: string, n: number, on: string) => `${a} and ${b}, ${rupees(n)} each, ${on}.`,
      no: 'Two payments',
      yes: 'It’s the same one',
    },
  },
  traits: {
    mostlyLate: 'Most of your food money goes after 8 pm',
    late: 'Food spending after 8 pm',
    lateWhy: (late: number, all: number, n: number, of: number) => `${rupees(late)} of ${rupees(all)}, across ${n} of ${of} food spends.`,
    weekend: 'You shop mostly at weekends',
    weekendWhy: (n: number, of: number) => `${n} of ${of} shopping spends were on a Saturday or Sunday.`,
    skipper: (w?: W) => (w ? `You skip most ${w.on}` : 'You often choose to skip'),
    skipperWhy: (n: number, of: number) => `${n} of your ${of} skips so far.`,
  },
  /** `after` completes the big number above it. */
  answers: {
    goal: { after: (name: string) => `still to save for ${name}`, text: (saved: number, aMonth: number, date?: string) => `${saved ? `You have saved ${rupees(saved)} so far.` : 'Nothing is in your virtual wallet yet.'} ${date ? `${rupees(aMonth)} a month gets you there by ${date}.` : 'A usual month leaves nothing for it, so I can’t name a day.'}` },
    category: {
      over: (w: W) => `over ${w.for}`,
      left: (w: W, till: string) => `left ${w.for} ${till}`,
      ask: 'Tell me what it costs, and I’ll show what stays.',
      none: 'The rest of the month is already spoken for here.',
    },
    unsure: {
      headline: 'I can’t say for sure yet',
      after: 'left, from what I’ve seen',
      text: 'I don’t know what you spent before you joined. Add this month’s statement, and this becomes a number you can trust.',
    },
    next: {
      none: 'Nothing I know of',
      noneText: 'Add a statement and I’ll look for payments that repeat.',
      after: (merchant: string, when: string) => `for ${merchant}, likely ${when}`,
      then: (merchant: string, n: number, date: string) => `After that, ${merchant} takes ${rupees(n)} around ${date}.`,
      only: 'It’s the only repeat payment I can see.',
    },
    top: {
      after: (w: W) => w.on,
      text: (first: W, percent: number, second: W, n: number) => `${first.name} is ${percent}% of this month. ${second.name} is next at ${rupees(n)}.`,
    },
    /** Small talk. `money` says how the month stands, when that is known. */
    talk: {
      money: (left: number, till: string) => `You have ${rupees(left)} left ${till}.`,
      hi: 'Hi, good to see you.', thanks: 'Any time.', who: `I’m ${VOICE_NAME}. I look after your month with you.`, joke: 'I only help with money. Ask me anything about your month.', okay: 'Yes, so far.',
      over: (n: number) => `You’re ${rupees(n)} over budget this month.`,
      next: 'Tell me what you’re about to buy, and I’ll show what it does to your month.',
      whoText: 'I read your payments on this phone and show what a purchase does to your month, before you pay.',
      save: (place: string) => `Start with ${place}.`,
      saveText: (place: string, total: number, count: number, each: number) => `${place} took ${rupees(total)} this month, about ${rupees(each)} each time. Skip one of ${count} and that money is yours.`,
      sooner: (goal: string, days: number) => `In your virtual wallet, that brings ${goal} ${days === 1 ? 'a day' : `${days} days`} closer.`,
      saveNone: 'Skip one thing you don’t really want.', saveNoneText: 'Tell me before you buy, and I’ll show what it does to your month.',
    },
    about: 'Here is all I remember about you. You can change or remove any of it.',
    unknown: 'I can’t answer that yet',
    unknownText: 'Try asking what is left for a category, how far your goal is, or where you spent the most.',
    noGoal: { headline: 'You haven’t picked a goal yet', text: 'Open Goals and say what you’re saving for. Then I can tell you how far it is.', unknownText: 'Try asking what is left for a category, or where you spent the most.' },
  },
};

export type CoachCopy = typeof en;

/** Hindi verbs show gender, so lines about the person avoid them: no "आप करते हैं". The coach is a woman: "मैं दिखा दूँगी". */
const hi: CoachCopy = {
  greeting: { over: 'बजट से ज़्यादा', morning: 'गुड मॉर्निंग', day: 'नमस्ते', evening: 'गुड ईवनिंग', night: 'गुड ईवनिंग' },
  ideas: {
    left: 'इस महीने कितने पैसे बाकी हैं?',
    next: 'अगला पेमेंट किसका कटेगा?',
    goal: (g) => `${g} कितनी दूर है?`,
    most: 'सबसे ज़्यादा खर्च कहाँ हुआ?',
    carry: (month) => `${month} के लिए कितने पैसे बचेंगे?`, save: 'सबसे ज़्यादा बचत कहाँ हो सकती है?', paid: 'कल ऑटो के 60, चाय के 20 दिए',
  },
  cards: {
    learn: {
      whySome: 'कुछ छूट रहा है',
      whyNone: 'पहले आपका महीना समझ लें',
      title: 'अब तक कितना खर्च हुआ?',
      body: 'इस महीने अब तक का खर्च जोड़िए। फिर पता चलेगा कि सच में कितना बाकी है, हर महीने क्या कटता है और पैसा कहाँ जाता है।',
      action: 'मेरे खर्च जोड़ें',
    },
    wish: {
      why: '24 घंटे पूरे हुए',
      title: (item) => `${item} अब भी चाहिए?`,
      body: (n) => `न लें तो ${rupees(n)} आपके पास रहेंगे।`,
      action: 'तय करें',
    },
    debit: {
      title: (m) => `${m} कल रिन्यू होगा`,
      takes: (n, card) => `शायद ${rupees(n)} ${card ? 'कार्ड पर जुड़ेंगे' : 'बैंक से कटेंगे'}`,
      opened: (d) =>
        d < 1 ? 'इसे आज ही खोला था।' : d === 1 ? 'आख़िरी बार कल खोला था।' : `इस फ़ोन पर आख़िरी बार ${d < 14 ? `${d} दिन` : d < 60 ? `${Math.floor(d / 7)} हफ़्ते` : `${Math.floor(d / 30)} महीने`} पहले खोला था।`,
      body: 'अब भी काम आ रहा है? इसे रोकने का अभी वक़्त है।',
      leaves: (m) => `${m} के पैसे कल कटेंगे`,
      ready: 'इसके लिए खाते में पैसे रखिए।',
      action: 'हर महीने के पेमेंट देखें',
      keep: 'चालू रखें',
      cancel: 'बंद करने का पेज खोलें',
      stop: 'कैसे रोकें',
      name: (m, n) => `${m}, ${rupees(n)}`,
      asked: 'क्या यह बंद हो गया?',
      askedBody: 'यहाँ से यह दिखता नहीं। बंद हो गया हो तो आगे याद नहीं दिलाऊँगी।',
      notYet: 'अभी नहीं',
      done: 'हाँ, हो गया',
      how: 'जहाँ चालू किया था, वहीं बंद होगा।',
      howBody: (m) => `UPI AutoPay हो तो अपना UPI ऐप खोलिए, फिर प्रोफ़ाइल में Autopay, और वहाँ ${m} ढूँढिए। पैसे कार्ड से कटते हों तो बैंक के ऐप में देखिए।`,
      back: 'वापस',
      openApp: (app) => `${app} खोलें`,
      cancelled: 'बंद कर दिया',
    },
    over: {
      why: 'इस महीने',
      title: (w, by) => `${w.on} ${rupees(by)} ज़्यादा खर्च`,
      cover: (w, n) => `${w.budgetOf} में ${rupees(n)} बाकी हैं। उसमें से थोड़ा ले लें तो महीना प्लान पर रहेगा।`,
      covers: (w, n) => `${w.budgetOf} में ${rupees(n)} बाकी हैं। इतने में यह पूरा हो जाएगा।`,
      part: (w, n) => `${w.budgetOf} में ${rupees(n)} बाकी हैं।`,
      coverFrom: (w) => `${w.budgetOf} से लें`,
      coverPart: (w, n) => `${w.budgetOf} से ${rupees(n)} लें`,
    },
    risk: {
      low: (w, n) => `${w.for} ${rupees(n)} बाकी`,
      why: 'इस महीने',
      left: (till) => `${till}। दाम बताइए, मैं दिखा दूँगी कि कितना बचेगा।`,
      lastNight: 'महीना आज रात ख़त्म हो रहा है।',
      usedUp: (w) => `इस महीने ${w.budget} ख़त्म हो गया`,
      room: (n) => `महीने में अब भी ${rupees(n)} बाकी हैं। अगली चीज़ लेने से पहले पूछ लीजिए, मैं जगह निकाल लूँगी।`,
      order: 'कुछ ऑर्डर करना है',
      buy: 'कुछ लेना है',
    },
    review: {
      why: 'यह पक्का समझ नहीं आया',
      title: (m) => `${m} किस खर्च में रखें?`,
      body: (n, on) => `${on} ${rupees(n)}। एक बार बता दीजिए, आगे याद रहेगा।`,
      action: 'बताएँ',
    },
    same: {
      why: 'कहीं दो बार तो नहीं गिना?',
      title: 'क्या यह एक ही पेमेंट है?',
      body: (a, b, n, on) => `${a} और ${b}, दोनों ${rupees(n)}, ${on}।`,
      no: 'दो अलग हैं',
      yes: 'एक ही है',
    },
  },
  traits: {
    mostlyLate: 'खाने का ज़्यादातर खर्च रात 8 के बाद होता है',
    late: 'रात 8 के बाद खाने का खर्च',
    lateWhy: (late, all, n, of) => `${rupees(all)} में से ${rupees(late)}। खाने के ${of} खर्चों में से ${n} बार।`,
    weekend: 'आपकी ज़्यादातर शॉपिंग वीकेंड पर होती है',
    weekendWhy: (n, of) => `शॉपिंग के ${of} में से ${n} खर्च शनिवार या रविवार को हुए।`,
    skipper: (w) => (w ? `${w.on} आपने सबसे ज़्यादा बार छोड़ा है` : 'आपने कई बार छोड़ा है'),
    skipperWhy: (n, of) => `अब तक छोड़ी ${of} चीज़ों में से ${n} यहीं की ${n === 1 ? 'थी' : 'थीं'}।`,
  },
  answers: {
    goal: { after: (name) => `${name} के लिए और जोड़ने हैं`, text: (saved, n, date) => `${saved ? `अब तक ${rupees(saved)} जुड़े हैं।` : 'वर्चुअल वॉलेट में अभी कुछ नहीं है।'} ${date ? `महीने के ${rupees(n)} जोड़ें तो ${date} तक पूरा।` : 'आम महीने में इसके लिए कुछ नहीं बचता, इसलिए मैं तारीख नहीं बता सकती।'}` },
    category: {
      over: (w) => `${w.budgetOf} से ज़्यादा`,
      left: (w, till) => `${w.for} बाकी, ${till}`,
      ask: 'दाम बता दीजिए, फिर मैं दिखा दूँगी कि कितना बचेगा।',
      none: 'इस महीने इसमें अब और जगह नहीं है।',
    },
    unsure: {
      headline: 'अभी पक्का नहीं कह सकती',
      after: 'बाकी, जितना अब तक दिखा उसके हिसाब से',
      text: 'ऐप शुरू करने से पहले का खर्च अभी नहीं पता। इस महीने का स्टेटमेंट जोड़िए, फिर मैं बाकी रकम भरोसे से बता पाऊँगी।',
    },
    next: {
      none: 'अभी कुछ नहीं दिख रहा',
      noneText: 'स्टेटमेंट जोड़िए, फिर मैं हर महीने कटने वाले पेमेंट ढूँढ लूँगी।',
      after: (m, when) => `${m} के, शायद ${when}`,
      then: (m, n, date) => `उसके बाद ${date} के आसपास ${m} के ${rupees(n)} कटेंगे।`,
      only: 'हर महीने का यही एक पेमेंट दिख रहा है।',
    },
    top: { after: (w) => w.on, text: (a, p, b, n) => `इस महीने का ${p}% खर्च ${a.on} हुआ। उसके बाद ${b.on} ${rupees(n)}।` },
    talk: {
      money: (left, till) => `${till} ${rupees(left)} बाकी हैं।`,
      hi: 'नमस्ते, आपसे मिलकर अच्छा लगा।', thanks: 'कभी भी।', who: `मैं ${VOICE_NAME} हूँ। आपके साथ मिलकर महीने का ध्यान रखती हूँ।`, joke: 'मैं सिर्फ़ पैसों में मदद करती हूँ। अपने महीने के बारे में कुछ भी पूछिए।', okay: 'हाँ, अब तक सब ठीक है।',
      over: (n) => `इस महीने बजट से ${rupees(n)} ज़्यादा खर्च हुए हैं।`,
      next: 'जो ख़रीदना है वह बताइए, मैं दिखा दूँगी कि महीने पर क्या असर होगा।',
      whoText: 'मैं आपके पेमेंट इसी फ़ोन पर पढ़ती हूँ, और पैसे देने से पहले दिखाती हूँ कि महीने पर क्या असर होगा।',
      save: (place) => `${place} से शुरू कीजिए।`,
      saveText: (place, total, count, each) => `इस महीने ${place} पर ${rupees(total)} गए, हर बार करीब ${rupees(each)}। ${count} में से एक छोड़ दें तो वह पैसा आपका।`,
      sooner: (goal, days) => `इसे वर्चुअल वॉलेट में डालें, तो ${goal} ${days} दिन पास आ जाएगा।`,
      saveNone: 'एक ऐसी चीज़ छोड़िए जो सच में नहीं चाहिए।', saveNoneText: 'ख़रीदने से पहले बताइए, मैं दिखा दूँगी कि महीने पर क्या असर होगा।',
    },
    about: 'आपके बारे में जो कुछ मुझे याद है, सब यहाँ है। इसमें से कुछ भी बदला या हटाया जा सकता है।',
    unknown: 'इसका जवाब मैं अभी नहीं दे सकती',
    unknownText: 'पूछकर देखिए: किसी बजट में कितना बाकी है, लक्ष्य कितनी दूर है, या सबसे ज़्यादा खर्च कहाँ हुआ।',
    noGoal: { headline: 'अभी कोई लक्ष्य नहीं चुना है', text: 'लक्ष्य वाला पेज खोलकर बताइए कि किस चीज़ के लिए बचाना है। फिर मैं दूरी भी बता पाऊँगी।', unknownText: 'पूछकर देखिए: किसी बजट में कितना बाकी है, या सबसे ज़्यादा खर्च कहाँ हुआ।' },
  },
};

/** As in Hindi, the coach is a woman, "दाखवते", and lines about the person avoid their gender: no "तुम्ही थांबलात". */
const mrCopy: CoachCopy = {
  greeting: { over: 'बजेटपेक्षा जास्त', morning: 'शुभ सकाळ', day: 'नमस्कार', evening: 'शुभ संध्याकाळ', night: 'शुभ संध्याकाळ' },
  ideas: {
    left: 'या महिन्यात किती पैसे बाकी आहेत?',
    next: 'पुढचे पैसे कशाचे कापले जातील?',
    goal: (g) => `${g} किती दूर आहे?`,
    most: 'सगळ्यात जास्त खर्च कुठे झाला?',
    carry: (month) => `${mr(month, 'साठी')} किती पैसे उरतील?`, save: 'सगळ्यात जास्त बचत कुठे होऊ शकते?', paid: 'काल रिक्षाला 60, चहाला 20 दिले',
  },
  cards: {
    learn: {
      whySome: 'काहीतरी राहिलंय',
      whyNone: 'आधी तुमचा महिना समजून घेऊ',
      title: 'आतापर्यंत किती खर्च झाला?',
      body: 'या महिन्यात आतापर्यंत झालेला खर्च जोडा. मग कळेल की खरंच किती बाकी आहे, दर महिन्याला काय कापलं जातं आणि पैसे कुठे जातात.',
      action: 'माझे खर्च जोडा',
    },
    wish: {
      why: '24 तास झाले',
      title: (item) => `${item} अजूनही घ्यावंसं वाटतंय?`,
      body: (n) => `घेतलं नाही तर ${rupees(n)} तुमच्याकडे राहतील.`,
      action: 'ठरवा',
    },
    debit: {
      title: (m) => `${m} उद्या रिन्यू होईल`,
      takes: (n, card) => `बहुतेक ${rupees(n)} ${card ? 'कार्डवर लागतील' : 'बँकेतून जातील'}`,
      opened: (d) =>
        d < 1 ? 'हे आजच उघडलं होतं.' : d === 1 ? 'शेवटचं काल उघडलं होतं.' : `या फोनवर शेवटचं ${d < 14 ? `${d} दिवसांपूर्वी` : d < 60 ? `${Math.floor(d / 7)} आठवड्यांपूर्वी` : `${Math.floor(d / 30)} महिन्यांपूर्वी`} उघडलं होतं.`,
      body: 'अजूनही वापरताय? थांबवायला अजून वेळ आहे.',
      leaves: (m) => `${mr(m, 'चे')} पैसे उद्या जातील`,
      ready: 'यासाठी खात्यात पैसे ठेवा.',
      action: 'दर महिन्याची पेमेंट्स बघा',
      keep: 'चालू ठेवा',
      cancel: 'बंद करायचं पेज उघडा',
      stop: 'कसं थांबवायचं',
      name: (m, n) => `${m}, ${rupees(n)}`,
      asked: 'ते बंद झालं का?',
      askedBody: 'इथून ते दिसत नाही. बंद झालं असेल तर पुन्हा आठवण करणार नाही.',
      notYet: 'अजून नाही',
      done: 'हो, झालं',
      how: 'जिथे सुरू केलं, तिथेच बंद होईल.',
      howBody: (m) => `UPI AutoPay असेल तर तुमचं UPI ॲप उघडा, मग प्रोफाइलमध्ये Autopay, आणि तिथे ${m} शोधा. पैसे कार्डवरून जात असतील तर बँकेच्या ॲपमध्ये बघा.`,
      back: 'मागे',
      openApp: (app) => `${app} उघडा`,
      cancelled: 'बंद केलं',
    },
    over: {
      why: 'या महिन्यात',
      title: (w, by) => `${w.on} ${rupees(by)} जास्त खर्च`,
      cover: (w, n) => `${w.budgetOf}मध्ये ${rupees(n)} बाकी आहेत. त्यातले थोडे घेतले तर महिना प्लॅनवर राहील.`,
      covers: (w, n) => `${w.budgetOf}मध्ये ${rupees(n)} बाकी आहेत. तेवढ्यात हे भरून निघेल.`,
      part: (w, n) => `${w.budgetOf}मध्ये ${rupees(n)} बाकी आहेत.`,
      coverFrom: (w) => `${w.budgetOf}मधून घ्या`,
      coverPart: (w, n) => `${w.budgetOf}मधून ${rupees(n)} घ्या`,
    },
    risk: {
      low: (w, n) => `${w.for} ${rupees(n)} बाकी`,
      why: 'या महिन्यात',
      left: (till) => `${till}. किंमत सांगा, किती उरेल ते दाखवते.`,
      lastNight: 'महिना आज रात्री संपतोय.',
      usedUp: (w) => `${w.budget} या महिन्यापुरतं संपलं`,
      room: (n) => `महिन्यात अजून ${rupees(n)} बाकी आहेत. पुढचं काही घेण्याआधी विचारा, जागा काढेन.`,
      order: 'काहीतरी ऑर्डर करायचंय',
      buy: 'काहीतरी घ्यायचंय',
    },
    review: {
      why: 'हे नक्की कळलं नाही',
      title: (m) => `${m} कुठल्या खर्चात धरायचं?`,
      body: (n, on) => `${on} ${rupees(n)}. एकदा सांगा, पुढे लक्षात राहील.`,
      action: 'सांगा',
    },
    same: {
      why: 'दोनदा मोजलं का?',
      title: 'हे एकच पेमेंट आहे का?',
      body: (a, b, n, on) => `${a} आणि ${b}, दोन्ही ${rupees(n)}, ${on}.`,
      no: 'दोन वेगळी आहेत',
      yes: 'एकच आहे',
    },
  },
  traits: {
    mostlyLate: 'खाण्याचा बहुतेक खर्च रात्री 8 नंतर होतो',
    late: 'रात्री 8 नंतरचा खाण्याचा खर्च',
    lateWhy: (late, all, n, of) => `${rupees(all)} पैकी ${rupees(late)}. खाण्याच्या ${of} खर्चांपैकी ${n} वेळा.`,
    weekend: 'तुमची बहुतेक शॉपिंग वीकेंडला होते',
    weekendWhy: (n, of) => `शॉपिंगच्या ${of} पैकी ${n} खर्च शनिवारी किंवा रविवारी झाले.`,
    skipper: (w) => (w ? `${w.on} तुम्ही सगळ्यात जास्त वेळा सोडलं आहे` : 'तुम्ही बऱ्याचदा सोडलं आहे'),
    skipperWhy: (n, of) => `आतापर्यंत सोडलेल्या ${of} गोष्टींपैकी ${n} ${n === 1 ? 'यातली' : 'यातल्या'}.`,
  },
  answers: {
    goal: { after: (name) => `${mr(name, 'साठी')} अजून जमवायचेत`, text: (saved, n, date) => `${saved ? `आतापर्यंत ${rupees(saved)} जमलेत.` : 'व्हर्च्युअल वॉलेटमध्ये अजून काही नाही.'} ${date ? `महिन्याला ${rupees(n)} जमवले तर ${date}पर्यंत पोहोचाल.` : 'नेहमीच्या महिन्यात यासाठी काही उरत नाही, म्हणून मी तारीख सांगू शकत नाही.'}` },
    category: {
      over: (w) => `${w.budgetOf}पेक्षा जास्त`,
      left: (w, till) => `${w.for} बाकी, ${till}`,
      ask: 'किंमत सांगा, मग किती उरेल ते मी दाखवते.',
      none: 'या महिन्यात यात आता जागा उरलेली नाही.',
    },
    unsure: {
      headline: 'अजून खात्रीने सांगता येत नाही',
      after: 'बाकी, आतापर्यंत जेवढं दिसलं त्यावरून',
      text: 'ॲप सुरू करण्याआधीचा खर्च अजून माहीत नाही. या महिन्याचं स्टेटमेंट जोडा, मग बाकी रक्कम खात्रीने सांगता येईल.',
    },
    next: {
      none: 'सध्या काही दिसत नाही',
      noneText: 'स्टेटमेंट जोडा, मग दर महिन्याला कापली जाणारी पेमेंट्स शोधेन.',
      after: (m, when) => `${mr(m, 'चे')}, बहुतेक ${when}`,
      then: (m, n, date) => `त्यानंतर ${date}च्या आसपास ${mr(m, 'चे')} ${rupees(n)} कापले जातील.`,
      only: 'दर महिन्याचं हे एकच पेमेंट दिसतंय.',
    },
    top: { after: (w) => w.on, text: (a, p, b, n) => `या महिन्याचा ${p}% खर्च ${a.on} झाला. त्यानंतर ${b.on} ${rupees(n)}.` },
    talk: {
      money: (left, till) => `${till} ${rupees(left)} बाकी आहेत.`,
      hi: 'नमस्कार, छान वाटलं.', thanks: 'कधीही.', who: `मी ${VOICE_NAME}. तुमच्या महिन्याकडे मी तुमच्यासोबत लक्ष ठेवते.`, joke: 'मी फक्त पैशांच्या बाबतीत मदत करते. तुमच्या महिन्याबद्दल काहीही विचारा.', okay: 'हो, आतापर्यंत सगळं ठीक आहे.',
      over: (n) => `या महिन्यात बजेटपेक्षा ${rupees(n)} जास्त खर्च झाले आहेत.`,
      next: 'काय घ्यायचं आहे ते सांगा, महिन्यावर काय परिणाम होईल ते मी दाखवते.',
      whoText: 'मी तुमची पेमेंट्स याच फोनवर वाचते, आणि पैसे देण्याआधी महिन्यावर काय परिणाम होईल ते दाखवते.',
      save: (place) => `${mr(place, 'पासून')} सुरुवात करा.`,
      saveText: (place, total, count, each) => `या महिन्यात ${mr(place, 'वर')} ${rupees(total)} गेले, दर वेळी साधारण ${rupees(each)}. ${count} पैकी एक सोडलं तर ते पैसे तुमचे.`,
      sooner: (goal, days) => `ते व्हर्च्युअल वॉलेटमध्ये टाकले, तर ${goal} ${days} दिवस जवळ येईल.`,
      saveNone: 'खरंच नको असलेली एक गोष्ट सोडा.', saveNoneText: 'घेण्याआधी सांगा, महिन्यावर काय परिणाम होईल ते मी दाखवते.',
    },
    about: 'तुमच्याबद्दल मला जे काही लक्षात आहे, ते सगळं इथे आहे. त्यातलं काहीही बदलता किंवा काढता येतं.',
    unknown: 'याचं उत्तर मला अजून देता येत नाही',
    unknownText: 'असं विचारून बघा: एखाद्या बजेटमध्ये किती बाकी आहे, ध्येय किती दूर आहे, किंवा सगळ्यात जास्त खर्च कुठे झाला.',
    noGoal: { headline: 'अजून ध्येय ठरलेलं नाही', text: 'ध्येय पान उघडून सांगा, कशासाठी पैसे साठवायचे आहेत. मग ते किती दूर आहे तेही मी सांगेन.', unknownText: 'असं विचारून बघा: एखाद्या बजेटमध्ये किती बाकी आहे, किंवा सगळ्यात जास्त खर्च कुठे झाला.' },
  },
};

export const coachCopy: Record<Lang, CoachCopy> = { 'en-IN': en, 'hi-IN': hi, 'mr-IN': mrCopy };
