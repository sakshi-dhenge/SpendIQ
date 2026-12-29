import { oneDecimal, rupees } from '../core/format.ts';
import { mr, type CategoryWords } from './words.ts';
import { inEvery } from './every.ts';

/** Under this, two months were the same to anybody living them. */
const SAME = 100;

/** Looking back: a month that is over, and the months beside each other. `month` is a month's name. */
const en = {
  today: 'Back to today',
  /** Beside the months, for the one that isn't over. */
  each: 'Each month', soFar: 'so far',
  than: (by: number, month: string) => (Math.abs(by) < SAME ? `About the same as ${month}` : `${rupees(Math.abs(by))} ${by < 0 ? 'less' : 'more'} than ${month}`),
  from: (date: string) => `Only seen from ${date}`,
  /** Under the bar of such a month, in place of its name. */
  since: (date: string) => `from ${date}`,
  none: (month: string) => `Nothing seen in ${month}`,
  budgets: 'In your budgets',
  /** On Home in the first days of the next month. */
  went: (month: string) => `How ${month} went`,
  stood: 'What stood out',
  budget: (w: CategoryWords, by: number) => `${rupees(Math.abs(by))} ${by < 0 ? 'less' : 'more'} ${w.on}`,
  budgetNote: (spent: number, before: number, month: string) => `${rupees(spent)}, and ${rupees(before)} in ${month}`,
  largest: (date: string) => `Largest payment, ${date}`,
  /** An amount over a column, where a lakh has no room. */
  short: (n: number) => (n >= 100_000 ? `₹${oneDecimal(n / 100_000)}L` : rupees(n)),
};
export type MonthsCopy = typeof en;

const hi: MonthsCopy = {
  ...en,
  today: 'आज पर लौटें',
  each: 'हर महीना', soFar: 'अब तक',
  than: (by, month) => (Math.abs(by) < SAME ? `लगभग ${month} जितना` : `${month} से ${rupees(Math.abs(by))} ${by < 0 ? 'कम' : 'ज़्यादा'}`),
  from: (date) => `सिर्फ़ ${date} से दिखता है`,
  since: (date) => `${date} से`,
  none: (month) => `${month} में कुछ नहीं दिखा`,
  budgets: 'आपके बजट में',
  went: (month) => `${month} कैसा रहा`,
  stood: 'क्या ख़ास रहा',
  budget: (w, by) => `${w.on} ${rupees(Math.abs(by))} ${by < 0 ? 'कम' : 'ज़्यादा'}`,
  budgetNote: (spent, before, month) => `${rupees(spent)}, और ${month} में ${rupees(before)}`,
  largest: (date) => `सबसे बड़ा पेमेंट, ${date}`,
};

const mrCopy: MonthsCopy = {
  ...en,
  today: 'आजवर परत या',
  each: 'दर महिना', soFar: 'आतापर्यंत',
  than: (by, month) => (Math.abs(by) < SAME ? `साधारण ${month}इतकंच` : `${mr(month, 'पेक्षा')} ${rupees(Math.abs(by))} ${by < 0 ? 'कमी' : 'जास्त'}`),
  from: (date) => `फक्त ${mr(date, 'पासून')} दिसतं`,
  since: (date) => mr(date, 'पासून'),
  none: (month) => `${mr(month, 'मध्ये')} काही दिसलं नाही`,
  budgets: 'तुमच्या बजेटमध्ये',
  went: (month) => `${month} कसा गेला`,
  stood: 'काय वेगळं होतं',
  budget: (w, by) => `${w.on} ${rupees(Math.abs(by))} ${by < 0 ? 'कमी' : 'जास्त'}`,
  budgetNote: (spent, before, month) => `${rupees(spent)}, आणि ${mr(month, 'मध्ये')} ${rupees(before)}`,
  largest: (date) => `सगळ्यात मोठं पेमेंट, ${date}`,
};

export const monthsCopy = inEvery<MonthsCopy>('monthsCopy', { 'en-IN': en, 'hi-IN': hi, 'mr-IN': mrCopy });
