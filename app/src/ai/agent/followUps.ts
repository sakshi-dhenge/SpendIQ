import { bookOf } from '../../core/book.ts';
import { hasGoal } from '../../core/money.ts';
import type { Drawn, Look, Screen } from '../../core/screen.ts';
import { asksSplit } from '../../core/sum.ts';
import { digits, spelled } from '../../core/when.ts';
import type { Lang } from '../../core/types.ts';
import { brandIn } from '../../core/where.ts';
import { agentCopy } from '../../i18n/agent.ts';
import { askedCopy } from '../../i18n/asked.ts';
import { plainFactCopy } from '../../i18n/plainFacts.ts';
import { categoryWords } from '../../i18n/words.ts';
import { guessCategory, numberWord, saidPrices, tokens } from '../../services/parse.ts';
import type { World } from './context.ts';
import { reads, skippedAnswer } from './plainFacts.ts';
import { phoneReads, type Read } from './phone.ts';
import { before as timeBefore } from './tools/look.ts';
import { status, type StatusArgs } from './tools/status.ts';
import { workOutTool } from './tools/workOut.ts';
import { placeSaid } from './which.ts';
import type { Turn } from './types.ts';

/**
 * What a short second question leaves unsaid, taken from the card before it: "make it five", "we also paid 90 for delivery",
 * "no, the ride before that", "and for Swiggy?", "no, the auto was 80".
 */

const LONGEST = 10;
const A_YEAR = /\b(?:a|per|every|whole|in a|one) year\b|\byearly\b|\bannual\w*|\bsaal\b|साल|वर्ष/i;
const FEE = /\b(?:delivery|tip|tax|gst|fees?|charges?|parking|toll|service)\b|डिली?व्?ह?री|डिलिव्हरी|टिप|टैक्स|टॅक्स|पार्किंग|टोल/i;
const MORE = /\b(?:plus|also|extra|more|too|add|aur|bhi|ani|aani)\b|और|भी|आणि|आणखी|पण/i;
const US = /\b(?:we|us|hum\w*|aa?mhi)\b|हम|आम्ही/i;
const BEFORE = /\b(?:before|previous|earlier) (?:that|it|this|one|ride|order|trip|payment|bill)\b|\b(?:the|one|ride|order) before\b|\b(?:usse|uske|us ?se) pehle|\bpehle ?wal[aei]\b|(?:उससे|उसके|इससे) पहले|पहले ?वाल|त्याआधी|आधीच/i;
const PEOPLE = /\b(?:people|persons?|of us|friends?|ways|logo?n?|jann?|jane|dosto?n?|make it|we (?:are|were))\b|लोग|जण|दोस्त|मित्र|मैत्रिण/i;
const OTHERS = /\b(?:friends?|others?|dosto?n?)\b|दोस्त|मित्र|मैत्रिण/i;
const NO = /^\s*(?:no|nope|nahi\w*|nahin|sorry|actually|arre|oops|wait|galti|my bad|nako)(?![\p{L}\p{M}])|^\s*(?:नहीं|नाही|नको|अरे)|\b(?:it|that) was\b/iu;
const WAS = /\b(?:was|tha|thi|the|hot[aei]|hoti)\b|(?:^|\s)(?:था|थी|थे|होता|होती|होते)(?=\s|[.।]|$)/i;

const MY_SHARE = /\b(?:my|mera|meri|mere|majh\w*) (?:share|part|hiss[ae]|va+ta)\b|मेर[ाेी] (?:हिस्स|शेयर)|माझा (?:वाटा|हिस्सा)/i;
const THEY_OWE = /\b(?:others?|they|friends?|rest) .*\b(?:owe|give|pay)\b|\b(?:get|come) back\b|\b(?:baa?ki|dono|teeno|un) .*(?:dena|denge|milega|milenge|lena|aayega|aayenge)\b|(?:बाकी|दोस्तों|उन).*(?:देंगे|मिलेंगे|मिलेगा|लेने|आएँगे|आएंगे)|(?:बाकी|मित्रांक|दोघांक|तिघांक).*(?:येणार|मिळ|येतील|द्यायच|घ्यायच)/i;

const short = (heard: string, most: number) => heard.trim().split(/\s+/).length <= most;
type Split = Extract<Drawn, { as: 'sum' }>;
const splitOf = (t: Turn | undefined) => t?.cards.flatMap((c) => (c.is === 'look' && c.drawn.as === 'sum' && c.drawn.split ? [c.drawn as Split & { split: NonNullable<Split['split']> }] : []))[0];
/** "Five people" and "of us" count everyone. "With four friends" leaves out the one who asks. */
function countIn(heard: string): number | undefined {
  const n = tokens(spelled(digits(heard))).map((w) => (/^\d{1,2}$/.test(w) ? Number(w) : numberWord(w))).find((x) => x !== undefined && x > 1 && x <= 12);
  return n && (OTHERS.test(heard) && !/\bof us\b|\bin all\b/i.test(heard) ? n + 1 : n);
}

/** The bill on the screen, shared again with one thing changed: how many they are, what it came to, or which payment it was. */
export function splitAgain(heard: string, before: Turn | undefined, l: World, lang: Lang): Read[] | undefined {
  const card = splitOf(before);
  if (!card || !short(heard, LONGEST) || brandIn(heard)) return undefined;
  const { people, total, what, on } = card.split;
  const id = card.ids.length === 1 ? card.ids[0] : undefined;
  const [price, other] = saidPrices(heard).filter((n) => n > 12);
  if (!price && THEY_OWE.test(heard)) {
    const args = { what: 'sum' as const, sum: `(${total}/${people})*${people - 1}`, title: askedCopy[lang].back, unit: 'rupees' as const };
    return [{ name: 'work_out', args, run: (ctx) => workOutTool.run(args as never, { ...ctx, known: new Set([...ctx.known, total, people - 1]) }) }];
  }
  const share = (sum: string, of = { ...(what && { what }), ...(on && { on }) }): Read => {
    const args = { what: 'sum' as const, sum, title: agentCopy[lang].each, unit: 'rupees' as const };
    // The whole of the bill was on the card, so it is known whatever the words said.
    return { name: 'work_out', args, run: (ctx) => { if (sum.startsWith('{')) args.sum = sum.replace('{}', `{${[...ctx.talk.values.keys()].at(-1)}}`); return workOutTool.run(args as never, { ...ctx, known: new Set([...ctx.known, total]), shares: of }); } };
  };
  const one = (payment: string, n: number): Read[] => {
    const look: Look = { as: 'picked', title: what ?? agentCopy[lang].each, ids: [payment] };
    return [phoneReads({ looks: [look] }, heard)[0], share(`{}/${n}`)];
  };
  if (price) {
    if (other || asksSplit(heard)) return undefined;
    const fee = FEE.exec(heard)?.[0].toLowerCase();
    // The card then says "Uber + parking", because the whole sum isn't for the ride any more.
    if (fee || (MORE.test(heard) && US.test(heard))) return [share(`(${total}+${price})/${people}`, { ...(what && { what: fee ? `${what} + ${fee}` : what }), ...(on && { on }) })];
    return NO.test(heard) && !guessCategory(heard, l.categories) ? [share(`${price}/${people}`)] : undefined;
  }
  if (MY_SHARE.test(heard)) return [share(`${total}/${people}`)];
  if (BEFORE.test(heard)) {
    const { byId, rows } = bookOf(l.spends);
    const now = id && byId.get(id);
    const last = now ? rows.filter((e) => e.paid && e.key === now.key && e.ts < now.ts).sort((a, b) => b.ts - a.ts)[0] : undefined;
    return last && one(last.s.id, people);
  }
  const n = PEOPLE.test(heard) || asksSplit(heard) ? countIn(heard) : undefined;
  return n ? (id ? one(id, n) : [share(`${total}/${n}`)]) : undefined;
}

/** "₹1,748 a month" in his own last answer. Of several that he said to stop, it is all of them together. */
const A_MONTH = /₹\s?([\d,]+)\*{0,2}\s*(?:a|per|every|each) month\b|(?:har|dar|mahine ke|mahinyala) (?:mahine |mahinyala )?\*{0,2}₹\s?([\d,]+)|₹\s?([\d,]+)\*{0,2} (?:har mahine|mahine ke|mahinyala|हर महीने|महीने के|दर महिन्याला)|(?:हर महीने|महीने के|दर महिन्याला)\s*\*{0,2}₹\s?([\d,]+)/gi;
const IN_ALL = /\b(?:together|in all|altogether|total|all (?:\w+ )?of them)\b|\bmila ?kar\b|\bkul\b|मिलाकर|कुल|मिळून|एकूण/i;
const TO_STOP = /\b(?:cancel\w*|stop\w*|band|drop|cut)\b|बंद|रद्द/i;
function monthlySaid({ say, heard }: Pick<Turn, 'say' | 'heard'>): number | undefined {
  const all = [...new Set([...say.matchAll(A_MONTH)].map((m) => Number((m[1] ?? m[2] ?? m[3] ?? m[4]).replace(/,/g, ''))))].sort((a, b) => b - a);
  if (all.length < 2) return all[0];
  const rest = all.slice(1).reduce((n, x) => n + x, 0);
  if (all[0] === rest) return rest;
  return TO_STOP.test(heard) && !IN_ALL.test(say) ? all[0] + rest : undefined;
}
/** "How much in a year?", after what a change would keep in a month. */
export function keptInYear(heard: string, before: Turn | undefined, lang: Lang): Read | undefined {
  const keeps = before?.cards.flatMap((c) => (c.is === 'answer' && c.a.whatIf ? [c.a.whatIf.is.keeps] : []))[0] ?? (before && monthlySaid(before));
  if (!keeps || !A_YEAR.test(heard) || !short(heard, LONGEST) || saidPrices(heard).length) return undefined;
  const args = { what: 'sum' as const, sum: `${keeps}*12`, title: askedCopy[lang].inYear, unit: 'rupees' as const };
  return { name: 'work_out', args, run: (ctx) => workOutTool.run(args as never, { ...ctx, known: new Set([...ctx.known, keeps, 12]) }) };
}

/** "And for Swiggy?" names a place and asks nothing itself, so it asks what was asked before it. */
const NAMES = /^\s*(?:and|or|what about|how about|aur|ani|phir|और|आणि|या)(?=\s)|^\s*(?:for|on|at)\s/i;
const namesOnly = (heard: string) => short(heard, 6) && NAMES.test(heard) && !!brandIn(heard) && !saidPrices(heard).length;
export const askedBefore = (heard: string, turns: Turn[]): string | undefined => (namesOnly(heard) ? turns.findLast((t) => t.heard && !namesOnly(t.heard))?.heard : undefined);

/** "And of that, how much on food?" goes on from the money that was on the screen, and says so in a way the reader doesn't know. */
const OUT_OF = /\b(?:out )?of (?:that|this|it|these|those)\b|\b(?:us|is|un|in) ?me(?:in)?(?: ?se)?\b|(?:इस|उस|इन|उन)में(?: से)?|(?<![\p{L}\p{M}])(?:त्यात|यात)(?:ल[ेाी]|लं|ून)?(?![\p{L}\p{M}])/iu;
export const onward = (heard: string, last: Screen | undefined): string => (OUT_OF.test(heard) && short(heard, LONGEST) && last?.looks.some((x) => 'of' in x && !!x.of) ? `${/[\u0900-\u097f]/.test(heard) ? 'और' : 'and'} ${heard.replace(OUT_OF, ' ').replace(/^\s*(?:and|aur|और|आणि)\s+/i, '').replace(/\s+/g, ' ').trim()}` : heard);

/** The payments the last turn added, which can still be undone. */
const justAdded = (before: Turn | undefined): string[] => [...new Set(before?.cards.flatMap((c) => (c.is === 'done' && c.undo && !c.undone ? c.rows ?? [] : [])))];
const WHICH_BUDGET = /\b(?:which|what) (?:category|budget)\b|\bkis (?:category|budget)\b|किस (?:बजट|कैटेगरी|कैटगरी)|कोणत्या (?:बजेट|कॅटेगरी)/i;
/** "Which budget did you put it in?", right after it was added. */
export function budgetOfIt(heard: string, before: Turn | undefined, l: World, lang: Lang): string | undefined {
  const [id, more] = WHICH_BUDGET.test(heard) && short(heard, LONGEST) ? justAdded(before) : [];
  const row = id && !more ? l.spends.find((s) => s.id === id) : undefined;
  if (!row) return undefined;
  const c = l.categories.find((x) => x.id === row.categoryId);
  return c ? askedCopy[lang].under(row.merchant, categoryWords(lang, c)) : askedCopy[lang].noBudget(row.merchant);
}
/** "It was 180, not 160": the wrong amount is only said to be wrong. */
const NOT_THAT = /[,\s]+(?:and )?(?:not|instead of) (?:₹|rs\.? ?)?\d[\d,]*|(?:₹|rs\.? ?)?\d[\d,]* (?:nahi\w*|nahin|नहीं|नाही|नव्हत\S*)[,\s]+|\d[\d,]* (?:की जगह|ऐवजी|ki jagah) /i;
const FIXES = /\b(?:correct|fix|change|update|edit|should (?:be|have been)|actually|wrong|galat|(?:sahi|theek|thik) kar\w*)\b|गलत|ग़लत|(?:सही|ठीक) कर|बदल|दुरुस्त|चुकीच/i;
const THE_LAST = /\b(?:last|latest|recent|previous|aakh?ri|pichh?l[aei])\b|आख़?िरी|पिछल|शेवटच/i;
const ONE_ROW = /\b(?:payment|ride|order|trip|transaction|entry|one|bill)\b|पेमेंट|ऑर्डर|राइड|सफ़?र/i;
/** The latest payment to the place they name: "that last Uber ride". */
export function lastOf(heard: string, l: World) {
  const brand = brandIn(heard);
  if (!brand || !(THE_LAST.test(heard) || ONE_ROW.test(heard))) return undefined;
  const place = placeSaid(brand, l);
  return 'name' in place ? bookOf(l.spends).rows.filter((e) => e.paid && e.name === place.name).sort((a, b) => b.ts - a.ts)[0] : undefined;
}
/** "How much was the last Uber ride?" and "when did I last order from Swiggy?" ask for that one payment. */
export const asksLast = (heard: string) => ((THE_LAST.test(heard) && ONE_ROW.test(heard)) || /\bwhen did i last\b|\blast time\b|\baakh?ri baar\b|आख़?िरी बार|शेवटच्या वेळी/i.test(heard)) && !/\b(?:last|previous|pichh?l[aei]) (?:\d+|month|week|weekend|year|night|mahin\w*|haft\w*|payments|orders|rides|few)\b|पिछल\S* (?:महीन|हफ़?्त)/i.test(heard) && !saidPrices(heard).length;
const REMOVES = /^\s*(?:please )?(?:delete|remove|erase|take out)\b|\b(?:delete|remove) kar\w*|\bhata (?:do|de|dijiye|dena)\b|हटा (?:दो|दे(?![\p{L}\p{M}])|दीजिए|देना)|डिलीट|काढून टाक/iu;
/** "Delete my most recent Swiggy payment": one row, the latest there. A whole shop is never removed. */
export function removeIn(heard: string, l: World): string | undefined {
  if (!REMOVES.test(heard) || /\b(?:all|every|payments|orders|rides)\b|सारे|सभी|सगळ/i.test(heard) || saidPrices(heard).length) return undefined;
  const last = lastOf(heard, l);
  if (last) return last.s.id;
  // "Delete the lunch entry" is about what they added by hand, by the name they gave it.
  const said = new Set(tokens(spelled(heard)));
  return [...l.spends].filter((s) => (s.source === 'voice' || s.source === 'manual') && tokens(spelled(s.merchant)).some((w) => w.length > 2 && said.has(w))).sort((a, b) => b.at.localeCompare(a.at) || b.id.localeCompare(a.id))[0]?.id;
}
/** "Can you put that under food?", right after it was added. */
const PUTS = /\b(?:put|move|count|file|log|add|make|change)\b.*\b(?:under|in|into|to|as)\b|\b(?:me|mein) (?:daal|dal|rakh)\w*|में (?:डाल|रख)|मध्ये (?:टाक|ठेव)/i;
export function underIn(heard: string, before: Turn | undefined, l: World): { id: string; budget: string } | undefined {
  const [id, more] = justAdded(before);
  const budget = guessCategory(heard, l.categories);
  return id && !more && budget && PUTS.test(heard) && !saidPrices(heard).length && short(heard, 9) ? { id, budget } : undefined;
}
/** "Don't add it, my office paid", right after it was added. */
const TAKES_BACK = /\b(?:do ?n['’]?t|do not) (?:add|log|count|save|record) (?:it|that|this)\b|\b(?:remove|delete|cancel|undo) (?:it|that|this)\b|\b(?:mat|na) (?:jod\w*|add kar\w*)\b|\bhata (?:do|de|dijiye|dena)\b|मत जोड़?|हटा (?:दो|दे(?![\p{L}\p{M}])|दीजिए)|नको जोड|काढून टाक/iu;
const takesBack = (heard: string) => TAKES_BACK.test(heard) && !/\d/.test(heard) && short(heard, 12);
/** The payment itself goes, also when its amount was put right in between. Anything else that was done is undone. */
export const backIn = (heard: string, before: Turn | undefined): { row?: string } | undefined => (before?.cards.some((c) => c.is === 'done' && !!c.undo) && takesBack(heard) ? { row: justAdded(before).length === 1 ? justAdded(before)[0] : undefined } : undefined);

/** "How many times did I pay them?" after "Which shop got the most?" is about the shop that led. */
const THEM = /\b(?:them|there|that (?:shop|store|place|app|one)|unko|unhe|wahan?|wahin|tithe)\b|उनको|उन्हें|वहाँ|वहां|तिथे|त्यांना/i;
export function withTheirName(heard: string, before: Turn | undefined): string {
  if (!THEM.test(heard) || brandIn(heard)) return heard;
  const top = before?.cards.flatMap((c) => (c.is === 'look' && c.drawn.as === 'split' && c.drawn.by === 'place' ? c.drawn.parts.slice(0, 1) : []))[0];
  return top?.name ? heard.replace(THEM, top.name) : heard;
}

/** "And the day before that?", "was that more than the weekend before?" */
const EARLIER = /\bthe (?:day|week|weekend|month) before\b|\b(?:day|week|weekend|month) before (?:that|last)\b|\b(?:us ?se|uske|usse) pehle (?:ke |ka |wal[aei] )?(?:din|haft\w*|mahin\w*|weekend)\b|(?:उससे|उसके) पहले (?:के |का |वाल[ाेी] )?(?:दिन|हफ़?्त|महीन|वीकेंड)|त्या(?:च्या)?आधीच\S* (?:दिवस|दिवश|आठवड|महिन|वीकेंड)/i;
const AGAINST = /\b(?:more|less|higher|lower|than|compar\w*|zyada|jyada|kam)\b|ज़?्यादा|ज्यादा|कम|जास्त|कमी/i;
export function earlierIn(heard: string, last: Screen | undefined, now: Date): Look | undefined {
  const prior = last?.looks[0];
  if (!EARLIER.test(heard) || /\bday before yesterday\b/i.test(heard) || !prior || !('of' in prior) || !prior.of) return undefined;
  const than = timeBefore(prior.of, now);
  return AGAINST.test(heard) ? { as: 'versus', of: prior.of, than } : { as: 'total', of: than };
}

/** "Is that more than Zomato?" after Swiggy puts the two beside each other. */
export function againstThat(heard: string, last: Screen | undefined): Look | undefined {
  const prior = last?.looks[0];
  const brand = brandIn(heard);
  const of = prior && 'of' in prior ? prior.of : undefined;
  const [first, more] = of?.names ?? [];
  if (!brand || !first || more || !AGAINST.test(heard) || !short(heard, LONGEST) || brand === first || heard.toLowerCase().includes(first.toLowerCase())) return undefined;
  return { as: 'versus', of: of!, than: { ...of!, names: [brand] } };
}

const BIG_ONES = /^\s*(?:and |aur |ok(?:ay)? )?(?:(?:only|just|sirf|bas|fakt\w*|show(?: me)?|सिर्फ़?|बस|फक्त)\s+)+(?:the |me the )?(?:big|bigger|biggest|large|largest|high|costly|bad[ei]|moth[ey]|बड[़़]?े|मोठे)(?: (?:ones?|orders?|payments?|wal[ei]|वाले))?\s*[?.]?\s*$/i;
const FEW = 3;
/** "Only the big ones" are the largest few of what was just asked about, in the same month. */
export function bigOnes(heard: string, last: Screen | undefined): Look | undefined {
  const prior = last?.looks[0];
  return prior && 'of' in prior && prior.of && BIG_ONES.test(heard) ? { as: 'list', of: prior.of, order: 'largest', top: FEW } : undefined;
}

const ASKS_DUE = /^\s*(?:(?:and|so|aur|ok) )?(?:how much|kitn[aei]|kiti)(?: (?:is|was) (?:it|that|the bill|due))?(?: (?:hai|h|ka hai|aahe))?\s*[?]*\s*$|\bdue\b|\bwhen\b|\bdate\b|\bminimum\b|\bfull\b|\bkab\b|कब|कधी|तारीख/i;
const ASKS_MORE = /\b(?:need|left|to go|remaining|more|chahiye|baa?ki)\b|बाक|चाहिए|लागतील|उरल/i;
const PUT_IN = /\b(?:put|add|save|keep|throw|daal\w*|dal\w*|jama)\b|डाल|जमा|टाकल|ठेवल/i;
/** A short question that leaves out what it is about: the card, the goal or the subscriptions that were just on the screen. */
const OF_THAT = /\b(?:of|from) (?:that|it|this)\b|\b(?:is|us|usme|isme|usmein|ismein)\b|इसमें|उसमें|त्यात|यात/i;
export function aboutIt(heard: string, last: Screen | undefined, before: Turn | undefined, l: World, lang: Lang, now: Date): Read[] | undefined {
  const lead = before?.cards.flatMap((c) => (c.is === 'look' && c.look.as === 'repeats' ? [c.look] : []))[0] ?? last?.looks[0];
  // "How much of that was food?" after what skipping kept.
  const part = lead?.as === 'route' && lead.route.kind === 'saved' && short(heard, LONGEST) && !saidPrices(heard).length && OF_THAT.test(heard) ? guessCategory(heard, l.categories) : undefined;
  if (part) return [reads('saved', (x) => skippedAnswer(part, l, now, x), lang)];
  if (!lead || !short(heard, LONGEST) || brandIn(heard) || guessCategory(heard, l.categories)) return undefined;
  const route = lead.as === 'route' ? lead.route : undefined;
  const [price, other] = saidPrices(heard);
  if (route?.kind === 'money' && route.of === 'card' && !price && ASKS_DUE.test(heard)) return [readStatusOf('card')];
  if ((route?.kind === 'goal' || (route?.kind === 'talk' && route.about === 'save')) && hasGoal(l.goal) && (price ? !other && PUT_IN.test(heard) : ASKS_MORE.test(heard) && /\bhow much\b|\bkitn\w*|\bkiti\b|कितन|किती/i.test(heard))) return [readStatusOf('goal')];
  if (price && !other && hasGoal(l.goal) && PUT_IN.test(heard) && /\bwhat if\b|\bagar\b|अगर|जर /i.test(heard)) return [readStatusOf('goal')];
  if (lead.as === 'repeats' && !price && A_YEAR.test(heard)) {
    const args = { what: 'sum' as const, sum: '', title: plainFactCopy[lang].year, unit: 'rupees' as const };
    return [phoneReads({ looks: [lead] }, heard)[0], { name: 'work_out', args, run: (ctx) => { args.sum = `{${[...ctx.talk.values.keys()].at(-1)}}*12`; return workOutTool.run(args as never, ctx); } }];
  }
  return undefined;
}
const readStatusOf = (of: StatusArgs['of']): Read => ({ name: 'status', args: { of }, run: (ctx) => status.run({ of } as never, ctx) });

const INSTEAD = /\bmake it\b|\bit['’]s\b|\bi meant?\b|\bmatlab\b|मतलब|म्हणजे/i;
/** "No, the auto was 80", said right after it was added as 60. */
export function amendIn(whole: string, before: Turn | undefined, l: World): { id: string; amount: number } | undefined {
  const ids = justAdded(before);
  const heard = whole.replace(NOT_THAT, ' ');
  const [amount, other] = saidPrices(heard);
  if (!ids.length && FIXES.test(heard)) { const last = lastOf(heard, l); return last && amount && !other ? { id: last.s.id, amount } : undefined; }
  if (!ids.length || !amount || other || !short(heard, 8) || /[?？]/.test(heard) || !(NO.test(heard) || WAS.test(heard) || FIXES.test(heard) || INSTEAD.test(heard) || heard !== whole)) return undefined;
  const { byId } = bookOf(l.spends);
  const budget = guessCategory(heard, l.categories);
  const said = heard.toLowerCase();
  const named = ids.filter((id) => { const s = byId.get(id)?.s; return s && said.includes(s.merchant.toLowerCase()); });
  const fit = named.length ? named : budget ? ids.filter((id) => byId.get(id)?.s.categoryId === budget) : ids;
  return fit.length === 1 && byId.has(fit[0]) ? { id: fit[0], amount } : undefined;
}
