import { longDate, monthName, rupees } from '../core/format.ts';
import type { Lang } from '../core/types.ts';
import { mr } from './words.ts';

/** Home says one thing in large type. These are the words around it. */
const en = {
  left: 'left this month',
  over: (d: Date) => `over for ${monthName(d, 'en-IN')}`,
  plan: (d: Date) => `for ${monthName(d, 'en-IN')}`,
  /** Under the month's total while the start of the month is missing. */
  starting: 'My first guess, split across these budgets. Tap one to change it.',
  /** Where they can talk to the coach, under the amount. */
  talk: 'Ask, or say what you spent',
  /** `aside` is set aside for something planned, and 0 when nothing is. */
  spentOf: (spent: number, aside: number, limit: number, days: number) => `${rupees(spent)} spent${aside ? ` and ${rupees(aside)} set aside` : ''} of ${rupees(limit)}, ${days === 1 ? 'last day' : `${days} days to go`}`,
  /** How one budget is going against the month. */
  budgetPace: { on: 'On track', fast: 'Spending fast', over: 'Over budget' },
  /** While an earlier day is being read in the month line. */
  leftOn: (d: Date) => `left on ${longDate(d, 'en-IN')}`,
  overOn: (d: Date) => `over on ${longDate(d, 'en-IN')}`,
  /** While they hold one budget: "left for food". */
  leftFor: (what: string) => `left ${what}`,
  overFor: (what: string) => `over ${what}`,
  today: 'Today',
  budgets: 'What each budget has left this month',
  budgetLeft: (n: number) => `${rupees(n)} left this month`,
  budgetOver: (n: number) => `${rupees(n)} over this month`,
  goalSaved: (percent: number) => `${percent}% saved`,
  goalPlan: (saved: number, target: number) => `${rupees(saved)} of ${rupees(target)}, simulated`,
  goalDone: 'Fully saved',
  hintSay: '31 ko dosto ke saath dinner, 1200',
  /** A note to themselves, for the moment they open a food app. */
  noteSay: 'Raat 9 ke baad food app kholun to bolna ghar pe dal hai',
  thenShops: 'Now compare the prices',
  /** Before a salary or a payment is known, there is no amount to show. */
  start: { title: 'How much comes in each month?', text: 'Then I can show what is left as the month goes on.', action: 'Add my salary' },
};
export type HomeCopy = typeof en;

const hi: HomeCopy = {
  left: 'इस महीने बाकी',
  over: (d) => `${monthName(d, 'hi-IN')} में ज़्यादा`,
  plan: (d) => `${monthName(d, 'hi-IN')} के लिए`,
  starting: 'यह पहला अंदाज़ा है, इन सब बजट में मिलाकर। बदलने के लिए किसी पर टैप करें।',
  talk: 'पूछिए, या खर्च बताइए',
  spentOf: (spent, aside, limit, days) => `${rupees(limit)} में से ${rupees(spent)} खर्च${aside ? `, ${rupees(aside)} अलग रखे` : ''}, ${days === 1 ? 'आख़िरी दिन' : `${days} दिन बाकी`}`,
  budgetPace: { on: 'सही चल रहा है', fast: 'खर्च थोड़ा तेज़ है', over: 'बजट से ज़्यादा' },
  leftOn: (d) => `${longDate(d, 'hi-IN')} को बाकी थे`,
  overOn: (d) => `${longDate(d, 'hi-IN')} को ज़्यादा थे`,
  leftFor: (what) => `${what} बाकी`,
  overFor: (what) => `${what} ज़्यादा खर्च`,
  today: 'आज',
  budgets: 'इस महीने हर बजट में कितना बाकी है',
  budgetLeft: (n) => `इस महीने ${rupees(n)} बाकी`,
  budgetOver: (n) => `इस महीने ${rupees(n)} ज़्यादा`,
  goalSaved: (percent) => `${percent}% जुड़ गए`,
  goalPlan: (saved, target) => `${rupees(target)} में से ${rupees(saved)}, सिर्फ़ हिसाब में`,
  goalDone: 'पूरे पैसे जुड़ गए',
  hintSay: '31 को दोस्तों के साथ डिनर, 1200',
  noteSay: 'रात 9 के बाद फूड ऐप खोलूँ तो बोलना घर पे दाल है',
  thenShops: 'अब दाम मिलाएँ',
  start: { title: 'हर महीने कितने पैसे आते हैं?', text: 'फिर महीने भर दिखता रहेगा कि कितना बाकी है।', action: 'सैलरी जोड़ें' },
};

const mrCopy: HomeCopy = {
  left: 'या महिन्यात बाकी',
  over: (d) => `${mr(monthName(d, 'mr-IN'), 'मध्ये')} जास्त`,
  plan: (d) => mr(monthName(d, 'mr-IN'), 'साठी'),
  starting: 'हा पहिला अंदाज आहे, या सगळ्या बजेटमध्ये मिळून. बदलायला एकावर टॅप करा.',
  talk: 'विचारा, किंवा खर्च सांगा',
  spentOf: (spent, aside, limit, days) => `${rupees(limit)} पैकी ${rupees(spent)} खर्च${aside ? `, ${rupees(aside)} वेगळे ठेवले` : ''}, ${days === 1 ? 'शेवटचा दिवस' : `${days} दिवस बाकी`}`,
  budgetPace: { on: 'नीट चाललंय', fast: 'खर्च जरा वेगात आहे', over: 'बजेटपेक्षा जास्त' },
  leftOn: (d) => `${mr(longDate(d, 'mr-IN'), 'ला')} बाकी होते`,
  overOn: (d) => `${mr(longDate(d, 'mr-IN'), 'ला')} जास्त होते`,
  leftFor: (what) => `${what} बाकी`,
  overFor: (what) => `${what} जास्त खर्च`,
  today: 'आज',
  budgets: 'या महिन्यात प्रत्येक बजेटमध्ये किती बाकी आहे',
  budgetLeft: (n) => `या महिन्यात ${rupees(n)} बाकी`,
  budgetOver: (n) => `या महिन्यात ${rupees(n)} जास्त`,
  goalSaved: (percent) => `${percent}% जमले`,
  goalPlan: (saved, target) => `${rupees(target)} पैकी ${rupees(saved)}, फक्त हिशोबात`,
  goalDone: 'पूर्ण पैसे जमले',
  hintSay: '31 ला मित्रांसोबत जेवण, 1200',
  noteSay: 'रात्री 9 नंतर फूड ॲप उघडलं तर सांग घरी डाळ आहे',
  thenShops: 'आता किमती तपासा',
  start: { title: 'दर महिन्याला किती पैसे येतात?', text: 'मग महिनाभर किती बाकी आहे ते दिसत राहील.', action: 'पगार जोडा' },
};

export const homeCopy: Record<Lang, HomeCopy> = { 'en-IN': en, 'hi-IN': hi, 'mr-IN': mrCopy };
