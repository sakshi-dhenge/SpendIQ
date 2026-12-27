import { dayName, longDate, monthName, rupees } from '../core/format.ts';
import type { Lang } from '../core/types.ts';
import { mr } from './words.ts';

/** Home says one thing in large type. These are the words around it. */
const en = {
  today: 'for today',
  /** Over the column of amounts. */
  column: 'Today',
  /** Under the month's total while the budgets are still the ones we started them with. */
  starting: 'To start with, across these budgets. Tap one to change it.',
  /** While a day is being read in the drawing. */
  spentOn: (d: Date) => `spent on ${longDate(d, 'en-IN')}`,
  aheadOn: (d: Date) => `for ${dayName(d, 'en-IN')}`,
  withPlan: (items: string[]) => `${items.join(' and ')} included`,
  keptOn: 'You skipped something',
  unknownOn: (d: Date) => `I don’t know ${longDate(d, 'en-IN')} yet`,
  over: (d: Date) => `over for ${monthName(d, 'en-IN')}`,
  plan: (d: Date) => `for ${monthName(d, 'en-IN')}`,
  monthLeft: (n: number, days: number) => (days === 1 ? `${rupees(n)} on the last day` : `${rupees(n)} for ${days} days`),
  budgetLeft: (n: number) => `${rupees(n)} left this month`,
  budgetOver: (n: number) => `${rupees(n)} over this month`,
  setAside: (n: number, what: string, d: Date) => `${rupees(n)} ${what} on ${dayName(d, 'en-IN')}`,
  arrives: (d: Date) => longDate(d, 'en-IN'),
  goalKept: (n: number) => `${rupees(n)} of it from things you skipped`,
  goalPlan: (saved: number, target: number) => `${rupees(saved)} of ${rupees(target)}, simulated`,
  goalDone: 'Fully saved',
  drawing: (left: number, spent: number) => `The month day by day. ${rupees(left)} for today, ${rupees(spent)} spent so far.`,
  budgets: 'What each budget has today',
  hint: 'Try',
  hintSay: '31 ko dosto ke saath dinner, 1200',
  /** A note to themselves, for the moment they open a food app. */
  noteSay: 'Raat 9 ke baad food app kholun to bolna ghar pe dal hai',
  thenShops: 'Now compare the prices',
  dismiss: 'Hide this',
  /** Before a salary or a payment is known, there is no amount to show. */
  start: { title: 'How much comes in each month?', text: 'Then I can say what each day has.', action: 'Add my salary' },
};
export type HomeCopy = typeof en;

const hi: HomeCopy = {
  today: 'आज के लिए',
  column: 'आज',
  starting: 'शुरुआत के लिए, इन सब बजट में मिलाकर। बदलने के लिए किसी पर टैप करें।',
  spentOn: (d) => `${longDate(d, 'hi-IN')} को खर्च`,
  aheadOn: (d) => `${dayName(d, 'hi-IN')} के लिए`,
  withPlan: (items) => `${items.join(' और ')} मिलाकर`,
  keptOn: 'उस दिन कुछ छोड़ा था',
  unknownOn: (d) => `${longDate(d, 'hi-IN')} का अभी पता नहीं`,
  over: (d) => `${monthName(d, 'hi-IN')} में ज़्यादा`,
  plan: (d) => `${monthName(d, 'hi-IN')} के लिए`,
  monthLeft: (n, days) => (days === 1 ? `आख़िरी दिन के लिए ${rupees(n)}` : `${days} दिन के लिए ${rupees(n)}`),
  budgetLeft: (n) => `इस महीने ${rupees(n)} बाकी`,
  budgetOver: (n) => `इस महीने ${rupees(n)} ज़्यादा`,
  setAside: (n, what, d) => `${dayName(d, 'hi-IN')} को ${what} ${rupees(n)}`,
  arrives: (d) => longDate(d, 'hi-IN'),
  goalKept: (n) => `इसमें ${rupees(n)} चीज़ें छोड़कर बचे`,
  goalPlan: (saved, target) => `${rupees(target)} में से ${rupees(saved)}, सिर्फ़ हिसाब में`,
  goalDone: 'पूरे पैसे जुड़ गए',
  drawing: (left, spent) => `महीना, दिन के हिसाब से। आज के लिए ${rupees(left)}, अब तक ${rupees(spent)} खर्च।`,
  budgets: 'आज हर बजट में कितना है',
  hint: 'कहकर देखें',
  hintSay: '31 को दोस्तों के साथ डिनर, 1200',
  noteSay: 'रात 9 के बाद फूड ऐप खोलूँ तो बोलना घर पे दाल है',
  thenShops: 'अब दाम मिलाएँ',
  dismiss: 'हटाएँ',
  start: { title: 'हर महीने कितने पैसे आते हैं?', text: 'फिर बता पाएँगे कि हर दिन के लिए कितना है।', action: 'सैलरी जोड़ें' },
};

const mrCopy: HomeCopy = {
  today: 'आजसाठी',
  column: 'आज',
  starting: 'सुरुवातीला, या सगळ्या बजेटमध्ये मिळून. बदलायला एकावर टॅप करा.',
  spentOn: (d) => `${longDate(d, 'mr-IN')} रोजी खर्च`,
  aheadOn: (d) => mr(dayName(d, 'mr-IN'), 'साठी'),
  withPlan: (items) => `${items.join(' आणि ')} धरून`,
  keptOn: 'त्या दिवशी काहीतरी सोडलं',
  unknownOn: (d) => `${longDate(d, 'mr-IN')} बद्दल अजून माहीत नाही`,
  over: (d) => `${mr(monthName(d, 'mr-IN'), 'मध्ये')} जास्त`,
  plan: (d) => mr(monthName(d, 'mr-IN'), 'साठी'),
  monthLeft: (n, days) => (days === 1 ? `शेवटच्या दिवसासाठी ${rupees(n)}` : `${days} दिवसांसाठी ${rupees(n)}`),
  budgetLeft: (n) => `या महिन्यात ${rupees(n)} बाकी`,
  budgetOver: (n) => `या महिन्यात ${rupees(n)} जास्त`,
  setAside: (n, what, d) => `${mr(dayName(d, 'mr-IN'), 'ला')} ${what} ${rupees(n)}`,
  arrives: (d) => longDate(d, 'mr-IN'),
  goalKept: (n) => `यातले ${rupees(n)} गोष्टी सोडून वाचले`,
  goalPlan: (saved, target) => `${rupees(target)} पैकी ${rupees(saved)}, फक्त हिशोबात`,
  goalDone: 'पूर्ण पैसे जमले',
  drawing: (left, spent) => `महिना, दिवसागणिक. आजसाठी ${rupees(left)}, आत्तापर्यंत ${rupees(spent)} खर्च.`,
  budgets: 'आज प्रत्येक बजेटमध्ये किती आहे',
  hint: 'म्हणून बघा',
  hintSay: '31 ला मित्रांसोबत जेवण, 1200',
  noteSay: 'रात्री 9 नंतर फूड ॲप उघडलं तर सांग घरी डाळ आहे',
  thenShops: 'आता किमती तपासा',
  dismiss: 'काढून टाका',
  start: { title: 'दर महिन्याला किती पैसे येतात?', text: 'मग रोजसाठी किती आहेत ते सांगता येईल.', action: 'पगार जोडा' },
};

export const homeCopy: Record<Lang, HomeCopy> = { 'en-IN': en, 'hi-IN': hi, 'mr-IN': mrCopy };
