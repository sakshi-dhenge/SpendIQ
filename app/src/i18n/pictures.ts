import { rupees } from '../core/format.ts';
import type { DayPart } from '../core/screen.ts';
import { mr, type CategoryWords as W } from './words.ts';
import { inEvery } from './every.ts';

/**
 * What stands on Chanakya's pictures. A title says what the picture found and leaves the amount to the picture. Names come
 * as they are written, so no line bends one.
 */
export const pictureHours = inEvery<Record<DayPart, string>>('pictureHours', {
  'en-IN': { morning: 'Mornings', afternoon: 'Afternoons', evening: 'Evenings', night: 'Nights', no_time: 'Payments without a time' },
  'hi-IN': { morning: 'सुबह', afternoon: 'दोपहर में', evening: 'शाम को', night: 'रात को', no_time: 'बिना समय वाले पेमेंट में' },
  'mr-IN': { morning: 'सकाळी', afternoon: 'दुपारी', evening: 'संध्याकाळी', night: 'रात्री', no_time: 'वेळ नसलेल्या पेमेंटमध्ये' },
});
const most = (what: string, times: boolean) => `${what} ${times ? 'had the most payments' : 'cost the most'}`;
const en = {
  /** This month's line beside last month's. `since` is the day it went to that side, and it is left out when it always was there. */
  below: (month: string, since?: string) => (since ? `Below ${month} since ${since}` : `Below ${month} all month`),
  above: (month: string, since?: string) => (since ? `Above ${month} since ${since}` : `Above ${month} all month`),
  near: (month: string) => `Close to ${month}`,
  /** Where the month may end. */
  ahead: (n: number, date: string) => `About ${rupees(n)} more by ${date}`, about: (n: number) => `about ${rupees(n)}`,
  /** The tallest column. `on` is the day with the ending its language needs. */
  topDay: (day: string, _on: string, times: boolean) => most(day, times),
  topWeekday: (day: string, times: boolean) => most(`${day}s`, times),
  topHour: (part: DayPart, times: boolean) => most(pictureHours['en-IN'][part], times),
  topMonth: (month: string, times: boolean) => most(month, times),
  /** A month that isn't over, and has passed all the others. */
  already: (month: string) => `${month} is already the highest`,
  usual: (n: number) => `Usually ${rupees(n)}`,
  cut: 'Its column is cut short to fit',
  /** The largest part of one amount. */
  most: (name: string, half: boolean) => (half ? `${name} took over half` : `${name} took the most`),
  /** What moved most between two months. */
  reason: (name: string) => `${name} made the biggest difference`,
  /** One side beside the other, in whole and half times. */
  times: (name: string, n: number) => `${name} took ${n === 2 ? 'twice' : `${n} times`} as much`,
  higher: (name: string) => `${name} is higher`, alike: 'Nearly the same', only: (name: string) => `Only ${name}`,
  leaves: (n: number, date: string) => `${rupees(n)} leaves by ${date}`, allLeaves: (date: string) => `All of it leaves by ${date}`,
  left: (p: number) => (p ? `${p}% is left` : 'Nothing is left'), free: (p: number) => `${p}% of it is free`, saved: (p: number) => `${p}% of the way there`,
  goes: (from: number, to: number) => `From ${from}% to ${to}% of the way`, over: (p: number) => `${p}% over the budget`,
  /** Something they want to buy, before and after. */
  plan: {
    now: 'Now', after: 'After', short: (n: number) => `${rupees(n)} short`,
    room: 'There is room for it', all: 'It uses all that is left', over: 'More than the budget has left',
    from: (from: W) => `${from.name} makes room for it`,
  },
  /** The month to come. */
  stays: (p: number) => `${p}% of your pay stays`, overPay: 'More than your pay',
};
type Copy = typeof en;
const hiMost = (when: string, times: boolean) => `सबसे ज़्यादा ${times ? 'पेमेंट' : 'खर्च'} ${when}`;
const hi: Copy = {
  below: (month, since) => (since ? `${since} से ${month} के मुकाबले कम` : `महीने भर ${month} से कम`),
  above: (month, since) => (since ? `${since} से ${month} के मुकाबले ज़्यादा` : `महीने भर ${month} से ज़्यादा`),
  near: (month) => `${month} के आसपास`,
  ahead: (n, date) => `${date} तक करीब ${rupees(n)} और`, about: (n) => `करीब ${rupees(n)}`,
  topDay: (_day, on, times) => hiMost(on, times), topWeekday: (day, times) => hiMost(`${day} को`, times), topHour: (part, times) => hiMost(pictureHours['hi-IN'][part], times), topMonth: (month, times) => hiMost(`${month} में`, times),
  already: (month) => `${month} में अभी से सबसे ज़्यादा`,
  usual: (n) => `आमतौर पर ${rupees(n)}`,
  cut: 'जगह के लिए इसका कॉलम छोटा दिखाया है',
  most: (name, half) => `${half ? 'आधे से ज़्यादा' : 'सबसे ज़्यादा'}: ${name}`,
  reason: (name) => `सबसे बड़ा फ़र्क: ${name}`,
  times: (name, n) => `${name}: ${n} गुना`, higher: (name) => `${name} ज़्यादा है`, alike: 'लगभग बराबर', only: (name) => `सिर्फ़ ${name}`,
  leaves: (n, date) => `${date} तक ${rupees(n)} जाएँगे`, allLeaves: (date) => `यह सब ${date} तक जाएगा`,
  left: (p) => (p ? `${p}% बाकी` : 'कुछ बाकी नहीं'), free: (p) => `इसमें से ${p}% बचा सकते हैं`, saved: (p) => `${p}% पूरा`,
  goes: (from, to) => `${from}% से ${to}% तक`, over: (p) => `बजट से ${p}% ज़्यादा`,
  plan: {
    now: 'अभी', after: 'इसके बाद', short: (n) => `${rupees(n)} कम`,
    room: 'इसके लिए जगह है', all: 'जो बाकी है, सब इसमें लगेगा', over: 'बजट में इतना बाकी नहीं है',
    from: (from) => `${from.budgetOf} से जगह बनेगी`,
  },
  stays: (p) => `सैलरी का ${p}% बचेगा`, overPay: 'सैलरी से ज़्यादा',
};
const mrMost = (when: string, times: boolean) => `सर्वात जास्त ${times ? 'पेमेंट' : 'खर्च'} ${when}`;
const mrCopy: Copy = {
  below: (month, since) => (since ? `${mr(since, 'पासून')} ${mr(month, 'पेक्षा')} कमी` : `महिनाभर ${mr(month, 'पेक्षा')} कमी`),
  above: (month, since) => (since ? `${mr(since, 'पासून')} ${mr(month, 'पेक्षा')} जास्त` : `महिनाभर ${mr(month, 'पेक्षा')} जास्त`),
  near: (month) => `${mr(month, 'च्या')} आसपास`,
  ahead: (n, date) => `${mr(date, 'पर्यंत')} साधारण ${rupees(n)} आणखी`, about: (n) => `साधारण ${rupees(n)}`,
  topDay: (_day, on, times) => mrMost(on, times), topWeekday: (day, times) => mrMost(`${day}ी`, times), topHour: (part, times) => mrMost(pictureHours['mr-IN'][part], times), topMonth: (month, times) => mrMost(mr(month, 'मध्ये'), times),
  already: (month) => `${mr(month, 'मध्ये')} आत्ताच सर्वात जास्त`,
  usual: (n) => `एरवी ${rupees(n)}`,
  cut: 'जागेसाठी याचा कॉलम छोटा दाखवला आहे',
  most: (name, half) => `${half ? 'निम्म्याहून जास्त' : 'सर्वात जास्त'}: ${name}`,
  reason: (name) => `सर्वात मोठा फरक: ${name}`,
  times: (name, n) => `${name}: ${n} पट`, higher: (name) => `${name} जास्त आहे`, alike: 'जवळपास सारखंच', only: (name) => `फक्त ${name}`,
  leaves: (n, date) => `${mr(date, 'पर्यंत')} ${rupees(n)} जातील`, allLeaves: (date) => `हे सगळं ${mr(date, 'पर्यंत')} जाईल`,
  left: (p) => (p ? `${p}% शिल्लक` : 'काहीच शिल्लक नाही'), free: (p) => `यातले ${p}% वाचवता येतील`, saved: (p) => `${p}% पूर्ण`,
  goes: (from, to) => `${from}% वरून ${to}% वर`, over: (p) => `बजेटपेक्षा ${p}% जास्त`,
  plan: {
    now: 'आत्ता', after: 'यानंतर', short: (n) => `${rupees(n)} कमी`,
    room: 'यासाठी जागा आहे', all: 'उरलेलं सगळं यात जाईल', over: 'बजेटमध्ये इतकं शिल्लक नाही',
    from: (from) => `${mr(from.budgetOf, 'मधून')} जागा होईल`,
  },
  stays: (p) => `पगारातले ${p}% उरतील`, overPay: 'पगारापेक्षा जास्त',
};
export const pictureCopy = inEvery<Copy>('pictureCopy', { 'en-IN': en, 'hi-IN': hi, 'mr-IN': mrCopy });
