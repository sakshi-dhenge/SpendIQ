import { rupees } from '../core/format.ts';
import type { Lang } from '../core/types.ts';
import { shoppingCopy } from './shopping.ts';
import { mr, type CategoryWords } from './words.ts';
import { inEvery } from './every.ts';

type Line = { title: string; body: string };

/**
 * Every word a notification or its settings can say. A notification is written days ahead and may arrive after they have
 * spent, bought or changed their mind, so an amount is always one from the past: "when you last looked", "I last saw".
 */
export type NudgeCopy = {
  /** What they asked for. */
  plan: (amount: number, what: string) => Line;
  watch: (items: string[], prices: string[], sample: boolean) => Line;
  wish: (item: string, amount: number) => Line;
  /** They asked to be told when a budget got this far. */
  reached: (cat: CategoryWords, amount: number) => Line;
  /** What we think of. */
  month: (month: string, goal: string) => Line;
  debit: (merchant: string, amount: number) => Line;
  over: (cat: CategoryWords, by: number, from: CategoryWords) => Line;
  tight: (cat: CategoryWords, left: number) => Line;
  used: (cat: CategoryWords) => Line;
  channel: string;
  settings: { title: string; on: string; off: string; blocked: string; show: string; showNote: string; coming: string; nothing: string; close: string };
};

const en: NudgeCopy = {
  plan: (amount, what) => ({ title: `You set aside ${rupees(amount)} ${what} today`, body: 'It’s already counted in your budget.' }),
  watch: (items, prices, sample) => ({ title: `You put ${shoppingCopy['en-IN'].list(items)} off till today`, body: prices.length ? `${sample ? 'Sample prices. ' : ''}The last ${prices.length > 1 ? 'prices' : 'price'} I saw: ${shoppingCopy['en-IN'].list(prices)}.` : 'Shall we look now?' }),
  wish: (item, amount) => ({ title: `Still want the ${item.toLowerCase()}?`, body: `You gave it 24 hours. If you skip it, you keep ${rupees(amount)}.` }),
  reached: (cat, amount) => ({ title: `${cat.name} has reached ${rupees(amount)}`, body: 'You asked me to tell you. Want to see where it went?' }),
  month: (month, goal) => ({ title: `${month} is done`, body: `If anything is left, one tap adds it to your virtual wallet for ${goal}.` }),
  debit: (merchant, amount) => ({ title: `${merchant} takes ${rupees(amount)} tomorrow`, body: 'Still using it? There is time to stop it in your UPI or card app.' }),
  over: (cat, by, from) => ({ title: `${cat.name} went ${rupees(by)} over`, body: `${from.name} had room when you last looked. Say yes and I’ll move it.` }),
  tight: (cat, left) => ({ title: `${cat.name} is tight till the month ends`, body: `${rupees(left)} was left when you last looked. Ask me before the next one.` }),
  used: (cat) => ({ title: `${cat.name} is used up for this month`, body: 'Ask me before the next one and we’ll look for room.' }),
  channel: 'Nudges',
  settings: {
    title: 'Nudges',
    on: 'What you asked for, and little else',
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
  plan: (amount, what) => ({ title: `आज ${what} ${rupees(amount)} अलग रखे थे`, body: 'यह बजट में पहले ही गिन लिया है।' }),
  watch: (items, prices, sample) => ({ title: `आज के लिए रखा था: ${shoppingCopy['hi-IN'].list(items)}`, body: prices.length ? `${sample ? 'सैंपल दाम। ' : ''}आख़िरी बार देखा दाम: ${shoppingCopy['hi-IN'].list(prices)}।` : 'अब देख लें?' }),
  wish: (item, amount) => ({ title: `${item} अब भी चाहिए?`, body: `24 घंटे हो गए। न लें तो ${rupees(amount)} आपके पास रहेंगे।` }),
  reached: (cat, amount) => ({ title: `${cat.name}: ${rupees(amount)} तक पहुँच गए`, body: 'आपने बताने को कहा था। देखें, कहाँ गए?' }),
  month: (month, goal) => ({ title: `${month} पूरा हुआ`, body: `कुछ बचा हो तो एक टैप में ${goal} के लिए वर्चुअल वॉलेट में डाल सकते हैं।` }),
  debit: (merchant, amount) => ({ title: `${merchant} के ${rupees(amount)} कल कटेंगे`, body: 'अब भी काम आ रहा है? नहीं तो UPI या कार्ड ऐप में इसे रोकने का अभी वक़्त है।' }),
  over: (cat, by, from) => ({ title: `${cat.budget} ${rupees(by)} ज़्यादा हो गया`, body: `पिछली बार देखा तब ${from.budgetOf} में जगह थी। कहिए तो वहाँ से डाल दूँ।` }),
  tight: (cat, left) => ({ title: `महीने के आख़िर तक ${cat.budget} कम है`, body: `पिछली बार देखा तब ${rupees(left)} बाकी थे। अगली चीज़ लेने से पहले पूछ लीजिए।` }),
  used: (cat) => ({ title: `इस महीने ${cat.budget} ख़त्म हो गया`, body: 'अगली चीज़ लेने से पहले पूछ लीजिए, जगह ढूँढ लूँगा।' }),
  channel: 'काम के इशारे',
  settings: {
    title: 'काम के इशारे',
    on: 'जो आपने कहा, और कभी-कभार कुछ काम का',
    off: 'बंद हैं। चुप रहूँगा।',
    blocked: 'फ़ोन ने रोक रखा है। चालू करने के लिए टैप करें।',
    show: 'एक इशारा दिखाएँ',
    showNote: 'करीब 5 सेकंड में आएगा',
    coming: 'आ रहा है',
    nothing: 'आज कहने लायक कुछ नहीं, इसलिए चुप ही रहूँगा',
    close: 'हटाएँ',
  },
};

const mrCopy: NudgeCopy = {
  plan: (amount, what) => ({ title: `आज ${what} ${rupees(amount)} वेगळे ठेवले होते`, body: 'हे बजेटमध्ये आधीच धरलं आहे.' }),
  watch: (items, prices, sample) => ({ title: `आजसाठी ठेवलं होतं: ${shoppingCopy['mr-IN'].list(items)}`, body: prices.length ? `${sample ? 'नमुना किंमत. ' : ''}शेवटची पाहिलेली किंमत: ${shoppingCopy['mr-IN'].list(prices)}.` : 'आता बघूया का?' }),
  wish: (item, amount) => ({ title: `${item} अजूनही घ्यावंसं वाटतंय?`, body: `24 तास झाले. घेतलं नाही तर ${rupees(amount)} तुमच्याकडे राहतील.` }),
  reached: (cat, amount) => ({ title: `${cat.name}: ${rupees(amount)} पर्यंत पोहोचलं`, body: 'तुम्ही सांगायला सांगितलं होतं. कुठे गेले ते बघायचं?' }),
  month: (month, goal) => ({ title: `${month} संपला`, body: `काही उरलं असेल तर एका टॅपमध्ये ${mr(goal, 'साठी')} व्हर्च्युअल वॉलेटमध्ये टाकता येईल.` }),
  debit: (merchant, amount) => ({ title: `${mr(merchant, 'चे')} ${rupees(amount)} उद्या कापले जातील`, body: 'अजूनही वापरताय? नाहीतर UPI किंवा कार्ड ॲपमध्ये थांबवायला अजून वेळ आहे.' }),
  over: (cat, by, from) => ({ title: `${cat.budget} ${rupees(by)} जास्त झालं`, body: `मागच्या वेळी बघितलं तेव्हा ${from.budgetOf}मध्ये जागा होती. सांगा, तिथून हलवतो.` }),
  tight: (cat, left) => ({ title: `महिनाअखेरपर्यंत ${cat.budget} कमी आहे`, body: `मागच्या वेळी बघितलं तेव्हा ${rupees(left)} बाकी होते. पुढचं काही घेण्याआधी विचारा.` }),
  used: (cat) => ({ title: `${cat.budget} या महिन्यापुरतं संपलं`, body: 'पुढचं काही घेण्याआधी विचारा, जागा शोधेन.' }),
  channel: 'कामाच्या सूचना',
  settings: {
    title: 'कामाच्या सूचना',
    on: 'तुम्ही सांगितलेलं, आणि क्वचित काही कामाचं',
    off: 'बंद आहेत. शांत राहीन.',
    blocked: 'फोनने अडवलंय. सुरू करायला टॅप करा.',
    show: 'एक सूचना दाखवा',
    showNote: 'साधारण 5 सेकंदांत येईल',
    coming: 'येतेय',
    nothing: 'आज सांगण्यासारखं काही नाही, म्हणून शांतच राहीन',
    close: 'बंद करा',
  },
};

export const nudgeWords = inEvery<NudgeCopy>('nudgeWords', { 'en-IN': en, 'hi-IN': hi, 'mr-IN': mrCopy });
export const nudgeCopy = (lang: Lang): NudgeCopy => nudgeWords[lang];
