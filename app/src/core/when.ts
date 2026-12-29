import { numberWord } from '../services/parse.ts';
import type { Period } from '../i18n/plan.ts';
import { monthName } from './format.ts';
import { dayKey } from './money.ts';
import type { Lang } from './types.ts';

const LANGS: Lang[] = ['en-IN', 'hi-IN', 'mr-IN'];
/** "१२" is 12. Every reader starts with this, and it keeps each digit in its place. */
export const digits = (s: string) => s.replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - 0x966));
const plain = (s: string) => s.normalize('NFD').replace(/\u093c/g, '').normalize('NFC').toLowerCase();
/** One spelling for a whole sentence: "ख़र्च" is "खर्च", and "१२" is 12. */
export const spelled = (said: string) => plain(digits(said));
/** The words of a sentence in one spelling, with "1,200" kept as one number, and a hidden name such as "person_1" as one word. */
export const wordsOf = (said: string) => spelled(said).replace(/(\d),(?=\d)/g, '$1').split(/[^\p{L}\p{M}\d₹._]+/u).map((w) => w.replace(/^\.+|\.+$/g, '')).filter(Boolean);
/** Sunday first. A Hindi or Marathi day keeps its start whatever ending it takes: "शनिवारी", "शनिवारच्या". */
const WEEKDAYS = [
  /^(sun(day)?|ravivar|raviwar|itvaar|itwar|रविवार.*|इतवार|संडे)$/, /^(mon(day)?|somvar|somwar|सोमवार.*|मंडे)$/, /^(tue(s|sday)?|mangalvar|mangalwar|मंगलवार|मंगळवार.*|ट्यूसडे|ट्युजडे)$/,
  /^(wed(nesday)?|budhvar|budhwar|बुधवार.*|वेडनसडे|वेन्सडे)$/, /^(thu(r|rs|rsday)?|guruvar|guruwar|गुरुवार.*|गुरूवार.*|थर्सडे)$/, /^(fri(day)?|shukravar|shukrawar|शुक्रवार.*|फ्राइडे|फ्रायडे)$/, /^(sat(urday)?|shanivar|shaniwar|शनिवार.*|सैटरडे|सॅटरडे)$/,
];
const MONTHS = Array.from({ length: 12 }, (_, m) => LANGS.map((l) => plain(monthName(new Date(2026, m, 1), l))));
const monthOf = (w = '') => MONTHS.findIndex((names) => names.some((n) => w === n || (n.length > 2 && /[\u0900-\u097f]/.test(n) && w.startsWith(n))) || w === names[0].slice(0, 3));

/** The day somebody means when they talk about buying something, always from today on, and their words without it. */
export function dayIn(said: string, now: Date): { on?: Date; rest: string } {
  const words = wordsOf(said);
  const [y, m, d] = [now.getFullYear(), now.getMonth(), now.getDate()];
  const cut = (at: number, n: number, on: Date) => ({ on, rest: [...words.slice(0, at), ...words.slice(at + n)].join(' ') });
  for (let i = 0; i < words.length; i++) {
    const [w, next = ''] = [words[i], words[i + 1]];
    if (w === 'day' && next === 'after' && words[i + 2] === 'tomorrow') return cut(i, 3, new Date(y, m, d + 2));
    if (/^(parso|parson|परसों|परवा)$/.test(w)) return cut(i, 1, new Date(y, m, d + 2));
    if (/^(tomorrow|kal|udya|कल|उद्या|टुमारो)$/.test(w)) return cut(i, 1, new Date(y, m, d + 1));
    if (/^(today|tonight|aaj|आज|टुडे)$/.test(w)) return cut(i, 1, new Date(y, m, d));
    if (/^(next|agle|अगले|पुढच्या|pudhchya)$/.test(w) && /^(month|mahine|महीने|महिन्या.*|mahinya.*)$/.test(next)) return cut(i, 2, new Date(y, m + 1, 1));
    if (/^(weekend|वीकेंड.*)$/.test(w)) return cut(i, 1, new Date(y, m, d + (now.getDay() === 0 ? 0 : 6 - now.getDay())));
    const day = WEEKDAYS.findIndex((r) => r.test(w));
    // Said on a Saturday, "Saturday" is the next one: tonight would be "tonight".
    if (day >= 0) return cut(i, 1, new Date(y, m, d + ((day - now.getDay() + 7) % 7 || 7)));
    // "January 3" as well as "3 January". "May" and "mar" are everyday words too, so they come second only.
    const turned = monthOf(w) >= 0 && !DOUBTFUL.test(w) && /^(\d{1,2})(st|nd|rd|th)?$/.test(next);
    const date = Number(/^(\d{1,2})(st|nd|rd|th)?$/.exec(turned ? next : w)?.[1] ?? 0);
    const month = monthOf(turned ? w : next);
    if (date && date <= 31 && month >= 0) {
      const on = new Date(y, month, date);
      return cut(i, 2, on < new Date(y, m, d) ? new Date(y + 1, month, date) : on);
    }
    const tarikh = /^(tarikh|tareekh|ko|la|तारीख|तारखे.*|को|ला)$/.test(next);
    if (date && date <= 31 && (tarikh || /\D$/.test(w))) return cut(i, tarikh ? 2 : 1, new Date(y, date < d ? m + 1 : m, date));
  }
  return { rest: said };
}

/** Days that have passed, as day keys. `to` is the last of them. `days` when they asked for "the last 7 days". */
export type Span = { from: string; to: string; days?: number };
/** When something was paid. `period` for the few everyone names, `span` for any other day or stretch. */
export type Past = { period?: Period; span?: Span; rest: string };

const PREV = /^(last|past|previous|pichh?l[aei]|pichh?ley|gelya|magchya|पिछल[ाेी]|मागच्या|मागील|गेल्या|गेले)$/;
const THIS = /^(this|is|iss|ya|hya|इस|या|ह्या)$/;
const DAYS = /^(days?|din|dinon?|divas\w*|दिन|दिनों|दिवस.*)$/;
const WEEK = /^(weeks?|hafte?|haftey|haphte|hafton|हफ्त.*|सप्ताह|आठवड.*|athavd\w*)$/;
const MONTH = /^(months?|mahin\w*|महीन.*|महिन.*|माह)$/;
const YEAR = /^(years?|saal|sal|varsh\w*|साल|वर्ष.*)$/;
const SINCE = /^(since|se|pasun|pasoon|से|पासून)$/;
const WEEKEND = /^(weekends?|वीकेंड.*|विकेंड.*|वीकएंड.*)$/;
const NIGHT = /^(night|raat|रात|रात्री)$/;
const YESTERDAY = /^(yesterday|kal|kaal|कल|काल|कालच.*)$/;
const TODAY = /^(today|tonight|aaj|आज|आजच.*)$/;
const BEFORE_THAT = /^(parso|parson|परसों|परवा|परवाच.*)$/;
const FIRST = /^(first|pehl[ae]|pahl[ae]|पहल[ाे]|पहिल्या)$/;
const TO = /^(to|till|se|से|ते|tak)$/;
const BETWEEN = /^(between|beech|bich|bee?ch|बीच|दरम्यान.*)$/;
const AND = /^(and|aur|ani|n|और|आणि)$/;
const OF = /^(of|in|ke|ki|के|की|च्या)$/;
const ON_DATE = /^(tarikh|tareekh|ko|la|तारीख|तारखे.*|को|ला)$/;
/** Months that are also everyday words need an "in" or a date beside them. */
const DOUBTFUL = /^(may|mar|march|मे)$/;

/** Diwali moves with the moon. The two days before it and after it belong to it. */
const DIWALI = ['2027-10-29', '2026-11-08', '2025-10-20'];

/** The day or the stretch somebody means when they ask what was spent, never later than today, and their words without it. */
export function pastIn(said: string, now: Date): Past {
  const words = wordsOf(said);
  const [y, m, d] = [now.getFullYear(), now.getMonth(), now.getDate()];
  const back = (n: number) => dayKey(new Date(y, m, d - n));
  const cut = (at: number, n: number, when: Omit<Past, 'rest'>): Past => ({ ...when, rest: [...words.slice(0, at), ...words.slice(at + n)].join(' ') });
  const day = (at: number, n: number, key: string) => cut(at, n, { span: { from: key, to: key } });
  /** The latest such date that has come. Without a month it can be last month's. */
  const dated = (date: number, month: number) => {
    const on = month < 0 ? new Date(y, m, date) : new Date(y, month, date);
    return dayKey(on <= now ? on : month < 0 ? new Date(y, m - 1, date) : new Date(y - 1, month, date));
  };
  const monthsAgo = (month: number) => (month <= m ? y : y - 1);
  const date = (w = '') => { const n = Number(/^(\d{1,2})(st|nd|rd|th)?$/.exec(w)?.[1] ?? 0); return n <= 31 ? n : 0; };

  for (let i = 0; i < words.length; i++) {
    const [w, a = '', b = '', c = ''] = words.slice(i, i + 4);
    if (/^(christmas|xmas|क्रिसमस|ख्रिसमस|नाताळ.*)$/.test(w)) return /^eve$/.test(a) ? day(i, 2, dated(24, 11)) : day(i, 1, dated(25, 11));
    if (/^(diwali|deepavali|दिवाली|दीवाली|दीपावली|दिवाळी.*)$/.test(w)) {
      const on = DIWALI.find((x) => x <= dayKey(now));
      const near = (n: number) => { const [yy, mm, dd] = on!.split('-').map(Number); return dayKey(new Date(yy, mm - 1, dd + n)); };
      if (on) return cut(i, 1, { span: { from: near(-2), to: near(2) < dayKey(now) ? near(2) : dayKey(now) } });
    }
    const prev = PREV.test(w);
    const skip = prev ? 1 : 0;
    const n = numberWord(words[i + skip] ?? '');
    const unit = words[i + skip + 1] ?? '';
    if (n && (DAYS.test(unit) || (prev && (WEEK.test(unit) || MONTH.test(unit))))) {
      const days = Math.min(366, Math.round(n * (DAYS.test(unit) ? 1 : WEEK.test(unit) ? 7 : 30)));
      return cut(i, skip + 2, { span: { from: back(days - 1), to: back(0), days } });
    }
    if (FIRST.test(w) && WEEK.test(a)) {
      const [ahead, behind] = [monthOf(OF.test(b) ? c : b), monthOf(OF.test(words[i - 1] ?? '') ? words[i - 2] : words[i - 1])];
      const month = ahead >= 0 ? ahead : behind;
      const [year, at] = [month < 0 ? y : monthsAgo(month), month < 0 ? m : month];
      const [start, n] = ahead >= 0 ? [i, OF.test(b) ? 4 : 3] : behind >= 0 ? [i - (OF.test(words[i - 1]) ? 2 : 1), OF.test(words[i - 1]) ? 4 : 3] : [i, 2];
      const last = new Date(year, at, 7);
      return cut(start, n, { span: { from: dayKey(new Date(year, at, 1)), to: dayKey(last < now ? last : now) } });
    }
    if (w === 'day' && a === 'before' && b === 'yesterday') return day(i, 3, back(2));
    if (BEFORE_THAT.test(w)) return day(i, 1, back(2));
    if (prev && NIGHT.test(a)) return cut(i, 2, { period: 'yesterday' });
    if (YESTERDAY.test(w)) return cut(i, 1, { period: 'yesterday' });
    if (TODAY.test(w)) return cut(i, 1, { period: 'today' });
    if (prev || THIS.test(w)) {
      if (WEEK.test(a)) return cut(i, 2, { period: prev ? 'last_week' : 'this_week' });
      if (MONTH.test(a)) return cut(i, 2, { period: prev ? 'last_month' : 'this_month' });
      if (!prev && YEAR.test(a)) return cut(i, 2, { span: { from: dayKey(new Date(y, 0, 1)), to: back(0) } });
    }
    const weekend = WEEKEND.test(w) ? 0 : (prev || THIS.test(w)) && WEEKEND.test(a) ? 1 : -1;
    if (weekend >= 0) {
      // Days since this week's Saturday. On a Saturday or Sunday the weekend has begun, and "last" is the one before.
      const since = (now.getDay() + 1) % 7;
      const from = since + (prev && since < 2 ? 7 : 0);
      return cut(i, weekend + 1, { span: { from: back(from), to: back(Math.max(0, from - 1)) } });
    }
    const weekday = WEEKDAYS.findIndex((r) => r.test(prev ? a : w));
    if (weekday >= 0) return day(i, 1 + skip, back((now.getDay() - weekday + 7) % 7 || 7));
    // "5 to 10 December", "5-10 December", "between 5 and 10 December".
    const between = AND.test(a) && [words[i - 1] ?? '', ...words.slice(i + 3, i + 7)].some((x) => BETWEEN.test(x));
    const gap = TO.test(a) || between ? 2 : 1;
    const [end, endMonth] = [date(words[i + gap]), monthOf(words[i + gap + 1])];
    if (date(w) && end > date(w) && endMonth >= 0) return cut(i, gap + 2, { span: { from: dated(date(w), endMonth), to: dated(end, endMonth) } });
    if (date(w) && monthOf(a) >= 0) return day(i, 2, dated(date(w), monthOf(a)));
    if (monthOf(w) >= 0 && date(a)) return day(i, 2, dated(date(a), monthOf(w)));
    if (date(w) && (ON_DATE.test(a) || /\D$/.test(w))) return day(i, ON_DATE.test(a) ? 2 : 1, dated(date(w), -1));
    const month = monthOf(prev ? a : w);
    // "December ke pehle hafte" names a week.
    if (month >= 0 && !(FIRST.test(b) && WEEK.test(c)) && (prev || !DOUBTFUL.test(w) || OF.test(words[i - 1] ?? ''))) {
      if (month === m && !prev) return cut(i, 1, { period: 'this_month' });
      const year = month < m ? y : y - 1;
      // "Since October" goes on until today.
      const [before, after] = [/^since$/.test(words[i - 1] ?? ''), /पासून$/.test(w) || (SINCE.test(a) && a !== 'since' && !date(b) && !words.some((x) => /^(?:compar\w*|z?[jy]?yada|jyada|zyada|kam|tulna|mukable|ज़?्यादा|ज्यादा|ज़्यादा|जास्त|कम|कमी|तुलना)$/.test(x)))];
      if (!prev && (before || after)) return cut(before ? i - 1 : i, before || SINCE.test(a) ? 2 : 1, { span: { from: dayKey(new Date(year, month, 1)), to: back(0) } });
      return cut(i, 1 + skip, { span: { from: dayKey(new Date(year, month, 1)), to: dayKey(new Date(year, month + 1, 0)) } });
    }
  }
  return { rest: words.join(' ') };
}
