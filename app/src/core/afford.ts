import { monthName } from './format.ts';
import { categoryState, dayKey, daysToGo, monthState } from './money.ts';
import type { Category, Lang, Spend } from './types.ts';

const LANGS: Lang[] = ['en-IN', 'hi-IN', 'mr-IN'];
const plain = (s: string) => s.normalize('NFD').replace(/\u093c/g, '').normalize('NFC').toLowerCase();
/** Sunday first. A Hindi or Marathi day keeps its start whatever ending it takes: "शनिवारी", "शनिवारच्या". */
const WEEKDAYS = [
  /^(sun(day)?|ravivar|raviwar|itvaar|itwar|रविवार.*|इतवार)$/, /^(mon(day)?|somvar|somwar|सोमवार.*)$/, /^(tue(s|sday)?|mangalvar|mangalwar|मंगलवार|मंगळवार.*)$/,
  /^(wed(nesday)?|budhvar|budhwar|बुधवार.*)$/, /^(thu(r|rs|rsday)?|guruvar|guruwar|गुरुवार.*|गुरूवार.*)$/, /^(fri(day)?|shukravar|shukrawar|शुक्रवार.*)$/, /^(sat(urday)?|shanivar|shaniwar|शनिवार.*)$/,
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
    if (/^(tomorrow|kal|udya|कल|उद्या)$/.test(w)) return cut(i, 1, new Date(y, m, d + 1));
    if (/^(today|tonight|aaj|आज)$/.test(w)) return cut(i, 1, new Date(y, m, d));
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
    const tarikh = /^(tarikh|tareekh|तारीख|तारखे.*)$/.test(next);
    if (date && date <= 31 && (tarikh || /\D$/.test(w))) return cut(i, tarikh ? 2 : 1, new Date(y, date < d ? m + 1 : m, date));
  }
  return { rest: said };
}

export type Afford = {
  /** What the budget holds once it is bought. Below zero when it doesn't fit. */
  left: number;
  fraction: number;
  /** For each day after the one it is bought on. 0 when none is left. */
  perDay: number;
  /** It is bought in a month that hasn't started, so it comes out of that month's budget. */
  later: boolean;
  /** Only when it doesn't fit: another budget with room for the rest. */
  from?: { category: Category; leaves: number };
  /** Only when it doesn't fit: the first day it would. */
  fitsFrom?: Date;
  limit: number;
};

/** What buying something would leave, in its own budget or in the whole month when it has none. */
export function afford(amount: number, category: Category | undefined, on: Date, l: { categories: Category[]; spends: Spend[] }, now: Date): Afford {
  const later = dayKey(on).slice(0, 7) !== dayKey(now).slice(0, 7);
  const state = (c?: Category) => (c ? categoryState(c, later ? [] : l.spends, later ? on : now) : monthState(l.categories, later ? [] : l.spends, later ? on : now));
  const s = state(category);
  const left = s.left - amount;
  // The day it is bought on is spent by the purchase itself.
  const days = later ? daysToGo(new Date(on.getFullYear(), on.getMonth(), 1)) - 1 : s.daysToGo - 1;
  const out: Afford = { left, later, limit: s.limit, fraction: s.limit > 0 ? Math.max(0, Math.min(1, left / s.limit)) : 0, perDay: days > 0 ? Math.max(0, Math.floor(left / days)) : 0 };
  if (left >= 0) return out;
  const room = category && l.categories
    .filter((c) => c.id !== category.id && c.goal.kind === 'limit')
    .map((c) => ({ category: c, leaves: state(c).left + left }))
    // A budget that would run low itself has nothing to lend.
    .filter((x) => x.leaves >= x.category.limit * 0.2)
    .sort((a, b) => b.leaves - a.leaves)[0];
  return {
    ...out,
    ...(room && { from: room }),
    ...(!later && amount <= s.limit && { fitsFrom: new Date(now.getFullYear(), now.getMonth() + 1, 1) }),
  };
}
