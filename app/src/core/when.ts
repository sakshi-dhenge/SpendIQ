import { monthName } from './format.ts';
import type { Lang } from './types.ts';

const LANGS: Lang[] = ['en-IN', 'hi-IN', 'mr-IN'];
const plain = (s: string) => s.normalize('NFD').replace(/\u093c/g, '').normalize('NFC').toLowerCase();
/** Sunday first. A Hindi or Marathi day keeps its start whatever ending it takes: "शनिवारी", "शनिवारच्या". */
const WEEKDAYS = [
  /^(sun(day)?|ravivar|raviwar|itvaar|itwar|रविवार.*|इतवार|संडे)$/, /^(mon(day)?|somvar|somwar|सोमवार.*|मंडे)$/, /^(tue(s|sday)?|mangalvar|mangalwar|मंगलवार|मंगळवार.*|ट्यूसडे|ट्युजडे)$/,
  /^(wed(nesday)?|budhvar|budhwar|बुधवार.*|वेडनसडे|वेन्सडे)$/, /^(thu(r|rs|rsday)?|guruvar|guruwar|गुरुवार.*|गुरूवार.*|थर्सडे)$/, /^(fri(day)?|shukravar|shukrawar|शुक्रवार.*|फ्राइडे|फ्रायडे)$/, /^(sat(urday)?|shanivar|shaniwar|शनिवार.*|सैटरडे|सॅटरडे)$/,
];
const MONTHS = Array.from({ length: 12 }, (_, m) => LANGS.map((l) => plain(monthName(new Date(2026, m, 1), l))));
const monthOf = (w = '') => MONTHS.findIndex((names) => names.some((n) => w === n || (n.length > 2 && /[\u0900-\u097f]/.test(n) && w.startsWith(n))) || w === names[0].slice(0, 3));

/** The day somebody means when they talk about buying something, always from today on, and their words without it. */
export function dayIn(said: string, now: Date): { on?: Date; rest: string } {
  const words = plain(said).replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - 0x966)).replace(/(\d),(?=\d)/g, '$1').split(/[^\p{L}\p{M}\d₹.]+/u).map((w) => w.replace(/\.$/, '')).filter(Boolean);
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
    const date = Number(/^(\d{1,2})(st|nd|rd|th)?$/.exec(w)?.[1] ?? 0);
    const month = monthOf(next);
    if (date && date <= 31 && month >= 0) {
      const on = new Date(y, month, date);
      return cut(i, 2, on < new Date(y, m, d) ? new Date(y + 1, month, date) : on);
    }
    const tarikh = /^(tarikh|tareekh|ko|la|तारीख|तारखे.*|को|ला)$/.test(next);
    if (date && date <= 31 && (tarikh || /\D$/.test(w))) return cut(i, tarikh ? 2 : 1, new Date(y, date < d ? m + 1 : m, date));
  }
  return { rest: said };
}
