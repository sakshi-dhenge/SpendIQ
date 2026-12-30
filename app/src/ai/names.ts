import { bookOf, type Entry } from '../core/book.ts';
import { asDevanagari, lettersIn } from '../core/langs.ts';
import { placeOf } from '../core/merchants.ts';
import { fromMail } from '../core/money.ts';
import { isPersonWord, readName, SHOP_WORDS } from '../core/payeeName.ts';
import { roman } from '../core/roman.ts';
import { plain } from '../core/subscriptions.ts';
import { financeWord, isThing, looseKind } from '../core/things.ts';
import type { Spend } from '../core/types.ts';
import { digits, pastIn, spelled } from '../core/when.ts';
import { brandIn } from '../core/where.ts';
import { VOICE_NAMES } from '../i18n/talk.ts';
import { namesIn } from '../services/asked.ts';
import { saysPaid } from '../services/paid.ts';
import { guessCategory, numberWord, readAmount } from '../services/parse.ts';
import { merchantName } from '../services/types.ts';

/**
 * Who may be named to the AI, and the tags that stand in for everyone else. The names behind the tags stay on the phone.
 * We name what we recognise as a shop and hold back the rest, because a rule that looks for people misses half of them.
 */
type Who = 'person' | 'health' | 'payee';
/** One is kept for a whole conversation, so "person_1" is the same person in every question of it. */
export type Names = { tags: Map<string, string>; real: Map<string, string> };
export const newNames = (): Names => ({ tags: new Map(), real: new Map() });
/** A model puts a capital on a tag that starts a sentence. */
const TAG = /(?:person|health|payee)_\d+/gi;
const isTag = (w: string) => /^(?:person|health|payee)_\d+$/.test(w);

/**
 * Everybody hidden in something they said, by the words that name them. Our own answer may say the name again, "no payment for
 * Fatima", when no payment knows it, and then it has to be held back there too.
 */
const heldBack = new Map<string, Who>();

export function tagOf(names: Names, who: Who, key: string, real: string): string {
  const known = names.tags.get(key);
  if (known) return known;
  const tag = `${who}_${[...names.real.keys()].filter((t) => t.startsWith(who)).length + 1}`;
  names.tags.set(key, tag);
  names.real.set(tag, real);
  return tag;
}
/** Puts the real names back into whatever came from the server. */
export function unmask<T>(value: T, names: Names): T {
  if (typeof value === 'string') return value.replace(TAG, (t) => names.real.get(t.toLowerCase()) ?? t) as T;
  if (Array.isArray(value)) return value.map((x) => unmask(x, names)) as T;
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, x]) => [k, unmask(x, names)])) as T;
  return value;
}

const list = (s: string) => new Set(s.split(' '));
const shopWords = new Set(SHOP_WORDS.flatMap(([, words]) => words.split(' ')));
/** One person's trade, which stands beside their own name: "Pooja Tailor". */
const TRADES = list('tailor tailors auto driver owner maid cook barber dentist physio doctor dr aunty uncle bhai didi');
/** The first word or the family name of a person, from the lists in `payeeName.ts`. */
const isName = (w: string) => /^[a-z]{3,}$/.test(w) && isPersonWord(w);
/** In those lists, and far more often something else: "das hazaar", "why more", "aloo puri". */
const NOT_NAMES = list('das more puri mane mani dev deo sah lal om rani modi kale sagar gold guru shah usha uma dey sana raj hari sapna asha kiran anand toor kajal payal chandan kamal');

/** What the phone calls a payee when it talks to the AI: its name, or the kind of tag it gets. */
function seen({ s, name, kind, apart }: Entry): Who | undefined {
  if (kind === 'person' || kind === 'health') return kind;
  if (kind === 'cash') return undefined;
  // What only an email told is never sent, not even a brand.
  if (fromMail(s)) return 'payee';
  const rule = placeOf(s.merchant);
  if (rule?.sure || s.place?.by === 'ai' || name.split(/\s+/).every((w) => FEES.test(w))) return undefined;
  if (!merchantName(name) || !merchantName(s.merchant)) return 'payee';
  // A bank reference on a card payment means it went by UPI, which can go to a person.
  if (s.card && !/^\d{12}$/.test(s.ref ?? '')) return undefined;
  const words = readName(s.merchant).words.split(' ');
  // A shop ends in what it is. "Chaiwala Raju" ends in who he is.
  if (words.some((w) => TRADES.has(w)) || isName(words.at(-1)!) || (apart && words.some(isName))) return 'payee';
  const isShop = words.some((w) => shopWords.has(w)) || (rule && !['local', 'bills', 'person'].includes(rule.kind));
  return isShop ? undefined : 'payee';
}

/** Hindi and English spellings of one name sound the same: "रमेश" and "Ramesh" are both "rmS". */
const SOUNDS: [RegExp, string][] = [
  [/sh|[शष]/g, 'S'], [/ch|[चछ]/g, 'C'], [/ph|फ/g, 'f'], [/[wव]/g, 'v'], [/[zjजझ]/g, 'j'], [/[ckqकख]/g, 'k'], [/[gगघ]/g, 'g'], [/[tटठतथ]/g, 't'], [/[dडढदध]/g, 'd'],
  [/[nनणङञंँ]/g, 'n'], [/[pप]/g, 'p'], [/[bबभ]/g, 'b'], [/[mम]/g, 'm'], [/[rर]/g, 'r'], [/[lलळ]/g, 'l'], [/[sस]/g, 's'], [/[^SCfvjkgtdnpbmrls]/g, ''], [/(.)\1+/g, '$1'],
];
const sound = (w: string) => SOUNDS.reduce((x, [from, to]) => x.replace(from, to), w.toLowerCase());
/** Tamil writes k and g, t and d, p and b with one letter. */
const tamil = (s: string) => s.replace(/g/g, 'k').replace(/d/g, 't').replace(/[bf]/g, 'p').replace(/[SCj]/g, 's').replace(/(.)\1+/g, '$1');
/** A name in the letters of the eight later languages, where "to" and "with" are joined to its end: "ரமேஷுக்கு". */
function heardAs(w: string, sounds: Map<string, Hidden[]>): Hidden[] | undefined {
  const said = sound(asDevanagari(w));
  const like = lettersIn(w) === 'ta-IN' ? tamil : (s: string) => s;
  const all = [...sounds].filter(([name]) => name.length > 2 && like(said).startsWith(like(name)) && said.length - name.length < 4);
  return all.sort(([a], [b]) => b.length - a.length)[0]?.[1];
}

type Hidden = { who: Who; key: string; name: string };
type Known = { shown: Set<string>; /** The words of the names that are shown: "Bajaj" is Bajaj Finance for whoever pays them, though it is a family name too. */ shownWords: Set<string>; hidden: Map<string, Hidden>; /** Each word of a hidden name, with everybody who has it. */ words: Map<string, Hidden[]>; sounds: Map<string, Hidden[]> };
const known = new WeakMap<Spend[], Known>();
/** Everybody in the ledger, by the key of `bookOf`. A place is named if any one payment to it may be. */
export function everyone(spends: Spend[]): Known {
  const had = known.get(spends);
  if (had) return had;
  const [shown, shownWords, hidden] = [new Set<string>(), new Set<string>(), new Map<string, Hidden>()];
  for (const e of bookOf(spends).rows) {
    const who = seen(e);
    if (!who) { shown.add(e.key); for (const w of e.key.split(' ')) if (w.length > 2 && (!isName(w) || ['loan', 'invest', 'insurance', 'bills', 'subscription'].includes(e.kind ?? ''))) shownWords.add(w); }
    else if (hidden.get(e.key)?.who !== 'person') hidden.set(e.key, { who, key: e.key, name: e.name });
  }
  for (const [key, x] of hidden) if (x.who === 'payee' && shown.has(key)) hidden.delete(key);
  const [words, sounds] = [new Map<string, Hidden[]>(), new Map<string, Hidden[]>()];
  const add = (to: Map<string, Hidden[]>, w: string, x: Hidden) => { const all = to.get(w) ?? []; if (!all.includes(x)) to.set(w, [...all, x]); };
  for (const x of hidden.values()) for (const w of spelled(x.key).split(' ')) {
    if (w.length < 3 || shopWords.has(w) || (x.who !== 'person' && w.length < 5) || isOrdinary(w)) continue;
    add(words, w, x);
    if (sound(w).length > 2) add(sounds, sound(w), x);
  }
  const made = { shown, shownWords, hidden, words, sounds };
  known.set(spends, made);
  return made;
}
/** How a payment's payee goes to the AI. */
export function whoIs(e: Entry, spends: Spend[], names: Names): string {
  const x = everyone(spends).hidden.get(e.key);
  return x ? tagOf(names, x.who, x.key, x.name) : e.name;
}

/** Around a payment, and nobody's name. */
const COMMON = list('kis kisi kisko kisne us un in is jis jin usko usne sab sabko dono log logon someone anyone everyone them him her it unknown payee savings saving account wallet bank company app card shop shopkeeper maid cook driver landlord owner guard watchman teacher tutor boss flatmates roommates friends family parents home ghar gharpe kaamwali doodhwala paperwala office team group tarikh tareekh date shaam sham dopahar diwali holi eid navratri christmas birthday shaadi '
  + 'किस किसी किसने उस उन इस इन जिस जिन सब दोनों लोगों कोणाला त्याला तिला त्यांना घर घरी बैंक बँक ऐप ॲप दुकान दुकानदार मालिक ड्राइवर ड्रायव्हर कामवाली बाई परिवार साथ सोबत तारीख तारखे सकाळ संध्याकाळ दुपार दिवाली दिवाळी होली ईद');
/** Whom everybody pays, and who is nobody in particular: "SBI ko 14k diya", "शाळेला पैसे दिले". Hidden as a person, the question would be about somebody who isn't there. */
const PLACES = list('sbi hdfc icici axis kotak yes idfc canara pnb bob bom boi iob uco union federal indusind rbl amex citi hsbc idbi bandhan au dbs paytm phonepe gpay cred visa rupay mastercard lic epfo nps ppf irctc lenders lender agent agents broker builder contractor vendor seller dealer company employer client clients customer customers office hr '
  + 'school schools college university institute academy hospital clinic pharmacy lab temple mandir masjid mosque church gurdwara ngo charity trust society association municipality panchayat police court government govt sarkar gym hostel pg mess canteen library lawyer dentist astrologer pandit priest tenant tenants landlady dhobi milkman newspaper paper maali gardener plumber electrician carpenter painter mechanic tax taxes insurance insurer hotel cinema theatre court bank banks cards credit creditcard sip mutual fund funds stocks epf pf class classes exam exams paani pani water gas light kids children son daughter wife husband '
  + 'स्कूल विद्यालय शाळा शाळे कॉलेज महाविद्यालय हॉस्पिटल अस्पताल क्लिनिक दवाखाना दवाखान्या मंदिर मस्जिद सोसायटी सोसाइटी सरकार पुलिस पोलीस ट्यूशन क्लास वकील डॉक्टर धोबी दूधवाला दूधवाले पेपरवाला एसबीआई एचडीएफसी आईसीआईसीआई एक्सिस कोटक बैंक बँके बैंकों कंपनी कंपनीला ऑफिस ऑफ़िस बीमा विमा टैक्स कर पानी पाणी गैस गॅस क्लासेस फंड');
const BUDGETS = ['food', 'shopping', 'groceries', 'travel'].map((id) => ({ id, name: id }));
const ORDINARY_NOW = new Date(2026, 0, 15);
const ordinaryCache = new Map<string, boolean>();
/** "Bank charges, late payment fee" is how a bank writes it, and no word of it is anybody's name. */
const FEES = /^(?:membership|subscription|monthly|yearly|charges?|fees?|interest|penalt(?:y|ies)|late|payments?|finance|bank)$/i;
/** Words the app itself understands, a day, a number, a relation or a thing to buy: "mummy", "31", "petrol". */
function isOrdinary(w: string): boolean {
  if (!w || COMMON.has(w) || PLACES.has(w) || shopWords.has(w) || /\d/.test(w)) return true;
  const hit = ordinaryCache.get(w);
  if (hit !== undefined) return hit;
  const ok = numberWord(w) !== undefined || !!readAmount(w) || !!guessCategory(w, BUDGETS)
    || !namesIn(w, []).length || isThing(w) || !!financeWord(w) || FEES.test(w) || pastIn(w, ORDINARY_NOW).rest !== w || looseKind('', w, undefined) === 'person';
  if (ordinaryCache.size >= 2000) ordinaryCache.clear();
  ordinaryCache.set(w, ok);
  return ok;
}

const saidKey = (real: string) => `said:${plain(spelled(real)) || real}`;
/** A name on its own, taken from something they said earlier. With no sentence around it, only a shop we recognise is named. */
export function maskName(name: string, spends: Spend[], names: Names): string {
  const masked = maskWords(name, spends, names, false);
  return masked !== name || isTag(name) || everyone(spends).shown.has(plain(spelled(name))) || brandIn(name) || isThing(name) ? masked : tagOf(names, 'payee', saidKey(name), name);
}

/** An email address or a UPI ID, written or read aloud. */
const ADDRESS = /[^\s@]+\s?@\s?[^\s@,;?!।]+|\S+ (?:at|ऐट|एट) (?:the rate )?\S+ (?:dot|डॉट) \S+/giu;
const PHONE = /\+?\d{2,5}(?:[\s-]\d{2,5})+/g;
/** Card and account digits, which are short but always come after a word that says so. */
const ACCOUNT_NO = /((?:\ba\/c|\bacct|\baccount|\bending|\bending (?:in|with)|(?:account|card|khata) (?:no|number|nambar)|नंबर|x{2,}|\*{2,})[\s.:]*)(\d{3,})/giu;
const DIGIT = /^(?:double|triple|डबल|ट्रिपल)$/;

/** Numbers that say who somebody is go. Amounts stay, and one of six digits gets its commas, so it can't look like an account. */
function maskNumbers(text: string, hide: (real: string) => string): string {
  const amount = (n: string) => { const v = Number(n); return n.length <= 7 && !n.startsWith('0') ? String(v).replace(/^(\d+)(\d{3})$/, (_, a: string, b: string) => `${a.replace(/\B(?=(\d{2})+(?!\d))/g, ',')},${b}`) : hide(n); };
  const out = text.replace(ADDRESS, (x) => hide(x))
    .replace(ACCOUNT_NO, (_, before: string, no: string) => before + hide(no))
    .replace(PHONE, (x) => (x.replace(/\D/g, '').length >= 10 ? hide(x) : x))
    .replace(/(?<![\d,._])\d{6,}/g, amount);
  // "Nine eight seven six…", read out one by one.
  const words = out.split(/(\s+)/);
  const isDigit = (w = '') => DIGIT.test(w.toLowerCase()) || (/^\D|^\d$/.test(w) && (numberWord(w.toLowerCase()) ?? 10) < 10 && Number.isInteger(numberWord(w.toLowerCase())));
  for (let i = 0; i < words.length; i += 2) {
    let end = i;
    while (isDigit(words[end])) end += 2;
    if ((end - i) / 2 >= 6) words.splice(i, end - i - 1, hide(words.slice(i, end - 1).join('')));
  }
  return words.join('');
}

const MARATHI_END = /(ंसाठी|साठी|कडून|कडे|सोबत|बरोबर|वर|शी|ला|चं|चे|चा|ची|च्या)$/;
const stemOf = (w: string) => { const end = w.length > 3 ? MARATHI_END.exec(w)?.[0] ?? '' : ''; return end ? [w.slice(0, -end.length), end] : [w, '']; };
const GIVES = /\b(de|do|den[aei]|di[ya]e?|diy[aei]|bhej\w*|transfer\w*|pay|paid|send|sent|give|gave|given|owe|lent|lend|udhaa?r)\b|(दे|दि|भेज|पाठव|उधार)/;
/** "Gave" in English comes before the name, and in Marathi the name may carry its own "to": "रमेशला दिले". */
const GAVE = /\b(pay|paid|send|sent|give|gave|given|owe|lent|lend|transfer\w*)\b/;
const GAVE_MR = /(^| )(दिल|दिय|देऊ|द्याय|पाठव)/;
const KO = /^(ko|को|ला|la)$/;
const WITH = /^(saath|sath|साथ|सोबत|बरोबर|sobat|barobar)$/;
const NE = /^(ne|ने)$/;
const LINK = /^(ke|के|च्या|chya)$/;

/**
 * Their words with everybody hidden: whoever the ledger knows, every name we have in our lists, and whoever they say they
 * gave money to. `guess` is off for the app's own sentences, which only ever hold names from the ledger.
 */
export function maskWords(heard: string, spends: Spend[], names: Names, guess = true): string {
  const people = everyone(spends);
  const said = (who: Who, real: string) => {
    const key = saidKey(real);
    if (!heldBack.has(key)) heldBack.set(key, who);
    return tagOf(names, who, key, real);
  };
  const text = maskNumbers(digits(heard.normalize('NFC')), (real) => said('payee', real));
  // Words are at the odd places, and everything between them at the even ones.
  const bits = text.split(/([\p{L}\p{M}\p{N}_]+)/u);
  const at = bits.flatMap((_, i) => (i % 2 ? [i] : []));
  const word = (n: number) => bits[at[n]] ?? '';
  const lows = at.map((idx) => spelled(bits[idx]));
  const low = (n: number) => lows[n] ?? '';
  const brands = at.map((idx) => !!brandIn(bits[idx]));
  const isBrand = (n: number) => brands[n] ?? false;
  const beside = (n: number) => /^[\s.]*$/.test(bits[at[n] + 1] ?? '');
  const taken = new Array<true | undefined>(at.length);
  const put = (from: number, n: number, tag: string, end = '') => {
    bits[at[from]] = end ? `${tag} ${end}` : tag;
    for (let i = from; i < from + n; i++) { taken[i] = true; if (i > from) { bits[at[i]] = ''; bits[at[i] - 1] = ''; } }
  };
  // "Hi" and the name of our own voice. "Gave 500 to" somebody of that name is about a person.
  const isVoice = (i: number) => VOICE_NAMES.some((n) => low(i) === spelled(n)) && !people.words.has(low(i)) && !/^(to|with)$/.test(low(i - 1)) && ![KO, NE, WITH, LINK].some((r) => r.test(low(i + 1)));
  at.forEach((_, i) => { if (isTag(word(i)) || isVoice(i)) taken[i] = true; });

  // Whole names first, the longest ones before the shorter ones in them. A shop we name keeps its words: "Joshi Corner".
  for (let n = Math.min(5, at.length); n > 0; n--) for (let i = 0; i + n <= at.length; i++) {
    if (taken.slice(i, i + n).some(Boolean) || Array.from({ length: n - 1 }, (_, k) => i + k).some((k) => !beside(k))) continue;
    const phrase = plain(Array.from({ length: n }, (_, k) => low(i + k)).join(' '));
    const x = people.hidden.get(phrase);
    if (x && !(n === 1 && isOrdinary(phrase))) put(i, n, tagOf(names, x.who, x.key, x.name));
    else if (heldBack.has(`said:${phrase}`) && !people.shown.has(phrase) && !(n === 1 && isOrdinary(phrase))) put(i, n, said(heldBack.get(`said:${phrase}`)!, Array.from({ length: n }, (_, k) => word(i + k)).join(' ')));
    else if ((people.shown.has(phrase) && !(n === 1 && isName(phrase))) || (n > 1 && Array.from({ length: n }, (_, k) => isName(low(i + k))).some(Boolean) && brandIn(phrase))) for (let k = i; k < i + n; k++) taken[k] = true;
  }
  const paid = (i: number) => people.shownWords.has(low(i)) && !people.words.has(low(i));
  const kept = (i: number) => taken[i] || isOrdinary(low(i)) || paid(i) || (isBrand(i) && !isName(low(i)));
  for (let i = 0; i < at.length; i++) {
    if (kept(i)) continue;
    const [stem, end] = stemOf(low(i));
    const found = [low(i), stem].map((w) => people.words.get(w) ?? (/[\u0900-\u097f]/.test(w) ? people.sounds.get(sound(w)) : /[\u0980-\u0d7f]/.test(w) ? heardAs(w, people.sounds) : undefined)).find(Boolean);
    if (!found) continue;
    // Two people called Ramesh: the word itself is all we know.
    const tag = found.length === 1 ? tagOf(names, found[0].who, found[0].key, found[0].name) : said(found.some((x) => x.who === 'person') ? 'person' : found[0].who, stem);
    let n = 1;
    while (i + n < at.length && !taken[i + n] && beside(i + n - 1) && found.some((x) => ` ${x.key} `.includes(` ${low(i + n)} `))) n++;
    put(i, n, tag, people.words.has(low(i)) || !end ? '' : end);
  }

  const pays = saysPaid(heard) || readAmount(text) > 0 || GIVES.test(spelled(heard));
  const isMarked = (i: number) => guess && !kept(i) && (
    // "Fatima ko 500 diye", "Fatima ke saath", "Fatima ne". A relation in between is stepped over: "Imran bhai ko".
    (() => {
      let k = i + 1;
      while (k < at.length && (looseKind('', low(k), undefined) === 'person' || (!kept(k) && k - i < 3))) k++;
      return beside(i) && ((KO.test(low(k)) && pays) || NE.test(low(k)) || WITH.test(low(k)) || (LINK.test(low(k)) && WITH.test(low(k + 1))));
    })()
    || (stemOf(low(i))[1] === 'ला' && GAVE_MR.test(spelled(heard)) && !isOrdinary(stemOf(low(i))[0])) || (['सोबत', 'बरोबर'].includes(stemOf(low(i))[1]) && !isOrdinary(stemOf(low(i))[0]))
    || /^(is|naam|नाम|नाव)$/.test(low(i - 1)) && /\b(my name|mera naam)\b|मेरा नाम|माझं नाव/.test(spelled(heard))
    // "Paid 500 to Fatima", "sent to my sister Fatima", "lunch with Fatima".
    || (() => {
      let k = i - 1;
      while (k >= 0 && beside(k) && (/^(my|our|the)$/.test(low(k)) || looseKind('', low(k), undefined) === 'person' || (!kept(k) && i - k < 3))) k--;
      if (k < 0 || !beside(k)) return false;
      return (low(k) === 'to' && GAVE.test(at.slice(0, k).map((_, x) => low(x)).join(' ')) && (k === i - 1 || /^\p{Lu}/u.test(word(i)))) || (low(k) === 'with' && /^\p{Lu}/u.test(word(i)));
    })());
  const inLatin = (w: string) => (/[\u0980-\u0d7f]/.test(w) ? roman(asDevanagari(w), false).toLowerCase() : w);
  const person = (i: number) => !taken[i] && !isBrand(i) && !paid(i) && ((isName(inLatin(low(i))) && !NOT_NAMES.has(inLatin(low(i)))) || isMarked(i));
  for (let i = 0; i < at.length; i++) {
    if (!person(i)) continue;
    let n = 1;
    const initial = (k: number) => k < at.length && /^\p{Lu}$/u.test(word(k));
    while (i + n < at.length && beside(i + n - 1) && !taken[i + n] && (person(i + n) || isName(low(i + n)) || initial(i + n))) n++;
    const start = i > 0 && initial(i - 1) && word(i - 1) !== 'I' && beside(i - 1) && !taken[i - 1] ? i - 1 : i;
    const [stem, end] = n === 1 ? stemOf(word(i)) : [word(i), ''];
    const real = start < i || n > 1 ? Array.from({ length: i + n - start }, (_, k) => word(start + k)).join(' ') : /[\u0900-\u097f]/.test(stem) ? stem : word(i);
    put(start, i + n - start, said('person', real), end);
  }
  return bits.join('');
}
