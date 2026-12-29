import type { Lang } from './types.ts';

/** Indian digit grouping without Intl, which differs between Hermes, browsers and Node. */
export function rupees(n: number) {
  const s = String(Math.abs(Math.round(n)));
  const head = s.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  return `${n < 0 ? '-' : ''}₹${head ? `${head},` : ''}${s.slice(-3)}`;
}

export const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export const oneDecimal = (n: number) => String(Math.round(n * 10) / 10);

const MONTHS: Record<Lang, readonly string[]> = {
  'en-IN': ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  'hi-IN': ['जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'],
  'mr-IN': ['जानेवारी', 'फेब्रुवारी', 'मार्च', 'एप्रिल', 'मे', 'जून', 'जुलै', 'ऑगस्ट', 'सप्टेंबर', 'ऑक्टोबर', 'नोव्हेंबर', 'डिसेंबर'],
};
/** Devanagari can't be cut after three characters without breaking a syllable, so short names are listed. */
const MONTHS_SHORT: Record<Lang, readonly string[]> = {
  'en-IN': MONTHS['en-IN'].map((m) => m.slice(0, 3)),
  'hi-IN': ['जनवरी', 'फ़र', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुल', 'अग', 'सित', 'अक्टू', 'नव', 'दिस'],
  'mr-IN': ['जाने', 'फेब्रु', 'मार्च', 'एप्रि', 'मे', 'जून', 'जुलै', 'ऑग', 'सप्टें', 'ऑक्टो', 'नोव्हें', 'डिसें'],
};
const DAYS: Record<Lang, readonly string[]> = {
  'en-IN': ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  'hi-IN': ['रविवार', 'सोमवार', 'मंगलवार', 'बुधवार', 'गुरुवार', 'शुक्रवार', 'शनिवार'],
  'mr-IN': ['रविवार', 'सोमवार', 'मंगळवार', 'बुधवार', 'गुरुवार', 'शुक्रवार', 'शनिवार'],
};
/** Sunday first, as in `Date.getDay()`. */
export const DAYS_SHORT: Record<Lang, readonly string[]> = {
  'en-IN': DAYS['en-IN'].map((d) => d.slice(0, 3)),
  'hi-IN': ['रवि', 'सोम', 'मंगल', 'बुध', 'गुरु', 'शुक्र', 'शनि'],
  'mr-IN': ['रवि', 'सोम', 'मंगळ', 'बुध', 'गुरु', 'शुक्र', 'शनि'],
};

/** A share of a bill to the paisa, so that four shares make up the bill. */
export const exactly = (n: number) => (Math.abs(n - Math.round(n)) < 0.005 ? rupees(n) : `₹${n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);
export const monthName = (d: Date, lang: Lang) => MONTHS[lang][d.getMonth()];
export const monthShort = (d: Date, lang: Lang) => MONTHS_SHORT[lang][d.getMonth()];
export const shortDate = (d: Date, lang: Lang) => `${d.getDate()} ${MONTHS_SHORT[lang][d.getMonth()]}`;
/** A day to come. One most of a year away needs its year, or it reads as this week. */
export const dueDate = (d: Date, now: Date, lang: Lang) => shortDate(d, lang) + (d.getTime() - now.getTime() > 300 * 86_400_000 ? ` ${d.getFullYear()}` : '');
export const longDate = (d: Date, lang: Lang) => `${d.getDate()} ${MONTHS[lang][d.getMonth()]}`;
export const dayName = (d: Date, lang: Lang) => DAYS[lang][d.getDay()];
/** 0 is Sunday. */
export const weekdayName = (day: number, lang: Lang) => DAYS[lang][day];

const ON: Record<Lang, (date: string) => string> = {
  'en-IN': (x) => `on ${x}`,
  'hi-IN': (x) => `${x} को`,
  // "मेला" would read as another word, so May keeps its ending apart.
  'mr-IN': (x) => (x.endsWith(' मे') ? `${x} ला` : `${x}ला`),
};
/** "on 26 December", with the ending each language needs. */
export const onDate = (d: Date, lang: Lang) => ON[lang](longDate(d, lang));

const NEAR: Record<Lang, readonly [string, string]> = { 'en-IN': ['today', 'tomorrow'], 'hi-IN': ['आज', 'कल'], 'mr-IN': ['आज', 'उद्या'] };
/** "today", "tomorrow" or "on 28 December", for a day that is still ahead. */
export const dueDay = (inDays: number, on: Date, lang: Lang) => NEAR[lang][inDays] ?? onDate(on, lang);

const TILL: Record<Lang, (date: string) => string> = { 'en-IN': (x) => `till ${x}`, 'hi-IN': (x) => `${x} तक`, 'mr-IN': (x) => `${x}पर्यंत` };
const TONIGHT: Record<Lang, string> = { 'en-IN': 'tonight', 'hi-IN': 'आज रात', 'mr-IN': 'आज रात्री' };
/** "till 31 December", and "till tonight" on the last day: how long this month's money has to last. */
export const tillMonthEnd = (now: Date, lang: Lang) => {
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  return TILL[lang](end.getDate() === now.getDate() ? TONIGHT[lang] : longDate(end, lang));
};

const partOfDay: Record<Lang, (h: number) => string> = {
  'en-IN': (h) => (h < 12 ? 'am' : 'pm'),
  'hi-IN': (h) => (h < 4 ? 'रात' : h < 12 ? 'सुबह' : h < 16 ? 'दोपहर' : h < 20 ? 'शाम' : 'रात'),
  'mr-IN': (h) => (h < 4 ? 'रात्री' : h < 12 ? 'सकाळी' : h < 16 ? 'दुपारी' : h < 20 ? 'संध्याकाळी' : 'रात्री'),
};
/** The digits alone, as a phone's status bar shows them. */
export const clockDigits = (d: Date) => `${d.getHours() % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')}`;
export const clock = (d: Date, lang: Lang) => {
  const part = partOfDay[lang](d.getHours());
  return lang === 'en-IN' ? `${clockDigits(d)} ${part}` : `${part} ${clockDigits(d)}`;
};

/** For the smallest places: "₹840", "₹12.5k", "₹1.2L". Rounds down, so it never promises more than there is. */
export function shortRupees(n: number) {
  if (n < 10_000) return rupees(n);
  const [size, unit] = n < 100_000 ? [1000, 'k'] : [100_000, 'L'];
  return `₹${oneDecimal(Math.floor((n / size) * 10) / 10)}${unit}`;
}
