import { rupees } from '../../core/format.ts';
import type { First } from '../../core/langs.ts';
import { categoryWords } from '../../i18n/words.ts';
import { ALL, EVERYDAY, familyOf, type Fact } from './meaning.ts';
import { amountsOf, judge, type Proof, type Vague } from './proof.ts';
import { monthKey, type Is } from './reader.ts';

/**
 * A figure in a short sentence of our own, with its sign, whose it is and when. Said this way it can't be told as something else, so
 * it stands in for a sentence that had it wrong. A model may also be given the handles and leave the sentence to us: "{food.left}".
 */

export type Voice = First | 'hinglish';
type Of = { /** "in Food", "खाने के लिए". Empty when it is nobody's in particular. */ in: string; on: string; name: string; when: string };
type Say = (n: string, x: Of) => string[];
/** Two or three ways to say each, without a full stop, so that one can stand in a sentence. A kind that isn't here is never written. */
const SAY: Record<Voice, Partial<Record<Is, Say>>> = {
  'en-IN': {
    bank: (n, x) => (x.name ? [`${n} is in your ${x.name} account`, `your ${x.name} account has ${n}`] : [`${n} is in the bank`, `you have ${n} in the bank`, `the bank has ${n}`]),
    overdrawn: (n, x) => [`your ${x.name || 'bank'} account is ${n} below zero`, `your ${x.name || 'bank'} account is overdrawn by ${n}`],
    owed: (n) => [`you owe ${n} on your cards`, `${n} is owed on your cards`], bill: (n, x) => (x.name ? [`the ${x.name} bill is ${n}`, `${n} is due for ${x.name}`] : [`${n} of bills is due`]),
    minimum: (n) => [`the minimum due is ${n}`, `the least you can pay is ${n}`], pay: (n) => [`your salary is ${n}`],
    free: (n) => [`${n} is free to save`, `you have ${n} to spare`, `${n} is free right now`], short: (n) => [`${n} is missing`, `you are ${n} short`],
    limit: (n, x) => [`the limit for ${x.name || 'all budgets together'} is ${n}`, `${x.name || 'all budgets together'} has a limit of ${n}`],
    spent: (n, x) => [`${n} was spent${x.on}${x.when}`, `${n} went${x.on}${x.when}`], left: (n, x) => [`${n} is left${x.in || ' in all the budgets together'}`, `you have ${n} left${x.in || ' in all the budgets together'}`],
    over: (n, x) => [`${x.name || 'spending'} is over the limit by ${n}`, `${x.name || 'spending'} went ${n} over the limit`],
    usual: (n, x) => [`a usual month takes ${n}${x.on}`], target: (n, x) => [`the target${x.name && ` for ${x.name}`} is ${n}`],
    saved: (n, x) => [`${n} is saved${x.name && ` for ${x.name}`}`, `you have put aside ${n}${x.name && ` for ${x.name}`}`], to_go: (n, x) => [`${n} is still to save${x.name && ` for ${x.name}`}`],
    stays: (n) => [`${n} of a usual month's pay stays`],
  },
  hinglish: {
    bank: (n, x) => (x.name ? [`${x.name} account mein ${n} hain`] : [`bank mein ${n} hain`, `bank mein abhi ${n} hain`]), overdrawn: (n, x) => [`${x.name || 'bank'} account ${n} minus mein hai`, `${x.name || 'bank'} account zero se ${n} neeche hai`],
    owed: (n) => [`cards par ${n} udhaar hai`, `cards par kul ${n} dena hai`], bill: (n, x) => (x.name ? [`${x.name} ka bill ${n} hai`, `${x.name} ke liye ${n} dena hai`] : [`${n} ke bill dene hain`]),
    minimum: (n) => [`minimum due ${n} hai`], pay: (n) => [`aapki salary ${n} hai`],
    free: (n) => [`${n} free hain`, `${n} abhi khali hain`], short: (n) => [`${n} kam pad rahe hain`, `${n} ki kami hai`], limit: (n, x) => [`${x.name || 'sab budgets'} ki limit ${n} hai`],
    spent: (n, x) => [`${x.when}${x.on}${n} kharch hue`, `${x.when}${x.on}${n} gaye`], left: (n, x) => [`${x.name || 'sab budgets'} mein ${n} bache hain`, `${x.name || 'sab budgets'} mein ${n} baaki hain`],
    over: (n, x) => [`${x.name || 'kharcha'} limit se ${n} upar hai`], usual: (n, x) => [`aam mahine mein ${x.on}${n} jaate hain`], target: (n, x) => [`${x.name && `${x.name} ka `}target ${n} hai`],
    saved: (n, x) => [`${x.in}${n} jama hain`], to_go: (n, x) => [`${x.in}${n} aur chahiye`], stays: (n) => [`aam mahine ki salary se ${n} bachte hain`],
  },
  'hi-IN': {
    bank: (n, x) => (x.name ? [`${x.name} खाते में ${n} हैं`] : [`बैंक में ${n} हैं`, `बैंक में अभी ${n} हैं`]), overdrawn: (n, x) => [`${x.name || 'बैंक'} खाता ${n} माइनस में है`, `${x.name || 'बैंक'} खाता शून्य से ${n} नीचे है`],
    owed: (n) => [`कार्ड पर ${n} उधार है`, `कार्ड पर कुल ${n} देना है`], bill: (n, x) => (x.name ? [`${x.name} का बिल ${n} है`, `${x.name} के लिए ${n} देना है`] : [`${n} के बिल देने हैं`]),
    minimum: (n) => [`मिनिमम ड्यू ${n} है`], pay: (n) => [`आपकी सैलरी ${n} है`],
    free: (n) => [`${n} फ़्री हैं`, `${n} अभी खाली हैं`], short: (n) => [`${n} कम पड़ रहे हैं`, `${n} की कमी है`], limit: (n, x) => [`${x.in || 'सब बजट मिलाकर '}लिमिट ${n} है`],
    spent: (n, x) => [`${x.when}${x.on}${n} खर्च हुए`, `${x.when}${x.on}${n} गए`], left: (n, x) => [`${x.in || 'सब बजट मिलाकर '}${n} बचे हैं`, `${x.in || 'सब बजट मिलाकर '}${n} बाकी हैं`],
    over: (n, x) => [`${x.on || 'खर्च में '}${n} लिमिट से ऊपर गए`], usual: (n, x) => [`आम महीने में ${x.on}${n} जाते हैं`], target: (n, x) => [`${x.name && `${x.name} का `}टार्गेट ${n} है`],
    saved: (n, x) => [`${x.in}${n} जमा हैं`], to_go: (n, x) => [`${x.in}${n} और चाहिए`], stays: (n) => [`आम महीने की सैलरी से ${n} बचते हैं`],
  },
  'mr-IN': {
    bank: (n, x) => (x.name ? [`${x.name} खात्यात ${n} आहेत`] : [`बँकेत ${n} आहेत`, `बँकेत आत्ता ${n} आहेत`]), overdrawn: (n, x) => [`${x.name || 'बँक'} खातं ${n} मायनसमध्ये आहे`, `${x.name || 'बँक'} खातं शून्याच्या ${n} खाली आहे`],
    owed: (n) => [`कार्डवर ${n} देणं आहे`, `कार्डवर एकूण ${n} देणं आहे`], bill: (n, x) => (x.name ? [`${x.name} चं बिल ${n} आहे`, `${x.name} साठी ${n} भरायचे आहेत`] : [`${n} ची बिलं भरायची आहेत`]),
    minimum: (n) => [`किमान रक्कम ${n} आहे`], pay: (n) => [`तुमचा पगार ${n} आहे`],
    free: (n) => [`${n} मोकळे आहेत`, `${n} आत्ता मोकळे आहेत`], short: (n) => [`${n} कमी पडत आहेत`], limit: (n, x) => [`${x.in || 'सगळ्या बजेटची मिळून '}लिमिट ${n} आहे`],
    spent: (n, x) => [`${x.when}${x.on}${n} खर्च झाले`, `${x.when}${x.on}${n} गेले`], left: (n, x) => [`${x.in || 'सगळ्या बजेटमध्ये मिळून '}${n} शिल्लक आहेत`, `${x.in || 'सगळ्या बजेटमध्ये मिळून '}${n} उरले आहेत`],
    over: (n, x) => [`${x.on || 'खर्चात '}${n} लिमिटच्या वर गेले`], usual: (n, x) => [`नेहमीच्या महिन्यात ${x.on}${n} जातात`], target: (n, x) => [`${x.name && `${x.name} चं `}टार्गेट ${n} आहे`],
    saved: (n, x) => [`${x.in}${n} जमा आहेत`], to_go: (n, x) => [`${x.in}अजून ${n} हवे आहेत`], stays: (n) => [`नेहमीच्या महिन्याच्या पगारातून ${n} उरतात`],
  },
};
const WHEN: Record<Voice, [now: string, last: string]> = { 'en-IN': [' this month', ' last month'], hinglish: ['is mahine ', 'pichhle mahine '], 'hi-IN': ['इस महीने ', 'पिछले महीने '], 'mr-IN': ['या महिन्यात ', 'मागच्या महिन्यात '] };

const PLAN: Record<Voice, Partial<Record<Is, (n: string) => string>>> = {
  'en-IN': { stays: (n) => `${n} stays next month with this plan`, short: (n) => `${n} is still missing next month with this plan` },
  hinglish: { stays: (n) => `is plan se agle mahine ${n} bachenge`, short: (n) => `is plan ke saath bhi agle mahine ${n} kam padenge` },
  'hi-IN': { stays: (n) => `इस प्लान से अगले महीने ${n} बचेंगे`, short: (n) => `इस प्लान के साथ भी अगले महीने ${n} कम पड़ेंगे` },
  'mr-IN': { stays: (n) => `या प्लॅनने पुढच्या महिन्यात ${n} उरतील`, short: (n) => `या प्लॅननेही पुढच्या महिन्यात ${n} कमी पडतील` },
};

/** Undefined for a kind with no sentence, a day that has to be said with it, or a month further back, which the words can't name yet. */
export function clausesOf(f: Fact, voice: Voice, now: Date): string[] {
  // A plan is of the month to come, and what it leaves is no figure of this one.
  if (f.of === 'plan') { const say = PLAN[voice][f.is]; return say ? [say(rupees(f.amount))] : []; }
  const say = SAY[voice][f.is];
  const ago = f.month === undefined ? undefined : f.month === monthKey(now) ? 0 : f.month === monthKey(now, 1) ? 1 : -1;
  if (!say || ago === -1 || f.since || f.of === EVERYDAY) return [];
  const lang = voice === 'hinglish' ? 'en-IN' : voice;
  const w = f.budget && categoryWords(lang, f.budget);
  const name = w?.name ?? (f.of === ALL ? '' : f.names?.[0] ?? '');
  // Without a name it would be told of everything.
  if (!name && f.of && f.of !== ALL && !['cards', 'usual month'].includes(f.of)) return [];
  const joined = voice === 'en-IN' ? { in: name && ` in ${name}`, on: name && ` ${w ? w.on : `at ${name}`}` }
    : voice === 'hinglish' ? { in: name && `${name} ke liye `, on: name && `${name} par ` }
      : { in: name && `${w ? w.for : voice === 'mr-IN' ? `${name} साठी` : `${name} के लिए`} `, on: name && `${w ? w.on : voice === 'mr-IN' ? `${name} वर` : `${name} पर`} ` };
  return say(rupees(f.amount), { ...joined, name, when: ago === undefined ? '' : WHEN[voice][ago] });
}
/** `turn` picks one of its wordings, so that two answers in a row don't sound the same. */
export const clauseOf = (f: Fact, voice: Voice, now: Date, turn = 0): string | undefined => { const all = clausesOf(f, voice, now); return all.length ? all[turn % all.length] : undefined; };

/** "bank.now", "food.left", "swiggy.spent.last": what a model may write instead of an amount. */
export function handlesOf(facts: Fact[], now: Date): Map<string, Fact> {
  const out = new Map<string, Fact>();
  for (const f of facts) {
    const whose = f.budget?.id ?? (f.names?.[0] ?? (f.of === ALL ? 'all' : f.is === 'owed' ? 'cards' : '')).toLowerCase().replace(/[^\p{L}\p{M}\d]+/gu, '_');
    const month = f.month && f.month !== monthKey(now) ? (f.month === monthKey(now, 1) ? 'last' : f.month) : '';
    // The sign is in the sentence, so a bank below zero keeps the name of the bank.
    const key = [f.of === 'plan' ? ['plan', familyOf(f.is) === 'free' ? 'stays' : f.is] : familyOf(f.is) === 'bank' ? ['bank', whose, 'now'] : [whose, familyOf(f.is), month]].flat().filter(Boolean).join('.');
    if (!out.has(key)) out.set(key, f);
  }
  return out;
}
/** {c1} is a result and no figure. */
const HANDLE = /\{\s*(?!c\d+\s*\})([\p{L}][\p{L}\p{M}\d_.-]*)\s*\}/giu;
export const hasHandles = (say: string) => new RegExp(HANDLE.source, 'iu').test(say);
/** Puts our own clauses where the handles stand. `missing` are the ones that can't be said, and then nothing half filled may get out. */
export function filled(say: string, handles: Map<string, Fact>, voice: Voice, now: Date, turn = 0): { say: string; missing: string[]; used: Fact[] } {
  const missing: string[] = [];
  const used: Fact[] = [];
  const whole = say.replace(HANDLE, (all: string, key: string, at: number) => {
    const f = handles.get(key.toLowerCase());
    const clause = f && clauseOf(f, voice, now, turn);
    if (!f || !clause) { missing.push(key); return all; }
    used.push(f);
    return /(?:^|[.!?।]\**\s+|\n(?:- )?)\**$/.test(say.slice(0, at)) ? clause.charAt(0).toUpperCase() + clause.slice(1) : clause;
  });
  return { say: whole, missing, used };
}
/**
 * Sentences whose words for an amount can't be read, said again in ours. `left` are the ones that have an amount we have no sentence
 * for: they go back to the model. Nothing here is a guess: the amount is there, and only what it is gets said.
 */
export function plainer(say: string, proof: Proof, whole: string, voice: Voice, turn = 0): { say: string; left: Vague[] } {
  const left: Vague[] = [];
  const stop = voice === 'hi-IN' ? '।' : '.';
  const said = new Set<string>();
  const lines = say.split('\n').map((line) => {
    const [, mark = '', body] = /^(\s*(?:[-•]|\d+[.)])\s+)?([^]*)$/.exec(line)!;
    // A row is read with the line over it, so it is judged as a part of everything.
    const under = mark ? judge(say, proof, whole).vague : undefined;
    const out = body.split(/(?<=[.!?।])\s+/).flatMap((x): string[] => {
      const read = judge(x, proof, whole);
      const vague = under ? read.vague.filter((v) => under.some((u) => u.said.text === v.said.text && u.fact === v.fact)) : read.vague;
      if (!vague.length || read.bad.length) return [x];
      const clauses = read.facts.map((f) => clauseOf(f, voice, proof.now, turn));
      if (clauses.some((c) => !c) || read.facts.length < amountsOf(x).length) { left.push(...vague); return [x]; }
      const own = [...new Set(clauses as string[])].filter((c) => !said.has(c));
      for (const c of own) said.add(c);
      return own.length ? [own.map((c) => `${c.charAt(0).toUpperCase()}${c.slice(1)}${stop}`).join(' ')] : [];
    }).join(' ');
    return body && !out ? undefined : mark + out;
  });
  return { say: lines.filter((x) => x !== undefined).join('\n').trim(), left };
}
/** The handles for the amounts of a text, with what each one says, for the model to choose from. */
export function offered(text: string, handles: Map<string, Fact>, now: Date, /** Whether a line may leave the phone as it is. */ open: (line: string) => boolean, most = 14): string {
  // What a text says first matters most, so its handles come first too.
  const here = amountsOf(text).map((x) => x.value);
  const rows = [...handles].sort((a, b) => here.indexOf(a[1].amount) - here.indexOf(b[1].amount)).filter(([key, f]) => here.includes(f.amount) && clauseOf(f, 'en-IN', now) && open(`${key.replace(/[._]/g, ' ')} ${clauseOf(f, 'en-IN', now)}`)).slice(0, most);
  return rows.length ? `Handles: ${rows.map(([key, f]) => `{${key}} ${clauseOf(f, 'en-IN', now)}`).join('; ')}.` : '';
}
