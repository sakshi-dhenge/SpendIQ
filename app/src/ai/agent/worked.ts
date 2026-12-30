import { ALL, EVERYDAY, type Fact } from './meaning.ts';
import type { Is } from './reader.ts';

/**
 * An amount he worked out himself from others in the same answer. It holds when the arithmetic is right, the words say the operation,
 * and the parts may be put together that way: what is owed with what is owed, and a need less what they have.
 */

/** The meaning of an amount that no figure of ours stands behind. */
export const WORKED = 'worked out';
const SAID = 'said';
/** An amount of theirs or of a page, which can be added to anything of one kind and taken from what they have. */
export const saidPart = (amount: number): Fact => ({ amount, is: 'need', of: `${SAID} ${amount}` });

type Kind = 'owed' | 'keeps' | 'spent' | 'usual' | 'saved';
const KIND: Partial<Record<Is, Kind>> = { bill: 'owed', owed: 'owed', need: 'owed', to_go: 'owed', monthly: 'owed', keeps: 'keeps', spent: 'spent', usual: 'usual', saved: 'saved' };
const isSaid = (f: Fact) => !!f.of?.startsWith(`${SAID} `);
/** Figures that hold others of their kind, so adding one to another would count something twice. */
const WIDE = new Set<string | undefined>([undefined, ALL, EVERYDAY, 'regular', 'usual month', 'ways', 'skipped', 'anyway', 'plan', 'promised', 'wallets', 'what if', 'small', 'unsorted', WORKED]);
/** The subscriptions are called like the plan for a month, and only that one holds everything else. */
const wide = (f: Fact) => WIDE.has(f.of) && !(f.of === 'plan' && KIND[f.is] === 'owed');
const sort = (f: Fact) => /^(?:at|kind|small|skipped|plan) /.exec(f.of ?? '')?.[0] ?? '';
const cards = (f: Fact) => !!f.of?.startsWith('cards');
function overlap(a: Fact, b: Fact): boolean {
  if (isSaid(a) || isSaid(b)) return a.amount === b.amount;
  if (a.of && b.of && (a.of === b.of || a.of.startsWith(`${b.of}:`) || b.of.startsWith(`${a.of}:`))) return true;
  // What is on a card was bought already, and a regular payment or a budget's need is still to come.
  if (KIND[a.is] === 'owed' && cards(a) !== cards(b)) return false;
  if (a.is !== b.is && [a.is, b.is].includes('need')) return false;
  return wide(a) || wide(b) || (KIND[a.is] !== 'owed' && sort(a) !== sort(b)) || (!!a.month && !!b.month && a.month !== b.month && a.of === b.of);
}
/** A payment that comes every month by itself. */
const REGULAR = /^(?:loan|invest|plan|insurance|rent|regular|usual month)(?:$|:)/;
/** Some of the parts, added up. Each row is one amount with everything it may be. */
function adds(rows: Fact[][], least: number, hits: (sum: number) => boolean, kinds?: Kind[]): Kind | undefined {
  const go = (from: number, had: Fact[], sum: number): Kind | undefined => {
    const kind = had.map((f) => (isSaid(f) ? undefined : KIND[f.is])).find((k) => k);
    if (had.length >= least && hits(sum) && (kind || had.length === 1)) return kind ?? 'owed';
    if (had.length === 5) return undefined;
    for (let i = from; i < rows.length; i++) for (const f of rows[i]) {
      const k = KIND[f.is];
      // What they need and what is saved make no amount together.
      if (f.is === 'saved' ? had.some(isSaid) : isSaid(f) && had.some((h) => h.is === 'saved')) continue;
      if (!k || (kinds && !kinds.includes(k)) || (kind && !isSaid(f) && k !== kind) || had.some((h) => overlap(h, f))) continue;
      const found = go(i + 1, [...had, f], sum + f.amount);
      if (found) return found;
    }
    return undefined;
  };
  return go(0, [], 0);
}

const B = String.raw`(?<![\p{L}\p{M}])`;
const E = String.raw`(?![\p{L}\p{M}])`;
const ADDED = new RegExp(String.raw`${B}(?:together|both|total|totals|altogether|combined|in all|adds? up|add up to|comes? to|sum|plus|dono|milakar|mila ke|kul|jod\w*|donhi|milun|दोनों|मिलाकर|कुल|जोड\S*|दोन्ही|मिळून|एकूण)${E}|[=+]`, 'iu');
const HALF = new RegExp(String.raw`${B}(?:half|halved?|halving|aadh\w*|आध[ाेी]|निम्म\S*|अर्ध\S*)${E}`, 'iu');
const APART = new RegExp(String.raw`${B}(?:short|gap|missing|more|less|fewer|needs?|kam|kami|zyada|jyada|jast|chahiye|कम|कमी|ज्यादा|जास्त|चाहिए|अंतर|हवे\S*)${E}`, 'iu');
const STAYING = new RegExp(String.raw`${B}(?:left|leav(?:es?|ing)|remain\w*|stays?|still|rest|bach\w*|baa?ki|ur(?:tat|til|el)|rah\w*|बच\S*|बाकी|उर\S*|शिल्लक|राह\S*|रह\S*)${E}|-`, 'iu');
const LEAVING = new RegExp(String.raw`${B}(?:leav(?:es?|ing)|bach\w*|ur(?:tat|til|el)|बच\S*|उर\S*)${E}`, 'iu');
const REST = new RegExp(String.raw`${B}(?:the rest|baa?ki|बाकी|उरलेल\S*)${E}`, 'iu');
const CARD = new RegExp(String.raw`${B}(?:bills?|cards?|बिल\S*|कार्ड\S*)${E}`, 'iu');
const A_MONTH = /\b(?:a|per|every|each) month\b|\bmonthly\b|\bhar mah?ine\b|\bmah?ine (?:ke|ka|ki|mein)\b|हर महीने|प्रति माह|दर महिन्याला|महिन्याला/iu;
const MONTHS = /(\d+)[\s-]*(?:months?|mah?ine|mah?ina|महीन\S*|महिन\S*)/giu;
const A_YEAR = /\b(?:a|one|per) year\b|\bek saal\b|एक साल|साल भर|वर्षभर|एका वर्षा/iu;

const RESERVE = /reserve|emergency|cushion|safety|rainy day|रिजर्व|रिज़र्व|इमरजेंसी|राखीव|आपत्काल/iu;
const COUNT: Record<string, number> = { two: 2, three: 3, four: 4, five: 5, six: 6, do: 2, teen: 3, chaar: 4, char: 4, paanch: 5, chhe: 6, दो: 2, दोन: 2, तीन: 3, चार: 4, पांच: 5, पाच: 5, छह: 6, सहा: 6 };
const SO_MANY = /(?<![\p{L}\p{M}\d.,₹])(\d+|two|three|four|five|six|do|teen|chaa?r|paanch|chhe|दो|दोन|तीन|चार|पांच|पाच|छह|सहा)[\s-]+(?:\p{L}+ )?(?:months?|mah?in\w*|महीन\S*|महिन\S*)/giu;
const [GAPS, RESTS, FREED, BY_MONTH, HALVED]: Set<Is>[] = [new Set(['short', 'to_go', 'diff', 'over']), new Set(['left', 'stays', 'keeps']), new Set(['left', 'stays', 'keeps', 'free']), new Set(['monthly', 'each', 'keeps', 'to_go', 'bill', 'spent', 'saved']), new Set(['keeps', 'monthly', 'left', 'spent', 'each', 'free'])];
const OF_KIND: Record<Kind, Set<Is>> = { owed: new Set(['bill', 'owed', 'to_go', 'spent', 'monthly']), keeps: new Set(['keeps', 'monthly', 'free']), spent: new Set(['spent']), usual: new Set(['usual', 'spent', 'monthly']), saved: new Set(['saved', 'keeps']) };

type Asked = { is: Is[]; /** Amounts they named, in this chat. */ asked: number[]; sentence: string; /** It speaks of what comes after something is paid or given. */ later: boolean; /** Whether an amount is the one that was said, to the rupee or honestly rounded. */ hits: (n: number) => boolean; /** The other amounts of the answer. */ rows: Fact[][]; /** Everything that is known, for the half of something. */ facts: Fact[]; /** The answer with the question, where the number of months stands. */ whole: string };
/** What a derived amount is, or undefined when nothing proves it. */
export function worked({ is, asked, sentence, later, hits, rows, facts, whole }: Asked): Fact | undefined {
  const may = (all: Set<Is>) => !is.length || is.some((x) => all.has(x));
  const out = (kind: Is, amount = 0): Fact => ({ amount, is: kind, of: WORKED });
  if (ADDED.test(sentence)) { const kind = adds(rows, 2, hits); if (kind && may(OF_KIND[kind])) return out(kind === 'owed' ? 'bill' : kind); }
  // "₹9,570 must be paid: the bill of ₹6,320, …": bills that are named add up without a word for it.
  else if (!is.includes('usual') && may(OF_KIND.owed) && adds(rows, 2, hits, ['owed'])) return out('bill');
  const all = rows.flat();
  for (const have of all.filter((f) => ['bank', 'free', 'saved', 'stays'].includes(f.is))) {
    // "₹3,220 more for the full bill": the card's bill is meant without its amount.
    if (APART.test(sentence) && CARD.test(sentence) && may(GAPS) && facts.some((f) => f.is === 'bill' && cards(f) && hits(f.amount - have.amount))) return out('short');
    // The regular payments are out of what stays of a month already.
    const others = have.is === 'stays' ? rows.map((row) => row.filter((f) => !REGULAR.test(f.of ?? ''))) : rows;
    const less = (sum: (n: number) => number) => adds(others, 1, (n) => sum(n) > 0 && hits(sum(n)), have.is === 'saved' ? ['owed'] : ['owed', 'usual']);
    if (APART.test(sentence) && may(GAPS) && less((n) => n - have.amount)) return out('short');
    // "You can lend ₹13,731. The rest, ₹6,269": of what they asked for.
    if (have.is === 'free' && REST.test(sentence) && may(GAPS) && asked.some((n) => n > have.amount && hits(n - have.amount))) return out('short');
    if (have.is === 'saved' || !STAYING.test(sentence)) continue;
    if (have.is === 'free' || have.is === 'stays' ? may(FREED) : later && (may(RESTS) || is.includes('bank'))) { if (less((n) => have.amount - n)) return out(have.is === 'free' ? 'free' : 'stays'); }
  }
  // "A ₹899 order would leave ₹751" of what a budget has left, whether or not that amount stands there too.
  if (LEAVING.test(sentence) && may(RESTS)) for (const f of facts) if (f.is === 'left' && rows.some((row) => row.some((x) => (isSaid(x) || ['spent', 'each'].includes(x.is)) && x.amount < f.amount && hits(f.amount - x.amount)))) return out('left');
  // The rest of a bill after its minimum, or after what they said they pay of it.
  if (STAYING.test(sentence) && may(new Set(['left', 'stays', 'bill', 'owed', 'to_go', 'keeps', 'interest']))) for (const f of [...all, ...facts.filter((x) => x.is === 'bill')]) if (['bill', 'owed', 'target'].includes(f.is) && all.some((x) => (isSaid(x) || (x.is === 'minimum' && x.of === f.of)) && x.amount < f.amount && hits(f.amount - x.amount))) return out('bill');
  if (APART.test(sentence) && may(new Set(['diff', 'short', 'over', 'spent']))) for (const f of all) if (['spent', 'usual'].includes(f.is) && all.some((x) => (x.is === f.is || (['spent', 'usual'].includes(x.is) && !!x.of && x.of === f.of)) && x.amount !== f.amount && (x.of === f.of || x.month === f.month) && hits(Math.abs(f.amount - x.amount)))) return out('diff');
  if (A_MONTH.test(sentence) && may(BY_MONTH)) {
    const months = [...[...whole.matchAll(MONTHS)].map((m) => Number(m[1])), ...(A_YEAR.test(whole) ? [12] : [])].filter((n) => n > 1);
    if (all.some((f) => (isSaid(f) || ['to_go', 'target', 'owed', 'bill'].includes(f.is)) && months.some((n) => hits(f.amount / n)))) return out('monthly');
  }
  // Their own "₹2,000 more every month", for a year of it.
  if (A_YEAR.test(sentence) && asked.some((n) => hits(n * 12))) return out('keeps');
  // Twelve times what a month takes or keeps, for a year of it.
  if (A_YEAR.test(sentence) && (!is.length || is.some((x) => ['keeps', 'monthly', 'bill', 'spent', 'saved', 'diff'].includes(x))) && [...all, ...facts].some((f) => ['monthly', 'bill', 'keeps', 'interest'].includes(f.is) && !f.year && !cards(f) && hits(f.amount * 12))) return out('keeps');
  if (HALF.test(sentence) && may(HALVED) && facts.some((f) => ['spent', 'usual'].includes(f.is) && (hits(Math.floor(f.amount / 2)) || hits(Math.ceil(f.amount / 2))))) return out('keeps');
  return undefined;
}
/** "₹64,806 as a reserve, three usual months": so many times what a month takes, with the number of months said. */
export function soManyMonths(sentence: string, whole: string, facts: Fact[], hits: (n: number) => boolean): Fact | undefined {
  if (!RESERVE.test(sentence)) return undefined;
  const months = facts.filter((f) => f.is === 'usual' && (f.of === 'usual month' || !f.of)).map((f) => f.amount);
  return [...whole.matchAll(SO_MANY)].some((m) => { const n = Number(m[1]) || COUNT[m[1].toLowerCase()]; return n > 1 && months.some((x) => hits(x * n)); }) ? { amount: 0, is: 'suggested', of: WORKED } : undefined;
}
