import { WATCHABLE } from './apps.ts';
import { dayKey } from './money.ts';
import type { Category } from './types.ts';
import { dayIn, digits } from './when.ts';

/**
 * A word somebody leaves for their later self: "After nine, if I open a food app, tell me there's dal at home."
 * It is worked out on the phone and nothing in it is rewritten, because it only helps when it is really theirs.
 */
export type Heard = {
  words: string;
  /** The kind of app it waits for. */
  categoryId: string;
  /** Hours counted from midnight at the start of that day, so 1 am is 25. A day here runs from 5 am to 5 am. */
  from?: number;
  until?: number;
  /** The one day it is for. Without it, any day until it runs out. */
  on?: string;
};
export type Note = Heard & {
  id: string;
  at: string;
  /** Their recording, as a file name in the app's own folder. The folder itself can move when the app is updated. */
  clip?: string;
  /** How loud the recording is along the way, each between 0 and 1. */
  shape?: number[];
  shown: number;
  /** When they last did something about it. */
  answered?: string;
};

const DAY_TURNS = 5;
const KEEP_DAYS = 14;
const SHOWINGS = 4;

/** The day somebody means late at night: at 1 am it is still yesterday evening. */
const dayOf = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate() - (d.getHours() < DAY_TURNS ? 1 : 0), 12);
const daysApart = (a: Date, b: Date) => Math.round((dayOf(b).getTime() - dayOf(a).getTime()) / 86_400_000);

/** It has said all it is going to say. */
export const isOver = (n: Note, now: Date) =>
  n.shown >= SHOWINGS || daysApart(new Date(n.at), now) >= KEEP_DAYS || (!!n.on && n.on < dayKey(dayOf(now)));

/** The note that fits this kind of app at this hour, or none. */
export function noteFor(notes: Note[], categoryId: string, now: Date): Note | undefined {
  const today = dayKey(dayOf(now));
  const hour = now.getHours() + now.getMinutes() / 60 + (now.getHours() < DAY_TURNS ? 24 : 0);
  return notes
    .filter((n) => n.categoryId === categoryId && Date.parse(n.at) <= now.getTime() && !isOver(n, now))
    .filter((n) => (!n.on || n.on === today) && hour >= (n.from ?? 0) && hour < (n.until ?? Infinity))
    .filter((n) => !n.answered || dayKey(dayOf(new Date(n.answered))) !== today)
    .sort((a, b) => Date.parse(b.at) - Date.parse(a.at))[0];
}

/** The part of the last few seconds in which they were speaking, as a few bars. Nothing when there was only silence. */
export function shapeOf(levels: readonly number[], bars = 22): number[] | undefined {
  const loud = levels.map((x, i) => (x > 0.08 ? i : -1)).filter((i) => i >= 0);
  if (loud.length < 4) return undefined;
  const voice = levels.slice(loud[0], loud.at(-1)! + 1);
  return Array.from({ length: bars }, (_, i) => voice[Math.floor((i * voice.length) / bars)]);
}

// ---- Reading one ----

type Word = { w: string; start: number; end: number };
/** Each word in one spelling, with its place in what was said, so their own words can be cut out untouched. */
const wordsIn = (s: string): Word[] =>
  [...digits(s).matchAll(/[\p{L}\p{M}\d]+(?:[:.'’][\p{L}\p{M}\d]+)*/gu)].map((m) => ({
    w: m[0].normalize('NFD').replace(/\u093c/g, '').normalize('NFC').toLowerCase().replace(/ँ/g, 'ं').replace(/’/g, "'"),
    start: m.index, end: m.index + m[0].length,
  }));
const all = (ws: Word[]) => ws.map((x) => x.w).join(' ');

const TELL = [
  /^(remind|tell) me$/, /^let me know$/, /^(just )?say( to me)?$/,
  /^(yaad|yad) (dila|dilaa|kara|karwa)(na|naa|o|iye|iyega|ye| dena| do| dijiye| dijiyega)$/, /^(bol|bata|keh|kah)(na|naa|o|iye|iyega| dena| do| dijiye| dijiyega)$/,
  /^याद (दिला|करा|करवा)(ना|ओ|इए|इएगा|इये|इयेगा| देना| दो| दीजिए| दीजिएगा)$/, /^(बोल|कह)(ना|ो|िए|िएगा|िये|ियेगा| देना| दो| दीजिए| दीजिएगा)$/, /^बता(ना|ओ|इए|इएगा|इये|इयेगा| देना| दो| दीजिए| दीजिएगा)$/,
  /^सांग(ा|शील|ाल|ून दे|ून द्या)?$/, /^बोल(ा|शील)?$/, /^आठवण (कर|करा|करशील|दे|द्या|करून दे|करून द्या|करून देशील)$/,
  /^sang(a|shil|sheel|un de)?$/, /^a?ath?[ae]?van (kar|kara|karshil|de|dya|karun de|karun dya)$/,
];
/** "Don't tell me" asks for quiet, which is the opposite. */
const NOT = /^(don't|dont|not|never|stop|mat|मत|नको|नका|nako)$/;
const WHEN = /^(if|when|whenever|agar|jab|jar|jevha|jenvha|अगर|जब|जर|जेव्हा|जेंव्हा)$/;
/** "The next time I open", "har baar". */
const EACH_TIME = /^((next|every|any|each) time|(agli|har) ba+r|(अगली|हर) बार|पुढच्या वेळी|प्रत्येक वेळी)$/;
const THEN = /^(toh?|tar|then|तो|तर)$/;
const OPEN_EN = /^(open|opening|use|order|ordering)$/;
/** Said of themselves and not as a request, so "Swiggy kholo" isn't one of these. */
const OPEN = /^(khol(u|un|oon|oo|unga|ungi|oonga|oongi|ta|ti|te|na|ne|i|a|e)|खोल(ू|ूं|ूंगा|ूंगी|ता|ती|ते|ने|ना|ा|ी|े)|ughad(la|le|li|lya|lyavar|to|te|tana|en|un)|उघड(लं|लें|ले|ली|ला|ल्यावर|तो|ते|ताना|ेन|ू|ून)|ऑर्डर|ओपन|mang(va|wa|a)(u|un|oon|ya)|मंगव(ाऊं|ाऊ|ाया)|मागव(लं|ले|ली|ला|ेन|ताना))$/;
/** Enough by itself, without an "if": "kholun", "उघडलं". */
const MAYBE = /^(khol(u|un|oon|oo)|karun?|karoon|खोल(ू|ूं)|कर(ू|ूं)|ughadl[aei]|उघडल(ं|ा|ी|े)|mang(va|wa)u?n|मंगव(ाऊं|ाऊ)|मागवल(ं|ा|ी|े)|केल(ं|ी|ा)|ughadlyavar|उघडल्यावर)$/;

const NAMES: [RegExp, string][] = [
  [/^(blinkit|blink it|zepto|instamart|insta mart|big ?basket)$|^(ब्लिंकिट|जेप्टो|झेप्टो|इंस्टामार्ट|इन्स्टामार्ट|बिगबास्केट|बिग बास्केट)/, 'groceries'],
  [/^(swig+[yi]|zomat+o|jomato)(var|vr)?$|^(स्विगी|स्विग्गी|जोमैटो|जोमेटो|झोमॅटो|झोमाटो|झोमैटो)/, 'food'],
  [/^(amazon|flipkart|m[yi]ntra|meesho|ajio|nykaa)(var|vr)?$|^(अमेजन|अमेजॉन|ॲमेझॉन|अॅमेझॉन|अमेझॉन|फ्लिपकार्ट|मिंत्रा|मिन्त्रा|मीशो)/, 'shopping'],
  [/^(uber|ola|rapido)$|^(उबर|ऊबर|ओला|रैपिडो|रॅपिडो)$/, 'travel'],
];
const KINDS: [RegExp, string][] = [
  [/^(food|khana|khane|khaana|khaane|delivery|dinner|lunch|फूड|खाना|खाने|खाण.*|जेवण.*|डिलीवरी|डिलिव्हरी|डिनर|लंच)$/, 'food'],
  [/^(shopping|शॉपिंग.*)$/, 'shopping'], [/^(grocery|groceries|kirana|किराना|किराने|किराण.*|राशन)$/, 'groceries'], [/^(cab|taxi|travel|कैब|कॅब|टैक्सी|टॅक्सी)$/, 'travel'],
];
const APP = /^(apps?|ऐप|ऐप्स|एप|ॲप.*|अॅप.*|ऍप.*)$/;

const HOURS = [
  'one two three four five six seven eight nine ten eleven twelve', 'ek do teen char panch che saat aath nau das gyarah barah', 'ek do tin chaar paanch chhe sat ath nav dus gyara bara',
  'एक दो तीन चार पांच छह सात आठ नौ दस ग्यारह बारह', 'एक दोन तीन चार पाच सहा सात आठ नऊ दहा अकरा बारा', 'ek don tin char pach saha saat aath nau daha akra bara',
].map((r) => r.split(' '));
const HALF = /^(sadhe|saadhe|sade|साढे|साडे)$/;
const OCLOCK = /^(o'clock|baje|bje|बजे|वाजता|वाजे|वाजल.*|वाजेनंतर|vajta|vajlya\w*|am|pm|a\.m|p\.m)$/;
const AFTER = /^(after|post|baad|bad|nantar|onwards|बाद|नंतर|वाजल्यानंतर|वाजल्यावर|वाजेनंतर|vajlyanantar)$/;
const BEFORE = /^(before|till|until|pehle|pahle|tak|पहले|तक|आधी|aadhi|पर्यंत|paryant)$/;
const LINK = /^(ke|के|च्या|chya|se|से|and|to|ते|te|aur|और|आणि)$/;
const MORNING = /^(morning|subah|सुबह|सकाळी|sakali)$/;
const NOON = /^(afternoon|dopahar|dopeher|दोपहर|दुपारी|dupari)$/;
const EVENING = /^(evening|sha+m|शाम|संध्याकाळी|sandhyakali)$/;
const NIGHT = /^(night|tonight|ra+t|रात|रात्री|ratri)$/;

/** "9", "9pm", "9:30", "nau", "नऊनंतर". `glued` is a word some languages write onto the number. */
function hourIn(w: string): { h: number; half: string } | undefined {
  const d = /^(\d{1,2})(?:[:.](\d\d))?(am|pm|baje|बजे)?$/.exec(w);
  if (d) return Number(d[1]) <= 24 && Number(d[2] ?? 0) < 60 ? { h: Number(d[1]) + Number(d[2] ?? 0) / 60, half: d[3] ?? '' } : undefined;
  for (const row of HOURS) {
    const at = row.indexOf(w);
    if (at >= 0) return { h: at + 1, half: '' };
    const glued = row.findIndex((x) => w.startsWith(x) && /^(नंतर|च्या|वाजता|वाजल्यानंतर)$/.test(w.slice(x.length)));
    if (glued >= 0) return { h: glued + 1, half: w.slice(row[glued].length) };
  }
  return undefined;
}

/** The hours and the day in the "if" part. */
function timeIn(ws: Word[], now: Date): Pick<Heard, 'from' | 'until' | 'on'> {
  const said = ws.map((x) => x.w);
  const has = (r: RegExp) => said.some((w) => r.test(w));
  const used = new Set<number>();
  const found: { h: number; way?: 'after' | 'before' }[] = [];
  said.forEach((w, i) => {
    const got = hourIn(w);
    if (!got) return;
    // Past the number, Indian languages say "baje ke baad".
    let next = i + 1;
    while (next < said.length && (OCLOCK.test(said[next]) || LINK.test(said[next])) && !AFTER.test(said[next])) next++;
    const before = said[HALF.test(said[i - 1] ?? '') ? i - 2 : i - 1] ?? '';
    const [clock, tail] = [got.half || said.slice(i + 1, next).find((x) => OCLOCK.test(x)) || (OCLOCK.test(said[next] ?? '') ? said[next] : ''), said[next] ?? ''];
    const after = /^(after|post)$/.test(before) || AFTER.test(tail) || /नंतर$/.test(got.half);
    const until = /^(before|till|until)$/.test(before) || BEFORE.test(tail);
    if (!clock && !after && !until && !/^(at|around|between|from|and|to|se|से|ते)$/.test(before) && !/^(se|से|ते|to|and)$/.test(said[i + 1] ?? '')) return;
    used.add(i);
    let h = got.h + (HALF.test(said[i - 1] ?? '') ? 0.5 : 0);
    if (h < 13) {
      const twelve = Math.floor(h) === 12;
      const late = has(NIGHT) && !/^p/.test(clock);
      if (/^a/.test(clock) || has(MORNING)) h = twelve ? h + 12 : h < DAY_TURNS ? h + 24 : h;
      else if (/^p/.test(clock) || has(NOON)) h = twelve ? h : h + 12;
      else h = twelve ? h + 12 : late && h < DAY_TURNS ? h + 24 : h + 12;
    }
    found.push({ h, way: after ? 'after' : until ? 'before' : undefined });
  });
  // With the hours taken out, "sat baje" can't be read as Saturday.
  const day = dayIn(said.filter((_, i) => !used.has(i)).join(' '), dayOf(now)).on;
  const on = day && { on: dayKey(day) };
  if (found.length > 1 && found[0].way !== 'before') {
    const [a, b] = found;
    return { from: a.h, until: b.h > a.h ? b.h : b.h + 12, ...on };
  }
  const [one] = found;
  if (one) return one.way === 'before' ? { until: one.h, ...on } : { from: one.h, ...on };
  if (has(EVENING)) return { from: 17, until: 21, ...on };
  if (has(NIGHT)) return { from: has(/^(late|der|देर|उशिरा)$/) ? 22 : day ? 18 : 19, ...on };
  if (has(NOON)) return { from: 12, until: 17, ...on };
  return { ...(has(MORNING) && { from: DAY_TURNS, until: 12 }), ...on };
}

type Hint = Pick<Category, 'id' | 'name'>;
/** Where an app, or a kind of app, is named between two places. */
function appIn(ws: Word[], hints: Hint[]): { at: number; categoryId: string } | undefined {
  const known = (id: string | undefined) => hints.find((x) => x.id === id)?.id;
  for (const [r, id] of NAMES) {
    const at = ws.findIndex((x, i) => r.test(x.w) || r.test(`${x.w} ${ws[i + 1]?.w}`));
    if (at >= 0 && known(id)) return { at, categoryId: id };
  }
  const named = ws.findIndex((x) => WATCHABLE.some((a) => a.name.toLowerCase() === x.w));
  if (named >= 0) return { at: named, categoryId: WATCHABLE.find((a) => a.name.toLowerCase() === ws[named].w)!.categoryId };
  const app = ws.findIndex((x) => APP.test(x.w));
  const near = app >= 0 ? ws.slice(Math.max(0, app - 3), app) : ws.some((x) => /^(order|ordering|ऑर्डर|mang.*|मंगव.*|मागव.*)$/.test(x.w)) ? ws : [];
  for (const x of [...near].reverse()) {
    const id = known(KINDS.find(([r]) => r.test(x.w))?.[1]) ?? hints.find((k) => k.name.toLowerCase() === x.w)?.id;
    if (id) return { at: app >= 0 ? app : ws.indexOf(x), categoryId: id };
  }
  return undefined;
}

const LEAD = /^(me|mujhe|mujhko|mala|मुझे|मला|that|ki|ke|कि|की|to|toh|तो|about|of|please|plz|yeh?|ये|यह|हे|just)$/;
const TRAIL = /^(please|plz|ok|okay|yeh?|ये|यह|हे|असं|aisa|ki|कि|की|that|and|aur|और|आणि)$/;
const JOIN = /^(and|aur|also|और|आणि|then)$/;
/** These ask us for an answer. A note is something they already know. */
const ASKING = /^(how|what|which|where|why|if|whether|when|who|will|can|do|does|should|is|kitn\w+|kya|kaun\w*|kahan|kaise|agar|कितन.*|क्या|कौन.*|कहां|कैसे|किती|काय|कुठे|कसं)$/;
/** Hindi and Marathi put it anywhere: "budget kitna bachega". */
const HOW_MUCH = /^(kitn[aei]|कितन[ाेी]|किती)$/;
const OURS = /^((the|my|mera|मेरा|माझं) )*((food|monthly) )?(price|budget|balance|total|cheapest|deals?|offers?|limit|बजट|बजेट)$/;
const MONEY = /\d{2,}|\b(sau|hazaa?r|hundred|thousand)\b|सौ|हजार|शे(?=\s|$)/;

/**
 * Finds a note to their later self in what was said, and what is left of it for the rest of the app to answer.
 * It needs all three: an "if" about themselves, an app, and "tell me". Otherwise it isn't clearly a note.
 */
export function noteIn(text: string, now: Date, hints: Hint[]): { note: Heard; rest: string } | undefined {
  // "9 p.m. " doesn't end a sentence.
  const parts = [...text.matchAll(/(?:[^.!?।\n]|\.(?=\S)|(?<=\b[ap]\.m)\.)+[.!?।\n]*/gi)].map((m) => ({ start: m.index, end: m.index + m[0].length }));
  // A pause in the middle can come back from the transcript as a full stop.
  for (const size of [1, 2])
    for (let i = 0; i + size <= parts.length; i++) {
      const [start, end] = [parts[i].start, parts[i + size - 1].end];
      const got = oneIn(text.slice(start, end), now, hints);
      if (!got) continue;
      const rest = [text.slice(0, start), ...got.rest, text.slice(end)].map((s) => s.trim()).filter(Boolean).join(' ');
      return { note: got.note, rest };
    }
  return undefined;
}

/** "Remind me not to order", "don't let me order", "order mat karne dena": they want to be held back. */
const HOLD_BACK = [
  /^(remind|tell) me (not to|to not) (order|open|buy|shop)/, /^(don't|dont|do not|never) let me (order|open|buy|shop)/,
  /^(order|ऑर्डर) (mat|na|मत|न) (karne|करने) (dena|देना)/, /^(order|ऑर्डर) (karne|करने) (mat|मत) (dena|देना)/, /^(order|ऑर्डर) (karu|करू) (deu|देऊ) (nako|नको)/,
];
const BECAUSE = /^(because|since|as|kyunki|kyonki|kyuki|क्योंकि|कारण|karan)$/;
function heldBackIn(said: string, now: Date, hints: Hint[]): Heard | undefined {
  const ws = wordsIn(said);
  const at = ws.findIndex((_, i) => HOLD_BACK.some((r) => r.test(all(ws.slice(i, i + 6)))));
  if (at < 0) return undefined;
  // The reason is what they want to hear, so it is looked for after a pause or a "because".
  const pause = ws.findIndex((x, i) => i > at && (BECAUSE.test(x.w) || /[,;.]/.test(said.slice(ws[i - 1].end, x.start))));
  const [a, b] = pause < 0 ? [at, ws.length] : strip(ws, BECAUSE.test(ws[pause].w) ? pause + 1 : pause, ws.length);
  if (a >= b) return undefined;
  const asked = ws.slice(0, pause < 0 ? ws.length : pause);
  const categoryId = appIn(asked, hints)?.categoryId ?? hints.find((h) => h.id === (asked.some((x) => /^(buy|shop)/.test(x.w)) ? 'shopping' : 'food'))?.id;
  return categoryId ? { words: said.slice(ws[a].start, ws[b - 1].end), categoryId, ...timeIn(asked, now) } : undefined;
}

function oneIn(said: string, now: Date, hints: Hint[]): { note: Heard; rest: string[] } | undefined {
  const heldBack = heldBackIn(said, now, hints);
  if (heldBack) return { note: heldBack, rest: [] };
  let ws = wordsIn(said);
  const rest: string[] = [];
  const cut = (a: number, b: number) => (a < b ? said.slice(ws[a].start, ws[b - 1].end) : '');

  const tellAt = ws.findIndex((_, i) => tellLength(ws, i));
  if (tellAt < 0 || ws.slice(Math.max(0, tellAt - 2), tellAt).some((x) => NOT.test(x.w))) return undefined;
  const tellEnd = tellAt + tellLength(ws, tellAt);
  if (NOT.test(ws[tellEnd]?.w ?? '')) return undefined;

  // "…, and biryani on Friday, five hundred" is a plan of its own, on either side of the note.
  for (let i = tellEnd + 1; i < ws.length; i++) {
    const joined = JOIN.test(ws[i].w);
    if (!joined && !/[,;]/.test(said.slice(ws[i - 1].end, ws[i].start))) continue;
    const from = i + (joined ? 1 : 0);
    const tail = ws.slice(from);
    if (!MONEY.test(all(tail)) || !dayIn(all(tail.slice(0, 2)), now).on) continue;
    rest.push(cut(from, ws.length));
    ws = ws.slice(0, i);
    break;
  }
  const when = ws.findIndex((x, i) => WHEN.test(x.w) || EACH_TIME.test(`${x.w} ${ws[i + 1]?.w}`));
  let head = 0;
  if (when > 0 && when < tellAt && MONEY.test(all(ws.slice(0, when)))) {
    head = when;
    rest.unshift(cut(0, JOIN.test(ws[when - 1].w) ? when - 1 : when));
  }

  const first = appIn(ws.slice(head, tellAt), hints);
  const last = first ? undefined : appIn(ws.slice(tellEnd), hints);
  const app = first ? { ...first, at: first.at + head } : last && { ...last, at: last.at + tellEnd };
  if (!app) return undefined;

  /** Their words, as places in the sentence. The rest of it says when. */
  let [a, b] = [tellEnd, ws.length];
  if (first) {
    if (strip(ws, a, b)[0] >= strip(ws, a, b)[1]) {
      // "Swiggy kholun toh ghar pe dal hai bolna": the words come before the verb.
      const isOpen = (x: Word) => OPEN.test(x.w) || OPEN_EN.test(x.w) || MAYBE.test(x.w);
      const then = ws.findIndex((x, i) => i > app.at && i < tellAt && THEN.test(x.w));
      const comma = ws.findIndex((x, i) => i >= app.at && i < tellAt - 1 && said.slice(x.end, ws[i + 1].start).includes(','));
      const open = ws.slice(0, tellAt).findLastIndex(isOpen);
      [a, b] = [(then >= 0 ? then : comma >= 0 ? comma : Math.max(open, app.at)) + 1, tellAt];
    }
  } else {
    // "Remind me I already ate if I open Swiggy tonight."
    const start = when >= tellEnd ? when : -1;
    if (start < 0) return undefined;
    b = start;
    if (strip(ws, a, b)[0] >= strip(ws, a, b)[1]) [a, b] = [head, tellAt];
    // "Remind me tonight that…": the hour belongs with the "if".
    const that = ws.findIndex((x, i) => i > a && i <= a + 2 && i < b && /^(that|ki|कि|की)$/.test(x.w));
    if (that > 0 && ws.slice(a, that).every((x) => dayIn(x.w, now).on || NIGHT.test(x.w))) a = that;
  }
  [a, b] = strip(ws, a, b);
  const words = ws.slice(a, b);
  const sentence = ws.filter((_, i) => i >= head && (i < a || i >= b) && (i < tellAt || i >= tellEnd));
  const opens = sentence.some((x) => OPEN.test(x.w) || OPEN_EN.test(x.w)) || /\b(i'm|i am) on\b/.test(all(sentence));
  const maybe = when >= 0 || sentence.some((x) => MAYBE.test(x.w)) || (sentence.some((x) => OPEN.test(x.w)) && sentence.some((x) => THEN.test(x.w)));
  if (!opens || !maybe || !words.length || ASKING.test(words[0].w) || words.some((x) => HOW_MUCH.test(x.w)) || OURS.test(all(words))) return undefined;
  if (!dayIn(all(words), now).rest || words.every((x) => NIGHT.test(x.w) || /^(later|again|then|baad|mein|नंतर)$/.test(x.w))) return undefined;
  return { note: { words: cut(a, b), categoryId: app.categoryId, ...timeIn(sentence, now) }, rest };
}

function tellLength(ws: Word[], at: number): number {
  for (const n of [3, 2, 1]) if (at + n <= ws.length && TELL.some((r) => r.test(all(ws.slice(at, at + n))))) return n;
  return 0;
}
/** Takes the little words off both ends: "me that … please". */
function strip(ws: Word[], a: number, b: number): [number, number] {
  while (a < b && LEAD.test(ws[a].w)) a++;
  while (b > a && TRAIL.test(ws[b - 1].w)) b--;
  return [a, b];
}
