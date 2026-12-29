import { rupees } from '../../core/format.ts';
import { told, type Fact } from './meaning.ts';
import { isKnown, saidIn } from './numbers.ts';
import type { Proof } from './proof.ts';
import { bare, LATER, type Claim } from './reader.ts';

/** What an amount is said to come from: one order less a week, the cards and the budgets together, or pay that isn't coming. */

const word = (...all: string[]) => new RegExp(String.raw`(?<![\p{L}\p{M}])(?:${all.join('|')})(?![\p{L}\p{M}])`, 'iu');
export const FEWER = word('(?:ek|do) kam', '(?:एक|दो) कम', '(?:एक|दोन) कमी', 'band kar\\w*', 'बंद कर\\S*', 'fewer', 'less', 'cut(?:s|ting)?', 'skip\\w*', 'half', 'halv\\w+', 'stop\\w*', 'kam (?:kar|ki)\\w*', 'aadh\\w*', 'कम (?:कर|की|कि|खा)\\S*', 'kam kha\\w*', 'कमी (?:कर|के)\\S*', 'आध[ाेी]', 'अर्ध\\S*', 'निम्म\\S*');
const A_MONTH = /\b(?:every|each|per|a) month\b|\bmonthly\b|\bmah?in\w* (?:ke|ka|ki|mein|me|bhar)\b|\b(?:har|dar) mah?in\w*|महीने (?:के|का|की|में|भर)|हर मह\S*|प्रति माह|दर महिन\S*|महिन्याला|महिन्याच\S*/iu;
const A_WEEK = /\b(?:every|each|per|a) week\b|\bweekly\b|\b(?:har|dar) (?:ek )?haft\w*|\bhaft\w* (?:mein|me|main)\b|\baathavd\w*|हफ्ते में|हर हफ्ते|आठवड्या(?:तून|त|ला)|दर आठवड\S*/iu;
const A_YEAR = /^\s*(?:(?:a|per|each|every|in a) year\b|yearly\b|saal|साल)/iu;
/** The ways to spend less, by what they are called. "One fewer order" is about food, and "one online order" isn't. */
const CHANGES: [string, RegExp][] = [
  ['eating_out', word('meals? out', 'eat\\w* out', 'dining(?: out)?', 'restaurants?', 'bah?a?r (?:ka )?khan\\w*', 'baher\\w* (?:khan|jev)\\w*', 'बाहर (?:का )?खान\\S*', 'बाहेर\\S* (?:खा|जेव)\\S*')],
  ['online', word('online', 'ऑनलाइन')],
  ['quick', word('quick', 'grocer(?:y|ies)', 'kirana', 'किराना', 'किराणा')],
  ['cab', word('cabs?', 'rides?', 'taxis?', 'autos?', 'कैब', 'कॅब', 'राइड\\S*', 'टैक्सी', 'टॅक्सी')],
  ['food_app', word('(?<!(?:online|quick|grocery|quick delivery) )orders?', '(?<!online )ordering', '(?<!quick )delivery', '(?<!(?:ऑनलाइन|किराना|किराणा) )ऑर्डर\\S*', 'डिलीवरी', 'डिलिव्हरी')],
];
/** The same in the eight later languages: less of it, what it keeps, how many, and which change. */
const LESS_LATER = /কম\S*|குறை\S*|குறைவா\S*|తగ్గి\S*|తక్కువ|ಕಡಿಮೆ|ಕಮ್ಮಿ|കുറ[ച്യ]\S*|കുറവ്|ઓછ[ોાું]\S*|ઘટાડ\S*|ਘੱਟ\S*|ਘਟਾ\S*|କମ\S*/u;
const KEEPS_LATER = /বাঁচ\S*|বেঁচে|সাশ্রয়\S*|மிச்ச\S*|மீத\S*|சேமி\S*|మిగ[ుి]\S*|ఆదా\S*|ಉಳಿ\S*|ലാഭ\S*|മിച്ച\S*|ബാക്കി\S*|બચ\S*|બચત\S*|ਬਚ\S*|ବଞ୍ଚ\S*|ସଞ୍ଚୟ\S*|ବଳ\S*/u;
const KINDS_LATER: [string, RegExp][] = [
  ['online', /অনলাইন|ஆன்லைன்|ఆన్‌?లైన్|ಆನ್‌?ಲೈನ್|ഓൺ‌?ലൈൻ|ઓનલાઇન|ਆਨਲਾਈਨ|ଅନଲାଇନ/u],
  ['eating_out', /বাইরে|வெளியே|வெளியில்|బయట|ಹೊರಗೆ|പുറത്ത്|બહાર|ਬਾਹਰ|ବାହାର/u],
  ['cab', /ক্যাব|கேப்|క్యాబ్|ಕ್ಯಾಬ್|ക്യാബ്|કેબ|ਕੈਬ|କ୍ୟାବ/u],
  ['food_app', /অর্ডার|ডেলিভারি|ஆர்டர்|டெலிவரி|ఆర్డర్|డెలివరీ|ಆರ್ಡರ್|ಡೆಲಿವರಿ|ഓർഡർ|ഡെലിവറി|ઓર્ડર|ડિલિવરી|ਆਰਡਰ|ਡਿਲੀਵਰੀ|ଅର୍ଡର|ଡେଲିଭରି/u],
];
/** "Two fewer orders", where a figure is made for one. */
const MANY: [number, RegExp][] = [
  [2, /(?<![\p{L}\p{M}\d.,₹])(?:two|twice|2|do|दो|दोन|দুটি|দুটো|দুই|இரண்டு|ரெண்டு|రెండు|ಎರಡು|രണ്ട്|બે|ਦੋ|ଦୁଇଟି|ଦୁଇ)(?: (?!orders?|meals?|rides?)[\p{L}\p{M}\u200c]+){0,2} (?:fewer|less|orders?|meals?|rides?|times|kam|baar|ऑर्डर|बार|कम|कमी|অর্ডার|உணவு|ஆர்டர்|ఆర్డర్|ಆರ್ಡರ್|ഓർഡർ|ઓર્ડર|ਆਰਡਰ|ଅର୍ଡର)/iu],
  [3, /(?<![\p{L}\p{M}\d.,₹])(?:three|3|teen|तीन|তিনটি|তিনটে|তিন|மூன்று|మూడు|ಮೂರು|മൂന്ന്|ત્રણ|ਤਿੰਨ|ତିନି)(?: (?!orders?|meals?|rides?)[\p{L}\p{M}\u200c]+){0,2} (?:fewer|less|orders?|meals?|rides?|times|kam|baar|ऑर्डर|बार|कम|कमी|অর্ডার|உணவு|ஆர்டர்|ఆర్డర్|ಆರ್ಡರ್|ഓർഡർ|ઓર્ડર|ਆਰਡਰ|ଅର୍ଡର)/iu],
];
const manyIn = (text: string) => MANY.find(([, at]) => at.test(text))?.[0] ?? 1;
/** What one of these less keeps, as it is worked out for one a week or one a month. */
const isStep = (f: Fact) => f.is === 'keeps' && (f.of === 'orders' || !!f.of?.startsWith('habit:'));
/** "ऑनलाइन शॉपिंग ₹2,747": a way of spending by its own name, which holds the name of a budget. */
export const isNamedKind = (f: Fact, text: string) => { const named = CHANGES.flatMap(([k, at]) => (at.test(text) ? [k] : [])); return ['spent', 'each'].includes(f.is) && named.length === 1 && f.of === `kind ${named[0]}`; };
const isKind = (of: string | undefined, k: string) => of === `kind ${k}` || of === `habit:${k}` || (k === 'food_app' && of === 'orders') || (k === 'cab' && !!of?.startsWith('cabs'));
const POINTS = /^\W*(?:that|this|it|which|isse|usse|इससे|उससे|यातून|त्यातून|याने|त्याने)(?![\p{L}\p{M}])/iu;

const THESE = word('(?:in |un )?dono', 'both', 'the two', 'these two', 'together', 'milakar', '(?:इन |उन )?दोनों', 'दोन्ही', 'मिलाकर', 'मिळून');

/** "Online shopping took ₹2,747, one order less from that": the change is of what was named before it. */
const OF_THAT = word('(?:from|of|out of) (?:that|it|those|these|them)', '(?:us|is|un|in)me(?:in)?(?: se)?', '(?:उस|इस|उन|इन)में(?: से)?', 'त्यातून', 'यातून', 'त्यात\\S*', 'त्यापैकी', 'यापैकी');
const kindsIn = (text: string) => CHANGES.flatMap(([kind, at]) => (at.test(text) ? [kind] : []));
const MEALS = word('food', 'swiggy', 'zomato', 'khaa?n[ae]', 'meals?', '(?<!quick )delivery', 'खान[ाे]', 'खाण\\S*', 'जेव\\S*', 'फूड', 'डिलीवरी', 'डिलिव्हरी');
/** What the change is of, and whether that is sure. An order that nobody called food may be of whatever else was named. */
function kindsOf(change: string, earlier: string[]): { kinds: string[]; sure: boolean } {
  const here = kindsIn(change);
  const [said] = earlier.map((x) => kindsIn(x)).filter((x) => x.length);
  if (!said || here.some((k) => k !== 'food_app') || MEALS.test(change)) return { kinds: here, sure: true };
  if (OF_THAT.test(change)) return { kinds: said, sure: said.length === 1 };
  return here.length && !said.includes('food_app') ? { kinds: [...here, ...said], sure: false } : { kinds: here, sure: true };
}
/** What stands between this amount and the ones beside it. */
export function around({ said, sentence }: Claim): { before: string; after: string; last: boolean } {
  // "₹400 to ₹600 a month" is one amount.
  const range = (a: number, b: number) => /^\s*(?:to|se|ते|से|থেকে|முதல்|నుండి|నుంచి|ರಿಂದ|ದಿಂದ|മുതൽ|થી|ਤੋਂ|ରୁ|[-–])\s*₹?\s*$/iu.test(sentence.slice(a, b));
  const money = saidIn(sentence).filter((x) => x.money && x.at >= 0);
  const all = money.filter((x) => !(x.at >= said.end && range(said.end, x.at)) && !(x.end <= said.at && range(x.end, said.at)));
  const next = all.find((x) => x.at >= said.end);
  return { before: sentence.slice(Math.max(0, ...all.filter((x) => x.end <= said.at).map((x) => x.end)), said.at), after: sentence.slice(said.end, next?.at), last: !next };
}
function sentenceBefore(whole: string, sentence: string): string {
  const text = bare(whole);
  return text.slice(0, Math.max(0, text.indexOf(sentence))).trim().split(/(?<=[.!?।])\s+|\n+/).at(-1) ?? '';
}
/** "₹3,229 a month, and start with one order less": what comes after "and" is said of nothing before it. */
const AND = /[,;]?\s(?:and|aur|ani|aani|और|आणि)\s/iu;
const PLAN = word('plan', 'प्लान\\S*', 'प्लॅन\\S*', 'योजन\\S*');
const near = (c: Claim, amount: number) => isKnown(c.said, new Set([amount]));

/** What stops keeps all that it took. */
export const STOPS = word('stop\\w*', 'cancel\\w*', 'end(?:ing)?', 'band', 'बंद', 'रद्द');
/** None of them at all, which keeps more than one fewer does. */
const NONE = word('skip(?:ping)? (?:every|all)(?! (?:other|second|third|week|month))(?: \\w+)?', '(?:stop|quit|end)\\w* (?:\\w+ ){0,3}(?:completely|altogether|entirely|fully)', 'no (?:\\w+ )?orders? at all', '(?:bilkul|poori tarah|puri tarah) (?:\\w+ )?band', '(?:बिल्कुल|बिलकुल|पूरी तरह|पूर्ण|पूर्णपणे) (?:\\S+ )?बंद');
const HALF = word('half', 'halv\\w+', 'aadh\\w*', 'आध[ाेी]', 'अर्ध\\S*', 'निम्म\\S*');
const ONE = word('one', 'an?', 'ek', 'एक');
/** All of one week, "a week without orders", which comes once. */
const FOR_A_WEEK = word('(?:skip\\w*|stop\\w*|no|avoid\\w*|without) [^₹.;]*(?:for )?(?:a|one|this|next|the) (?:whole |full |single )?week', '(?:a|one) week (?:without|of no|off)', '(?:ek|is|agle) haf\\w* [^₹.;]*(?:na|nahi|band|bina|skip)', '(?:एक|इस|अगले) हफ\\S* [^₹.;]*(?:न|नहीं|ना|बंद|बिना)', 'एक आठवड\\S* [^₹.;]*(?:न|नाही|बंद|शिवाय)');
const EVERY_WEEK = word('every week', 'each week', 'per week', '(?:one|ek) (?:\\w+ ){0,2}(?:fewer|less|kam)', 'har haf\\w*', 'हर हफ\\S*', 'दर आठवड\\S*');
/** "Skip one order this week" is one of them, and not a week of them. */
const ONE_OF_THEM = /(?<![\p{L}\p{M}])(?:one|an?|single|two|ek|do|एक|एका|दो|दोन) (?!haf|हफ|आठवड|week)(?:[\p{L}\p{M}]+ ){0,2}(?:orders?|meals?|rides?|ऑर्डर|राइड)(?![\p{L}\p{M}])/iu;
function oneWeek(c: Claim, p: Proof): string | false | undefined {
  const { before, after } = around(c);
  const [text] = [before, after].filter((x) => FOR_A_WEEK.test(x) && !EVERY_WEEK.test(x) && !ONE_OF_THEM.test(x));
  if (!text || c.denied) return undefined;
  // "No orders this week keeps the ₹840 in Food" is of the budget.
  if (p.facts.some((f) => ['left', 'limit', 'free', 'to_go', 'target'].includes(f.is) && f.amount === c.said.value)) return undefined;
  const once = p.facts.find((f) => f.is === 'keeps' && f.of === 'week');
  const monthly = A_MONTH.test(after.split(/[,;(]/)[0]);
  if (once && near(c, once.amount)) return monthly && `${rupees(once.amount)} is what one week of it keeps, once, and not every month.`;
  const month = p.facts.some((f) => ['usual', 'spent', 'keeps', 'monthly'].includes(f.is) && near(c, f.amount));
  return once || monthly || month ? `${rupees(c.said.value)} is not what one week of it keeps.${once ? ` That is about ${rupees(once.amount)}, once.` : ''}` : undefined;
}
/** What the change they speak of really keeps, only where it is half of them, or one a week or a month, as the figure itself was made. */
function rightOne(kind: string, change: string, p: Proof): Fact | undefined {
  if (HALF.test(change)) return p.facts.find((f) => f.is === 'keeps' && f.of === `kind ${kind}`);
  const id = kind === 'food_app' ? 'orders' : `habit:${kind}`;
  const [so, each] = [p.facts.find((f) => f.is === 'keeps' && f.of === id), p.facts.find((f) => f.is === 'each' && f.of === id)];
  return so && each && ONE.test(change) && Math.round(so.amount / each.amount) === (A_WEEK.test(change) ? 4 : 1) ? so : undefined;
}

/** One order costs ₹260 and one fewer a week keeps ₹1,040 a month, so a change is only told with what a result gives for that very change. */
export function keptWrong(c: Claim, p: Proof, whole: string, made: (may: (f: Fact) => boolean) => Fact | undefined): { why: string; truth?: Fact } | undefined {
  if (c.denied || p.given.has(c.said.value) && !p.sums?.has(c.said.value)) return undefined;
  const later = LATER.test(c.sentence);
  if (later) return keptLater(c, p, whole);
  if (!c.is.includes('keeps') && !c.is.includes('monthly') && !(c.monthly && !c.is.length)) return undefined;
  const week = oneWeek(c, p);
  if (week !== undefined) return week ? { why: week } : undefined;
  const { before, after: all, last } = around(c);
  const [after] = all.split(AND);
  const change = FEWER.test(before) ? before : last && FEWER.test(after) ? after : POINTS.test(before) || THESE.test(before) ? sentenceBefore(whole, c.sentence) : '';
  if (!FEWER.test(change) || !(A_WEEK.test(change) || A_MONTH.test(change) || A_MONTH.test(before + after))) return undefined;
  const at = c.sentence.indexOf(change);
  const { kinds, sure } = kindsOf(change, change ? [...(at > 0 ? [c.sentence.slice(0, at)] : []), sentenceBefore(whole, at >= 0 ? c.sentence : change)] : []);
  const isFor = (of?: string) => !of || of === 'what if' || (kinds.length ? kinds.some((k) => isKind(of, k)) : !of.startsWith('skipped'));
  // To the rupee what another habit keeps, so a figure without a name doesn't make it this one's.
  const others = kinds.length > 0 && p.facts.some((f) => isStep(f) && f.amount === c.said.value && !isFor(f.of));
  const keeps = p.facts.filter((f) => !(others && !f.of) && (f.is === 'keeps' || (!kinds.length && ['diff', 'monthly', 'stays'].includes(f.is))) && isFor(f.of));
  if (NONE.test(change) && keeps.some((f) => isStep(f) && near(c, f.amount))) return { why: `${rupees(c.said.value)} is what one fewer keeps, and none at all keeps more. Say it of one fewer.` };
  if (STOPS.test(change) && p.facts.some((f) => ['bill', 'monthly', 'usual', 'spent'].includes(f.is) && !f.of?.startsWith('cards') && near(c, f.amount))) return undefined;
  // "₹14,400 a year" is what it keeps too, when a result gives it for a year.
  if (p.facts.some((f) => f.is === 'keeps' && f.year && near(c, f.amount))) return undefined;
  // A year of it is twelve times what a month keeps, which `worked` holds.
  if (A_YEAR.test(after) && keeps.some((f) => near(c, f.amount * 12))) return undefined;
  const many = manyIn(change);
  const so = sure && kinds.length === 1 ? rightOne(kinds[0], change, p) : undefined;
  // A ride costs ₹180, so one fewer of them every week keeps more than that in a month.
  if (many === 1 && A_WEEK.test(change) && !HALF.test(change) && A_MONTH.test(before + after) && p.facts.some((f) => f.is === 'each' && (!f.of || (kinds.length ? kinds.some((k) => isKind(f.of, k)) : f.of === 'orders')) && near(c, f.amount)) && !keeps.some((f) => f.of && near(c, f.amount))) return { why: `${rupees(c.said.value)} is what one costs, so it is what one fewer keeps, once. ${so ? `One fewer a week keeps ${rupees(so.amount)} a month.` : 'No result says what one fewer a week keeps in a month.'}`, ...(so && { truth: so }) };
  const steps = keeps.filter((f) => isStep(f) && isKind(f.of, kinds[0] ?? 'food_app'));
  if (many > 1 && steps.length > 0) {
    if (steps.some((f) => near(c, f.amount * many))) return undefined;
    // The figure for one of them isn't the one for two.
    if (!HALF.test(change) && steps.some((f) => near(c, f.amount))) return { why: `${rupees(c.said.value)} is what one fewer keeps, and they were told of ${many}. That keeps ${rupees(steps[0].amount * many)} a month.` };
  }
  if (keeps.some((f) => near(c, f.amount)) || together(c, p, change, whole)) return undefined;
  // Several changes in one sum, or so many times the price of one, as a tool worked it out.
  const parts = p.sums?.get(c.said.value);
  if (parts?.some((n) => keeps.some((f) => f.amount === n) || p.facts.some((f) => f.amount === n && ['each', 'spent', 'usual'].includes(f.is) && !!f.of && isFor(f.of)))) return undefined;
  // The limits of a plan are cuts of their own.
  if (made((f) => !kinds.length || (!!f.of && (isFor(f.of) || c.of.includes(f.of)))) || (PLAN.test(c.sentence) && p.facts.some((f) => f.amount === c.said.value && ['diff', 'keeps', 'left', 'spent'].includes(f.is) && f.of !== 'skipped'))) return undefined;
  return { why: `No result says that this change keeps ${rupees(c.said.value)} a month${so ? `. It keeps ${rupees(so.amount)}` : ''}.`, ...(so && { truth: so }) };
}

/** In the later languages a word for less and a word for keeping are enough: the amount is what a change keeps, or nobody knows it. */
function keptLater(c: Claim, p: Proof, whole: string): { why: string } | undefined {
  const { before, after } = around(c);
  if (!KEEPS_LATER.test(after) && !KEEPS_LATER.test(before)) return undefined;
  const change = LESS_LATER.test(before) ? before : POINTS_LATER.test(before) ? sentenceBefore(whole, c.sentence) : '';
  // "₹830 less was spent" compares, and names no change.
  if (!LESS_LATER.test(change) || !KINDS_LATER.some(([, at]) => at.test(change))) return undefined;
  const kinds = KINDS_LATER.flatMap(([kind, at]) => (at.test(change) ? [kind] : []));
  const [many, mine] = [manyIn(change), p.facts.filter((f) => f.is === 'keeps' && (kinds.some((k) => isKind(f.of, k)) || f.of === 'what if' || f.of === 'ways'))];
  if (mine.some((f) => (many === 1 ? near(c, f.amount) : isStep(f) && near(c, f.amount * many)))) return undefined;
  if (p.sums?.get(c.said.value)?.some((n) => mine.some((f) => f.amount === n))) return undefined;
  return { why: `No result says that this change keeps ${rupees(c.said.value)} a month.` };
}
const POINTS_LATER = /^\W*(?:এতে|এর ফলে|তাতে|இதனால்|இதில்|దీనితో|దీంతో|ఇలా|ಇದರಿಂದ|ಅದರಿಂದ|ഇതിലൂടെ|ഇതുവഴി|അങ്ങനെ|આનાથી|તેનાથી|ਇਸ ਨਾਲ|ଏଥିରେ|ଏହାଦ୍ୱାରା)/u;

/** "Order less and eat out less. The two keep ₹1,720": what each change that was named keeps, added up. */
function together(c: Claim, p: Proof, change: string, whole: string): boolean {
  if (!THESE.test(c.sentence)) return false;
  const text = `${sentenceBefore(whole, c.sentence)} ${change} ${c.sentence}`;
  const each = CHANGES.flatMap(([kind, at]) => (at.test(text) ? [p.facts.find((f) => isStep(f) && isKind(f.of, kind))?.amount ?? NaN] : []));
  const sum = (all: number[]) => all.length > 1 && near(c, all.reduce((n, x) => n + x, 0));
  // "These two", each told with its own amount somewhere before.
  const told = bare(whole);
  const said = [...new Set(saidIn(told.slice(0, Math.max(0, told.indexOf(c.sentence)))).filter((x) => x.money && p.facts.some((f) => isStep(f) && f.amount === x.value)).map((x) => x.value))];
  return sum(each) || sum(said) || sum(said.slice(-2));
}
/** What no result says in so many words and follows from what each change keeps: two of them together, or two and three times the same one. */
export function reckoned(c: Claim, p: Proof, whole: string): Fact | undefined {
  const later = LATER.test(c.sentence);
  if (!later && !c.is.includes('keeps') && !(c.monthly && (!c.is.length || c.loose))) return undefined;
  const [{ before }, last] = [around(c), sentenceBefore(whole, c.sentence)];
  const [less, kinds] = later ? [LESS_LATER, KINDS_LATER] as const : [FEWER, CHANGES] as const;
  const change = less.test(before) ? before : last;
  if (!less.test(change)) return undefined;
  const many = manyIn(change);
  const kind = kinds.find(([, at]) => at.test(change))?.[0];
  const times = many > 1 && !!kind && (later || A_WEEK.test(change)) && p.facts.some((f) => isStep(f) && isKind(f.of, kind) && near(c, f.amount * many));
  return times || together(c, p, '', whole) ? { amount: c.said.value, is: 'keeps', of: 'ways' } : undefined;
}

const BOTH = /\bcards? (?:and|aur|ani|aani) (?:the |your )?budgets?\b|\bbudgets? (?:and|aur|ani|aani) (?:the |your )?cards?\b|कार्ड\S* (?:और|आणि) (?:बजट|बजेट)\S*|(?:बजट|बजेट)\S* (?:और|आणि) कार्ड\S*/iu;
/** "₹8,460 the cards and budgets need", when it is only the cards'. */
export function halfOf(c: Claim, facts: Fact[]): string | undefined {
  if (!facts.length || !facts.every((f) => ['owed', 'bill', 'need'].includes(f.is))) return undefined;
  const { before, after } = around(c);
  // What comes before an amount is often the end of what was said of the last one.
  return BOTH.test(after) || (BOTH.test(before) && !/\d/.test(c.sentence.slice(0, c.said.at))) ? `${told(facts[0])}, and not the cards and the budgets together.` : undefined;
}

const PAID = /(?<![\p{L}\p{M}])(?:pay|salary|pagaa?r\w*|tankhwah|सैलरी|तनख्वाह|पगार\S*)(?![\p{L}\p{M}])/iu;
/** What stays of a month has their pay in it, which they said to leave out. Beside the word for pay, it is told of a month that has one. */
export const countsPay = (c: Claim, f: Fact, p: Proof) => !!p.noPay && f.is === 'stays' && (f.of === 'plan' || f.of === 'usual month' || !!f.of?.endsWith(' leaves') || !f.of) && !PAID.test(c.sentence);
/** Money they need and money they have make no amount together. */
export const mixed = (parts: number[], value: number, p: Proof) => parts.length > 1 && parts.reduce((n, x) => n + x, 0) === value && parts.some((n) => p.facts.some((f) => f.amount === n && ['saved', 'bank', 'free'].includes(f.is))) && parts.some((n) => !p.facts.some((f) => f.amount === n && ['saved', 'bank', 'free', 'keeps', 'stays'].includes(f.is)));
