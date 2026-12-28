import type { DayPart } from '../brain/now.ts';
import { count, longDate, rupees } from '../core/format.ts';
import type { Every } from '../core/repeats.ts';
import type { Lang } from '../core/types.ts';
import { mr, type CategoryWords as W } from './words.ts';

const listed = (names: string[], and: string) => (names.length > 1 ? `${names.slice(0, -1).join(', ')} ${and} ${names.at(-1)}` : names[0]);

/** The words of Home, apart from the four facts at its top (`accounts.ts`). */
const en = {
  /** Beside the day's name, for the part of it this is. */
  parts: { morning: 'morning', day: 'afternoon', evening: 'evening', night: 'night' } as Record<DayPart, string>,
  /** On a budget's page, while it is in time but has little left. */
  goEasy: (low: W) => `On track. Go easy ${low.on}.`,
  /** Beside "Left to spend", for the budgets that have little left. */
  low: (w: W[]) => `Running low on ${listed(w.map((x) => x.inline), 'and')}`,
  /** The two lists under the facts. */
  todo: 'To do', know: 'Good to know',
  calm: { title: 'Nothing needs you today', note: 'I’ll tell you when something does.' },
  more: (n: number) => `Show ${n} more`, less: 'Show less',
  /** What only tells: a refund, a renewal some days away, the goal. */
  known: {
    renews: (name: string) => `${name} renews`, every: { week: 'Every week', month: 'Every month', quarter: 'Every three months', year: 'Once a year' } as Record<Every, string>,
    goal: (saved: number, early: number) => `${early > 0 ? count(early, 'day') + ' early' : 'On track'}, ${rupees(saved)} saved`,
    goalWaits: 'Can wait till this month has room',
    skipped: (n: number, days: number) => `${count(days, 'day')} sooner, because you skipped ${count(n, 'thing')}`,
  },
  /** On the small button of the one thing that matters. Anything else uses its own words when they are short. */
  pill: { debit: 'Go to cancel', how: 'How to stop', risk_hour: 'Check first', learn: 'Add it', reached: 'Choose', move: (n: number) => `Move ${rupees(n)}`, put: (n: number) => `Add ${rupees(n)}`, yes: 'Same' },
  /** The first budgets were ours, and most of them turned out too small. */
  guess: { title: 'My budgets were a guess', note: 'Use what you usually spend', action: 'Use it' },
  /** Over the budgets while the start of the month is missing. */
  starting: (more: number) => `My first guess, split across these budgets. ${more ? `Another ${rupees(more)} isn’t in any budget yet. ` : ''}Tap one to change it.`,
  /** At the hour they usually order. A question, because we only know the habit. */
  ordering: 'About to order?',
  /** How one budget is going against the month. */
  budgetPace: { on: 'On track', fast: 'Spending fast', over: 'Over budget' },
  /** While an earlier day is being read in the month line. */
  leftOn: (d: Date) => `left on ${longDate(d, 'en-IN')}`,
  overOn: (d: Date) => `over on ${longDate(d, 'en-IN')}`,
  leftFor: (what: string) => `left ${what}`,
  today: 'Today',
  budgets: 'What each budget has left this month',
  budgetLeft: (n: number) => `${rupees(n)} left this month`,
  budgetOver: (n: number) => `${rupees(n)} over this month`,
  goalPlan: (saved: number, target: number) => `${rupees(saved)} of ${rupees(target)}, simulated`,
  goalDone: 'Fully saved',
  hintSay: '31 ko dosto ke saath dinner, 1200',
  /** A note to themselves, for the moment they open a food app. */
  noteSay: 'Raat 9 ke baad food app kholun to bolna ghar pe dal hai',
  thenShops: 'Now compare the prices',
  /** Before a salary or a payment is known, there is no amount to show. */
  start: { title: 'How much comes in each month?', text: 'Then I can show what is left as the month goes on.', action: 'Add my salary' },
  /** The first thing on an empty Home. One sentence fills it. */
  first: { title: 'What did you spend today?', text: 'Say it all in one go, like “chai 20, auto 80 and lunch 150”.', action: 'Tell me', pay: 'Add' },
};
export type HomeCopy = typeof en;

const hi: HomeCopy = {
  parts: { morning: 'सुबह', day: 'दोपहर', evening: 'शाम', night: 'रात' },
  goEasy: (low) => `सब ठीक है। ${low.on} ज़रा सँभलकर।`,
  low: (w) => `${listed(w.map((x) => x.inline), 'और')} में कम बाकी है`,
  todo: 'करने को', know: 'काम की बात',
  calm: { title: 'आज कुछ नहीं करना', note: 'कुछ होगा तो बता दूँगी।' },
  more: (n) => `${n} और दिखाएँ`, less: 'कम दिखाएँ',
  known: {
    renews: (name) => `${name} रिन्यू होगा`, every: { week: 'हर हफ़्ते', month: 'हर महीने', quarter: 'हर तीन महीने में', year: 'साल में एक बार' },
    goal: (saved, early) => `${early > 0 ? `${early} दिन पहले` : 'सही चल रहा है'}, ${rupees(saved)} जुड़े`,
    goalWaits: 'इस महीने जगह बनने तक रुक सकता है',
    skipped: (n, days) => `${n} ${n === 1 ? 'चीज़' : 'चीज़ें'} छोड़ने से ${days} दिन जल्दी`,
  },
  pill: { debit: 'बंद करने चलें', how: 'कैसे रोकें', risk_hour: 'पहले देखें', learn: 'जोड़ें', reached: 'चुनें', move: (n) => `${rupees(n)} डालें`, put: (n) => `${rupees(n)} डालें`, yes: 'एक ही है' },
  guess: { title: 'पहले बजट बस अंदाज़ा थे', note: 'जितना अक्सर खर्च होता है, वही रखें', action: 'रखें' },
  starting: (more) => `यह पहला अंदाज़ा है, इन सब बजट में मिलाकर। ${more ? `${rupees(more)} अभी किसी बजट में नहीं हैं। ` : ''}बदलने के लिए किसी पर टैप करें।`,
  ordering: 'ऑर्डर करना है?',
  budgetPace: { on: 'सही चल रहा है', fast: 'खर्च थोड़ा तेज़ है', over: 'बजट से ज़्यादा' },
  leftOn: (d) => `${longDate(d, 'hi-IN')} को बाकी थे`,
  overOn: (d) => `${longDate(d, 'hi-IN')} को ज़्यादा थे`,
  leftFor: (what) => `${what} बाकी`,
  today: 'आज',
  budgets: 'इस महीने हर बजट में कितना बाकी है',
  budgetLeft: (n) => `इस महीने ${rupees(n)} बाकी`,
  budgetOver: (n) => `इस महीने ${rupees(n)} ज़्यादा`,
  goalPlan: (saved, target) => `${rupees(target)} में से ${rupees(saved)}, सिर्फ़ हिसाब में`,
  goalDone: 'पूरे पैसे जुड़ गए',
  hintSay: '31 को दोस्तों के साथ डिनर, 1200',
  noteSay: 'रात 9 के बाद फूड ऐप खोलूँ तो बोलना घर पे दाल है',
  thenShops: 'अब दाम मिलाएँ',
  start: { title: 'हर महीने कितने पैसे आते हैं?', text: 'फिर महीने भर दिखता रहेगा कि कितना बाकी है।', action: 'सैलरी जोड़ें' },
  first: { title: 'आज कितना खर्च हुआ?', text: 'एक साथ बोल दें, जैसे “चाय 20, ऑटो 80 और लंच 150”।', action: 'बताएँ', pay: 'जोड़ें' },
};

const mrCopy: HomeCopy = {
  parts: { morning: 'सकाळ', day: 'दुपार', evening: 'संध्याकाळ', night: 'रात्र' },
  goEasy: (low) => `सगळं ठीक आहे. ${low.on} जरा जपून.`,
  low: (w) => `${listed(w.map((x) => x.inline), 'आणि')} यात कमी बाकी आहे`,
  todo: 'करायचं आहे', know: 'माहीत असू द्या',
  calm: { title: 'आज काही करायचं नाही', note: 'काही असेल तेव्हा सांगेन.' },
  more: (n) => `आणखी ${n} दाखवा`, less: 'कमी दाखवा',
  known: {
    renews: (name) => `${name} रिन्यू होईल`, every: { week: 'दर आठवड्याला', month: 'दर महिन्याला', quarter: 'दर तीन महिन्यांनी', year: 'वर्षातून एकदा' },
    goal: (saved, early) => `${early > 0 ? `${early} दिवस आधी` : 'नीट चाललंय'}, ${rupees(saved)} जमले`,
    goalWaits: 'या महिन्यात जागा होईपर्यंत थांबू शकतं',
    skipped: (n, days) => `${n} ${n === 1 ? 'गोष्ट सोडल्यामुळे' : 'गोष्टी सोडल्यामुळे'} ${days} दिवस लवकर`,
  },
  pill: { debit: 'बंद करूया', how: 'कसं थांबवायचं', risk_hour: 'आधी बघा', learn: 'जोडा', reached: 'निवडा', move: (n) => `${rupees(n)} टाका`, put: (n) => `${rupees(n)} टाका`, yes: 'एकच आहे' },
  guess: { title: 'पहिली बजेट्स फक्त अंदाज होती', note: 'नेहमी जितका खर्च होतो तेवढं ठेवा', action: 'ठेवा' },
  starting: (more) => `हा पहिला अंदाज आहे, या सगळ्या बजेट्समध्ये मिळून. ${more ? `आणखी ${rupees(more)} अजून कुठल्याच बजेटमध्ये नाहीत. ` : ''}बदलायला एकावर टॅप करा.`,
  ordering: 'ऑर्डर करणार आहात?',
  budgetPace: { on: 'नीट चाललंय', fast: 'खर्च जरा वेगात आहे', over: 'बजेटपेक्षा जास्त' },
  leftOn: (d) => `${mr(longDate(d, 'mr-IN'), 'ला')} बाकी होते`,
  overOn: (d) => `${mr(longDate(d, 'mr-IN'), 'ला')} जास्त होते`,
  leftFor: (what) => `${what} बाकी`,
  today: 'आज',
  budgets: 'या महिन्यात प्रत्येक बजेटमध्ये किती बाकी आहे',
  budgetLeft: (n) => `या महिन्यात ${rupees(n)} बाकी`,
  budgetOver: (n) => `या महिन्यात ${rupees(n)} जास्त`,
  goalPlan: (saved, target) => `${rupees(target)} पैकी ${rupees(saved)}, फक्त हिशोबात`,
  goalDone: 'पूर्ण पैसे जमले',
  hintSay: '31 ला मित्रांसोबत जेवण, 1200',
  noteSay: 'रात्री 9 नंतर फूड ॲप उघडलं तर सांग घरी डाळ आहे',
  thenShops: 'आता किमती तपासा',
  start: { title: 'दर महिन्याला किती पैसे येतात?', text: 'मग महिनाभर किती बाकी आहे ते दिसत राहील.', action: 'पगार जोडा' },
  first: { title: 'आज किती खर्च झाला?', text: 'एकदम सांगा, जसं “चहा 20, रिक्षा 80 आणि जेवण 150”.', action: 'सांगा', pay: 'जोडा' },
};

export const homeCopy: Record<Lang, HomeCopy> = { 'en-IN': en, 'hi-IN': hi, 'mr-IN': mrCopy };
