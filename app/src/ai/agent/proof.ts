import { rupees } from '../../core/format.ts';
import { isKnown, saidIn, type Said } from './numbers.ts';
import { ALL, EVERYDAY, familyOf, keyOf, told, type Fact, type Unknown } from './meaning.ts';
import { saidPart, soManyMonths, worked, WORKED } from './worked.ts';
import { around, FEWER, isNamedKind, reckoned, countsPay, halfOf, keptWrong, mixed, STOPS } from './kept.ts';
import { bare, CAN_LATER, claimsIn, isName, nameHere, isUsual, LATER, monthKey, speaksOf, speaksOfEarlier, speaksOfLastWeek, weekSaid, type Claim, type Is, type Names } from './reader.ts';
import { ofOne } from './compared.ts';

/**
 * Every amount in an answer has to be proven: it is in a figure we worked out, and the sentence says of it what that figure means.
 * Their own words, a page and a sum they asked for prove an amount too, as long as it isn't told as a figure we know better.
 */

/** A figure that was told earlier in this conversation and is another one now. `now` is missing when it can't be told any more. */
export type Change = { was: Fact; now?: Fact; /** Known, and never guessed. */ why?: string };
export type Proof = {
  now: Date; names: Names; unknown: Unknown[]; changed: Change[];
  /** What holds at this moment. The figures of `standing` come first. */
  facts: Fact[];
  /** Told before and no longer so. */
  old: Fact[];
  /** Said by them, by a page or by a sum. */
  given: ReadonlySet<number>;
  /** Among those, what a tool added up for him, with the amounts it was made from. */
  sums?: ReadonlyMap<number, number[]>;
  /** Worked out for something that isn't so yet, and only proven for a sentence that supposes it too. */
  supposed: ReadonlySet<number>;
  /** What the results of the last answers said, while nothing has changed. */
  before?: string;
  /** Something was told before in this conversation, and all of it still holds. */
  steady?: boolean;
  /** The days their goals are for and are reached on, as "2027-02-26". */
  days?: string[];
  /** What single payments were, by the place, and all of them under "all". */
  paid?: ReadonlyMap<string, ReadonlySet<number>>;
  /** What has to be paid and its day, and the day the next pay comes, as "2027-01-05". */
  dues?: { amount: number; on: string; /** Whose it is, as in a figure's `of`. */ of?: string }[]; payOn?: string;
  /** They suppose that no pay comes, so nothing that counts it holds. */
  noPay?: boolean;
  /** The sentence is our own, made with the figures it says. What it supposes is worked out and stands nowhere else. */
  ours?: true;
};

/** What a word may be said of. "₹13,731 is left" is true of what is free, and "₹6,000 is left" never of a limit. */
const FITS: Partial<Record<Is, Is[]>> = {
  bank: ['bank'], overdrawn: ['overdrawn', 'short'],
  free: ['free', 'left', 'stays', 'keeps'], stays: ['stays', 'free', 'left', 'keeps', 'bank', 'saved'], short: ['short', 'overdrawn', 'to_go'],
  left: ['left', 'free', 'stays', 'to_go', 'need'], over: ['over', 'short', 'overdrawn', 'diff'],
  spent: ['spent', 'usual', 'each', 'bill', 'owed', 'diff', 'heading', 'interest', 'saved', 'monthly', 'need'], limit: ['limit'], usual: ['usual', 'each', 'heading'],
  bill: ['bill', 'owed', 'spent', 'usual', 'monthly', 'each', 'interest'], owed: ['owed', 'bill', 'spent', 'interest', 'diff'], minimum: ['minimum'], pay: ['pay'],
  each: ['each', 'usual', 'spent', 'monthly', 'bill', 'keeps', 'diff'], suggested: ['suggested', 'each', 'spent', 'usual', 'bill', 'keeps', 'free', 'diff', 'to_go', 'saved', 'monthly'],
  interest: ['interest'],
  monthly: ['monthly', 'interest', 'bill', 'usual', 'keeps', 'each', 'to_go', 'pay', 'stays', 'spent', 'left', 'diff', 'suggested'],
  diff: ['diff', 'short', 'over', 'to_go', 'left', 'free', 'keeps', 'monthly'],
  target: ['target'], saved: ['saved', 'keeps', 'stays'], to_go: ['to_go', 'short', 'monthly', 'need'],
  keeps: ['keeps', 'free', 'stays', 'monthly', 'usual', 'spent', 'each', 'diff', 'saved', 'to_go', 'interest', 'bill', 'need'],
};
/** What is known at every moment, so another amount for it is wrong whoever brought it up. */
const STANDING = new Set<Is>(['bank', 'overdrawn', 'free', 'left', 'over', 'limit', 'saved', 'target', 'to_go', 'owed', 'minimum', 'pay']);
/** There is one of these for a person, so nobody has to be named. */
const ONE = new Set<Is>(['bank', 'overdrawn', 'free', 'pay', 'owed', 'minimum']);
const GOAL = new Set<Is>(['saved', 'target', 'to_go']);
/** Shared between budgets, so "in all" is a claim of its own. */
const SHARED = new Set<Is>(['left', 'over', 'limit']);

/** Told of a month as a whole, so "a month" beside one doesn't say which it is. */
const WHOLE_MONTH = new Set<Is>(['usual', 'pay', 'stays', 'left', 'free']);

/** Counts up to a dozen are no money, and with ₹ beside them they are. */
const near = (x: Said, f: { amount: number }) => (x.money && x.value <= 12 ? x.value === f.amount : isKnown(x, new Set([f.amount])));
/** "Bachenge" may be what is left, kept or stays, and never what a month takes. Only a plain "keeps" is said of a bill that stops. */
const KEPT: Is[] = ['keeps', 'free', 'stays', 'saved', 'left', 'to_go', 'diff'];
/** "₹1,269 extra bachenge" is never what is missing. */
const EXTRA = /(?<![\p{L}])extra bach|(?:एक्स्ट्रा|अतिरिक्त) (?:बच|वाच)/iu;
const fits = (c: Claim, f: Fact) => !(['short', 'to_go'].includes(f.is) && EXTRA.test(c.clause)) && (!c.is.length || (f.is === 'spent' && !!f.of?.startsWith('cards') ? c.is.some((is) => is === 'spent' || is === 'owed') : fitsKind(c, f)));
/** "₹22,500 chahiye" is the whole of a goal, and "aur chahiye" what is missing. The least of a bill may be called so later in the sentence. */
const also = (c: Claim, f: Fact) => (['suggested', 'limit'].includes(f.is) && !!f.of && c.of.includes(f.of) && DOWN_TO.test(c.sentence.slice(0, c.said.at))) || isEveryday(c, f) || (f.is === 'stays' && f.of === 'pay' && c.of.includes('usual month')) || (f.is === 'short' && !!f.of && c.supposed && c.is.includes('over') && c.of.includes(f.of)) || (f.is === 'bill' && f.of === 'regular' && c.is.some((is) => is === 'usual' || is === 'spent') && FIXED.test(c.clause)) || (f.is === 'suggested' && f.of === 'tax' && c.is.includes('limit')) || (f.is === 'suggested' && c.loose && c.is[0] === 'target') || (f.is === 'bank' && KEEP_BANK.test(c.sentence.slice(0, c.said.at)) && DO_IT_AFTER.test(c.sentence.slice(c.said.end))) || (f.is === 'target' && c.loose && c.is.includes('to_go')) || (f.is === 'minimum' && c.is.includes('bill') && LEAST.test(c.sentence)) || (['bill', 'owed'].includes(f.is) && c.is.includes('saved') && PUT_ASIDE.test(c.sentence)) || (['bill', 'monthly'].includes(f.is) && !f.of?.startsWith('cards') && c.is.includes('keeps') && STOPS.test(c.sentence)) || toDo(c, f) || (f.is === 'suggested' && UP_TO.test(c.sentence.slice(c.said.end)))
  // "You spend ₹885 a month on travel", and "all that the subscriptions take in a usual month": of the one that is named.
  || (f.is === 'usual' && c.is.includes('spent') && !c.month && !!f.of && c.of.includes(f.of) && A_MONTH.test(c.clause)) || (['bill', 'monthly'].includes(f.is) && c.is.includes('usual') && !!f.of && f.of !== 'regular' && c.of.some((s) => inside(f.of!, s)));
/** "Food goes down to ₹2,000" is its new limit, and not what is left. */
const DOWN_TO = /\b(?:goes?|comes?|drops?|falls?|is|set|cut|bring|brings) (?:\p{L}+ )?down to (?:about |around |only )?₹?\s*$/iu;
/** "Set ₹8,720 aside for the bill" is what to do, and "₹8,720 is set aside" says that it was done. */
const PUT_ASIDE = /(?<!\b(?:have|has|had|is|are|was|already|you|i|been) )\b(?:put|set|keep|move) |\b(?:must|should|has to|have to|needs? to|will) be (?:set|put|kept)\b|\balag rakh(?! (?:hai|hua|liye hain))|अलग रख(?!े)|(?:बाजूला|वेगळे) (?:काढून )?ठेव(?!ले)/iu;
/** "Keep ₹64,800 in the bank", "₹2,500 alag rakhiye": what to do with an amount, and nothing about where it is now. */
const DO_IT = /(?:^|[,:;.]\s*|(?<![\p{L}])(?:and|then|first|now|so|or|just|please|should|could|can|must|would|(?:want|need|have|good|best|is|try|start) to|by|with|half|start with|start by) )(?:put(?:ting)?|keep(?:ing)?|mov(?:e|ing)|set(?:ting)?|aim(?:ing)? for|build(?:ing)?|send(?:ing)?|transfer(?:ring)?|want|need)(?![\p{L}])[^₹.;]*₹?\s*(?:[\d,.]+ (?:to|or|-|–) ₹?\s*)?$/iu;
const GOES_TO = /^\s*(?:goes|go|should go|can go) (?:in)?to (?:(?:your |a |the |an )*(?:\p{L}+ )?(?:reserve|fund|savings|goal)|it|that)(?![\p{L}])/iu;
const DO_IT_AFTER = /^[^₹.;]*?(?<![\p{L}\p{M}])(?:(?:rakh|daal|bana|bhej|nikaa?l|lagaa?|kar)(?:iye|iyega|o|ein|na|ne|ni|en)|(?:रख|डाल|बना|भेज|निकाल|लगा|कर)(?:िए|िये|ें|ो|ना|ने|ा|ून)|(?:ठेव|टाक|काढ)(?:ा|ून|ावे)|(?:daal|kar|nikaal|rakh|डाल|कर|निकाल|रख) (?:dijiye|dein|do|lijiye|lein|lo|sakt[ei]|दीजिए|दें|दो|लीजिए|लें|लो|सकत[ेी]))(?![\p{L}\p{M}])/iu;
const OTHER = /(?<![\p{L}\p{M}])(?:the other|the rest,?|baa?ki|बाकी)\s*₹?\s*$/iu;
/** "Bank ka ₹3,100 kharche ke liye rakhiye": what is there is to be kept for something. */
const KEEP_BANK = /(?<![\p{L}\p{M}])(?:bank|account|बैंक|खाते|बँक\S*) ?(?:ka|ke|mein|me|का|के|में|तील)\s*₹?\s*$/iu;
const TOLD_TO = new Set<Is>(['free', 'suggested', 'monthly', 'to_go', 'target']);
/** Only of what the app suggests or a goal needs. What was put by already is nothing to do. */
const toDo = (c: Claim, f: Fact) => { if (f.is === 'suggested' && OTHER.test(c.sentence.slice(0, c.said.at))) return true; if (!TOLD_TO.has(f.is) || c.denied) return false; const { before, after } = around(c); return DO_IT.test(c.sentence.slice(0, c.said.at)) || DO_IT.test(before) || GOES_TO.test(after) || DO_IT_AFTER.test(after); };
/** "₹40,000 ki salary par ₹12,000 tak ka kiraya": how far something may go. */
const UP_TO = /^\s*(?:tak|तक|पर्यंत|or less|at most)(?![\p{L}\p{M}])/iu;
const WALLET = /wallet|वॉलेट/iu;
const FOR_THE = /\bfor (?:the|a|an|your|that) (?:about )?₹?\s*$/iu;
const FOR = /(?<![\p{L}\p{M}])(?:for|ke liye|के लिए|(?:nikal|chal) ja\w+|(?:निकल|चल) जा\S+)(?![\p{L}\p{M}])|साठी/iu;
/** The bills due, the wallet's part of a goal and the bank carry no name of what they are for. */
/** "₹13,604 for groceries, food and fun", "roz ke kharche": what goes out besides the regular payments, by what it is called or what is in it. */
const EVERY_DAY = /everyday|every day|day[- ]to[- ]day|daily (?:needs|spending|expenses|life)|(?<![\p{L}])roz(?:ana|marra)? k[aei]|रोज(?:ाना|मर्रा)? क[ाेी]|दैनंदिन|रोजच[ाेीय]/iu;
const THE_REST = /(?<![\p{L}\p{M}])(?:baa?ki|the (?:other|rest|remaining)|बाकी|उरलेल\S*|इतर)(?: \S+)?\s*₹?\s*$/iu;
const FOR_THESE = /^\s*(?:for|on|ke liye)(?![\p{L}])/iu;
function isEveryday(c: Claim, f: Fact): boolean {
  if (f.of !== EVERYDAY) return false;
  const [before, after] = [c.sentence.slice(0, c.said.at), c.sentence.slice(c.said.end)];
  // What is there or left is another thing than what goes out.
  if (c.is.some((is) => ['bank', 'free', 'saved'].includes(is)) || (c.is[0] === 'left' && !THE_REST.test(before))) return false;
  return EVERY_DAY.test(c.sentence) || (isUsual(c.sentence) && BESIDE_FIXED.test(after)) || (FOR_THESE.test(after) && (after.match(/,|(?<![\p{L}])(?:and|aur)(?![\p{L}])/giu)?.length ?? 0) > 1 && c.of.length + c.group.length > 0);
}
/** "₹13,604 of spending and ₹7,998 of regular payments": the two parts of a usual month, each by its name. */
const BESIDE_FIXED = /^\s*(?:(?:of|in|on|ka|ke|का|के) )?(?:\p{L}+ )?(?:spending|expenses|kharch\w*|खर्च\S*)[^₹]*₹\s*[\d,]+ (?:(?:of|in|on|for|ke|ka|के|का) )?(?:\p{L}+ )?(?:regular|fixed|फिक्स\S*|नियमित)/iu;
/** "₹7,998 in fixed payments alone", of a usual month. */
const FIXED = /(?<![\p{L}\p{M}])(?:fixed|regular)(?: \p{L}+)? (?:payments?|bills?|costs?|charges?|kharch\w*)|(?<![\p{L}\p{M}])(?:payments?|bills?) alone|(?:फिक्स|फिक्स्ड|नियमित)/iu;
/** Two or more are taken together, so one of them alone isn't it. */
const TWO = /(?<![\p{L}\p{M}])(?:together|both|combined|milaka?r|mila ke|milake|dono|मिलाकर|दोनों|मिळून|दोन्ही)(?![\p{L}\p{M}])/iu;
const meantFor = (c: Claim, f: Fact) => (f.of === 'due' && c.of.every((s) => /^(?:cards|loan)/.test(s))) || (f.is === 'saved' && WALLET.test(c.sentence) && (f.of === 'wallets' || c.of.some((s) => f.of === `${s} wallet`))) || (f.is === 'bank' && c.is.includes('bank') && FOR.test(c.sentence.slice(c.said.end))) || (OF_LOAN.has(f.of) && c.of.every((s) => /^loan/.test(s))) || (f.is === 'stays' && f.of === 'plan' && !c.usual && c.of.every((s) => s === 'usual month')) || (toDo(c, f) && f.is === 'suggested') || eightWeeks(c, f) || taxLimit(c, f) || eachOf(c, f) || (f.of === 'card:rest' && THE_REST_OF.test(c.clause) && c.of.every((s) => /^cards/.test(s))) || (c.is.every((is) => is === 'spent' || is === 'each') && !LESS.test(c.clause) && isNamedKind(f, TWO.test(c.clause) ? c.sentence.slice(0, c.said.end) : c.clause)) || isEveryday(c, f);
/** "The remaining card bill of ₹11,645", after its minimum was paid. */
const THE_REST_OF = /(?<![\p{L}\p{M}])(?:remaining|(?:the )?rest(?: of)?|baa?ki|bacha hua|बाकी|बचा हुआ|उरलेल\S*|उर्वरित)(?![\p{L}\p{M}])/iu;
const REST_IS = /(?<![\p{L}\p{M}])(?:the rest,?|remaining|baa?ki|बाकी|उरलेल\S*)(?: (?:of|the|card|bill|is|ka|ke|का|के)){0,4}\s*₹?\s*$/iu;
/** "Food orders: ₹2,731 in 10 orders, about ₹260 each": the price of one of what was named before it. */
const EACH = /(?<![\p{L}\p{M}])(?:each|apiece|an order|per order|har ek|ek order|हर एक|एक ऑर्डर|प्रत्येकी|एका ऑर्डर\S*)(?![\p{L}\p{M}])/iu;
const eachOf = (c: Claim, f: Fact) => f.is === 'each' && !c.here && !c.is.length && EACH.test(c.clause) && isNamedKind(f, c.sentence.slice(0, c.said.end));
/** What may be put by for tax is a limit for a year, and only the old regime has it. */
const OLD_REGIME = /(?<![\p{L}\p{M}])(?:old|puraa?n[aei]|पुरान[ाेी]|जुन\S*) (?:tax |टैक्स |कर )?(?:regime|system|रिजीम|रेजीम|व्यवस्था|प्रणाली\S*|पद्धती\S*)/iu;
const taxLimit = (c: Claim, f: Fact) => f.is === 'limit' && f.of === 'tax' && !c.is.length && OLD_REGIME.test(c.sentence) && !A_MONTH.test(c.clause) && (/(?<![\p{L}])up to (?:about |a total of )*(?:₹|rs\.?)?\s*$/iu.test(c.sentence.slice(0, c.said.at)) || UP_TO.test(c.sentence.slice(c.said.end)));
/** What may be put in is not the tax that it saves. */
const TAX_SAVED = [/(?<![\p{L}])saves? (?:you )?(?:up to |about )*(?:₹|rs\.?)?\s*$/iu, /^\s*(?:(?:of|in|ka|का|चा) )?(?:your )?(?:tax|टैक्स|कर)(?![\p{L}\p{M}]|-| sav)/iu];
const asTaxSaved = (c: Claim) => TAX_SAVED[0].test(c.sentence.slice(0, c.said.at)) || TAX_SAVED[1].test(c.sentence.slice(c.said.end));
/** An EMI that is safe for them and what it borrows are of a loan they don't have yet. */
const OF_LOAN = new Set<string | undefined>(['safe emi', 'borrowed', 'price']);
const LEAST = /minimum|मिनिमम|न्यूनतम|किमान/i;
const fitsKind = (c: Claim, f: Fact) => also(c, f) || c.is.some((is) => (is === 'keeps' && c.is.length > 1 ? KEPT : FITS[is])?.includes(f.is));
const inside = (of: string, subject: string) => of === subject || of.startsWith(`${subject}:`);
const subjectsOf = (c: Claim) => (c.of.length ? c.of : c.all && c.is.some((is) => SHARED.has(is)) ? [ALL] : []);
/** "One food order usually costs ₹260" is of the orders, and the word food names the budget they come out of. */
const oneOrder = (f: Fact, subjects: string[]) => f.is === 'each' && subjects.includes('food') && ['orders', 'kind food_app'].includes(f.of ?? '');
const isOf = (subjects: string[], f: Fact) => !subjects.length || !f.of || subjects.some((s) => inside(f.of!, s)) || oneOrder(f, subjects);
/** What was said is the very kind of figure, and not one that a word also fits. */
const same = (c: Claim, f: Fact) => c.is.some((is) => familyOf(is) === familyOf(f.is));

const WHOLE_OF: Partial<Record<Is, Is[]>> = { target: ['saved', 'to_go', 'spent'], limit: ['spent', 'left'], pay: ['stays', 'usual', 'bill', 'spent'], bank: ['free', 'owed', 'bill'], owed: ['bill', 'minimum'], bill: ['minimum'], usual: ['spent', 'usual'] };
/** "₹17,869 of the ₹19,600 you planned": the two are a part and its whole. */
const partOf = (c: Claim, f: Fact, p: Proof) => (['spent'].includes(f.is) && p.facts.some((x) => x.is === 'spent' && x.amount === c.pair!.value && (c.pair!.whole ? f : x).of === 'eight weeks' && !x.month && !f.month)) || p.facts.some((x) => x.amount === c.pair!.value && (!x.of || !f.of || x.of === f.of || x.of === ALL) && (c.pair!.whole ? WHOLE_OF[f.is]?.includes(x.is) : WHOLE_OF[x.is]?.includes(f.is)));
/** Beside the bank, an amount without a word is heard as money that is there. */
const BANK = /(?<![\p{L}\p{M}])(?<!into (?:a|an|the|your) )(?:banks?|(?<!bank )accounts?|balance|khat\w*|बैंक|बँक\S*|खात\S*|बैलेंस|बॅलन्स)(?![\p{L}\p{M}])/iu;
/** "Total ₹30,039 ka 43%": the whole of a share, whoever the share is of. */
const SHARED_OUT = /^\s*(?:ka|ke|ki|का|के|की|च[ेाी])\s*\d+(?:\.\d+)?\s*%/iu;
/** "₹12,850 out of ₹30,039": of the weeks that were looked at. */
const eightWeeks = (c: Claim, f: Fact) => f.of === 'eight weeks' && ((!!c.pair?.whole && /(?<![\p{L}])of (?:the |a total of )?₹?\s*$/iu.test(c.sentence.slice(0, c.said.at))) || /^\s*(?:mein se|me se|में से|पैकी)/iu.test(c.sentence.slice(c.said.end)) || /out of (?:the |a total of )?₹?\s*$/iu.test(c.sentence.slice(0, c.said.at)));
const TAKEN = /(?<![\p{L}])(?:less|minus)(?![\p{L}])|\s[-−]\s/iu;
/** "₹18,398 less ₹5,000 leaves ₹13,398" is a whole sum, and each amount in it is what it says. */
function isSum(c: Claim): boolean {
  const all = saidIn(c.sentence).filter((x) => x.money);
  return all.some((a, i) => { const b = all[i + 1]; return !!b && TAKEN.test(c.sentence.slice(a.end, b.at)) && all.some((x) => x.value === a.value - b.value) && [a.value, b.value, a.value - b.value].includes(c.said.value); });
}
const SPARE_NOW = /(?<![\p{L}\p{M}])(?:free|extra|spare|फ्री|एक्स्ट्रा|अतिरिक्त|मोकळ\S*)(?![\p{L}\p{M}])/iu;
const OF_A_MONTH = /(?<![\p{L}])(?:usual|normal|typical|every|each|a|next|january|month\w*|payday|after the pay|aam|har|agl\w*|mah?in\w*)(?![\p{L}])[^.]*|महीन|महिन|जनवरी|जानेवारी/iu;
const THAN_SPENT_IN = /(?<![\p{L}\p{M}])(?:more|less|zyada|kam|ज्यादा|कम|जास्त|कमी)(?![\p{L}\p{M}])/iu;
/** Without a word for it, an amount is still understood in a row under a line that says it, as a part of its whole, or right beside whose it is. */
function plainly(c: Claim, f: Fact, p: Proof, whole: string): boolean {
  if (toDo(c, f) || eightWeeks(c, f) || taxLimit(c, f) || eachOf(c, f) || (f.is === 'usual' && f.of === 'usual month' && isUsual(c.sentence))) return true;
  if (f.week !== undefined && (weekSaid(c.sentence, c.said) === f.week || (speaksOfLastWeek(c.sentence) && THAN_SPENT_IN.test(c.sentence)))) return true;
  if (c.lead?.length) return c.lead.some((is) => FITS[is]?.includes(f.is));
  if (c.pair) return partOf(c, f, p);
  // "A weekend day takes ₹803" says whose price it is, whatever else could be had.
  if (c.has && f.is === 'each' && !!f.of && subjectsOf(c).includes(f.of)) return true;
  if (STANDING.has(f.is) || c.has) return false;
  return /^(?:at|kind|small|skipped) /.test(f.of ?? '') || (f.is === 'spent' && !!f.month && (f.month === c.month || speaksOf(whole, f.month, p.now))) || ((c.beside || c.row) && !!f.of && f.of !== ALL && subjectsOf(c).some((s) => inside(f.of!, s))) || ['each', 'diff', 'heading', 'suggested'].includes(f.is) || (f.is === 'usual' && (!!f.budget || (c.single && !!f.names?.some((n) => bare(whole).includes(bare(n)))))) || (['bill', 'monthly', 'keeps'].includes(f.is) && (!!f.of || !subjectsOf(c).length) && !BANK.test(c.sentence));
}

/** What is really so for what they claim, where that is known. */
function truthFor(c: Claim, p: Proof): Fact[] {
  const goals = new Set(p.facts.flatMap((f) => (f.is === 'target' && f.of ? [f.of] : [])));
  // With one goal, what is saved is saved for that.
  const subjects = subjectsOf(c).length ? subjectsOf(c) : goals.size === 1 && c.is.every((is) => GOAL.has(is)) ? [...goals] : [];
  const whose = (f: Fact) => (subjects.length ? !!f.of && subjects.some((s) => inside(f.of!, s)) : c.is.includes('usual') ? f.of === 'usual month' : c.is.every((is) => ONE.has(is)));
  return p.facts.filter((f) => f.of !== WORKED && !f.part && !f.of?.endsWith(':paid') && !f.of?.endsWith(':told') && same(c, f) && whose(f) && (!f.month || f.month === (c.month ?? monthKey(p.now))));
}
const unknownFor = (c: Claim, p: Proof) => p.unknown.find((u) => c.is.length > 0 && c.is.every((is) => u.is.includes(is) || u.is.includes(familyOf(is))) && (!u.of || c.of.includes(u.of)));
const dont = (u: Unknown) => `What they have there isn't known, because ${u.why}. Say so without an amount, and that ${u.settles} settles it.`;

/** What is there once, so "every month" beside it promises it again and again. */
const ONCE = new Set<Is>(['free', 'bank']);
/** Money that is there or missing, which no sum shows by itself. */
const HELD = new Set<Is>(['bank', 'free', 'left', 'stays', 'short', 'saved', 'to_go']);
/** What was bought is never the bill of a card. */
const CARD_BILL = /\bcards?(?:'s)? (?:ka |ki |cha |che )?bills?\b|कार्ड\S* (?:का |की |के |चे |चं |चा )?बिल/iu;
/** "Bills and spending" is all of a month. */
const BILLS_AND_ALL = /(?:bills?|payments?|बिल) (?:and|aur|और|आणि) (?:\p{L}+ )?(?:spending|expenses|kharch\w*|खर्च\S*)(?! of\s*₹?\s*$)|(?:spending|expenses|kharch|खर्च) (?:and|aur|और|आणि) (?:\p{L}+ )?(?:bills?|बिल)/iu;
const SPENDING = /(?<![\p{L}\p{M}])(?:spending|expenses|everything|kharch[ae]?|खर्च[ाे]?)(?![\p{L}\p{M}])/iu;
const BUDGETS = /(?<![\p{L}\p{M}])(?:budgets|बजट|बजेट\S*)(?![\p{L}\p{M}])/iu;
/** The last bill of a card, once it is paid, is told as one. */
const WAS_PAID = /\b(?:paid|cleared|settled|last|previous|earlier|bhar\w*|chuk\w*|pichhl\w*)\b|भर|चुक|पिछल|मागच/iu;
/** The words that say which part of a month's spending an amount is. */
const PART = { budgets: BUDGETS, everything: /\b(?:emis?|loans?|sips?|invest\w*|insurance|subscri\w*|regular|everything|altogether|in all|includ\w*|incl|outflow|went out|milakar|kul)\b|ईएमआई|लोन|निवेश|मिलाकर|कुल|एकूण|धरून/iu, cash: /\b(?:atm|cash|withdr\w*|nakad)\b|एटीएम|कैश|नकद|रोख/iu, account: /./u, one: /\b(?:one|last|latest|first|biggest|largest|smallest|each|single|payments?|order|yesterday|today|then|on|again|aakhri|sabse|kal|aaj|came back|refund\w*|returned)\b|\b\d{1,2} (?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)|आखिरी|सबसे|कल|आज|शेवट|सर्वात/iu } as const;
/** What a bank's message said on its day. */
const WAS_TOLD = /\b(?:said|told|says|message|sms|was|had|then|showed)\b|बताया|मैसेज|मेसेज|संदेश|था|सांगित|होत/iu;
/** What can still be spent is what the budgets have left. */
const CAN_SPEND = /\bcan (?:still |safely |comfortably )*spend\b|\bsafe to spend\b|\bkharch\w* kar sak\w*|खर्च कर सक|खर्च करू शक/i;
const CAN_SPEND_LATER = new RegExp(CAN_LATER.source, 'u');
const THE_BILL = /(?<![\p{L}\p{M}])(?:bills?|emis?|minimum|rent|बिल|ईएमआई|ईएमआय|मिनिमम)(?: (?:of|is|ka|ke|का|के|चे|चं|cha|che))?\s*₹?\s*$/iu;
const canSpend = (c: Claim) => c.is.includes('free') && (CAN_SPEND.test(c.sentence) || CAN_SPEND_LATER.test(c.sentence));
/** A fund for bad days is no goal of theirs, so a goal's figures aren't its. */
const FUND = /emergency (?:fund|money|saving\w*)|इमरजेंसी फंड|आपत्कालीन निधी/iu;
const FUND_OF = /(?:emergency fund|इमरजेंसी फंड|आपत्कालीन निधी)\s+(?:of|is|needs|should be)?\s*(?:about |around |only )?₹?\s*$/iu;
const FUNDS = new Set<Is>(['monthly', 'saved', 'target', 'to_go']);
const WITH_MORE = /(?<![\p{L}\p{M}])(?:after|with|new|more|then|still|less|minus|if|baad|naya|nayi|phir bhi|bhejne|dene|के बाद|नया|नई|फिर भी|भेज\S*|नंतर|नव[ाीे]\S*|तरी)(?![\p{L}\p{M}])/iu;
const KEEP_IT = /(?:^|[,:;.]\s*|\b(?:should|must|to|then|first|and) )(?:keep|put|build|aim for|have) (?:about |around |up to |at least )*₹?\s*$/iu;
const HAVE_IT = /\b(?:saved|already|you have|your)\b/iu;
const inWallet = (c: Claim) => { const { before, after } = around(c); return WALLET.test(after.split(/[,;.]|\b(?:and|of|with|aur)\b|और|आणि/u)[0]) || /(?:wallet|वॉलेट)(?: (?:has|holds|mein|me|में|मध्ये|madhe))?(?: about| abhi| अभी)?\s*₹?\s*$/iu.test(before); };
/** What a goal needs a month is not what they do. */
const NEEDED = /(?<![\p{L}\p{M}])(?:current|present|usual) (?:pace|rate|speed)(?![\p{L}\p{M}])|abhi ki (?:raftaa?r|speed)/iu;
/** "One order less": what it keeps is no figure of the budget that is named with it. */
const LESS = FEWER;
/** "₹13,731 can be saved today", beside whatever is sent home every month. */
const NOW = /(?<![\p{L}\p{M}])(?:today|right now|one time|aaj|abhi|आज|अभी|आत्ता)(?![\p{L}\p{M}])/iu;
const AFTER = /(?<![\p{L}\p{M}])(?:after|leav(?:es|ing)|minus|less|jhalyavar|के बाद|नंतर|ke baad)(?![\p{L}\p{M}])/iu;
/** One figure for several that were named, such as two places: theirs add up to it. */
function addsUp(group: string[], f: Fact, p: Proof): boolean {
  const each = group.map((of) => p.facts.find((x) => x.of === of && familyOf(x.is) === familyOf(f.is) && x.month === (f.month ?? monthKey(p.now)))?.amount);
  return each.every((n) => n !== undefined) && each.reduce((n: number, x) => n + x!, 0) === f.amount;
}
/** Told of several things with one figure each, which add up: the minimums of two cards, two subscriptions, two goals. */
const EACH_HAS: Is[] = ['minimum', 'bill', 'monthly', 'owed', 'left', 'limit', 'target', 'saved', 'to_go', 'spent', 'usual'];
/** The same figure of the things that are named, or of all of one sort, added up. */
function alike(c: Claim, p: Proof): Fact | undefined {
  const here = [...p.names].flatMap(([name, of]) => (nameHere(name, c.sentence) ? [of] : []));
  if (!here.length) return undefined;
  for (const is of EACH_HAS) {
    if (!fits(c, { amount: 0, is })) continue;
    const each = new Map<string, number>();
    for (const f of p.facts) if (f.is === is && f.of && f.of !== ALL && !f.of.endsWith(':paid') && !f.year && f.week === undefined && (!f.month || f.month === (c.month ?? monthKey(p.now))) && !each.has(f.of)) each.set(f.of, f.amount);
    // "Cards" holds each card, so the two are never added.
    const own = (all: string[]) => [...each].filter(([of]) => all.some((h) => inside(of, h)) && ![...each.keys()].some((x) => x !== of && inside(x, of)));
    for (const named of [own(here.filter((h) => !here.some((x) => x !== h && inside(x, h)))), own(here)]) if (named.length > 1 && near(c.said, { amount: named.reduce((n, [, x]) => n + x, 0) })) return { amount: c.said.value, is, of: WORKED };
  }
  return undefined;
}
/** "Groceries ₹3,100": the name right before an amount says whose it is, with no other word. */
const rightAfter = (c: Claim, p: Proof) => [...p.names].some(([name, of]) => c.of.includes(of) && new RegExp(`${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*(?:at|is|to|of|:|-|–)?\\s*(?:₹\\s*)?$`, 'iu').test(c.sentence.slice(0, c.said.at)));
/** Every amount of the answer with what it may be there, for the ones that are worked out from others. */
function partsOf(whole: string, p: Proof): Fact[][] {
  const out = new Map<number, Fact[]>();
  for (const c of claimsIn(whole, p.names, p.now)) {
    if (!c.said.money && !c.is.length) continue;
    const mine = p.facts.filter((f) => near(c.said, f) && fits(c, f) && !countsPay(c, f, p));
    const firm = mine.filter((f) => same(c, f));
    const all = [...(firm.length ? firm : mine), ...(p.given.has(c.said.value) && !p.sums?.has(c.said.value) ? [saidPart(c.said.value)] : [])];
    if (all.length) out.set(all[0].amount, [...(out.get(all[0].amount) ?? []), ...all]);
  }
  return [...out.values()];
}

const A_YEARS = /^\W*(?:(?:a|per|each|every|in a|in one) year\b|yearly\b|(?:ek|har) saal\b|सालाना|(?:एक|हर) साल|वर्षाला)/iu;
/** A year named anywhere in a sentence, a month beside an amount, and a year that begins what is said. */
const YEAR = /\b(?:years?|yearly|annual(?:ly)?|saal|varsh\w*)\b|साल|वर्ष|বছর|ஆண்டு|வருட|సంవత్సర|ఏడాది|ವರ್ಷ|വർഷ|વર્ષ|ਸਾਲ|ବର୍ଷ/iu;
const A_MONTH = /\b(?:a|per|each|every) month\b|\bmonthly\b|\bmah?in[ae]\b|महीन|महिन|মাসে|மாத|నెల|ತಿಂಗಳ|മാസ|મહિન|ਮਹੀਨ|ମାସ/iu;
const IN_A_YEAR = /(?<![\p{L}\p{M}])(?:(?:in|over|for) (?:a|one|the) (?:whole )?year|(?:ek |har )?saal (?:mein|me|bhar)|(?:एक |हर )?साल (?:में|भर)|वर्षभरात|वर्षात)(?![\p{L}\p{M}])/iu;
const THIS_YEAR = /\bthis year\b|\b(?:is|iss) saal\b|इस साल|यावर्षी|या वर्षी|यंदा/iu;
const LEAVES_MORE = /(?<![\p{L}\p{M}])(?:leaves?|leaving|stays?|bach\w*|बच\S*|उर\S*)(?![\p{L}\p{M}])/iu;
const THAN_SPENT = /(?<![\p{L}\p{M}])(?:more|less|zyada|kam|ज्यादा|कम|जास्त|कमी)(?![\p{L}\p{M}])[^.]*(?:spending|spend|expenses|takes|usual month|normal month)|(?:kharch\w*|खर्च\S*) (?:se|से|पेक्षा)/iu;
/** "The plan leaves ₹1,060 more than normal spending": what stays and what goes out are never compared. */
const unlike = (c: Claim, rows: Fact[][], p: Proof) => LEAVES_MORE.test(c.sentence.slice(0, c.said.at)) && THAN_SPENT.test(c.sentence) && rows.flat().some((a) => ['stays', 'free'].includes(a.is) && [...rows.flat(), ...p.facts].some((b) => b.is === 'usual' && near(c.said, { amount: Math.abs(a.amount - b.amount) })));

export type Wrong = { said: Said; sentence: string; why: string; /** What the sentence calls it. */ as?: Is[]; /** What the amount really is, when it is a known one. */ fact?: Fact; /** It was so when it was told, and isn't now. */ changed?: true; /** The one figure it should have been. */ truth?: Fact };
/** An amount that is there, in a sentence that doesn't say what it is in words we can read. Our own sentence for it takes the place. */
export type Vague = { sentence: string; said: Said; fact: Fact; /** It says what to do with the amount, which no sentence on what the amount is can stand for. */ toDo?: true };
export type Judged = { /** The amounts that were looked at. */ held: ReadonlySet<number>; bad: Wrong[]; /** What the amounts in it are. */ facts: Fact[]; vague: Vague[] };
/** `whole` is everything that says which month is meant: the answer and the question. */
export function judge(say: string, p: Proof, whole = say): Judged {
  const facts: Fact[] = [];
  const bad: Wrong[] = [];
  const vague: Vague[] = [];
  const held = new Set<number>();
  const rows = partsOf(whole, p);
  for (const c of claimsIn(say, p.names, p.now)) {
    // A number with no sign for rupees and no word for money beside it is a phone number, a year or a model.
    if (!c.said.money && !c.is.length) continue;
    held.add(c.said.value);
    // "₹0 is free" says as much as any other amount, so it is held against the same figure.
    if (c.said.value === 0) {
      const so = c.said.money && c.is.length && !c.supposed && !c.denied && c.is.every((is) => STANDING.has(is)) ? truthFor(c, p).filter((f) => same(c, f)) : [];
      // Below zero there is nothing, so ₹0 is true of it.
      if (so.length && so.every((f) => f.amount > 0 && f.is === familyOf(f.is)) && !p.facts.some((f) => f.amount === 0 && fits(c, f))) bad.push({ said: c.said, sentence: c.sentence, why: `${rupees(0)} is not that. ${told(so[0])}.`, fact: so[0], truth: so[0] });
      continue;
    }
    // Twelve times what is for a year already, whoever worked it out.
    const twelve = p.sums?.get(c.said.value);
    if (twelve?.includes(12) && twelve.some((n) => p.facts.some((f) => f.year && f.amount === n) && n * 12 === c.said.value)) { bad.push({ said: c.said, sentence: c.sentence, why: `${rupees(c.said.value)} counts a year twelve times. ${told(p.facts.find((f) => f.year && twelve.includes(f.amount))!)}.` }); continue; }
    if (p.ours && (c.supposed || !c.is.every((is) => STANDING.has(is)))) { const f = c.supposed ? undefined : p.facts.find((x) => x.amount === c.said.value && same(c, x) && isOf(subjectsOf(c), x)); if (f) facts.push(f); continue; }
    const wrong = (why: string) => { const so = truthFor(c, p).filter((f) => same(c, f)); const [is] = right.length ? right : mine; bad.push({ said: c.said, sentence: c.sentence, why, as: c.is, ...(is && { fact: is }), ...(so.length > 0 && so[0].is !== 'keeps' && !c.supposed && !c.monthly && !LESS.test(c.sentence) && (ONE.has(so[0].is) || new Set(so.map((f) => f.amount)).size === 1) && { truth: so[0] }) }); };
    const n = rupees(c.said.value);
    // "About ₹570" is ₹570 before it is ₹573, and theirs before nobody's.
    const far = (f: Fact) => Math.abs(f.amount - c.said.value) * 2 + Number(!f.of || !subjectsOf(c).some((s) => inside(f.of!, s)));
    const all = p.facts.filter((f) => near(c.said, f)).sort((a, b) => far(a) - far(b));
    const mine = all.filter((f) => !countsPay(c, f, p));
    // A debt with no word for it is heard as money, whatever else the sentence says.
    const right = mine.filter((f) => (fits(c, f) || (!!c.pair && partOf(c, f, p))) && !(f.is === 'overdrawn' && !c.is.length && !LATER.test(c.sentence)));
    // "December came to ₹1,84,642 with everything": a figure that says what is counted in it is that figure, whatever else its sentence names.
    const whole_ = p.facts.find((f) => f.part === 'everything' && f.of === ALL && f.amount === c.said.value && PART.everything.test(c.sentence) && (!c.month || c.month === f.month) && !c.denied && !c.supposed && !c.monthly);
    if (whole_ && (c.month || speaksOf(whole, whole_.month!, p.now) || whole_.month === monthKey(p.now))) { facts.push(whole_); continue; }
    const made = (more: Fact[][] = [], may: (f: Fact) => boolean = () => true) => worked({ is: c.is.includes('saved') && PUT_ASIDE.test(c.sentence) ? [...c.is, 'bill'] : c.is, asked: [...p.given].filter((x) => x >= 100 && !p.sums?.has(x)), sentence: c.sentence, later: c.supposed || AFTER.test(c.sentence), hits: (x) => near(c.said, { amount: x }), rows: [...rows, ...more].filter((r) => !near(c.said, r[0])), facts: p.facts.filter((f) => may(f) && (isOf(subjectsOf(c), f) || /^(?:kind |cards)/.test(f.of ?? ''))), whole: bare(whole) });
    if (!mine.length && all.length) { wrong(`${n} counts their pay, and they suppose that none comes.`); continue; }
    if (mine.length > 0 && mine.every((f) => f.year) && (c.monthly || (!YEAR.test(c.sentence) && (!YEAR.test(whole) || A_MONTH.test(c.sentence))))) { wrong(`${told(mine[0])}. Say the year with it.`); continue; }
    if ((A_YEARS.test(around(c).after) || (IN_A_YEAR.test(around(c).before.split(/[,;]|\bwhich\b/).at(-1)!) && !c.monthly)) && mine.length > 0 && mine.every((f) => !f.year && (['bill', 'monthly', 'keeps', 'usual'].includes(f.is) || (f.is === 'spent' && !!f.month)) && f.of !== 'what if')) { wrong(`${told(mine[0])}, each month and not in a year.`); continue; }
    // Nothing here is ever added up for a year that isn't over.
    if (THIS_YEAR.test(c.clause) && mine.length > 0 && mine.every((f) => !!f.month || ['diff', 'left'].includes(f.is))) { wrong(`${told(mine[0])}, of a month and not of this year.`); continue; }
    const week = mine.length > 0 && mine.every((f) => f.week !== undefined) ? weekSaid(c.sentence, c.said) : undefined;
    if (week !== undefined && !mine.some((f) => f.week === week)) { wrong(`${told(mine[0])}.`); continue; }
    if (unlike(c, rows, p)) { wrong(`${n} takes what stays from what goes out, which is no amount. Leave it out.`); continue; }
    // What stays of a month with something new taken off it. That has to be said, and an amount named for it has to be the new one.
    const usual = p.facts.find((f) => f.is === 'stays' && f.of === 'usual month');
    const cut = usual && usual.amount - c.said.value;
    if (cut && cut > 0 && c.is.some((is) => ['left', 'stays', 'free', 'keeps', 'diff'].includes(is)) && mine.length > 0 && mine.every((f) => f.of === 'every month' || (!f.of && !f.month && ['left', 'stays', 'free', 'keeps', 'diff', 'over', 'monthly'].includes(f.is))) && !p.facts.some((f) => f.is === 'free' && near(c.said, f)) && (mine.some((f) => f.of === 'every month') || p.given.has(cut) || p.facts.some((f) => f.amount === cut && ['monthly', 'bill', 'suggested', 'each', 'spent'].includes(f.is)))) {
      const tail = c.sentence.slice(c.said.end).split(/,(?!\d)|;|(?<![\p{L}])(?:but|and|lekin|par|aur)(?![\p{L}])|लेकिन|और|पण|आणि/u)[0];
      const off = AFTER.test(tail) ? saidIn(tail).find((x) => x.money) : undefined;
      if (BUDGETS.test(c.clause) || (off ? !isKnown(off, new Set([cut])) && !p.given.has(off.value) : !WITH_MORE.test(c.sentence) && !WITH_MORE.test(whole.slice(0, Math.max(0, bare(whole).indexOf(c.sentence)))))) { wrong(`${told(usual)}, and ${n} only with ${rupees(cut)} more going out every month.`); continue; }
      facts.push({ amount: c.said.value, is: 'stays', of: 'every month' });
      continue;
    }
    const both = right.length ? undefined : reckoned(c, p, whole);
    if (both) { rows.push([both]); facts.push(both); continue; }
    const less = keptWrong(c, p, whole, (may) => made([], may));
    if (less) { bad.push({ said: c.said, sentence: c.sentence, ...less }); continue; }
    if (c.denied) {
      const so = right.find((f) => same(c, f));
      if (so) wrong(`${told(so)}, and you said that it isn't so.`);
      else if (!mine.length && !p.given.has(c.said.value) && !p.old.some((f) => near(c.said, f))) wrong(`No result says what ${n} is. Leave it out.`);
      continue;
    }
    if (asTaxSaved(c) && mine.some((f) => f.is === 'limit' && f.of === 'tax')) { wrong(`${n} is how much may be put in for it in a year, and not the tax that it saves.`); continue; }
    // The rest of a card bill is less than the bill, once its minimum is said to be paid.
    const rest = p.facts.find((f) => f.is === 'bill' && f.of === 'card:rest');
    if (rest && REST_IS.test(c.sentence.slice(0, c.said.at)) && mine.some((f) => f.is === 'bill' && f.of?.startsWith('cards')) && !near(c.said, rest) && p.facts.some((f) => f.is === 'minimum' && saidIn(whole).some((x) => x.money && near(x, f)))) { wrong(`${told(mine[0])}. After its minimum ${rupees(rest.amount)} of it is left.`); continue; }
    // "The whole bill of ₹6,320 is there in your bank": it is, when the bank has that much or more.
    const bill = c.is.includes('bank') && !c.denied && THE_BILL.test(c.sentence.slice(0, c.said.at)) ? mine.find((f) => ['bill', 'minimum'].includes(f.is) && isOf(subjectsOf(c), f)) : undefined;
    if (bill && !right.length && p.facts.some((f) => f.is === 'bank' && f.amount >= bill.amount)) { facts.push(bill); continue; }
    if (right.length) {
      if (right.every((f) => f.of?.endsWith(':paid') || f.part === 'account') && c.is.includes('bill') && !WAS_PAID.test(c.sentence)) { wrong(`${n} is a card bill that is paid already. Say that it was paid.`); continue; }
      if (right.every((f) => f.of?.endsWith(':told')) && !WAS_TOLD.test(c.sentence)) { const so = truthFor(c, p); wrong(`${n} is what the bank said then, and not what is there now.${so.length ? ` ${so.slice(0, 2).map(told).join('; ')}.` : ''}`); continue; }
      // What the budgets took is not all that was spent, when more went outside them.
      if (!c.pair && right.every((f) => f.part && !PART[f.part].test(whole))) { const all_ = p.facts.find((f) => f.is === 'spent' && f.of === (right[0].part === 'one' ? right[0].of : ALL) && !f.part && f.month === right[0].month); wrong(`${n} is ${{ budgets: 'only what the budgets took', everything: 'with loans, investing and other regular payments in it', cash: 'without cash from an ATM', account: 'what one account paid', one: 'one payment and not all of it' }[right[0].part!]}${all_ ? `. In all ${rupees(all_.amount)} was spent` : ''}.`); if (all_) bad.at(-1)!.truth = all_; continue; }
      if (CARD_BILL.test(c.clause) && c.is.includes('bill') && !c.is.includes('spent') && right.every((f) => f.is === 'spent' && (f.part === 'account' || !f.of?.startsWith('cards')))) { wrong(`${told(right[0])}, and no card bill.`); continue; }
      // What a usual month leaves is not what is free now, and nobody knows that while the bank is still being read.
      if (c.is.includes('free') && SPARE_NOW.test(c.clause) && !OF_A_MONTH.test(whole.split(/(?<=[.!?।])\s/).find((x) => bare(x).includes(c.clause.trim())) ?? c.sentence) && right.every((f) => f.is === 'stays' && f.of === 'usual month')) { wrong(`${told(right[0])}, and not what is free now.`); continue; }
      // With money missing, what the budgets still allow is no extra money.
      if (SPARE_NOW.test(c.clause) && right.every((f) => f.is === 'left') && p.facts.some((f) => f.is === 'short' && !f.of)) { wrong(`${told(right[0])}, and no extra money.`); continue; }
      const half = halfOf(c, right);
      if (half) { wrong(half); continue; }
      // What the wallet holds is only the part of a goal that wasn't paid yet.
      const wallet = right.every((f) => f.is === 'saved') && inWallet(c) ? p.facts.find((f) => f.is === 'saved' && (f.of === 'wallets' || right.some((r) => f.of === `${r.of} wallet`))) : undefined;
      if (wallet && !right.some((f) => f.of === wallet.of) && !near(c.said, wallet)) { wrong(`${told(right[0])} in all, and ${rupees(wallet.amount)} of it is in the wallet.`); continue; }
      // "Keep ₹9,000 in a deposit" for bad days: that is what they have, and not how much it should be.
      if (right.some((f) => f.is === 'saved') && right.every((f) => ['saved', 'spent'].includes(f.is)) && KEEP_IT.test(c.sentence.slice(0, c.said.at)) && !HAVE_IT.test(c.sentence) && FUND.test(whole) && p.facts.some((f) => f.is === 'suggested' && f.amount > c.said.value)) { wrong(`${told(right[0])}, and not how much to keep.`); continue; }
      const once = c.monthly && !NOW.test(c.clause) && right.every((f) => ONCE.has(familyOf(f.is))) && !mine.some((f) => ['monthly', 'stays', 'keeps'].includes(f.is));
      if (right.every((f) => f.is === 'bill' && (!f.of || ['regular', 'usual month'].includes(f.of))) && (SPENDING.test(c.clause) || Object.values(around(c)).some((x) => typeof x === 'string' && BILLS_AND_ALL.test(x))) && isUsual(c.sentence)) { wrong(`${told(right[0])}, and not all that a usual month takes.`); continue; }
      const fund = FUND.test(c.sentence) && right.every((f) => FUNDS.has(f.is) && p.facts.some((g) => g.is === 'target' && g.of === f.of) && !FUND.test(f.names?.join(' ') ?? '') && !f.names?.some((x) => bare(c.sentence).includes(bare(x))));
      if (fund || (NEEDED.test(c.clause) && right.every((f) => f.is === 'monthly')) || (FUND_OF.test(c.sentence.slice(0, c.said.at)) && right.every((f) => ['usual', 'bill', 'spent'].includes(f.is)))) { wrong(`${told(right[0])}, not what you said.`); continue; }
      // "Your usual month is ₹8,385", of which that is only a part that nobody named.
      if (c.is[0] === 'usual' && !subjectsOf(c).length && right.every((f) => f.is === 'usual' && f.names?.length && !f.names.some((x) => bare(whole).includes(bare(x))))) { wrong(`${told(right[0])}, and not all that a usual month takes.`); continue; }
      if (once) { wrong(`${told(right[0])} once, and not every month.`); continue; }
      // "Swiggy and Zomato took ₹2,731": theirs together.
      const group = c.group.length > 1 && right.find((f) => addsUp(c.group, f, p));
      if (group) { facts.push(group); continue; }
      const own = right.filter((f) => isOf(subjectsOf(c), f) || (f.is === 'keeps' && c.is.includes('keeps') && !!f.of && /^(?:orders$|habit:)/.test(f.of) && LESS.test(c.sentence)) || meantFor(c, f) || (f.is === 'keeps' && !f.names?.length && c.is.includes('keeps') && (f.of === 'ways' || c.is[0] === 'keeps' || LESS.test(c.sentence))));
      // A figure that names nobody proves nothing of somebody who is named.
      const goals = subjectsOf(c).length > 0 && subjectsOf(c).every((s) => p.facts.some((f) => f.is === 'target' && f.of === s));
      // "₹13,731 is free, for the trip too": what is free is nobody's, and so is a price for each month that a tool worked out.
      const nobodys = (f: Fact) => !f.of && ((c.monthly && f.is === 'monthly') || (goals && ONE.has(f.is) && c.is.includes(f.is)));
      // "You can still spend ₹4,190 across your budgets" is what is left in them, and not what is free.
      const inBudgets = c.is.includes('free') && (BUDGETS.test(c.sentence) || canSpend(c)) && (own.some((f) => f.is === 'left' && f.of === ALL) || (right.some((f) => f.is === 'left' && f.of === ALL) && !subjectsOf(c).some((s) => p.facts.some((f) => f.is === 'limit' && f.of === s))));
      const one = c.is.includes('usual') && own.some((f) => f.is === 'each') && ofOne(c.sentence.slice(0, c.said.at), c.sentence.slice(c.said.end));
      const exact = inBudgets || one || own.some(nobodys) || right.some(nobodys) || own.some((f) => (!c.is.length || same(c, f) || also(c, f)) && (f.of || !subjectsOf(c).length || !c.here) && (f.of !== EVERYDAY || subjectsOf(c).includes(EVERYDAY) || isEveryday(c, f))) || (c.single && c.is.includes('spent')) || (c.loose && own.some((f) => f.of));
      const others = exact ? [] : truthFor(c, p);
      // A price they named is theirs, whatever a result also says of that amount.
      if (others.length && p.given.has(c.said.value) && (c.loose || c.supposed || (!c.usual && !p.sums?.has(c.said.value) && !c.is.every((is) => STANDING.has(is))))) continue;
      if (others.length) { wrong(`${told(right[0])}. For what you said it of: ${others.slice(0, 2).map(told).join('; ')}.`); continue; }
      const these = own.length ? own : right;
      const dated = (c.is.length ? c.is.some((is) => ['spent', 'left', 'over'].includes(is)) : !!c.month) && !LATER.test(c.sentence) && these.every((f) => f.month) && !these.some((f) => f.month!.startsWith('the last') && speaksOf(whole, f.month!, p.now));
      const next = monthKey(p.now, -1);
      if (dated && c.month && c.month !== next && !these.some((f) => f.month === c.month)) { const so = truthFor(c, p); wrong(`${told(these[0])}, not in ${c.month}.${so.length ? ` For that month: ${so.slice(0, 2).map(told).join('; ')}.` : ''}`); continue; }
      if (dated && !c.month && !these.some((f) => f.month === monthKey(p.now) || speaksOf(whole, f.month!, p.now))) { wrong(`${told(these[0])}. Say which month that is.`); continue; }
      // "₹645 was spent on cabs this month", where that is only what cabs usually take.
      if (c.month && c.is.includes('spent') && !c.usual && !c.supposed && !LATER.test(c.sentence) && these.every((f) => ['usual', 'keeps'].includes(f.is) && !f.month)) { const so = truthFor(c, p); wrong(`${told(these[0])}, and not what was spent in that month.${so.length ? ` For what you said it of: ${so.slice(0, 2).map(told).join('; ')}.` : ''}`); continue; }
      const elsewhere = !inBudgets && c.here && !own.length && !c.single && right.every((f) => f.of && !/^(?:at|kind|small|skipped) |^(?:plan|usual month)$/.test(f.of));
      if (elsewhere && (c.is.length || rightAfter(c, p))) { wrong(`${told(right[0])}, and nothing of what you named.`); continue; }
      const sum = c.most && these.find((f) => (f.is === 'spent' && f.of === ALL) || p.facts.filter((x) => x.of?.startsWith(`${f.of}:`)).length > 1);
      if (sum && !these.some((f) => f !== sum && !!f.of && f.of !== sum.of)) { wrong(`${told(sum)}, all of them together and not one.`); continue; }
      const fact = these.find((f) => c.is.includes(f.is)) ?? these[0];
      if (!c.is.length && (made() || isSum(c))) { facts.push(fact); continue; }
      // "For the ₹500 meal" is what something was suggested to cost, beside whatever pays for it.
      const forIt = c.is.length ? undefined : right.find((f) => f.is === 'suggested');
      if (forIt && FOR_THE.test(c.sentence.slice(0, c.said.at))) { facts.push(forIt); continue; }
      facts.push(fact);
      if (!p.ours && (!c.is.length || (c.loose && ((c.has && STANDING.has(fact.is)) || (c.is[0] === 'monthly' && WHOLE_MONTH.has(fact.is) && !(fact.is === 'stays' && LEAVES_MORE.test(c.sentence)))))) && !p.supposed.has(c.said.value) && !p.given.has(c.said.value) && !LATER.test(c.sentence) && !(own.some((f) => plainly(c, f, p, whole)) && !elsewhere) && !(fact.is === 'spent' && SHARED_OUT.test(c.sentence.slice(c.said.end)))) vague.push({ sentence: c.sentence, said: c.said, fact, ...((DO_IT.test(c.sentence.slice(0, c.said.at)) || DO_IT_AFTER.test(around(c).after)) && { toDo: true as const }) });
      continue;
    }
    // "₹1,389 is left" out of a sum he made: it has to be taken from money they have, whatever he called it.
    const parts = p.sums?.get(c.said.value);
    if (parts && mixed(parts, c.said.value, p)) { wrong(`${n} adds what they need to what they have, which is no amount.`); continue; }
    if (parts && c.is.some((is) => HELD.has(is))) {
      const from = parts.map((n) => [...p.facts.filter((f) => f.amount === n), ...(p.given.has(n) && !p.sums!.has(n) ? [saidPart(n)] : [])]).filter((x) => x.length);
      if (made(from) || (c.is.includes('keeps') && !(LATER.test(c.sentence) && c.is.includes('left') && c.of.some((of) => p.facts.some((f) => f.is === 'limit' && f.of === of))) && from.flat().some((f) => ['keeps', 'spent', 'each', 'usual'].includes(f.is)))) continue;
      const so = truthFor(c, p);
      wrong(`${n} is only a sum, and not what you said${so.length ? `; ${so.slice(0, 2).map(told).join('; ')}` : ''}.`);
      continue;
    }
    const unknown = unknownFor(c, p);
    if (p.given.has(c.said.value) || [...p.given].some((x) => near(c.said, { amount: x }))) {
      if (c.supposed || c.earlier || !c.is.length || !(c.is.every((is) => STANDING.has(is)) || (c.usual && c.is.includes('usual')))) continue;
      if (unknown) { wrong(dont(unknown)); continue; }
      // "You can spend ₹500" says yes to an amount of theirs that fits, and not what is left.
      if (canSpend(c) && !p.sums?.has(c.said.value) && p.facts.some((f) => f.is === 'left' && (subjectsOf(c).length ? subjectsOf(c).includes(f.of ?? '') : f.of === ALL) && c.said.value <= f.amount)) continue;
      const so = truthFor(c, p);
      if (so.length) wrong(`${n} is not that. ${so.slice(0, 2).map(told).join('; ')}.`);
      continue;
    }
    // What is known at every moment is no supposition, whatever a text of ours supposes with the same amount.
    if (c.supposed && p.supposed.has(c.said.value) && !(c.is.length > 0 && c.is.every((is) => STANDING.has(is)) && mine.some((f) => STANDING.has(f.is)))) continue;
    if (c.group.length > 1 && (!c.is.length || c.is.includes('spent')) && addsUp(c.group, { amount: c.said.value, is: 'spent', of: WORKED, ...(c.month && { month: c.month }) }, p)) { facts.push({ amount: c.said.value, is: 'spent', of: WORKED }); continue; }
    const sum = made() ?? alike(c, p) ?? soManyMonths(c.sentence, bare(whole), p.facts, (x) => near(c.said, { amount: x }));
    if (sum) { const fact = { ...sum, amount: c.said.value }; rows.push([fact]); facts.push(fact); continue; }
    if (c.earlier && p.old.some((f) => near(c.said, f))) continue;
    if (unknown) { wrong(dont(unknown)); continue; }
    const so = truthFor(c, p).filter((f) => !near(c.said, f));
    const then = so.length ? `; ${so.slice(0, 2).map(told).join('; ')}` : '';
    if (mine.length) { wrong(`${told(mine[0])}, not what you said${then}.`); continue; }
    const old = p.old.find((f) => near(c.said, f));
    if (old) { const change = p.changed.find((x) => keyOf(x.was) === keyOf(old)); wrong(`${n} was said earlier and no longer holds${change?.now ? `. Now ${told(change.now)}` : then}.`); bad.at(-1)!.changed = true; continue; }
    wrong(`No result says what ${n} is${then}. Leave it out, or say that you don't know it.`);
  }
  return { held, bad, facts, vague };
}

/** What was told before and is another figure now has to be put right in the same answer, or they are left with two. */
export function unsettled(say: string, { facts }: Judged, p: Proof): string | undefined {
  if (LATER.test(say)) return undefined;
  const open = p.changed.find((x) => x.now && facts.some((f) => keyOf(f) === keyOf(x.now!) && f.amount === x.now!.amount));
  return open && !speaksOfEarlier(say) ? `Earlier in this chat you said ${rupees(open.was.amount)}. ${changedText(open)} Say in a few words that the earlier amount no longer holds${open.why ? ', and why' : '. Give no reason, because none is known'}.` : undefined;
}
export const changedText = ({ was, now, why }: Change) => `Then: ${told(was)}. Now: ${now ? told(now) : 'it is not known'}.${why ? ` Why: ${why}.` : ''}`;

/** An old balance is told with its day. */
export function undated({ facts }: Judged, say: string): string | undefined {
  const old = facts.find((f) => f.since && familyOf(f.is) === 'bank');
  if (!old) return undefined;
  const day = new Date(old.since!).getDate();
  return new RegExp(`(?<![\\d,])0?${day}(?![\\d,])`).test(bare(say)) ? undefined : `${told(old)}, but that was told on ${old.since!.slice(0, 10)} and payments since were counted by hand. Say that day.`;
}

/** Something that went wrong in a sum of ours would be read out as a word. */
export const broken = (text: string) => /\b(?:NaN|undefined|null|Infinity)\b|∞|\[object|₹\s*(?:-\s*₹|(?=$|[.,;]|\s*$))/.test(text);

/** Names by which a sentence says whose an amount is. One that two things share says nothing. */
const GROUPS: Record<string, string[]> = { cards: ['card', 'cards', 'credit card', 'कार्ड', 'कार्डवर', 'कार्डचं'], loan: ['emi', 'emis', 'loan', 'loans', 'ईएमआई', 'ईएमआय', 'लोन', 'कर्ज'], invest: ['investing', 'investment', 'investments', 'sip', 'sips', 'निवेश', 'गुंतवणूक'], bills: ['home bills', 'house bills', 'household bills', 'bills of the home', 'bills at home', 'ghar ke bill', 'घर के बिल', 'घरचे बिल', 'घराचे बिल', 'घरची बिले', 'घराची बिले'], insurance: ['insurance', 'bima', 'बीमा', 'विमा', 'इंश्योरेंस'], plan: ['subscription', 'subscriptions', 'plans', 'plan jo', 'plan जो', 'plan can', 'plan that', 'plan you', 'सब्सक्रिप्शन'], rent: ['rent', 'kiraya', 'किराया', 'किराए', 'भाडं', 'भाडे'] };
export function namesOf(facts: Fact[]): Names {
  const out = new Map<string, string>(Object.entries(GROUPS).flatMap(([of, words]) => (facts.some((f) => f.of && inside(f.of, of)) ? words.map((x): [string, string] => [x, of]) : [])));
  const twice = new Set<string>();
  for (const f of facts) if (f.of && f.of !== ALL) for (const x of f.names ?? []) {
    const name = bare(x).trim();
    const had = out.get(name);
    // A sort of shopping may be called like a budget, which is what people mean by it.
    if (had && f.of.startsWith('kind ')) continue;
    if (had && had !== f.of && !had.startsWith(f.of) && !f.of.startsWith(had)) twice.add(name);
    else if (!had && isName(name)) out.set(name, f.of);
  }
  for (const x of twice) out.delete(x);
  return out;
}
/**
 * What a text of ours says about its amounts, for the ones that carry no tag. A figure that is known at every moment is only
 * taken when it agrees with what is known, so an old text can't bring an old figure back.
 */
export function readFrom(text: string, names: Names, known: Fact[], now: Date, otherwise?: Is): { facts: Fact[]; /** Amounts nobody said the meaning of. */ bare: Said[]; /** "₹150 would be left": worked out for something that isn't so yet. */ supposed: Said[] } {
  const out: ReturnType<typeof readFrom> = { facts: [], bare: [], supposed: [] };
  for (const c of claimsIn(text, names, now, true)) {
    if (c.supposed) out.supposed.push(c.said);
    const kinds = c.is.length ? c.is : otherwise ? [otherwise] : [];
    // What is tagged already says more than the text does, such as the month.
    if (known.some((f) => near(c.said, f) && (!kinds.length || kinds.some((is) => familyOf(is) === familyOf(f.is))))) continue;
    if (!kinds.length) { out.bare.push(c.said); continue; }
    for (const is of kinds) out.facts.push({ amount: c.said.value, is, ...(c.of.length === 1 && { of: c.of[0] }), ...(c.month && { month: c.month }), ...(A_YEARS.test(around(c).after) && { year: true }) });
  }
  return out;
}
export const amountsOf = (text: string) => saidIn(text).filter((x) => x.money);

const FOLLOWS = /^\W*(?:after (?:that|this)|besides|uske baad|उसके बाद|त्यानंतर|one tap|the (?:rest|other|smaller|larger)|that|this(?! (?:week|month|year|time|evening|weekend))|it|its|so|these|those|they|which|because|yeh?|woh?|isse|isliye|to|yaani|यह|ये|वह|वे|इस(?! (?:हफ|मही|बार|साल))|उस|इसलिए|तो|यानी|हे|ते|हा|ही|त्या|या(?! (?:आठव|महि|वेळ))|म्हणून|এটা|এটি|এতে|এর|ওটা|তাই|இது|அது|இவை|இதில்|அதில்|இதனால்|ఇది|అది|ఇవి|అవి|ఇందులో|అందులో|మిగిలినది|ಇದು|ಅದು|ಇದರಲ್ಲಿ|ಅದರಲ್ಲಿ|ಇದರಿಂದ|ഇത്|അത്|ഇതിൽ|അതിൽ|અને તે|તે|તેમાં|આમાં|ਇਹ|ਉਹ|ਇਸ ਵਿੱਚ|ਇਸ ਨਾਲ|ଏହା|ତାହା|ଏଥିରେ)(?![\p{L}\p{M}])/iu;
/** It only makes sense after the sentence before it. "One tap on the card" speaks of what they see there. */
export const follows = (sentence: string) => FOLLOWS.test(sentence) && !/^\W*one tap/i.test(sentence);
/**
 * An answer without its wrong amounts. A sentence with one gives way to `instead`, our own words for the figure that is meant, and
 * goes when there are none. What only made sense after it goes too.
 */
export function without(say: string, p: Proof, whole: string, instead: (f: Fact) => string | undefined): string {
  let gone = false;
  return say.split('\n').map((line) => {
    const row = /^\s*(?:[-•]|\d+[.)])\s/.test(line);
    return line.split(/(?<=[.!?।])\s+/).flatMap((x): string[] => {
      if (!x.trim()) return [];
      const { bad } = judge(x, p, whole);
      if (!bad.length && !(gone && FOLLOWS.test(x))) { gone = false; return [x]; }
      gone = true;
      const clause = !row && bad.length === 1 && bad[0].truth ? instead(bad[0].truth) : undefined;
      return clause ? [clause] : [];
    }).join(' ');
  }).join('\n').replace(/\n{3,}/g, '\n\n').trim();
}
