import { dateWords } from '../i18n/dates.ts';
import type { Lang } from './langs.ts';

/** Indian digit grouping without Intl, which differs between Hermes, browsers and Node. */
export function rupees(n: number) {
  const whole = Math.round(n);
  const s = String(Math.abs(whole));
  const head = s.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  return `${whole < 0 ? '-' : ''}₹${head ? `${head},` : ''}${s.slice(-3)}`;
}

export const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export const oneDecimal = (n: number) => String(Math.round(n * 10) / 10);

/** Sunday first, as in `Date.getDay()`. */
export const daysShort = (lang: Lang) => dateWords[lang].daysShort;

/** A share of a bill to the paisa, so that four shares make up the bill. */
export const exactly = (n: number) => (Math.abs(n - Math.round(n)) < 0.005 ? rupees(n) : `₹${n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);
export const monthName = (d: Date, lang: Lang) => dateWords[lang].months[d.getMonth()];
export const monthShort = (d: Date, lang: Lang) => dateWords[lang].monthsShort[d.getMonth()];
export const shortDate = (d: Date, lang: Lang) => `${d.getDate()} ${dateWords[lang].monthsShort[d.getMonth()]}`;
/** A day to come. One most of a year away needs its year, or it reads as this week. */
export const dueDate = (d: Date, now: Date, lang: Lang) => shortDate(d, lang) + (d.getTime() - now.getTime() > 300 * 86_400_000 ? ` ${d.getFullYear()}` : '');
/** `dueDate` with the whole name of the month. */
export const farDate = (d: Date, now: Date, lang: Lang) => longDate(d, lang) + (d.getTime() - now.getTime() > 300 * 86_400_000 ? ` ${d.getFullYear()}` : '');
export const longDate = (d: Date, lang: Lang) => `${d.getDate()} ${dateWords[lang].months[d.getMonth()]}`;
export const dayName = (d: Date, lang: Lang) => dateWords[lang].days[d.getDay()];
/** 0 is Sunday. */
export const weekdayName = (day: number, lang: Lang) => dateWords[lang].days[day];

/** "on 26 December", with the ending each language needs. */
export const onDate = (d: Date, lang: Lang) => dateWords[lang].on(longDate(d, lang));

/** "today", "tomorrow" or "on 28 December", for a day that is still ahead. */
export const dueDay = (inDays: number, on: Date, lang: Lang) => [dateWords[lang].today, dateWords[lang].tomorrow][inDays] ?? onDate(on, lang);

/** "till 31 December", and "till tonight" on the last day: how long this month's money has to last. */
export const tillMonthEnd = (now: Date, lang: Lang) => {
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  return dateWords[lang].till(end.getDate() === now.getDate() ? dateWords[lang].tonight : longDate(end, lang));
};

/** The digits alone, as a phone's status bar shows them. */
export const clockDigits = (d: Date) => `${d.getHours() % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')}`;
export const clock = (d: Date, lang: Lang) => dateWords[lang].clock(clockDigits(d), d.getHours());

/** For the smallest places: "₹840", "₹12.5k", "₹1.2L". Rounds down, so it never promises more than there is. */
export function shortRupees(n: number) {
  if (n < 10_000) return rupees(n);
  const [size, unit] = n < 100_000 ? [1000, 'k'] : [100_000, 'L'];
  return `₹${oneDecimal(Math.floor((n / size) * 10) / 10)}${unit}`;
}
