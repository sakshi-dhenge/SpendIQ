import { rupees } from '../core/format.ts';
import type { Lang } from '../core/types.ts';
import { mr, type CategoryWords } from './words.ts';

type W = CategoryWords;

/** Everything the coach says about the ledger: the cards on Home, the traits it has learned, and its answers. */
const en = {
  greeting: { over: 'Over for now, and fixable', morning: 'Good morning', day: 'Good afternoon', evening: 'Good evening', night: 'Winding down' },
  /** The offline reader in `services/parse.ts` must be able to route every one of these. */
  ideas: {
    dinner: 'Can I order dinner?',
    today: 'What can I spend today?',
    next: 'What leaves my account next?',
    goal: (goal: string) => `How far is my ${goal}?`,
    most: 'Where did I spend the most?',
  },
  cards: {
    learn: {
      whySome: 'Something is missing',
      whyNone: 'Let’s get to know your month',
      title: 'What’s already gone?',
      body: 'Add a statement or a few screenshots. Then I can tell you what’s safe to spend, what repeats and where your money goes.',
      action: 'Add my spending',
    },
    wish: {
      why: 'You waited 24 hours',
      title: (item: string) => `Still want the ${item.toLowerCase()}?`,
      body: (n: number, goal: string) => `If the urge has passed, ${rupees(n)} goes to ${goal}.`,
      action: 'Decide',
    },
    debit: {
      why: 'Repeats every month',
      /** `when` is "today", "tomorrow" or "on 28 December", already in this language. */
      title: (merchant: string, n: number, when: string) => `${merchant} takes ${rupees(n)} ${when}`,
      body: 'Still using it? There is time to stop it in your UPI or card app.',
      action: 'See repeat charges',
    },
    over: {
      why: 'It happens',
      title: (w: W, by: number) => `${w.name} is ${rupees(by)} over`,
      cover: (from: W, free: number) => `${from.name} has ${rupees(free)} free. Use some of it and your month stays on plan.`,
      monthLeft: (n: number) => `Your month as a whole still has ${rupees(n)}.`,
      light: 'Let’s keep the next few days light.',
      coverFrom: (from: W) => `Cover it from ${from.name}`,
    },
    spent: {
      usedUp: (w: W) => `${w.name} is used up for this month`,
      onlyLeft: (w: W, n: number) => `Only ${rupees(n)} left for ${w.inline}`,
      body: (monthLeft: number) => `Your month still has ${rupees(monthLeft)}. Ask me before the next one and we’ll find room.`,
      action: 'I want to buy something',
    },
    risk: {
      why: 'This is your usual ordering time',
      title: (w: W, n: number) => `${rupees(n)} for ${w.inline} till the month ends`,
      body: (perDay: number) => `Skipping tonight’s order leaves ${rupees(perDay)} a day from tomorrow.`,
      action: 'I’m about to order',
    },
    tight: {
      title: (w: W) => `${w.name} is getting tight`,
      body: (left: number, perDay: number) => `${rupees(left)} left, about ${rupees(perDay)} a day.`,
    },
    daysToGo: (n: number) => `${n} days to go`,
    whereItWent: 'See where it went',
    today: {
      whyMorning: 'Your day',
      why: 'Today',
      title: (n: number) => `${rupees(n)} is comfortable today`,
      rolls: 'Whatever you don’t use rolls into tomorrow.',
      up: (before: number) => `Up from ${rupees(before)} yesterday, because you spent less than planned.`,
      down: (before: number) => `Yesterday ran a little over, so it’s down from ${rupees(before)}.`,
    },
    milestone: {
      quarter: (n: number) => `${rupees(n)} to the first quarter`,
      half: (n: number) => `${rupees(n)} to halfway`,
      threeQuarters: (n: number) => `${rupees(n)} to three quarters`,
      finish: (n: number) => `${rupees(n)} to the finish`,
      soon: 'You could reach it today.',
      days: (n: number) => `${n} days at your usual pace, or sooner with a skip or two.`,
    },
    seeGoal: 'See the goal',
    reached: {
      why: 'You did it',
      title: (goal: string) => `${goal} is fully saved`,
      body: 'Pick what comes next while the habit is warm.',
      action: 'Set the next goal',
    },
    review: {
      why: 'I wasn’t sure',
      title: (merchant: string) => `Where does ${merchant} belong?`,
      body: (n: number, on: string) => `${rupees(n)} ${on}. One tap and I’ll remember it.`,
      action: 'Sort it',
    },
    quietWin: {
      why: 'Today',
      title: (n: number) => `${rupees(n)} kept`,
      body: (goal: string, days: number) => `${goal} is now ${days} days away.`,
    },
  },
  traits: {
    mostlyLate: 'Most of your food money goes after 8 pm',
    late: 'Late orders add up',
    lateWhy: (late: number, all: number, n: number, of: number) => `${rupees(late)} of ${rupees(all)}, across ${n} of ${of} food spends.`,
    weekend: 'You shop mostly at weekends',
    weekendWhy: (n: number, of: number) => `${n} of ${of} shopping spends were on a Saturday or Sunday.`,
    skipper: (w?: W) => `You’re good at skipping ${w?.inline ?? 'this'}`,
    skipperWhy: (n: number, of: number) => `${n} of your ${of} skips so far.`,
  },
  /** `after` completes the big number above it. */
  answers: {
    goal: { after: 'to go', text: (saved: number, perDay: number, date: string) => `You have saved ${rupees(saved)} so far. At ${rupees(perDay)} a day you get there on ${date}.` },
    category: {
      over: (w: W) => `over ${w.for}`,
      left: (w: W, days: number) => `left ${w.for}, ${days} days to go`,
      overText: 'Every rupee you skip now brings next month closer to normal.',
      perDay: (n: number) => `Anything up to ${rupees(n)} today keeps you on plan.`,
      none: 'The rest of the month is already spoken for here.',
    },
    unsure: {
      after: 'left, from what I’ve seen',
      text: 'I don’t know what you spent before you joined. Add this month’s statement and I can give you a daily amount you can trust.',
    },
    today: {
      after: 'comfortable today',
      over: (by: number) => `This month is ${rupees(by)} over, so a quiet day helps most.`,
      left: (n: number, days: number) => `${rupees(n)} is left for ${days} days. What you don’t use rolls into tomorrow.`,
    },
    next: {
      none: 'Nothing I know of',
      noneText: 'Add a statement and I’ll look for payments that repeat.',
      after: (merchant: string, when: string) => `for ${merchant.toLowerCase()}, likely ${when}`,
      then: (merchant: string, n: number, date: string) => `After that, ${merchant.toLowerCase()} takes ${rupees(n)} around ${date}.`,
      only: 'It’s the only repeat payment I can see.',
    },
    top: {
      after: (w: W) => w.on,
      text: (first: W, percent: number, second: W, n: number) => `${first.name} is ${percent}% of this month. ${second.name} is next at ${rupees(n)}.`,
    },
    unknown: 'I can’t answer that yet',
    unknownText: 'Try asking what is left for a category, how far your goal is, or where you spent the most.',
  },
};

export type CoachCopy = typeof en;

/** Hindi verbs show gender, so lines about the person avoid them: no "आप करते हैं". The coach drops "हम": "फिर पूछेंगे". */
const hi: CoachCopy = {
  greeting: { over: 'ज़्यादा हुआ, सँभल जाएगा', morning: 'गुड मॉर्निंग', day: 'नमस्ते', evening: 'गुड ईवनिंग', night: 'दिन पूरा होने को है' },
  ideas: {
    dinner: 'क्या खाना ऑर्डर कर लें?',
    today: 'आज कितना खर्च ठीक रहेगा?',
    next: 'अगला पैसा किसका कटेगा?',
    goal: (g) => `${g} कितनी दूर है?`,
    most: 'सबसे ज़्यादा खर्च कहाँ हुआ?',
  },
  cards: {
    learn: {
      whySome: 'कुछ छूट रहा है',
      whyNone: 'पहले आपका महीना समझ लें',
      title: 'अब तक कितना खर्च हुआ?',
      body: 'स्टेटमेंट या कुछ स्क्रीनशॉट जोड़िए। फिर पता चलेगा कि कितना खर्च आराम से चलेगा, हर महीने क्या कटता है और पैसा कहाँ जाता है।',
      action: 'मेरे खर्च जोड़ें',
    },
    wish: {
      why: '24 घंटे पूरे हुए',
      title: (item) => `${item} अब भी चाहिए?`,
      body: (n, g) => `मन बदल गया हो तो ${rupees(n)} ${g} में जुड़ जाएँगे।`,
      action: 'तय करें',
    },
    debit: {
      why: 'हर महीने कटता है',
      title: (m, n, when) => `${m} के ${rupees(n)} ${when} कटेंगे`,
      body: 'अब भी काम आ रहा है? नहीं तो UPI या कार्ड ऐप में इसे रोकने का अभी वक़्त है।',
      action: 'हर महीने के पेमेंट देखें',
    },
    over: {
      why: 'हो जाता है',
      title: (w, by) => `${w.budget} ${rupees(by)} ज़्यादा हो गया`,
      cover: (w, n) => `${w.budgetOf} में ${rupees(n)} बचे हैं। उसमें से थोड़ा ले लें तो महीना प्लान पर रहेगा।`,
      monthLeft: (n) => `पूरे महीने के बजट में अब भी ${rupees(n)} बाकी हैं।`,
      light: 'अगले कुछ दिन खर्च थोड़ा हल्का रखते हैं।',
      coverFrom: (w) => `${w.budgetOf} से लें`,
    },
    spent: {
      usedUp: (w) => `इस महीने ${w.budget} ख़त्म हो गया`,
      onlyLeft: (w, n) => `${w.for} बस ${rupees(n)} बचे हैं`,
      body: (n) => `महीने में अब भी ${rupees(n)} बाकी हैं। अगली चीज़ लेने से पहले पूछ लीजिए, जगह निकाल लेंगे।`,
      action: 'कुछ लेना है',
    },
    risk: {
      why: 'आपके ऑर्डर का यही वक़्त होता है',
      title: (w, n) => `महीने के आख़िर तक ${w.for} ${rupees(n)}`,
      body: (n) => `आज रात का ऑर्डर छोड़ दें तो कल से रोज़ ${rupees(n)} मिलेंगे।`,
      action: 'कुछ ऑर्डर करना है',
    },
    tight: {
      title: (w) => `${w.budget} कम पड़ रहा है`,
      body: (left, n) => `${rupees(left)} बाकी, यानी रोज़ करीब ${rupees(n)}।`,
    },
    daysToGo: (n) => (n === 1 ? 'महीने का आख़िरी दिन' : `${n} दिन बाकी`),
    whereItWent: 'देखें, कहाँ गया',
    today: {
      whyMorning: 'आपका दिन',
      why: 'आज',
      title: (n) => `आज ${rupees(n)} तक आराम से चलेगा`,
      rolls: 'आज जो बचेगा, वह कल में जुड़ जाएगा।',
      up: (n) => `कल ${rupees(n)} थे। प्लान से कम खर्च हुआ, इसलिए आज ज़्यादा हैं।`,
      down: (n) => `कल ${rupees(n)} थे। खर्च थोड़ा ज़्यादा हुआ, इसलिए आज कम हैं।`,
    },
    milestone: {
      quarter: (n) => `पहली चौथाई से ${rupees(n)} दूर`,
      half: (n) => `आधे रास्ते से ${rupees(n)} दूर`,
      threeQuarters: (n) => `तीन चौथाई से ${rupees(n)} दूर`,
      finish: (n) => `मंज़िल से ${rupees(n)} दूर`,
      soon: 'यह आज ही पूरा हो सकता है।',
      days: (n) => `इसी रफ़्तार से ${n} दिन। एक-दो चीज़ें छोड़ दें तो और जल्दी।`,
    },
    seeGoal: 'लक्ष्य देखें',
    reached: {
      why: 'आपने कर दिखाया',
      title: (g) => `${g} के पूरे पैसे जुड़ गए`,
      body: 'आदत बनी हुई है, अगला लक्ष्य अभी चुन लीजिए।',
      action: 'अगला लक्ष्य चुनें',
    },
    review: {
      why: 'यह पक्का समझ नहीं आया',
      title: (m) => `${m} किस खर्च में रखें?`,
      body: (n, on) => `${on} ${rupees(n)}। एक बार बता दीजिए, आगे याद रहेगा।`,
      action: 'बताएँ',
    },
    quietWin: { why: 'आज', title: (n) => `${rupees(n)} बचाए`, body: (g, n) => `${g} अब ${n} दिन दूर है।` },
  },
  traits: {
    mostlyLate: 'खाने का ज़्यादातर खर्च रात 8 के बाद होता है',
    late: 'देर के ऑर्डर मिलकर बड़े हो जाते हैं',
    lateWhy: (late, all, n, of) => `${rupees(all)} में से ${rupees(late)}। खाने के ${of} खर्चों में से ${n} बार।`,
    weekend: 'आपकी ज़्यादातर शॉपिंग वीकेंड पर होती है',
    weekendWhy: (n, of) => `शॉपिंग के ${of} में से ${n} खर्च शनिवार या रविवार को हुए।`,
    skipper: (w) => (w ? `${w.on} आपका कंट्रोल अच्छा है` : 'आपका कंट्रोल अच्छा है'),
    skipperWhy: (n, of) => `अब तक छोड़ी ${of} चीज़ों में से ${n} यहीं की ${n === 1 ? 'थी' : 'थीं'}।`,
  },
  answers: {
    goal: { after: 'और जोड़ने हैं', text: (saved, n, date) => `अब तक ${rupees(saved)} बचे हैं। रोज़ ${rupees(n)} जोड़ें तो ${date} तक पूरा।` },
    category: {
      over: (w) => `${w.budgetOf} से ज़्यादा`,
      left: (w, n) => `${w.for} बाकी, ${n === 1 ? 'महीने का आख़िरी दिन' : `महीने के ${n} दिन और`}`,
      overText: 'अब हर छोड़ी हुई चीज़ अगले महीने को सँभालेगी।',
      perDay: (n) => `आज ${rupees(n)} तक खर्च रखें तो प्लान सही चलेगा।`,
      none: 'इस महीने इसमें अब और जगह नहीं है।',
    },
    unsure: {
      after: 'बाकी, जितना अब तक दिखा उसके हिसाब से',
      text: 'ऐप शुरू करने से पहले का खर्च अभी नहीं पता। इस महीने का स्टेटमेंट जोड़िए, फिर रोज़ की भरोसेमंद रकम बता पाएँगे।',
    },
    today: {
      after: 'आज आराम से चलेगा',
      over: (n) => `यह महीना ${rupees(n)} ज़्यादा हो गया है। आज कम खर्च करना सबसे काम आएगा।`,
      left: (n, days) => `${days} दिन के लिए ${rupees(n)} बाकी हैं। आज जो बचेगा, वह कल में जुड़ जाएगा।`,
    },
    next: {
      none: 'अभी कुछ नहीं दिख रहा',
      noneText: 'स्टेटमेंट जोड़िए, फिर हर महीने कटने वाले पेमेंट ढूँढ लेंगे।',
      after: (m, when) => `${m} के, शायद ${when}`,
      then: (m, n, date) => `उसके बाद ${date} के आसपास ${m} के ${rupees(n)} कटेंगे।`,
      only: 'हर महीने का यही एक पेमेंट दिख रहा है।',
    },
    top: { after: (w) => w.on, text: (a, p, b, n) => `इस महीने का ${p}% खर्च ${a.on} हुआ। उसके बाद ${b.on} ${rupees(n)}।` },
    unknown: 'इसका जवाब अभी नहीं आता',
    unknownText: 'पूछकर देखिए: किसी बजट में कितना बचा है, लक्ष्य कितनी दूर है, या सबसे ज़्यादा खर्च कहाँ हुआ।',
  },
};

/** As in Hindi, verbs avoid the speaker's gender: no "सांगतो", no "तुम्ही थांबलात". */
const mrCopy: CoachCopy = {
  greeting: { over: 'जास्त झालं, पण सावरेल', morning: 'शुभ सकाळ', day: 'नमस्कार', evening: 'शुभ संध्याकाळ', night: 'दिवस संपत आला' },
  ideas: {
    dinner: 'जेवण ऑर्डर करू का?',
    today: 'आज किती खर्च चालेल?',
    next: 'पुढचे पैसे कशाचे कापले जातील?',
    goal: (g) => `${g} किती दूर आहे?`,
    most: 'सगळ्यात जास्त खर्च कुठे झाला?',
  },
  cards: {
    learn: {
      whySome: 'काहीतरी राहिलंय',
      whyNone: 'आधी तुमचा महिना समजून घेऊ',
      title: 'आतापर्यंत किती खर्च झाला?',
      body: 'स्टेटमेंट किंवा काही स्क्रीनशॉट जोडा. मग कळेल की किती खर्च निवांत चालेल, दर महिन्याला काय कापलं जातं आणि पैसे कुठे जातात.',
      action: 'माझे खर्च जोडा',
    },
    wish: {
      why: '24 तास झाले',
      title: (item) => `${item} अजूनही घ्यावंसं वाटतंय?`,
      body: (n, g) => `मन बदललं असेल तर ${rupees(n)} ${mr(g, 'साठी')} जमा होतील.`,
      action: 'ठरवा',
    },
    debit: {
      why: 'दर महिन्याला कापलं जातं',
      title: (m, n, when) => `${mr(m, 'चे')} ${rupees(n)} ${when} कापले जातील`,
      body: 'अजूनही वापरताय? नाहीतर UPI किंवा कार्ड अॅपमध्ये थांबवायला अजून वेळ आहे.',
      action: 'दर महिन्याची पेमेंट्स बघा',
    },
    over: {
      why: 'होतं असं',
      title: (w, by) => `${w.budget} ${rupees(by)} जास्त झालं`,
      cover: (w, n) => `${w.budgetOf}मध्ये ${rupees(n)} शिल्लक आहेत. त्यातले थोडे घेतले तर महिना प्लॅनवर राहील.`,
      monthLeft: (n) => `पूर्ण महिन्याच्या बजेटमध्ये अजून ${rupees(n)} शिल्लक आहेत.`,
      light: 'पुढचे काही दिवस जरा हात आखडता घेऊ.',
      coverFrom: (w) => `${w.budgetOf}मधून घ्या`,
    },
    spent: {
      usedUp: (w) => `${w.budget} या महिन्यापुरतं संपलं`,
      onlyLeft: (w, n) => `${w.for} फक्त ${rupees(n)} उरलेत`,
      body: (n) => `महिन्यात अजून ${rupees(n)} शिल्लक आहेत. पुढचं काही घेण्याआधी विचारा, जागा काढू.`,
      action: 'काहीतरी घ्यायचंय',
    },
    risk: {
      why: 'ही तुमची नेहमीची ऑर्डरची वेळ',
      title: (w, n) => `महिनाअखेरपर्यंत ${w.for} ${rupees(n)}`,
      body: (n) => `आज रात्रीची ऑर्डर सोडली तर उद्यापासून रोज ${rupees(n)} मिळतील.`,
      action: 'काहीतरी ऑर्डर करायचंय',
    },
    tight: {
      title: (w) => `${w.budget} कमी पडतंय`,
      body: (left, n) => `${rupees(left)} शिल्लक, म्हणजे रोज साधारण ${rupees(n)}.`,
    },
    daysToGo: (n) => (n === 1 ? 'महिन्याचा शेवटचा दिवस' : `${n} दिवस बाकी`),
    whereItWent: 'कुठे गेले ते बघा',
    today: {
      whyMorning: 'तुमचा दिवस',
      why: 'आज',
      title: (n) => `आज ${rupees(n)} पर्यंत निवांत चालेल`,
      rolls: 'आज जे उरेल ते उद्यासाठी मिळेल.',
      up: (n) => `काल ${rupees(n)} होते. प्लॅनपेक्षा कमी खर्च झाला, म्हणून आज जास्त आहेत.`,
      down: (n) => `काल ${rupees(n)} होते. खर्च जरा जास्त झाला, म्हणून आज कमी आहेत.`,
    },
    milestone: {
      quarter: (n) => `पाव टप्पा ${rupees(n)} दूर`,
      half: (n) => `अर्धा टप्पा ${rupees(n)} दूर`,
      threeQuarters: (n) => `पाऊण टप्पा ${rupees(n)} दूर`,
      finish: (n) => `ध्येय ${rupees(n)} दूर`,
      soon: 'हे आजच पूर्ण होऊ शकतं.',
      days: (n) => `याच वेगाने ${n} दिवस. एक-दोन गोष्टी सोडल्या तर अजून लवकर.`,
    },
    seeGoal: 'ध्येय बघा',
    reached: {
      why: 'तुम्ही करून दाखवलं',
      title: (g) => `${mr(g, 'चे')} सगळे पैसे जमले`,
      body: 'सवय लागलीच आहे, पुढचं ध्येय आत्ताच ठरवा.',
      action: 'पुढचं ध्येय ठरवा',
    },
    review: {
      why: 'हे नक्की कळलं नाही',
      title: (m) => `${m} कुठल्या खर्चात धरायचं?`,
      body: (n, on) => `${on} ${rupees(n)}. एकदा सांगा, पुढे लक्षात राहील.`,
      action: 'सांगा',
    },
    quietWin: { why: 'आज', title: (n) => `${rupees(n)} वाचवले`, body: (g, n) => `${g} आता ${n} ${n === 1 ? 'दिवसावर' : 'दिवसांवर'}.` },
  },
  traits: {
    mostlyLate: 'खाण्याचा बहुतेक खर्च रात्री 8 नंतर होतो',
    late: 'उशिराच्या ऑर्डर्स मिळून मोठा खर्च होतो',
    lateWhy: (late, all, n, of) => `${rupees(all)} पैकी ${rupees(late)}. खाण्याच्या ${of} खर्चांपैकी ${n} वेळा.`,
    weekend: 'तुमची बहुतेक शॉपिंग वीकेंडला होते',
    weekendWhy: (n, of) => `शॉपिंगच्या ${of} पैकी ${n} खर्च शनिवारी किंवा रविवारी झाले.`,
    skipper: (w) => (w ? `${w.on} तुमचा चांगला कंट्रोल आहे` : 'तुमचा चांगला कंट्रोल आहे'),
    skipperWhy: (n, of) => `आतापर्यंत सोडलेल्या ${of} गोष्टींपैकी ${n} ${n === 1 ? 'यातली' : 'यातल्या'}.`,
  },
  answers: {
    goal: { after: 'अजून जमवायचेत', text: (saved, n, date) => `आतापर्यंत ${rupees(saved)} वाचलेत. रोज ${rupees(n)} जमवले तर ${date}पर्यंत पोहोचाल.` },
    category: {
      over: (w) => `${w.budgetOf}पेक्षा जास्त`,
      left: (w, n) => `${w.for} शिल्लक, ${n === 1 ? 'महिन्याचा शेवटचा दिवस' : `महिन्याचे ${n} दिवस बाकी`}`,
      overText: 'आता जे सोडाल, त्याने पुढचा महिना सावरेल.',
      perDay: (n) => `आज ${rupees(n)} पर्यंत खर्च केला तर प्लॅनवर राहाल.`,
      none: 'या महिन्यात यात आता जागा उरलेली नाही.',
    },
    unsure: {
      after: 'शिल्लक, आतापर्यंत जेवढं दिसलं त्यावरून',
      text: 'अॅप सुरू करण्याआधीचा खर्च अजून माहीत नाही. या महिन्याचं स्टेटमेंट जोडा, मग रोजची खात्रीची रक्कम सांगता येईल.',
    },
    today: {
      after: 'आज निवांत चालतील',
      over: (n) => `या महिन्यात ${rupees(n)} जास्त झालेत. आज कमी खर्च केला तर सगळ्यात जास्त मदत होईल.`,
      left: (n, days) => `${days} ${days === 1 ? 'दिवसासाठी' : 'दिवसांसाठी'} ${rupees(n)} शिल्लक आहेत. आज जे उरेल ते उद्यासाठी मिळेल.`,
    },
    next: {
      none: 'सध्या काही दिसत नाही',
      noneText: 'स्टेटमेंट जोडा, मग दर महिन्याला कापली जाणारी पेमेंट्स शोधू.',
      after: (m, when) => `${mr(m, 'चे')}, बहुतेक ${when}`,
      then: (m, n, date) => `त्यानंतर ${date}च्या आसपास ${mr(m, 'चे')} ${rupees(n)} कापले जातील.`,
      only: 'दर महिन्याचं हे एकच पेमेंट दिसतंय.',
    },
    top: { after: (w) => w.on, text: (a, p, b, n) => `या महिन्याचा ${p}% खर्च ${a.on} झाला. त्यानंतर ${b.on} ${rupees(n)}.` },
    unknown: 'याचं उत्तर अजून येत नाही',
    unknownText: 'असं विचारून बघा: एखाद्या बजेटमध्ये किती उरलंय, ध्येय किती दूर आहे, किंवा सगळ्यात जास्त खर्च कुठे झाला.',
  },
};

export const coachCopy: Record<Lang, CoachCopy> = { 'en-IN': en, 'hi-IN': hi, 'mr-IN': mrCopy };
