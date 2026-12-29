import { readAmount, saidPrices } from '../services/parse.ts';
import type { BillKind, Tell } from './about.ts';
import { monthName } from './format.ts';
import { dayKey } from './money.ts';
import { FIRST } from './langs.ts';

/** `complete` is false when a part is missing or may be wrong. The screen then asks for it, or Sarvam reads the words. */
export type Heard = { told: Tell[]; complete: boolean };
export type Asked = 'goal' | 'money' | 'shoeSize' | 'splits';
/** What the server sends back. `answer` is null when no model read the words. */
export type Answered = { heard: string; answer: ModelAnswer | null };

const plain = (s: string) => s.normalize('NFD').replace(/\u093c/g, '').normalize('NFC').toLowerCase();
const wordsOf = (s: string) => plain(s)
  .replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - 0x966))
  .replace(/(\d),(?=\d)/g, '$1').replace(/(\p{L})-(?=\p{L})/gu, '$1 ').replace(/₹/g, ' ₹ ').replace(/(\d)(?=\p{L})/gu, '$1 ')
  .replace(/[’‘]/g, "'").replace(/\.(?!\d)|[,;|।!?]/g, ' , ')
  .split(/\s+/).filter(Boolean);

/** Zero for a word that isn't part of a number. */
const asNumber = (w: string) => (/^\d+$/.test(w) ? Number(w) : readAmount(`${w} rupees`));
const HALVES = new Set(['साढे', 'साडे', 'saadhe', 'sadhe', 'sade']);
const isNumber = (w: string) => !w.startsWith('@') && (HALVES.has(w) || asNumber(w) > 0);
const MONEY = new Set(['₹', 'rs', 'rupees', 'rupee', 'rupaye', 'inr', 'रुपये', 'रुपए', 'रुपयांची', 'रुपयांचा', 'रु']);

const SHORT_MONTHS = ['jan', 'feb', '', 'apr', '', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const MONTHS = Array.from({ length: 12 }, (_, m) => FIRST.map((l) => plain(monthName(new Date(2026, m, 1), l))));
const BEFORE_MONTH = new Set(['by', 'in', 'before', 'till', 'until', 'next', 'this', 'of']);
/** "march" and "may" are also ordinary words, so in English they need a word like "by" in front. */
const AMBIGUOUS = new Set(['march', 'may', 'मे']);
function monthOf(words: string[], i: number): number {
  const w = words[i];
  const m = MONTHS.findIndex((names, k) => w === SHORT_MONTHS[k] || names.some((n) => w === n || (n.length > 2 && /[\u0900-\u097f]/.test(n) && w.startsWith(n)) || (n === 'मे' && /^मे(पर्यंत|मध्ये|त)$/.test(w))));
  if (m < 0 || !AMBIGUOUS.has(w)) return m;
  return BEFORE_MONTH.has(words[i - 1]) || isNumber(words[i - 1] ?? '') || /^(तक|tak|पर्यंत|end)$/.test(words[i + 1] ?? '') ? m : -1;
}

const UNIT: [RegExp, 'day' | 'month'][] = [[/^(months?|mahine|mahina|mahino|महीने|महीनों|महिन्यां\S*|महिने)$/, 'month'], [/^(years?|saal|साल|वर्षा\S*|वर्ष)$/, 'month'], [/^(weeks?|hafte|हफ्ते|हफ्तों|आठवड्यां\S*)$/, 'day']];
const DATE_FILL = new Set(['by', 'in', 'before', 'till', 'until', 'within', 'next', 'this', 'of', 'the', 'end', 'tak', 'mein', 'me', 'तक', 'में', 'पर्यंत', 'के', 'ke', 'के', 'अंत']);

/** "December next year", or the other way round. */
const NEXT_YEAR = /^(next year|agle saal|अगले साल|पुढच्या वर्षी|पुढील वर्षी)$/;

/** Finds "by February", "15 March", "in six months". "By February" runs to the end of it. Returns the words without the date. */
function takeDate(words: string[], now: Date): { by?: string; rest: string[] } {
  const cut = (from: number, to: number) => {
    let [a, b] = [from, to];
    while (a > 0 && DATE_FILL.has(words[a - 1])) a--;
    while (b < words.length - 1 && DATE_FILL.has(words[b + 1])) b++;
    return [...words.slice(0, a), ',', ...words.slice(b + 1)];
  };
  for (let i = 0; i < words.length; i++) {
    const m = monthOf(words, i);
    if (m >= 0) {
      const saidYear = /^20\d\d$/.test(words[i + 1] ?? '') ? Number(words[i + 1]) : 0;
      let at = i - 1;
      while (['of', 'st', 'nd', 'rd', 'th'].includes(words[at])) at--;
      const day = /^\d{1,2}$/.test(words[at] ?? '') && Number(words[at]) <= 31 ? Number(words[at]) : 0;
      const on = (y: number) => (day ? new Date(y, m, day) : new Date(y, m + 1, 0));
      const skipsThis = words[i - 1] === 'next' && m === now.getMonth();
      const after = NEXT_YEAR.test(words.slice(i + 1, i + 3).join(' '));
      const before = !day && NEXT_YEAR.test(words.slice(Math.max(0, i - 2), i).join(' '));
      const year = saidYear || (on(now.getFullYear()) < now || skipsThis || after || before ? now.getFullYear() + 1 : now.getFullYear());
      return { by: dayKey(on(year)), rest: cut(day ? at : before ? i - 2 : i, saidYear ? i + 1 : after ? i + 2 : i) };
    }
    const unit = UNIT.find(([r]) => r.test(words[i]));
    const n = unit && (words[i - 1] === 'next' || (words[i - 1] === 'a' && /^(in|within)$/.test(words[i - 2] ?? '')) ? 1 : asNumber(words[i - 1] ?? ''));
    if (unit && n) {
      const years = /^(year|saal|साल|वर्ष)/.test(words[i]);
      const by = unit[1] === 'day' ? new Date(now.getFullYear(), now.getMonth(), now.getDate() + n * 7) : new Date(now.getFullYear(), now.getMonth() + n * (years ? 12 : 1), now.getDate());
      return { by: dayKey(by), rest: cut(i - 1, i) };
    }
  }
  return { rest: words };
}
/** The day in what they said, such as "by February", which runs to the end of it. */
export const daySaid = (heard: string, now: Date) => takeDate(wordsOf(heard), now).by;

const FILL = new Set(('just month worth i im i\'m am we want to go going saving save for a an the my buy buying get getting need take around about roughly maybe like would and it will should cost costs be in with is so some something please of on think ' +
  'mujhe mujhko hum humein ko ke liye ka ki jana jaana hai hain lena leni karna kharidna chahiye paise bachana karib kareeb lagbhag aur main ' +
  'मुझे मुझको हमें को के लिए का की जाना है हैं लेना लेनी करना खरीदना खरीदनी चाहिए पैसे बचाना बचाने करीब लगभग और मैं ' +
  'मला आम्हाला साठी जायचंय जायचं आहे घ्यायचा घ्यायची घ्यायचं हवा हवी हवं पाहिजे साधारण सुमारे आणि मी करायची करायचं').split(' ').map(plain));

/** "with my college friends", "दोस्तों के साथ", "मित्रांसोबत". */
function takeWhy(words: string[]): { why?: string; rest: string[] } {
  const end = (from: number) => { let e = from; while (e < words.length && words[e] !== ',' && !DATE_FILL.has(words[e]) && !isNumber(words[e]) && !['for', 'around', 'about'].includes(words[e])) e++; return e; };
  const cut = (a: number, b: number) => ({ why: words.slice(a, b).join(' '), rest: [...words.slice(0, a), ',', ...words.slice(b)] });
  const w = words.indexOf('with');
  if (w >= 0 && end(w + 1) > w + 1) return cut(w, end(w + 1));
  const s = words.findIndex((x) => /^(saath|sath|साथ)$/.test(x));
  if (s > 1 && /^(ke|के)$/.test(words[s - 1])) {
    let a = s - 1;
    const own = (w = ',') => w !== ',' && !FILL.has(w) && !DATE_FILL.has(w) && !isNumber(w);
    // "कॉलेज के दोस्तों के साथ" has a joining word in the middle.
    while (a > 0 && s - a < 5) { if (own(words[a - 1])) a--; else if (/^(के|की|का|ke|ki|ka)$/.test(words[a - 1]) && own(words[a - 2])) a -= 2; else break; }
    if (a < s - 1) return cut(a, s + 1);
  }
  const m = words.findIndex((x) => /.(सोबत|बरोबर)$/.test(x));
  return m >= 0 ? cut(/च्या$/.test(words[m - 1] ?? '') ? m - 1 : m, m + 1) : { rest: words };
}

/** "trip to Goa" is stored as "Goa". A first word with a capital inside, such as "iPhone", stays as it is. */
const nameOf = (s: string) => {
  const name = s.replace(/^(a )?(trip|holiday|vacation) to (?=\S)/i, '');
  const first = name.split(' ')[0];
  return first === first.toLowerCase() ? name.charAt(0).toUpperCase() + name.slice(1) : name;
};
/** The goal screens hold 28 letters. Stops at a whole word. */
const short = (s: string) => (s.length <= 28 ? s : s.slice(0, 29).replace(/\s+\S*$/, '').replace(/\s+(in|for|of|a|the|to|के|की|का)$/i, '')).slice(0, 28);
/** Gives the words back as they were written, so "iPhone" keeps its shape. */
const asWritten = (phrase: string, heard: string) => {
  const letters = [...phrase].map((ch) => (ch === ' ' ? '\\s+' : ch === "'" ? "['’‘]" : ch.replace(/[.*+?^${}()|[\]\\]/, '\\$&'))).join('\u093c?');
  return heard.normalize('NFC').match(new RegExp(`${letters}\u093c?`, 'iu'))?.[0] ?? phrase;
};

function readGoal(heard: string, now: Date): Heard {
  const dated = takeDate(wordsOf(heard), now);
  const { why, rest } = takeWhy(dated.rest);
  const amount = readAmount(rest.join(' ').replace(/ , /g, ' ; ')) || undefined;

  // Drop the run of words that gave the amount, then keep the first phrase that still says something.
  const out: string[] = [];
  for (let i = 0; i < rest.length;) {
    let e = i;
    while (e < rest.length && (isNumber(rest[e]) || (rest[e] === 'and' && isNumber(rest[e + 1] ?? '')))) e++;
    if (e > i && amount && readAmount(`${rest.slice(i, e).join(' ')} rupees`) === amount) { out.push(','); i = e; } else out.push(rest[i++]);
  }
  const phrases = out.map((w) => (MONEY.has(w) ? ',' : w)).join(' ').split(',').map((p) => {
    const ws = p.split(' ').filter(Boolean);
    while (ws.length && FILL.has(ws[0])) ws.shift();
    while (ws.length && FILL.has(ws[ws.length - 1])) ws.pop();
    return ws.join(' ');
  });
  const found = phrases.find((p) => /[\p{L}\p{M}]{2}/u.test(p) && !/^(don't know|dont know|not sure|nothing|no idea|pata nahi|पता नहीं|माहीत नाही|माहित नाही)/.test(p));
  if (!found) return { told: [], complete: false };
  const name = short(nameOf(asWritten(found, heard)));
  const told: Tell[] = [{ key: 'goal', value: { name, ...(amount && { amount }), ...(dated.by && { by: dated.by }) } }];
  if (why) told.push({ key: 'goalWhy', value: asWritten(why, heard) });
  // Marathi bends a place name ("गोव्याला"), which only the model can straighten out.
  return { told, complete: !!amount && !!dated.by && !/(ला|च्या|ात)$/.test(name) && found.split(' ').length <= 4 };
}

type Kind = 'pay' | BillKind;
/** The first match wins, so "home loan" is a loan and "ghar ka kiraya" is rent. */
const KINDS: [Kind, RegExp][] = [
  ['pay', /^(salary|payday|paycheck|stipend|earn|tankhwah|pagar|sallery|tankha|income|सैलरी|सैलेरी|सॅलरी|सेलरी|तनख्वाह|तनखा|वेतन|इनकम|पगार\S*)$/],
  ['rent', /^(rents?|kira+ya+|kiraye|(ghar)?bha+d(a+|e|ya\S*)|pg|रेंट\S*|किराया|किराये|किराए|किरायाचे|(घर)?भाड(ं|े|ा|्\S*)|पीजी)$/],
  ['emi', /^(emis?|loans?|installments?|instalments?|kist|qist|kisht|haptas?|karz|karja|ईएमआई|ईएमआय|इएमआई|इएमआय|लोन|किस्त|किस्तें|किश्त|हप्ता|हप्ते|हप्त्\S*|हफ्ता|कर्ज|कर्जा\S*)$/],
  ['sip', /^(sips?|एसआईपी|एसआयपी)$/],
  ['insurance', /^(insurance|premium|lic|policy|bima|vima|बीमा|विमा|विम्या\S*|इंश्योरेंस|इन्शुरन्स|प्रीमियम|पॉलिसी|एलआईसी|एलआयसी)$/],
  ['family', /^(home|parents|family|mom|mum|mother|dad|father|ghar|gharwale|mummy|papa|maa|aai|baba|(ghar|घर)(kharch|kharcha|खर्च\S*)|घर|घरी|घरच्यांना|घरवालों|घरवाले|मम्मी|पापा|मां|माँ|आई|बाबा|आईबाबांना)$/],
];
const kindOf = (w: string) => KINDS.find(([, r]) => r.test(w))?.[0];
const ORDINALS = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth'];
const DATE_WORD = /^(ta+(ree|ri)kh?|ta+rkhe?la|तारीख|तारखे\S*)$/;

/** Marks days of the month as "@5", so they can't be read as rupees. */
function markDays(text: string): string[] {
  const words = wordsOf(text.replace(/\btake[- ]home\b/gi, 'in hand').replace(/\blast (working )?day\b|month[- ]?end|end of (the )?month|mahine ke (ant|end)|महीने के (आख़िर|आखिर|अंत)( में)?|महिन्याच्या शेवटी/giu, ' lastday '));
  const out: string[] = [];
  for (let i = 0; i < words.length; i++) {
    const n = ORDINALS.indexOf(words[i]) + 1 || (words[i] === 'pehli' || words[i] === 'पहली' ? 1 : asNumberWord(words[i]));
    const suffix = /^(st|nd|rd|th)$/.test(words[i + 1] ?? '') || DATE_WORD.test(words[i + 1] ?? '');
    if (words[i] === 'lastday') out.push('@last');
    else if (n >= 1 && n <= 31 && (suffix || ORDINALS.includes(words[i]))) { out.push(`@${n}`); if (suffix) i++; }
    else out.push(words[i]);
  }
  return out;
}
const ONE = /^(one|ek|एक)$/;
/** A count said as a word. The price reader ignores words that aren't numbers, so "one" is matched by itself. */
const asNumberWord = (w: string) => (ONE.test(w) ? 1 : asNumber(w));

/** Words that can sit beside a salary without saying the money is for something else. */
const PAY_FILL = new Set(('k l comes come coming credited credit gets get got arrives received every each per monthly month mahine mahina har hota hoti aata aati ata ati aate milta milti milte mera meri mere our take takes in hand inhand to day date on paid pay only total around ' +
  'हर महीने महीना महीनों आती आता आते मिलती मिलता मिलते होती होता मेरी मेरा मेरे हमारी कुल हाथ सिर्फ दिन को ' +
  'दर महिन्याला महिना येतो येते येतात मिळतो मिळते मिळतात माझा माझी माझे आमचा असतो असते होतो होते जमा एकूण हातात फक्त').split(' ').map(plain));

const NO_BEFORE = /^(no|zero|0|nil|without|don't|dont|not|बिना|शून्य)$/;
const NO_AFTER = /^(0|zero|nil|none|free|nahi+n?|nai|नहीं|नही|नाही|शून्य)$/;
const NO_LINK = new Set(('a an any my the pay paying have having is it was koi bhi abhi ka ke ki to ₹ rs rupees hai lagta lagti dena deta deti bharna padta कोई भी अभी का की तो है लगता देना देता देती भरना पड़ता सध्या काही मला आहे द्यावं द्यायचं').split(' ').map(plain));
const UNSURE = /^(pata|maloom|sure|know|yaad|पता|मालूम|याद|माहीत|माहित|आठवत)$/;
/** "No rent", "rent is zero", "किराया नहीं है". Living with no rent is an answer too, and it must not be heard as a missing amount. */
function takeNone(words: string[]): { none: BillKind[]; rest: string[] } {
  const none: BillKind[] = [];
  const rest = [...words];
  for (let i = 0; i < rest.length; i++) {
    const kind = kindOf(rest[i]);
    if (!kind || kind === 'pay') continue;
    let [a, b] = [i - 1, i + 1];
    while (NO_LINK.has(rest[a])) a--;
    while (NO_LINK.has(rest[b])) b++;
    const [before, after] = [NO_BEFORE.test(rest[a] ?? ''), NO_AFTER.test(rest[b] ?? '') && !UNSURE.test(rest[b + 1] ?? '')];
    if (!before && !after) continue;
    if (after) while (NO_LINK.has(rest[b + 1])) b++;
    none.push(kind);
    const from = before ? a : i;
    rest.splice(from, (after ? b : i) - from + 1, ',');
    i = from;
  }
  return { none, rest };
}

/** "Salary on the 1st, rent eight thousand, five thousand goes home." Each part needs a word for what it is. */
function readMoney(heard: string): Heard {
  type Part = { kind?: Kind; day?: number | 'last'; words: string[]; paid?: true };
  const parts: Part[] = [{ words: [] }];
  const amountOf = (p: Part) => readAmount(p.words.join(' '));
  /** Only then can an amount be the salary. "Flat 10,000" after a payday is somebody's rent, in a word we don't know. */
  const plainlyPay = (p: Part) => p.words.every((w) => isNumber(w) || MONEY.has(w) || FILL.has(w) || PAY_FILL.has(w) || kindOf(w) === 'pay');
  const { none, rest: words } = takeNone(markDays(heard));
  words.forEach((w, i) => {
    let p = parts[parts.length - 1];
    const kind = kindOf(w);
    const day = w.startsWith('@') ? (w === '@last' ? 'last' : Number(w.slice(1))) : undefined;
    const startsNumber = isNumber(w) && !isNumber(words[i - 1] ?? '');
    const full = p.kind && (amountOf(p) > 0 || (p.kind === 'pay' && p.day));
    // "Two thousand and five hundred" is one amount. "50k and rent 10k" is two.
    const joins = /^(and|aur|और|आणि)$/.test(w) && (!isNumber(words[i - 1] ?? '') || [1, 2].some((n) => kindOf(words[i + n] ?? '') && !words.slice(i + 1, i + n).some(isNumber)));
    if (w === ',' || joins || (full && ((kind && kind !== p.kind) || startsNumber)) || (p.kind === 'pay' && kind && kind !== 'pay')) parts.push(p = { words: [] });
    if (w === ',' || joins) return;
    // The more exact word wins: "home loan" is a loan.
    if (kind && (!p.kind || p.kind === 'family')) p.kind = kind;
    if (/^(paid|pay)$/.test(w)) p.paid = true;
    if (day) p.day = day;
    else p.words.push(w);
  });

  const told: Tell[] = [];
  let complete = true;
  parts.forEach((p, i) => {
    const amount = amountOf(p);
    // "Rent is 8,000, on the 5th": a day on its own belongs to the part before it.
    const last = parts.slice(0, i).findLast((x) => x.kind || x.words.length);
    if (!p.kind && !amount && p.day && !p.paid && last && !last.day) last.day = p.day;
    // "Salary comes on the 1st, forty thousand": so does an amount on its own, after the salary.
    if (!p.kind && amount && last?.kind === 'pay' && !amountOf(last) && plainlyPay(p) && plainlyPay(last)) { last.words = p.words; p.words = []; }
  });
  for (const p of parts) {
    const amount = amountOf(p);
    // "I'm paid on the 1st" is payday. "I pay my flatmate 8,000" is not a salary.
    if (!p.kind && p.paid && p.day && !amount) p.kind = 'pay';
    if (p.kind === 'pay') {
      if (p.day) told.push({ key: 'payday', value: p.day });
      const pay = amount && plainlyPay(p) ? amount : 0;
      if (pay) told.push({ key: 'pay', value: pay });
      if (!pay && (amount || !p.day)) complete = false;
    } else if (p.kind && amount) {
      told.push({ key: 'bill', subject: p.kind, value: { amount, ...(typeof p.day === 'number' && { day: p.day }) } });
    } else if (p.kind || amount) complete = false;
  }
  if (!told.length) {
    // A bare "1st" answers "When are you paid?".
    const days = parts.flatMap((p) => p.day ?? []);
    if (days.length === 1) told.push({ key: 'payday', value: days[0] });
    else if (!none.length) return { told: [], complete: false };
  }
  return { told: [...told, ...none.map((subject): Tell => ({ key: 'bill', subject, value: { amount: 0 } }))], complete };
}

/** `subject` is what the question was about, such as the category that may be shared. */
export function readAnswer(asked: Asked, heard: string, now: Date, subject = 'groceries'): Heard {
  if (asked === 'goal') return readGoal(heard, now);
  if (asked === 'money') return readMoney(heard);
  const words = wordsOf(heard);
  if (asked === 'shoeSize') {
    const size = plain(heard).match(/(?<![\d.])(\d{1,2}(?:\.5)?)(?![\d.])/)?.[1] ?? String(words.map(asNumberWord).find(Boolean) ?? '');
    return size && Number(size) >= 3 && Number(size) <= 47 ? { told: [{ key: 'shoeSize', value: size }], complete: true } : { told: [], complete: false };
  }
  const alone = words.some((w) => /^(me|mine|alone|akela|akeli|sirf|अकेला|अकेली|सिर्फ|फक्त)$/.test(w));
  const n = words.map(asNumberWord).find((x) => x > 0 && x <= 12) ?? (alone ? 1 : 0);
  return n ? { told: [{ key: 'splits', subject, value: n }], complete: true } : { told: [], complete: false };
}

/** Their reply to our own question. An amount in front with no word for it is the salary, because that is what we asked for. */
export function readReply(asked: 'goal' | 'money', heard: string, now: Date): Heard {
  const plainly = readAnswer(asked, heard, now);
  if (asked === 'goal' || plainly.told.some((t) => t.key === 'pay')) return plainly;
  const salary = readAnswer(asked, `salary ${heard}`, now);
  return !plainly.told.length || (salary.complete && salary.told.some((t) => t.key === 'pay')) ? salary : plainly;
}

/**
 * What sarvam-105b returns for a setup answer. It reads the words. Dates and sums stay with our code.
 * Zero or an empty string means it wasn't said: Sarvam's docs don't say that strict mode accepts null or a choice of types.
 */
export type ModelAnswer = {
  goal: { name: string; amount: number; day: number; month: number; year: number; months_from_now: number; why: string };
  payday: number;
  last_working_day: boolean;
  pay: number;
  bills: { kind: BillKind; amount: number; day: number }[];
};
export const BILL_KINDS = ['rent', 'emi', 'family', 'sip', 'insurance'] as const satisfies readonly BillKind[];
const [text, whole] = [{ type: 'string' }, { type: 'integer' }];
const strict = (properties: Record<string, object>) => ({ type: 'object', properties, required: Object.keys(properties), additionalProperties: false });
export const ANSWER_SCHEMA = strict({
  goal: strict({ name: text, amount: whole, day: whole, month: whole, year: whole, months_from_now: whole, why: text }),
  payday: whole,
  last_working_day: { type: 'boolean' },
  pay: whole,
  bills: { type: 'array', items: strict({ kind: { type: 'string', enum: BILL_KINDS }, amount: whole, day: whole }) },
});

/** Turns the model's reading into facts. An amount counts only if the person really said it. */
export function fromModel(a: ModelAnswer, heard: string, now: Date): Heard {
  const prices = new Set([...saidPrices(heard), ...wordsOf(heard).join(' ').split(',').flatMap((p) => saidPrices(p))]);
  const said = (n: number) => (prices.has(n) ? n : undefined);
  const dayOk = (d: number) => (d >= 1 && d <= 31 ? d : undefined);
  const told: Tell[] = [];
  let complete = true;
  if (a.goal.name.trim()) {
    const { day, month, year, months_from_now: ahead } = a.goal;
    const amount = said(a.goal.amount);
    const on = (y: number) => (dayOk(day) ? new Date(y, month - 1, day) : new Date(y, month, 0));
    const [thisYear, today] = [now.getFullYear(), new Date(now.getFullYear(), now.getMonth(), now.getDate())];
    const by = month >= 1 && month <= 12 ? on(year >= thisYear ? year : on(thisYear) < today ? thisYear + 1 : thisYear)
      : ahead > 0 && ahead <= 600 ? new Date(thisYear, now.getMonth() + ahead, now.getDate()) : undefined;
    told.push({ key: 'goal', value: { name: short(nameOf(a.goal.name.trim())), ...(amount && { amount }), ...(by && { by: dayKey(by) }) } });
    if (a.goal.why.trim()) told.push({ key: 'goalWhy', value: a.goal.why.trim().slice(0, 80) });
    complete = !!amount && !!by;
  }
  const payday = a.last_working_day ? 'last' : dayOk(a.payday);
  if (payday) told.push({ key: 'payday', value: payday });
  const pay = said(a.pay);
  if (pay) told.push({ key: 'pay', value: pay });
  for (const b of a.bills) {
    const amount = said(b.amount);
    const day = dayOk(b.day);
    if (amount) told.push({ key: 'bill', subject: b.kind, value: { amount, ...(day && { day }) } });
    else complete = false;
  }
  return { told, complete: complete && told.length > 0 };
}

/** The model's reading when it found something, or else our own. */
export function settle(asked: 'goal' | 'money', { heard, answer }: Answered, now: Date): Heard {
  const model = answer && fromModel(answer, heard, now);
  const ours = readReply(asked, heard, now);
  // The model's zero means "not said", so a bill they said they don't have comes from our own reader.
  return model?.told.length ? { ...model, told: [...model.told, ...ours.told.filter((t) => t.key === 'bill' && !t.value.amount && !model.told.some((m) => m.key === 'bill' && m.subject === t.subject))] } : ours;
}
