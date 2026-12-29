import { inEvery } from './every.ts';

/** Every word a date or an hour needs. `core/format.ts` puts the numbers in. */
export type DateWords = {
  months: readonly string[];
  /** These are listed, because most of our letters can't be cut after three without breaking a syllable. */
  monthsShort: readonly string[];
  /** Sunday first, as in `Date.getDay()`. */
  days: readonly string[];
  /** They stand over the columns of the calendar, seven beside each other on a phone. */
  daysShort: readonly string[];
  /** "on 26 December", with the ending the language needs. */
  on: (date: string) => string;
  today: string; tomorrow: string; tonight: string;
  /** "till 31 December", and "till tonight" on the last day. */
  till: (date: string) => string;
  /** "6:30 pm". `hour` runs from 0 to 23, and picks the part of the day in the languages that say one. */
  clock: (digits: string, hour: number) => string;
};

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export const dateWords = inEvery<DateWords>('dateWords', {
  'en-IN': {
    months: MONTHS, monthsShort: MONTHS.map((m) => m.slice(0, 3)),
    days: DAYS, daysShort: DAYS.map((d) => d.slice(0, 3)),
    on: (x) => `on ${x}`, today: 'today', tomorrow: 'tomorrow', tonight: 'tonight', till: (x) => `till ${x}`,
    clock: (digits, h) => `${digits} ${h < 12 ? 'am' : 'pm'}`,
  },
  'hi-IN': {
    months: ['जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'],
    monthsShort: ['जन', 'फ़र', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुल', 'अग', 'सित', 'अक्टू', 'नव', 'दिस'],
    days: ['रविवार', 'सोमवार', 'मंगलवार', 'बुधवार', 'गुरुवार', 'शुक्रवार', 'शनिवार'], daysShort: ['रवि', 'सोम', 'मंगल', 'बुध', 'गुरु', 'शुक्र', 'शनि'],
    on: (x) => `${x} को`, today: 'आज', tomorrow: 'कल', tonight: 'आज रात', till: (x) => `${x} तक`,
    clock: (digits, h) => `${h < 4 ? 'रात' : h < 12 ? 'सुबह' : h < 16 ? 'दोपहर' : h < 20 ? 'शाम' : 'रात'} ${digits}`,
  },
  'mr-IN': {
    months: ['जानेवारी', 'फेब्रुवारी', 'मार्च', 'एप्रिल', 'मे', 'जून', 'जुलै', 'ऑगस्ट', 'सप्टेंबर', 'ऑक्टोबर', 'नोव्हेंबर', 'डिसेंबर'],
    monthsShort: ['जाने', 'फेब्रु', 'मार्च', 'एप्रि', 'मे', 'जून', 'जुलै', 'ऑग', 'सप्टें', 'ऑक्टो', 'नोव्हें', 'डिसें'],
    days: ['रविवार', 'सोमवार', 'मंगळवार', 'बुधवार', 'गुरुवार', 'शुक्रवार', 'शनिवार'], daysShort: ['रवि', 'सोम', 'मंगळ', 'बुध', 'गुरु', 'शुक्र', 'शनि'],
    // "मेला" would read as another word, so May keeps its ending apart.
    on: (x) => (x.endsWith(' मे') ? `${x} ला` : `${x}ला`), today: 'आज', tomorrow: 'उद्या', tonight: 'आज रात्री', till: (x) => `${x}पर्यंत`,
    clock: (digits, h) => `${h < 4 ? 'रात्री' : h < 12 ? 'सकाळी' : h < 16 ? 'दुपारी' : h < 20 ? 'संध्याकाळी' : 'रात्री'} ${digits}`,
  },
});
