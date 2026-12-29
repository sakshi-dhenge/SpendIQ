import { rupees } from '../../core/format.ts';
import { isKnown, saidIn, type Said } from './numbers.ts';
import { ALL, EVERYDAY, familyOf, keyOf, told, type Fact, type Standing, type Unknown } from './meaning.ts';
import { bare, claimsIn, isName, LATER, monthKey, speaksOf, speaksOfEarlier, type Claim, type Is, type Names } from './reader.ts';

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
  /** Worked out for something that isn't so yet, and only proven for a sentence that supposes it too. */
  supposed: ReadonlySet<number>;
  /** The sentence is our own, made with the figures it says. What it supposes is worked out and stands nowhere else. */
  ours?: true;
};

/** What a word may be said of. "₹13,731 is left" is true of what is free, and "₹6,000 is left" never of a limit. */
const FITS: Partial<Record<Is, Is[]>> = {
  bank: ['bank'], overdrawn: ['overdrawn', 'short'],
  free: ['free', 'left', 'stays', 'keeps'], stays: ['stays', 'free', 'left', 'keeps', 'bank', 'saved'], short: ['short', 'over', 'overdrawn', 'to_go', 'diff'],
  left: ['left', 'free', 'stays', 'to_go', 'need'], over: ['over', 'short', 'overdrawn', 'diff'],
  spent: ['spent', 'usual', 'each', 'bill', 'owed', 'diff', 'heading', 'interest', 'saved', 'monthly', 'need'], limit: ['limit'], usual: ['usual', 'each', 'heading'],
  bill: ['bill', 'owed', 'spent', 'usual', 'monthly', 'each', 'interest'], owed: ['owed', 'bill', 'spent', 'interest', 'diff'], minimum: ['minimum'], pay: ['pay'],
  each: ['each', 'usual', 'spent', 'monthly', 'bill', 'keeps', 'diff'], suggested: ['suggested', 'each', 'spent', 'usual', 'bill', 'keeps', 'free', 'diff', 'to_go', 'saved', 'monthly'],
  monthly: ['monthly', 'bill', 'usual', 'keeps', 'each', 'to_go', 'pay', 'stays', 'spent', 'left', 'diff', 'suggested'],
  diff: ['diff', 'short', 'over', 'to_go', 'left', 'free', 'keeps', 'monthly'],
  target: ['target'], saved: ['saved', 'keeps', 'stays'], to_go: ['to_go', 'short', 'monthly'],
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

const near = (x: Said, f: { amount: number }) => isKnown(x, new Set([f.amount]));
/** "Bachenge" may be what is left, kept or stays, and never what a month takes. Only a plain "keeps" is said of a bill that stops. */
const KEPT: Is[] = ['keeps', 'free', 'stays', 'saved', 'left', 'to_go', 'diff'];
const fits = (c: Claim, f: Fact) => !c.is.length || c.is.some((is) => (is === 'keeps' && c.is.length > 1 ? KEPT : FITS[is])?.includes(f.is));
const inside = (of: string, subject: string) => of === subject || of.startsWith(`${subject}:`);
const subjectsOf = (c: Claim) => (c.of.length ? c.of : c.all && c.is.some((is) => SHARED.has(is)) ? [ALL] : []);
const isOf = (subjects: string[], f: Fact) => !subjects.length || !f.of || subjects.some((s) => inside(f.of!, s));
/** What was said is the very kind of figure, and not one that a word also fits. */
const same = (c: Claim, f: Fact) => c.is.some((is) => familyOf(is) === familyOf(f.is));

const WHOLE_OF: Partial<Record<Is, Is[]>> = { target: ['saved', 'to_go', 'spent'], limit: ['spent', 'left'], pay: ['stays', 'usual', 'bill', 'spent'], bank: ['free', 'owed', 'bill'], owed: ['bill', 'minimum'], bill: ['minimum'], usual: ['spent', 'usual'] };
/** "₹17,869 of the ₹19,600 you planned": the two are a part and its whole. */
const partOf = (c: Claim, f: Fact, p: Proof) => p.facts.some((x) => x.amount === c.pair!.value && (!x.of || !f.of || x.of === f.of || x.of === ALL) && (c.pair!.whole ? WHOLE_OF[f.is]?.includes(x.is) : WHOLE_OF[x.is]?.includes(f.is)));
/** Without a word for it, an amount is still understood in a row under a line that says it, as a part of its whole, or right beside whose it is. */
function plainly(c: Claim, f: Fact, p: Proof): boolean {
  if (c.lead?.length) return c.lead.some((is) => FITS[is]?.includes(f.is));
  if (c.pair) return partOf(c, f, p);
  if (STANDING.has(f.is) || c.has) return false;
  return /^(?:at|kind|small|skipped) /.test(f.of ?? '') || (f.is === 'spent' && !!f.month && f.month === c.month) || ((c.beside || c.row) && !!f.of && f.of !== ALL && subjectsOf(c).some((s) => inside(f.of!, s))) || ['each', 'diff', 'heading', 'suggested'].includes(f.is);
}

/** What is really so for what they claim, where that is known. */
function truthFor(c: Claim, p: Proof): Fact[] {
  const goals = new Set(p.facts.flatMap((f) => (f.is === 'target' && f.of ? [f.of] : [])));
  // With one goal, what is saved is saved for that.
  const subjects = subjectsOf(c).length ? subjectsOf(c) : goals.size === 1 && c.is.every((is) => GOAL.has(is)) ? [...goals] : [];
  const whose = (f: Fact) => (subjects.length ? !!f.of && subjects.some((s) => inside(f.of!, s)) : c.is.includes('usual') ? f.of === 'usual month' : c.is.every((is) => ONE.has(is)));
  return p.facts.filter((f) => same(c, f) && whose(f) && (!f.month || f.month === (c.month ?? monthKey(p.now))));
}
const unknownFor = (c: Claim, p: Proof) => p.unknown.find((u) => c.is.length > 0 && c.is.every((is) => u.is.includes(is) || u.is.includes(familyOf(is))) && (!u.of || c.of.includes(u.of)));
const dont = (u: Unknown) => `What they have there isn't known, because ${u.why}. Say so without an amount, and that ${u.settles} settles it.`;

export type Wrong = { said: Said; sentence: string; why: string; /** The one figure it should have been. */ truth?: Fact };
/** An amount that is there, in a sentence that doesn't say what it is in words we can read. Our own sentence for it takes the place. */
export type Vague = { sentence: string; said: Said; fact: Fact };
export type Judged = { bad: Wrong[]; /** What the amounts in it are. */ facts: Fact[]; vague: Vague[] };
/** `whole` is everything that says which month is meant: the answer and the question. */
export function judge(say: string, p: Proof, whole = say): Judged {
  const facts: Fact[] = [];
  const bad: Wrong[] = [];
  const vague: Vague[] = [];
  for (const c of claimsIn(say, p.names, p.now)) {
    // A number with no sign for rupees and no word for money beside it is a phone number, a year or a model.
    if (c.said.value === 0 || (!c.said.money && !c.is.length)) continue;
    if (p.ours && (c.supposed || !c.is.every((is) => STANDING.has(is)))) { const f = c.supposed ? undefined : p.facts.find((x) => x.amount === c.said.value && same(c, x) && isOf(subjectsOf(c), x)); if (f) facts.push(f); continue; }
    const wrong = (why: string) => { const so = truthFor(c, p).filter((f) => same(c, f)); bad.push({ said: c.said, sentence: c.sentence, why, ...(so.length === 1 && { truth: so[0] }) }); };
    const n = rupees(c.said.value);
    // "About ₹570" is ₹570 before it is ₹573, and theirs before nobody's.
    const far = (f: Fact) => Math.abs(f.amount - c.said.value) * 2 + Number(!f.of || !subjectsOf(c).some((s) => inside(f.of!, s)));
    const mine = p.facts.filter((f) => near(c.said, f)).sort((a, b) => far(a) - far(b));
    // A debt with no word for it is heard as money, whatever else the sentence says.
    const right = mine.filter((f) => (fits(c, f) || (!!c.pair && partOf(c, f, p))) && !(f.is === 'overdrawn' && !c.is.length && !LATER.test(c.sentence)));
    if (c.denied) {
      const so = right.find((f) => same(c, f));
      if (so) wrong(`${told(so)}, and you said that it isn't so.`);
      else if (!mine.length && !p.given.has(c.said.value) && !p.old.some((f) => near(c.said, f))) wrong(`No result says what ${n} is. Leave it out.`);
      continue;
    }
    if (right.length) {
      const own = right.filter((f) => isOf(subjectsOf(c), f));
      // A figure that names nobody proves nothing of somebody who is named.
      const exact = own.some((f) => (!c.is.length || same(c, f)) && (f.of || !subjectsOf(c).length) && (f.of !== EVERYDAY || subjectsOf(c).includes(EVERYDAY))) || (c.single && c.is.includes('spent')) || (c.loose && own.some((f) => f.of));
      const others = exact ? [] : truthFor(c, p);
      if (others.length) { wrong(`${told(right[0])}. For what you said it of: ${others.slice(0, 2).map(told).join('; ')}.`); continue; }
      const these = own.length ? own : right;
      const dated = (c.is.length ? c.is.some((is) => ['spent', 'left', 'over'].includes(is)) : !!c.month) && !LATER.test(c.sentence) && these.every((f) => f.month);
      const next = monthKey(p.now, -1);
      if (dated && c.month && c.month !== next && !these.some((f) => f.month === c.month)) { const so = truthFor(c, p); wrong(`${told(these[0])}, not in ${c.month}.${so.length ? ` For that month: ${so.slice(0, 2).map(told).join('; ')}.` : ''}`); continue; }
      if (dated && !c.month && !these.some((f) => f.month === monthKey(p.now) || speaksOf(whole, f.month!, p.now))) { wrong(`${told(these[0])}. Say which month that is.`); continue; }
      const elsewhere = subjectsOf(c).length > 0 && !own.length && !c.single && right.every((f) => f.of && !/^(?:at|kind|small|skipped) /.test(f.of));
      if (elsewhere && c.is.length) { wrong(`${told(right[0])}, and nothing of what you named.`); continue; }
      const sum = c.most && these.find((f) => p.facts.filter((x) => x.of?.startsWith(`${f.of}:`)).length > 1);
      if (sum && !these.some((f) => f !== sum && f.of !== sum.of)) { wrong(`${told(sum)}, all of them together and not one.`); continue; }
      const fact = these.find((f) => c.is.includes(f.is)) ?? these[0];
      facts.push(fact);
      if (!p.ours && (!c.is.length || (c.loose && ((c.has && STANDING.has(fact.is)) || (c.is[0] === 'monthly' && WHOLE_MONTH.has(fact.is))))) && !p.supposed.has(c.said.value) && !p.given.has(c.said.value) && !LATER.test(c.sentence) && !(own.some((f) => plainly(c, f, p)) && !elsewhere)) vague.push({ sentence: c.sentence, said: c.said, fact });
      continue;
    }
    const unknown = unknownFor(c, p);
    if (p.given.has(c.said.value) || [...p.given].some((x) => near(c.said, { amount: x }))) {
      if (c.supposed || c.earlier || !c.is.length || !c.is.every((is) => STANDING.has(is))) continue;
      if (unknown) { wrong(dont(unknown)); continue; }
      const so = truthFor(c, p);
      if (so.length) wrong(`${n} is not that. ${so.slice(0, 2).map(told).join('; ')}.`);
      continue;
    }
    if (c.supposed && p.supposed.has(c.said.value)) continue;
    if (c.earlier && p.old.some((f) => near(c.said, f))) continue;
    if (unknown) { wrong(dont(unknown)); continue; }
    const so = truthFor(c, p).filter((f) => !near(c.said, f));
    const then = so.length ? `; ${so.slice(0, 2).map(told).join('; ')}` : '';
    if (mine.length) { wrong(`${told(mine[0])}, not what you said${then}.`); continue; }
    const old = p.old.find((f) => near(c.said, f));
    if (old) { const change = p.changed.find((x) => keyOf(x.was) === keyOf(old)); wrong(`${n} was said earlier and no longer holds${change?.now ? `. Now ${told(change.now)}` : then}.`); continue; }
    wrong(`No result says what ${n} is${then}. Leave it out, or say that you don't know it.`);
  }
  return { bad, facts, vague };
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
const GROUPS: Record<string, string[]> = { cards: ['card', 'cards', 'credit card', 'कार्ड', 'कार्डवर', 'कार्डचं'], loan: ['emi', 'emis', 'loan', 'loans', 'ईएमआई', 'ईएमआय', 'लोन', 'कर्ज'], rent: ['rent', 'kiraya', 'किराया', 'किराए', 'भाडं', 'भाडे'] };
export function namesOf(facts: Fact[]): Names {
  const out = new Map<string, string>(Object.entries(GROUPS).flatMap(([of, words]) => (facts.some((f) => f.of && inside(f.of, of)) ? words.map((x): [string, string] => [x, of]) : [])));
  const twice = new Set<string>();
  for (const f of facts) if (f.of && f.of !== ALL) for (const x of f.names ?? []) {
    const name = bare(x).trim();
    const had = out.get(name);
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
    for (const is of kinds) out.facts.push({ amount: c.said.value, is, ...(c.of.length === 1 && { of: c.of[0] }), ...(c.month && { month: c.month }) });
  }
  return out;
}
export const amountsOf = (text: string) => saidIn(text).filter((x) => x.money);

const FOLLOWS = /^\W*(?:that|this|it|its|so|these|those|they|which|because|yeh?|woh?|isse|isliye|to|yaani|यह|ये|वह|वे|इस|उस|इसलिए|तो|यानी|हे|ते|हा|ही|त्या|या|म्हणून)(?![\p{L}\p{M}])/iu;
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
