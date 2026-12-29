import { rupees } from '../../core/format.ts';
import { told, type Fact } from './meaning.ts';
import { isKnown, saidIn } from './numbers.ts';
import type { Proof } from './proof.ts';
import { bare, type Claim } from './reader.ts';

/** What an amount is said to come from: one order less a week, the cards and the budgets together, or pay that isn't coming. */

const word = (...all: string[]) => new RegExp(String.raw`(?<![\p{L}\p{M}])(?:${all.join('|')})(?![\p{L}\p{M}])`, 'iu');
const FEWER = word('fewer', 'less', 'cut(?:s|ting)?', 'skip\\w*', 'half', 'halv\\w+', 'stop\\w*', 'kam (?:kar|ki)\\w*', 'aadh\\w*', 'कम (?:कर|की|कि)\\S*', 'कमी (?:कर|के)\\S*', 'आध[ाेी]', 'अर्ध\\S*', 'निम्म\\S*');
const A_MONTH = /\b(?:every|each|per|a) month\b|\bmonthly\b|\bmah?in\w* (?:ke|ka|ki|mein|me|bhar)\b|\b(?:har|dar) mah?in\w*|महीने (?:के|का|की|में|भर)|हर मह\S*|प्रति माह|दर महिन\S*|महिन्याला|महिन्याच\S*/iu;
const A_WEEK = /\b(?:every|each|per|a) week\b|\bweekly\b|\b(?:har|dar) (?:ek )?haft\w*|\bhaft\w* (?:mein|me|main)\b|\baathavd\w*|हफ्ते में|हर हफ्ते|आठवड्या(?:तून|त|ला)|दर आठवड\S*/iu;
/** The ways to spend less, by what they are called. "One fewer order" is about food, and "one online order" isn't. */
const CHANGES: [string, RegExp][] = [
  ['eating_out', word('meals? out', 'eat\\w* out', 'dining(?: out)?', 'restaurants?', 'bah?a?r (?:ka )?khan\\w*', 'baher\\w* (?:khan|jev)\\w*', 'बाहर (?:का )?खान\\S*', 'बाहेर\\S* (?:खा|जेव)\\S*')],
  ['online', word('online', 'ऑनलाइन')],
  ['quick', word('quick', 'grocer(?:y|ies)', 'kirana', 'किराना', 'किराणा')],
  ['cab', word('cabs?', 'rides?', 'taxis?', 'autos?', 'कैब', 'कॅब', 'राइड\\S*', 'टैक्सी', 'टॅक्सी')],
  ['food_app', word('(?<!(?:online|quick|grocery|quick delivery) )orders?', '(?<!online )ordering', '(?<!quick )delivery', '(?<!(?:ऑनलाइन|किराना|किराणा) )ऑर्डर\\S*', 'डिलीवरी', 'डिलिव्हरी')],
];
const POINTS = /^\W*(?:that|this|it|which|isse|usse|इससे|उससे|यातून|त्यातून|याने|त्याने)(?![\p{L}\p{M}])/iu;

/** What stands between this amount and the ones beside it. */
export function around({ said, sentence }: Claim): { before: string; after: string; last: boolean } {
  // "₹400 to ₹600 a month" is one amount.
  const range = (a: number, b: number) => /^\s*(?:to|se|ते|से|[-–])\s*₹?\s*$/iu.test(sentence.slice(a, b));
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
const HALF = word('half', 'halv\\w+', 'aadh\\w*', 'आध[ाेी]', 'अर्ध\\S*', 'निम्म\\S*');
const ONE = word('one', 'an?', 'ek', 'एक');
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
  if (!c.is.includes('keeps') && !c.is.includes('monthly') && !(c.monthly && !c.is.length)) return undefined;
  const { before, after: all, last } = around(c);
  const [after] = all.split(AND);
  const change = FEWER.test(before) ? before : last && FEWER.test(after) ? after : POINTS.test(before) ? sentenceBefore(whole, c.sentence) : '';
  if (!FEWER.test(change) || !(A_WEEK.test(change) || A_MONTH.test(change) || A_MONTH.test(before + after))) return undefined;
  const kinds = CHANGES.flatMap(([kind, at]) => (at.test(change) ? [kind] : []));
  const isFor = (of?: string) => !of || of === 'what if' || (kinds.length ? kinds.some((k) => of === `kind ${k}` || of === `habit:${k}` || (k === 'food_app' && of === 'orders') || (k === 'cab' && of.startsWith('cabs'))) : !of.startsWith('skipped'));
  const keeps = p.facts.filter((f) => (f.is === 'keeps' || (!kinds.length && ['diff', 'monthly', 'stays'].includes(f.is))) && isFor(f.of));
  if (STOPS.test(change) && p.facts.some((f) => ['bill', 'monthly', 'usual', 'spent'].includes(f.is) && !f.of?.startsWith('cards') && near(c, f.amount))) return undefined;
  if (keeps.some((f) => near(c, f.amount))) return undefined;
  // Several changes in one sum, or so many times the price of one, as a tool worked it out.
  const parts = p.sums?.get(c.said.value);
  if (parts?.some((n) => keeps.some((f) => f.amount === n) || p.facts.some((f) => f.amount === n && ['each', 'spent', 'usual'].includes(f.is) && !!f.of && isFor(f.of)))) return undefined;
  // The limits of a plan are cuts of their own.
  if (made((f) => !kinds.length || (!!f.of && (isFor(f.of) || c.of.includes(f.of)))) || (PLAN.test(c.sentence) && p.facts.some((f) => f.amount === c.said.value && ['diff', 'keeps', 'left', 'spent'].includes(f.is) && f.of !== 'skipped'))) return undefined;
  const so = kinds.length === 1 ? rightOne(kinds[0], change, p) : undefined;
  return { why: `No result says that this change keeps ${rupees(c.said.value)} a month${so ? `. It keeps ${rupees(so.amount)}` : ''}.`, ...(so && { truth: so }) };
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
