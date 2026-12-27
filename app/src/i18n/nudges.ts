import { rupees } from '../core/format.ts';
import type { Lang } from '../core/types.ts';
import { mr, type CategoryWords } from './words.ts';

type Line = { title: string; body: string };

/**
 * Every word a nudge or its settings can say. `today` lines quote amounts. `later` lines are planned days
 * ahead, so they stay true whether the person spends nothing or something before then.
 */
export type NudgeCopy = {
  debit: (merchant: string, amount: number) => Line;
  wish: (item: string, amount: number, goal?: string) => Line;
  today: {
    left: (cat: CategoryWords, left: number) => string;
    used: (cat: CategoryWords) => string;
    over: (cat: CategoryWords, by: number) => string;
    skipTonight: (perDay: number) => string;
    lastNight: string;
    weekend: (perDay: number) => string;
    room: string;
    cover: (from: CategoryWords, amount: number) => string;
  };
  later: { tight: (cat: CategoryWords) => string; used: (cat: CategoryWords) => string; over: (cat: CategoryWords) => string; body: string };
  channel: string;
  settings: { title: string; on: string; off: string; blocked: string; show: string; showNote: string; coming: string; nothing: string; close: string };
};

const en: NudgeCopy = {
  debit: (merchant, amount) => ({ title: `${merchant} takes ${rupees(amount)} tomorrow`, body: 'Still using it? There is time to stop it in your UPI or card app.' }),
  wish: (item, amount, goal) => ({ title: `Still want the ${item.toLowerCase()}?`, body: `You gave it 24 hours. If the urge has passed, that’s ${rupees(amount)} ${goal ? `for ${goal}` : 'you keep'}.` }),
  today: {
    left: (cat, left) => `${rupees(left)} for ${cat.inline} till the month ends`,
    used: (cat) => `${cat.name} is used up for this month`,
    over: (cat, by) => `${cat.name} is ${rupees(by)} over`,
    skipTonight: (perDay) => `You often order after 8. Skipping tonight leaves ${rupees(perDay)} a day from tomorrow.`,
    lastNight: 'You often order after 8. Skip tonight and you finish the month inside it.',
    weekend: (perDay) => `You shop mostly at weekends. That’s about ${rupees(perDay)} a day.`,
    room: 'Ask me before the next one and we’ll look for room.',
    cover: (from, amount) => `${from.name} has room. Moving ${rupees(amount)} keeps your month on plan.`,
  },
  later: {
    tight: (cat) => `${cat.name} is tight till the month ends`,
    used: (cat) => `${cat.name} is used up for this month`,
    over: (cat) => `${cat.name} is over for this month`,
    body: 'See where it stands before you buy.',
  },
  channel: 'Nudges',
  settings: {
    title: 'Nudges',
    on: 'One a day at most, when it helps',
    off: 'Off. I’ll stay quiet.',
    blocked: 'Your phone is blocking these. Tap to allow.',
    show: 'Show me a nudge',
    showNote: 'Arrives in about 5 seconds',
    coming: 'On its way',
    nothing: 'Nothing worth saying today, so I’d stay quiet',
    close: 'Dismiss',
  },
};

const hi: NudgeCopy = {
  debit: (merchant, amount) => ({ title: `${merchant} के ${rupees(amount)} कल कटेंगे`, body: 'अब भी काम आ रहा है? नहीं तो UPI या कार्ड ऐप में इसे रोकने का अभी वक़्त है।' }),
  wish: (item, amount, goal) => ({ title: `${item} अब भी चाहिए?`, body: `24 घंटे हो गए। मन बदल गया हो तो ${goal ? `${goal} के लिए ` : ''}${rupees(amount)} बच गए।` }),
  today: {
    left: (cat, left) => `महीने के आख़िर तक ${cat.for} ${rupees(left)}`,
    used: (cat) => `इस महीने ${cat.budget} ख़त्म हो गया`,
    over: (cat, by) => `${cat.budget} ${rupees(by)} ज़्यादा हो गया`,
    skipTonight: (perDay) => `अक्सर 8 के बाद ऑर्डर होता है। आज छोड़ दें तो कल से रोज़ ${rupees(perDay)} मिलेंगे।`,
    lastNight: 'अक्सर 8 के बाद ऑर्डर होता है। आज छोड़ दें तो महीना बजट में ही पूरा होगा।',
    weekend: (perDay) => `शॉपिंग अक्सर वीकेंड पर होती है। रोज़ के करीब ${rupees(perDay)} बनते हैं।`,
    room: 'अगली चीज़ लेने से पहले पूछ लीजिए, जगह ढूँढ लेंगे।',
    cover: (from, amount) => `${from.budgetOf} में जगह है। वहाँ से ${rupees(amount)} ले लें तो महीना प्लान पर रहेगा।`,
  },
  later: {
    tight: (cat) => `महीने के आख़िर तक ${cat.budget} कम है`,
    used: (cat) => `इस महीने ${cat.budget} ख़त्म हो गया`,
    over: (cat) => `इस महीने ${cat.budget} पार हो गया`,
    body: 'कुछ लेने से पहले एक बार देख लीजिए।',
  },
  channel: 'काम के इशारे',
  settings: {
    title: 'काम के इशारे',
    on: 'दिन में ज़्यादा से ज़्यादा एक, जब काम का हो',
    off: 'बंद हैं। चुप रहेंगे।',
    blocked: 'फ़ोन ने रोक रखा है। चालू करने के लिए टैप करें।',
    show: 'एक इशारा दिखाएँ',
    showNote: 'करीब 5 सेकंड में आएगा',
    coming: 'आ रहा है',
    nothing: 'आज कहने लायक कुछ नहीं, इसलिए चुप ही रहेंगे',
    close: 'हटाएँ',
  },
};

const mrCopy: NudgeCopy = {
  debit: (merchant, amount) => ({ title: `${mr(merchant, 'चे')} ${rupees(amount)} उद्या कापले जातील`, body: 'अजूनही वापरताय? नाहीतर UPI किंवा कार्ड ॲपमध्ये थांबवायला अजून वेळ आहे.' }),
  wish: (item, amount, goal) => ({ title: `${item} अजूनही घ्यावंसं वाटतंय?`, body: `24 तास झाले. मन बदललं असेल तर ${goal ? `${mr(goal, 'साठी')} ` : ''}${rupees(amount)} वाचले.` }),
  today: {
    left: (cat, left) => `महिनाअखेरपर्यंत ${cat.for} ${rupees(left)}`,
    used: (cat) => `${cat.budget} या महिन्यापुरतं संपलं`,
    over: (cat, by) => `${cat.budget} ${rupees(by)} जास्त झालं`,
    skipTonight: (perDay) => `बऱ्याचदा 8 नंतर ऑर्डर होते. आज सोडली तर उद्यापासून रोज ${rupees(perDay)} मिळतील.`,
    lastNight: 'बऱ्याचदा 8 नंतर ऑर्डर होते. आज सोडली तर महिना बजेटमध्येच पूर्ण होईल.',
    weekend: (perDay) => `शॉपिंग बहुतेक वीकेंडला होते. रोजचे साधारण ${rupees(perDay)} पडतात.`,
    room: 'पुढचं काही घेण्याआधी विचारा, जागा शोधू.',
    cover: (from, amount) => `${from.budgetOf}मध्ये जागा आहे. तिथून ${rupees(amount)} घेतले तर महिना प्लॅनवर राहील.`,
  },
  later: {
    tight: (cat) => `महिनाअखेरपर्यंत ${cat.budget} कमी आहे`,
    used: (cat) => `${cat.budget} या महिन्यापुरतं संपलं`,
    over: (cat) => `${cat.budget} या महिन्यात ओलांडलं`,
    body: 'काही घेण्याआधी एकदा बघून घ्या.',
  },
  channel: 'कामाच्या सूचना',
  settings: {
    title: 'कामाच्या सूचना',
    on: 'दिवसाला जास्तीत जास्त एक, कामाची असेल तेव्हाच',
    off: 'बंद आहेत. शांत राहू.',
    blocked: 'फोनने अडवलंय. सुरू करायला टॅप करा.',
    show: 'एक सूचना दाखवा',
    showNote: 'साधारण 5 सेकंदांत येईल',
    coming: 'येतेय',
    nothing: 'आज सांगण्यासारखं काही नाही, म्हणून शांतच राहू',
    close: 'बंद करा',
  },
};

const COPY: Record<Lang, NudgeCopy> = { 'en-IN': en, 'hi-IN': hi, 'mr-IN': mrCopy };
export const nudgeCopy = (lang: Lang): NudgeCopy => COPY[lang];
