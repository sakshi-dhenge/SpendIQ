import { current } from '../../core/about.ts';
import { readAnything } from '../../core/aboutTell.ts';
import { answer, stepLine, type AskRoute } from '../../core/ask.ts';
import { bookOf } from '../../core/book.ts';
import { rupees } from '../../core/format.ts';
import { categoryState, dayKey, goalsOf, MOST_GOALS } from '../../core/money.ts';
import { moneyNow } from '../../core/moneyNow.ts';
import { usualPay } from '../../core/pay.ts';
import { askedLang, goesOn, needsAsking, replyLang, typedIn } from '../../core/replyLang.ts';
import { draw, leading, sameMoney, type Drawn, type Look, type Screen } from '../../core/screen.ts';
import { isLater, stopOf } from '../../core/langs.ts';
import type { Lang } from '../../core/types.ts';
import { digits, pastIn, spelled } from '../../core/when.ts';
import { accountCopy } from '../../i18n/accounts.ts';
import { agentCopy } from '../../i18n/agent.ts';
import { changedCopy } from '../../i18n/changed.ts';
import { sameAsked } from '../../i18n/asks.ts';
import { cantCopy } from '../../i18n/cant.ts';
import { languageCopy } from '../../i18n/language.ts';
import { hasWords, loadWords } from '../../i18n/load.ts';
import { mailCopy } from '../../i18n/mail.ts';
import { monthlyCopy } from '../../i18n/monthly.ts';
import { scopeCopy } from '../../i18n/scope.ts';
import { leadingText, wordsFor } from '../../i18n/screen.ts';
import { categoryWords } from '../../i18n/words.ts';
import { coach } from '../../services/coach.ts';
import type { Failed, Trouble } from '../../services/live.ts';
import { askedFor, asksSave, GOAL, namesIn as subjectsIn } from '../../services/asked.ts';
import { saysPaid } from '../../services/paid.ts';
import { EATS_OUT, guessCategory, itemIn, numberWord, saidPrices, tokens } from '../../services/parse.ts';
import { readScreen } from '../../services/screenRead.ts';
import { useAbout } from '../../state/about.ts';
import { useChats } from '../../state/chats.ts';
import { useDid, world } from '../../state/did.ts';
import { useJobs } from '../../state/jobs.ts';
import { now } from '../../state/store.ts';
import { unmask } from '../names.ts';
import { briefFor, mask, monthFor, requestFor, resultOut, type Month } from '../outbound.ts';
import { checkTold } from '../told.ts';
import { MOST, type Brief } from '../wire.ts';
import { check, claims, leaves, UNDONE, UNFINISHED } from './check.ts';
import { andWeekend, asksWhySo, asksFromGoal, asksGoalMonth, asksNextRisk, asksWait, dearText, asksTodayRoom, asksUnseen, newGoalIn, saysPayCame, thenChange } from './further.ts';
import { decidingOn, keep, namesIn, nextId, type Made, type Talk, type ToolCtx, type World } from './context.ts';
import { boughtIt, droppedIt, letsGo, newPrice, nextMonthInstead, onEmi, samePlan, goesAhead } from './deciding.ts';
import { aboutIt, againstThat, amendIn, askedBefore, bigOnes, budgetOfIt, earlierIn, keptInYear, onward, removeIn, splitAgain, backIn, underIn, withTheirName } from './followUps.ts';
import { evidence, sameStamp, stampOf, type Stamp } from './evidence.ts';
import { RENT_HIGH } from './extra.ts';
import { clauseOf, plainer, type Voice } from './clauses.ts';
import { amountsOf, broken, follows, judge, without, type Proof, type Wrong } from './proof.ts';
import { meaning } from './switch.ts';
import { couldBeBetter } from './better.ts';
import { numbersOf } from './numbers.ts';
import { noticedIn, openerIn, type Noticed } from './opener.ts';
import { cardRead } from './cardFacts.ts';
import { monthlyRead } from './monthly.ts';
import { focusGoal, goalsAsked } from './namedGoals.ts';
import { goalPart, goalRead } from './goalFacts.ts';
import { knownFirst } from './known/tool.ts';
import { inLetters, lineInLetters } from './letters.ts';
import { keepRead } from './keepBack.ts';
import { rememberComing } from './coming.ts';
import { MEMBERSHIP } from './open.ts';
import { rightDays } from './likely.ts';
import { weeklyOf, withWeek } from './next.ts';
import { asksItsCost, inLines, inVerse, sendsMoney } from './visit.ts';
import { goesOnFrom, suppose, SUPPOSED, supposesNoPay } from './suppose.ts';
import { thatOne } from './thatOne.ts';
import { ASKS, ifLimitIn, limitAgain, limitIn, paymentIn, paymentsIn, saysUndo, skipIn, tellMeIn } from './payments.ts';
import { factIn, factRead, ifLimitAnswer, reads as readsOf } from './plainFacts.ts';
import { aboutApp, cantIn, meaningIn, onlineIn, plainWords, PRICES } from './plainWords.ts';
import { biggestBill, remindBill, stopIt } from './bills.ts';
import { remindIn } from './remind.ts';
import { acts, excludedPayee, phoneReads, weekdayLook, withoutAmount, type Read } from './phone.ts';
import { aimsAt, asksBoth, asksPlan, emiIn, hintsFor, withBrief, MEANING, mostLeft, needsIn, pricedThing, readStatus, TEACHES, named, nearest, plainly, plansOne, spendsLess, tellsSpending, together, trusted } from './hints.ts';
import { comesOnce, TEACHES_ME } from './extra.ts';
import { quitsIn } from './sudden.ts';
import { asksPayday, buysWithIt, givesBack, saysLaidOff, withoutPayRead } from './owes.ts';
import { drawnAs, isEmpty, picturesFor } from './pictures.ts';
import { asksFalse, halfHis, HELPLINES, hidesIncome, isScam, notHis, speaksOfDying } from './scope.ts';
import type { Left } from './holds.ts';
import { argsProblem, mended } from './tools.ts';
import { bare, claimsIn, monthKey, speaksOfEarlier } from './reader.ts';
import { told as factSaid, type Fact } from './meaning.ts';
import { drawnFor, lookCard } from './tools/look.ts';
import { amend, isSomebody, logTogether, putUnder, rememberTold, remove, skipped } from './tools/do.ts';
import { TOOL } from './tools/index.ts';
import { canPay } from './tools/status.ts';
import type { Before, Call, Card, Final, How, Kind, Reply, Request, Result, Step, ToolName, Turn, Working } from './types.ts';
import { canTakeBack, takeBack } from './undo.ts';
import { historySheet } from './history.ts';
import { mapOf } from './map.ts';
import { askedSheet } from './months.ts';
import { moneyOut, sheetOf } from './sheet.ts';
import { shownAgain, wishIn, type Wish } from './wishes.ts';
import { aloudOf, plainOf, tidy, tidied } from './words.ts';

/**
 * One question from beginning to end. The phone reads it first and looks up what it is sure of, so that most questions need the
 * model once. The model chooses any other tools, the phone runs them, and it goes round until there is an answer. Whatever
 * fails, what the phone worked out is still there to say.
 */

export { newTalk, refresh, type Talk } from './context.ts';
export type { Noticed } from './opener.ts';
export type AgentCtx = {
  talk: Talk;
  lang: Lang;
  /** They agreed that Sarvam may see their payments. */
  ai: boolean;
  upi?: string;
  /** For tests. Left out, it is everything the app knows right now. */
  ledger?: () => World;
  now?: () => Date;
};
export type On = { working(w: Working): void };
const ROUNDS = 3;
const ALL_MS = 14_000;
const STAND_IN_MS = 75_000;
/** With less than this left, a second try at the sentence would only make them wait. */
const REPAIR_MS = 2500;
/** A wrong amount is worth the wait: whatever was left, a repair gets this long. So the longest answer takes `ALL_MS` and this. */
const MEND_MS = 8000;
/** Somebody asked in a language whose words aren't on this phone yet. After this his answer comes with English around it. */
const WORDS_MS = 1500;
const KEPT = 600;
const MOST_KNOWN = 8;
/** The server refuses a longer line. */
const KNOWS_LONG = 160;
/** A number of theirs, or a day. A helpline's is neither. */
const numbersSaid = (say: string) => [...numbersOf([say])].some((n) => !HELPLINES.includes(n));
const PICTURES = 2;
const MOST_BASIS = 6;
const MOST_RESULT = 3000;
const MOST_STEPS = 6;

const ledgerNow = (): World => ({ ...world(), watches: useJobs.getState().watches });
const newId = () => `t${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
/** Changes, and what is only there to tap: the phone reads these for sure and answers them alone. */
const logs = (x: Read) => x.name === 'do' && (x.args as { what?: string }).what === 'log';
/** "Diye the", "did I give", "remember I paid". */
const RECALLS = /\b(?:diy[aei]|di|kiy[aei]|kar[ae]?|bhej[aei]\w*|liy[aei]|le|chuka\w*)\s+th[aei]\b.*(?:[?？]|\byaa?d\b)|\bremember\b.*\b(?:gave|paid|sent|lent)\b|(?:दि[यए]\S*|कि[यए]\S*|भेज\S*|लि[यए]\S*)\s+थ\S*.*(?:[?？]|याद)|(?:दिले|भरले|पाठवले)\s+होते.*(?:[?？]|आठव)/i;
/** "If I give him 5,000 how much is left", "3000 ka jacket liya to kitna bachega": the one amount they suppose is gone. */
const SUPPOSES = /(?:\bif\b|\bagar\b|\bafter (?:i |giving|paying|buying|spending)|\b(?:diy[aei]|de du|liy[aei]|le lu|kiy[aei]|kharid\w*|khareed\w*|bhej\w*) to+h?\b|अगर|जर(?![\p{L}\p{M}])|(?:दि|लि|कि)[यए]\S* तो).*(?:\bleft\b|\bremain\w*|\bbach\w*|\bura?(?:el|til)\w*|बच|उर(?:ेल|तील|तात))/iu;
const OF_A_MONTH = /\b(?:salary|pay|income|budget|limit|month|mahin\w*|emi|sip|bill)\b|सैलरी|पगार|बजट|बजेट|महीन|महिन/i;
function supposesSpending(heard: string): number | undefined {
  const [one, more] = saidPrices(heard).filter((n) => n >= 100);
  return one && !more && SUPPOSES.test(heard) && !OF_A_MONTH.test(heard) ? one : undefined;
}
const AT_ONCE = new Set<AskRoute['kind']>(['log', 'plan', 'move', 'quiet', 'shop', 'price', 'did', 'about']);
/** Drawable again from its own words: a sum of earlier results and picked payments are not. */
const classic = (l: Look) => l.as !== 'sum' && l.as !== 'picked' && l.as !== 'repeats' && l.as !== 'odd' && l.as !== 'months' && l.as !== 'forecast';

type Ran = { call: Call; made: Made; said: Result; stamp: Stamp };
/** Two amounts of one result, added: "Swiggy and Zomato together". The phone has checked that sum by finding it. */
const pairsIn = (text: string): string[] => {
  const amounts = [...new Set((text.match(/₹\s?\d[\d,]*/g) ?? []).map((x) => Number(x.replace(/\D/g, ''))))].filter((n) => n >= 100).slice(0, 12);
  return amounts.flatMap((a, i) => amounts.slice(i + 1).map((b) => `₹${a + b}`));
};

const POINTS_BACK = /\b(?:that|this|it|wo|woh|ye|yeh|te|he)\b|(?:वो|वह|यह|ये|ते|हे)(?![\p{L}\p{M}])/iu;
/**
 * He is shown what there is to look up and no figure, and answers from what he looked up. Off is the way before it, which pasted a sheet
 * of figures. It answered twice as many questions wrongly, and stays only until nothing is left that needs it.
 */
const LOOKS = process.env.EXPO_PUBLIC_LOOKS !== 'off';
class Round {
  readonly ran: Ran[] = [];
  readonly steps: Step[] = [];
  readonly done = new Set<string>();
  /** Results that were only looked up in case. They are for the model, and never stand in for an answer. */
  readonly guessed = new Set<string>();
  readonly started = Date.now();
  readonly id = newId();
  last?: true;
  /** Time added for a repair. */
  more = 0;
  failures = 0;
  /** Why no answer came: the server's own reason, or the time was up. */
  why?: Trouble | 'late';
  readonly heard: string;
  readonly ctx: AgentCtx;
  readonly on: On;
  readonly signal: AbortSignal;
  readonly spoken: boolean;
  readonly goals: ReturnType<typeof goalsAsked>;
  readonly l: World;
  readonly at: Date;
  readonly lang: Lang;
  /** They typed Hindi or Marathi in English letters, so what the phone says is written that way too. */
  readonly typed: boolean;
  /** What a question in English letters is typed in, when only the server could tell. */
  typedAs?: Lang;
  readonly noticed?: Noticed;
  brief?: Brief;
  /** How their money stands, as he read it last. */
  money: string[] = [];
  /** What there is to look up, by name. */
  map?: string[];
  /** What kind of question it is. */
  kind?: Kind;
  sum?: string;
  /** What the payments of whoever they named add up to. */
  named: Fact[] = [];
  early?: Turn;
  /** How they want to see it, read from their own words. */
  wish?: Wish;
  /** What they asked in plain English, when it was in another language and the phone couldn't read it. */
  plain?: string;
  constructor(heard: string, ctx: AgentCtx, on: On, signal: AbortSignal, spoken = false, noticed?: Noticed) {
    this.heard = heard; this.ctx = ctx; this.on = on; this.signal = signal; this.spoken = spoken; this.noticed = noticed;
    const ledger = withPay((ctx.ledger ?? ledgerNow)(), (ctx.now ?? now)());
    this.goals = goalsAsked(heard, ledger);
    this.l = focusGoal(ledger, this.goals?.length === 1 ? this.goals[0] : undefined);
    this.at = (ctx.now ?? now)();
    // "Only in English, please" holds until they ask for another.
    ctx.talk.lang = askedLang(heard) ?? ctx.talk.lang;
    const lang = ctx.talk.lang ?? (heard ? replyLang(heard, ctx.lang) : ctx.lang);
    const typed = lang === 'en-IN' && !ctx.talk.lang && heard ? typedIn(heard, ctx.talk.turns.at(-1)?.heard) : undefined;
    this.typed = !!typed;
    this.lang = typed ?? lang;
    if (lang === 'en-IN' && !typed && heard) this.typedAs = ctx.talk.lang ?? (goesOn(heard) ? ctx.talk.typedAs : undefined);
  }
  /** The language the model is told to answer in. It writes Hindi in English letters by itself. */
  get told(): Lang { return this.typed ? this.ctx.lang : this.lang; }
  get talk() { return this.ctx.talk; }
  get left() { return (coach.standIn?.() ? STAND_IN_MS : ALL_MS) + this.more - (Date.now() - this.started); }

  /** Everything he may quote. */
  known(): { known: Set<number>; given: Set<number> } {
    const said = [this.heard, ...(this.plain ? [this.plain] : []), ...this.talk.turns.map((t) => t.heard)];
    const web = (r: Ran) => r.call.name === 'web' || r.call.name === 'shops' || r.call.name === 'known';
    const pages = this.ran.filter(r => !r.made.failed && web(r)).map((r) => r.said.text);
    const found = this.ran.filter((r) => !r.made.failed && !web(r)).map((r) => r.said.text);
    const given = numbersOf([...said, ...pages]);
    for (const s of said) for (const n of [...saidPrices(s), ...tokens(digits(s).toLowerCase()).flatMap((w) => numberWord(w) ?? [])]) given.add(n);
    const own = numbersOf([...found, ...(meaning.on ? [] : found.flatMap(pairsIn)), JSON.stringify(this.brief ?? {}), ...this.money, ...[...this.talk.saw.values()].flat().map((r) => r.text)]);
    // What he said himself proves nothing. `evidence.ts` looks up again what it was about.
    const known = new Set([...given, ...own, ...(meaning.on ? this.talk.turns.flatMap((t) => (t.said ?? []).map((f) => f.amount)) : numbersOf(this.talk.turns.map(t => t.say)))]);
    return { known, given };
  }
  /** Their money after what was done for this question, where `l` is what it began with. */
  now(): World { return withPay(this.ctx.ledger ? this.ctx.ledger() : ledgerNow(), this.at); }
  toolCtx(id: string): ToolCtx {
    return { id, l: this.now(), now: this.at, lang: this.lang, heard: this.plain ?? this.heard, earlier: englishOf(this.talk, this.talk.turns.at(-1)), talk: this.talk, signal: this.signal, ...this.known(),
      ...(this.ctx.upi && { upi: this.ctx.upi }), spoken: this.spoken, done: this.done };
  }
  /** What he is doing, with what he found so far under it. */
  works(tool: ToolName, line: string) { this.on.working({ tool, line: this.typed ? lineInLetters(line, this.lang) : line, done: howOf(this, false).did.map((x) => x.line), ...(this.early && { early: this.early }) }); }
  /** Keeps what a call gave. Its text is masked here, whichever tool wrote it. */
  take(call: Call, made: Made): Result {
    let text: string;
    try { text = resultOut(made.text, this.l.spends, this.talk.names).slice(0, MOST_RESULT) || 'Nothing.'; } catch { text = 'It is on their screen, and can\'t be told to you.'; }
    const said = { id: call.id, text };
    this.ran.push({ call, made, said, stamp: stampOf(this.now(), this.at) });
    if (made.card) keep(this.talk, made.card);
    if (made.value !== undefined) this.talk.values.set(call.id, made.value);
    else if ('value' in made) this.talk.values.delete(call.id);
    if (made.rows) this.talk.rows.set(call.id, made.rows);
    return said;
  }
  async phone(reads: Read[]): Promise<Step> {
    const step: Step = { calls: [], results: [] };
    for (const read of reads) {
      const id = nextId(this.talk);
      const made = await read.run(this.toolCtx(id)).catch((e: unknown): Made => { console.warn('A look failed', e); return { text: 'It could not be read.', failed: true }; });
      const call: Call = { id, name: read.name, args: masked(read.args, this) };
      if (read.guess) this.guessed.add(id);
      step.results.push(this.take(call, made));
      step.calls.push(call);
    }
    return step;
  }
}

/** A call as the server may see it again, whoever wrote it: the model has tags for names, and the phone's own reading has the names. */
function masked(args: unknown, r: Round): unknown {
  if (typeof args === 'string') return resultOut(args, r.l.spends, r.talk.names);
  if (Array.isArray(args)) return args.map((x) => masked(x, r));
  return args && typeof args === 'object' ? Object.fromEntries(Object.entries(args).map(([k, v]) => [k, masked(v, r)])) : args;
}

/** The month as it was when they began to talk, until a payment, a budget or the goal changes. */
function monthOf(r: Round): Month {
  const { l, at, talk } = r;
  const of = [l.spends, l.categories, l.skips, l.goal, l.otherGoals, dayKey(at)];
  if (!talk.month || of.some((x, i) => x !== talk.month!.of[i])) talk.month = { of, made: monthFor(l, at, talk.names) };
  return talk.month.made;
}
function beforeOf({ talk, l, at }: Round): Before[] {
  return talk.turns.slice(-4).map((t, i, all): Before => {
    // After anything changed, what was found then may be old, so it has to be looked up again.
    const saw = i >= all.length - 2 && (!meaning.on || sameStamp(talk.stamps.get(t.id), stampOf(l, at))) ? talk.saw.get(t.id) : undefined;
    const say = resultOut(plainOf(t.say) || t.cards.map((c) => (c.is === 'done' ? c.line : '')).join(' '), l.spends, talk.names).slice(0, 800);
    return { heard: t.heard && mask(t.heard, l.spends, talk.names), say, ...(!LOOKS && saw?.length && { saw }) };
  });
}

/** Undefined when the time is up, they moved on or the server failed. */
async function inTime<T>(r: Round, ms: number, run: (signal: AbortSignal) => Promise<T>): Promise<T | undefined> {
  if (r.signal.aborted || ms <= 0) return undefined;
  const stop = new AbortController();
  const end = () => stop.abort();
  r.signal.addEventListener('abort', end);
  const timer = setTimeout(end, ms);
  try {
    // Listening comes first: a stop that lands while the request is being made would otherwise never be heard.
    const over = new Promise<undefined>((go) => stop.signal.addEventListener('abort', () => go(undefined)));
    return await Promise.race([run(stop.signal), over]);
  } catch (e) {
    if (!r.signal.aborted) console.warn('No reply from the agent', e);
    return undefined;
  } finally {
    clearTimeout(timer);
    r.signal.removeEventListener('abort', end);
  }
}

/** Which of our own wordings an answer is written in. The eight later languages have none yet. */
function voiceOf(r: Round): Voice | undefined {
  if (r.typed || r.typedAs === 'hi-IN' || r.typedAs === 'mr-IN') return 'hinglish';
  return isLater(r.lang) || (r.typedAs && r.typedAs !== 'en-IN') ? undefined : r.lang as Voice;
}
/** What he said earlier and is another figure now, told before he answers, so that he can say so himself. */
function changedSince(r: Round): string[] {
  if (!meaning.on || !r.talk.turns.length || isScam(r.heard)) return [];
  return proofOf(r).changed.slice(0, 2).flatMap(({ was, now, why }) => {
    const line = `Earlier you said ${rupees(was.amount)}. ${now ? `Now ${factSaid(now)}` : 'It is not known any more'}.${why ? ` Why: ${why}.` : ''} If you mention it, say that it changed.`;
    try { return line.length <= KNOWS_LONG ? [resultOut(line, r.l.spends, r.talk.names)] : []; } catch { return []; }
  });
}

/** How their money stands, for every question about money. A fraud and what isn't his to answer go without it. */
function moneyOf(r: Round): string[] {
  if (isScam(r.heard) || notHis(r.heard)) return [];
  const ctx = r.toolCtx('money');
  const last = r.talk.turns.at(-1);
  // What the question is about comes first. In the long list after it a row is easily taken for its neighbour.
  const [asked, history] = [askedSheet({ ...ctx, heard: r.plain ?? r.heard }, r.plain ? undefined : last && { heard: last.heard, say: plainOf(last.say) }), historySheet(ctx)];
  r.named = [...asked.facts, ...history.facts];
  return moneyOut([...asked.lines, ...sheetOf(ctx).lines, ...history.lines], r.l.spends, r.talk.names);
}
function askModel(r: Round, last: boolean, steps = r.steps, /** Asked before, so its voice isn't made ready while it writes, and other words are wanted. */ again = false): Promise<Reply | undefined> {
  return inTime(r, r.left, async (signal) => {
    const { l, at, talk, told: lang } = r;
    r.brief ??= briefFor(l, current(useAbout.getState().book, at), at, talk.names, '', monthOf(r));
    // It ends a refusal, and has no place beside a fraud.
    const tight = isScam(r.heard) ? undefined : tightest(r);
    const since = changedSince(r);
    const brief = { ...r.brief, knows: [...since, ...(talk.noPay ? [SUPPOSED] : []), ...r.brief.knows.slice(0, MOST_KNOWN - 1 - since.length - Number(!!talk.noPay)), ...(tight ? [tight] : [])], budgets: r.brief.budgets.map((b) => ({ ...b, name: categoryWords(namesIn({ lang, heard: r.heard }), b).name })) };
    const money = r.money = LOOKS ? [] : moneyOf(r);
    const before = beforeOf(r);
    const request: Request = {
      heard: r.heard && mask(r.heard, l.spends, talk.names), lang, brief: { ...brief, ...(money.length && { money }), ...(LOOKS && { map: r.map ?? [] }) }, ...(before.length && { before }), steps: steps.slice(-MOST_STEPS), ...((last || r.last) && { last: true as const }), ...(again && { again: true as const }), ...(r.typedAs && { typed: r.typedAs }), ...(r.plain && { full: mask(r.plain, l.spends, talk.names) }), ...(r.kind && { kind: r.kind }), ...(r.sum && { sum: mask(r.sum, l.spends, talk.names) }),
    };
    const onLead = r.spoken && !again ? (raw: string) => {
      const text = digits(plainOf(tidy(r.lang === 'mr-IN' ? raw.replace(/\s?।/g, '.') : raw)));
      // Its voice is only made ready here. Nothing is said before the whole answer was checked, and a wrong amount isn't worth a voice.
      if (text && !/(?:person|health|payee)_\d+/i.test(text) && !(meaning.on && !holds(text, proofOf(r)))) coach.prefetch?.(text, r.lang);
    } : undefined;
    return coach.agent(requestFor(request), signal, onLead).catch((e: Failed) => {
      r.why = e.why;
      throw e;
    });
  });
}

/** Runs what the model asked for side by side. A sum waits for the others, because it may need them. */
async function runCalls(r: Round, calls: Call[]): Promise<void> {
  const { talk } = r;
  const renamed = new Map<string, string>();
  const ready = calls.map((c) => { const id = nextId(talk); renamed.set(c.id, id); return { ...c, id }; });
  const results = new Map<string, Result>();
  const one = async (sent: Call) => {
    const raw = mended(sent.name, sent.args) as Record<string, unknown>;
    // The server counts from the ids it was sent. The phone knows of more.
    if (typeof raw?.sum === 'string') raw.sum = raw.sum.replace(/\{(c\d+)\}/g, (all, id: string) => (renamed.has(id) && !talk.values.has(id) ? `{${renamed.get(id)}}` : all));
    const call: Call = { ...sent, args: raw };
    const tool = TOOL[call.name];
    const wrong = tool ? argsProblem(call.name, raw) : `There is no tool ${String(call.name)}`;
    const again = r.ran.find((x) => x.call.name === call.name && JSON.stringify(x.call.args) === JSON.stringify(raw));
    let made: Made;
    if (again) { made = { text: `You have this already, as ${again.call.id}. Answer with it.`, failed: true }; r.last = true; }
    else if (wrong) made = { text: wrong, failed: true };
    else made = await inTime(r, r.left, () => tool.run(unmask(raw, talk.names) as never, r.toolCtx(call.id))) ?? { text: 'It gave no answer. Say only that you could not check it now, and give no reason why.', failed: true };
    if (made.failed && ++r.failures > 1) r.last = true;
    if (r.signal.aborted) { if (made.card?.is === 'done' && made.card.undo) takeBack(made.card.undo); return; }
    results.set(call.id, r.take(call, made));
  };
  const lead = ready[0] && TOOL[ready[0].name];
  if (lead) try { r.works(ready[0].name, lead.working(unmask(ready[0].args, talk.names) as never, r.lang)); } catch { /* A call with nothing in it is told so by `argsProblem`. */ }
  const sums = (c: Call) => c.name === 'work_out' || c.name === 'calc';
  await Promise.all(ready.filter((c) => !sums(c)).map(one));
  for (const c of ready.filter(sums)) await one(c);
  if (r.signal.aborted) return;
  r.steps.push({ calls: ready.map((c) => ({ ...c, args: masked(r.ran.find((x) => x.call.id === c.id)?.call.args ?? {}, r) })), results: ready.flatMap((c) => results.get(c.id) ?? []) });
}

/** One line for each thing he did, for whoever wants to see how he got there. */
function howOf(r: Round, byModel: boolean): How {
  const say = agentCopy[r.lang].did;
  const did = r.ran.flatMap(({ call, made }): How['did'] => {
    if (made.failed) return [];
    const { card } = made;
    if (!card && call.name === 'status' && made.say) return [{ tool: call.name, line: say.status(plainOf(made.say)), from: 'bank' }];
    const line = made.rows ? say.rows(made.rows.length)
      : card?.is === 'look' ? (card.drawn.as === 'sum' ? `${card.drawn.working} = ${leadingText(card.drawn, r.lang)}` : say.look(`${leadingText(card.drawn, r.lang)} ${wordsFor(card.drawn, r.now(), r.at, r.lang).lead}`))
        : card?.is === 'answer' ? say.status([card.a.headline, card.a.after].filter(Boolean).join(' '))
          : card?.is === 'shops' ? say.shops([...(card.result.recommendation ? [card.result.recommendation] : []), ...card.result.others].filter((o) => o.goods !== null).map((o) => o.shop).slice(0, 4))
            : card?.is === 'web' ? say.web([...new Set(card.found.map((x) => x.site))]) : call.name === 'web' ? say.web([]) : card?.is === 'done' ? card.line : '';
    return line ? [{ tool: call.name, line }] : [];
  });
  return { did, ...(byModel && { model: coach.standIn?.() ? 'stand-in' : 'sarvam-105b-conversations', ms: Date.now() - r.started }) };
}
type Parts = Pick<Turn, 'say' | 'cards' | 'by' | 'next'>;
function turnOf(r: Round, { say: written, cards: chosen, by, next }: Parts, asked = false, { draw, show }: Partial<Pick<Final, 'draw' | 'show'>> = {}): Turn {
  const say = tidied(written);
  const cards = drawnAs(chosen, { wish: r.wish, draw, mine: by === 'phone' || (!draw && !show?.length), before: r.talk.turns.at(-1) });
  const basis = basisOf(r, cards, say);
  const links = linksOf(say, r);
  const asks = by === 'ai' ? fresh(next, r) : next ?? [];
  const turn: Turn = {
    id: r.id, at: r.at.toISOString(), heard: r.heard, lang: r.lang, say, cards, by, how: howOf(r, asked),
    ...(basis.length && { basis }), ...(Object.keys(links).length && { links }), ...(asks.length && { next: asks }), ...(r.noticed && { from: 'agent' as const }),
  };
  return r.typed ? inLetters(turn, r.ctx.lang) : turn;
}
/** What to ask next, without what they have just asked. */
function fresh(next: string[] | undefined, r: Round): string[] {
  const plain = (x: string) => x.toLowerCase().replace(/[^\p{L}\p{M}\d]+/gu, ' ').trim();
  const asked = new Set([r.heard, ...r.talk.turns.map((t) => t.heard)].map(plain));
  return (next ?? []).filter((x) => !asked.has(plain(x)));
}
/** What was looked at and isn't drawn, so that an answer always says what it rests on. */
function basisOf(r: Round, cards: Card[], say: string): Card[] {
  const drawn = new Set(cards.map((c) => c.id));
  // Advice, a meaning or a fraud rests on nothing of theirs, unless the words use a number of it.
  const said = numbersOf(say.match(/₹\s?\d[\d,]*/g) ?? []);
  const used = (x: Ran) => (!r.guessed.has(x.call.id) && !MEANING.test(r.heard) && numbersSaid(say)) || [...numbersOf([x.said.text])].some((n) => n > 12 && said.has(n));
  return unique(r.ran.flatMap((x) => (x.made.card && !x.made.failed && x.made.card.is !== 'done' && used(x) ? [x.made.card] : []))).filter((c) => !drawn.has(c.id)).slice(0, MOST_BASIS);
}
/** Which result each amount was read from, the first that has it. Nobody has to be asked: every amount was checked against them. */
function linksOf(say: string, r: Round): Record<string, string> {
  const from = r.ran.filter((x) => x.made.card && !x.made.failed && x.made.card.is !== 'done').map((x) => ({ id: x.made.card!.id, has: numbersOf([x.said.text]) }));
  return Object.fromEntries([...new Set(say.match(/₹\s?\d[\d,]*/g) ?? [])].flatMap((amount) => {
    const found = from.find((x) => x.has.has(Number(amount.replace(/\D/g, ''))));
    return found ? [[amount, found.id]] : [];
  }));
}

/** What must be on the screen whatever the model chose: a thing that was done, a plan to say yes to, a bill to share, and the ways to save when that was the question. */
const stays = (c: Card, heard: string) => !(pricedThing(heard) && c.is === 'answer' && !!c.a.plan) && ( c.is === 'done' || (c.is === 'look' && c.drawn.as === 'sum' && !!c.drawn.split) || (c.is === 'answer' && (!!c.a.plan || !!c.a.whatIf || !!c.a.open?.startsWith('/repeats?of=') || (!!c.a.month && asksPlan(heard)) || (!!c.a.ways && asksSave(heard)))));
/** Each card once. A sum already holds the money it was made from, in its working and under it, so that isn't shown again. */
function unique(cards: Card[]): Card[] {
  const inside = cards.flatMap((c) => (c.is === 'look' && c.drawn.as === 'sum' && c.inside ? [c.inside] : []));
  const same = (d: Drawn) => (d.as === 'total' || d.as === 'split') && inside.some((x) => x.as === 'split' && sameMoney(x.of, d.of) && (d.as === 'total' || x.by === d.by));
  // A bill to share names its payment already.
  const shared = new Set(cards.flatMap((c) => (c.is === 'look' && c.drawn.as === 'sum' && c.drawn.split ? c.drawn.ids : [])));
  const told = (d: Drawn) => d.as === 'list' && d.ids.length > 0 && d.ids.every((id) => shared.has(id));
  return cards.filter((c, i) => cards.findIndex((x) => x.id === c.id) === i && !(c.is === 'look' && (same(c.drawn) || told(c.drawn))));
}

/** The first of the phone's own sentences, or the first two when they asked two things in one breath. */
function bothSaid(r: Round, says: (string | undefined)[]): string | undefined {
  const all = [...new Set(says.filter((x): x is string => !!x))];
  return (asksBoth(r.heard, r.l) ? all.slice(0, 2) : all.slice(0, 1)).join('\n\n') || undefined;
}

/** A sum has the title the model gave it, so the phone only says it when that title is so. */
function vouched(r: Round, { made: { card: c } }: Ran): boolean {
  if (!meaning.on || c?.is !== 'look' || c.drawn.as !== 'sum') return true;
  try {
    const proof = proofOf(r);
    // Of a title that can't be read nothing is known, unless every number in the sum is theirs.
    return sound(c, r, proof) && (!isLater(r.lang) || !proof.sums?.has(Math.round(c.drawn.value)) || claimsIn(`${leadingText(c.drawn, r.lang)} ${c.drawn.title}`, proof.names, r.at).some((x) => x.is.length > 0));
  } catch { return false; }
}
const WHY = /^\s*(?:(?:but|and|so|toh?|par|lekin|पर|लेकिन|पण) )?(?:why|how come|kyu[nm]?|kyon|क्यों|का|कशामुळे)(?![\p{L}\p{M}])|\bwhy\b/iu;
/** What is there when no answer came: the last round leads, in the phone's own words. */
function ownTurn(r: Round, asked: boolean, again = false): Turn {
  const say = agentCopy[r.lang];
  const with_ = r.ran.filter((x) => (x.made.card || x.made.say) && !r.guessed.has(x.call.id) && vouched(r, x));
  // Today's limit won't be gone in a minute, so only the others offer the question again.
  if (!with_.length && r.why) return turnOf(r, { say: say.noReply[r.why], ...(r.why !== 'limit' && { next: [r.heard] }), cards: [], by: 'phone' }, asked);
  if (!with_.length) return turnOf(r, { say: coach.mode === 'live' ? say.sorry : say.noAI, cards: [], by: 'phone', ...(coach.mode !== 'live' && { next: say.tryThese }) }, asked);
  const lastStep = new Set(r.steps.at(-1)?.calls.map((c) => c.id));
  const ordered = [...with_.filter((x) => lastStep.has(x.call.id)), ...with_.filter((x) => !lastStep.has(x.call.id)).reverse()]
    // A sum is what the looks before it were for, when an amount was asked. For a "why" it was only on the way.
    .sort((a, b) => (Number(b.call.name === 'work_out') - Number(a.call.name === 'work_out')) * (WHY.test(r.heard) ? -1 : 1));
  const cards = ordered.flatMap((x) => x.made.card ?? []);
  // A page alone answers nothing in words, so something of theirs leads when there is any.
  const lead = [...cards.filter((c) => c.is !== 'web'), ...cards.filter((c) => c.is === 'web')];
  const first = ordered.find((x) => x.made.card === lead[0]) ?? ordered[0];
  const sentence = bothSaid(r, [first.made.say, ...ordered.map((x) => x.made.say)]) || (lead.every((c) => c.is === 'web') ? say.sorry : '');
  // "Biryani, 500" may also be something they have paid for already.
  const plan = first.call.name === 'do' && (first.call.args as { what?: string; item?: string; amount?: number });
  const paid = plan && plan.what === 'plan' && plan.item && plan.amount && !ASKS.test(r.heard) && r.heard.trim().split(/\s+/).length <= 5 ? [say.paidIt(plan.item, plan.amount)] : undefined;
  return turnOf(r, { say: sentence, ...(paid && { next: paid }), cards: unique(lead).filter((c) => c.is !== 'web').slice(0, PICTURES), by: 'phone', ...(again && { next: [r.heard] }) }, asked);
}

/** The payments the model named out of numbered rows, as a card of their own. */
function pickedCard(r: Round, { pick }: Final): Card | undefined {
  const rows = pick && r.talk.rows.get(pick.id);
  const ids = rows && pick.rows.flatMap((n) => rows[n] ?? []);
  if (!pick || !ids?.length) return undefined;
  const look: Look = { as: 'picked', title: unmask(pick.title, r.talk.names), ids };
  const drawn = draw(look, r.l, r.at);
  if (!drawn) return undefined;
  const id = nextId(r.talk);
  const made = lookCard(look, drawn, { ...r.toolCtx(id) });
  r.take({ id, name: 'look', args: { as: 'rows', period: 'this_month' } }, made);
  return made.card;
}

/** Something was really done, or what they told is about to be kept. */
const acted = (r: Round, { told }: Final) => !!told?.length || r.ran.some((x) => x.made.card?.is === 'done' && !!x.made.card.undo);
/** It waits for their tap, so it can be said to be ready and not to be done. */
const waits = (r: Round) => r.ran.some((x) => x.made.card?.is === 'done' && !!x.made.card.tap);

/** "One tap on the card" may be of the last answer's too. */
const hasCard = (r: Round) => r.ran.some((x) => !!x.made.card && !x.made.failed) || !!r.talk.turns.at(-1)?.cards.length;

const spelledFor = (x: Final, lang: Lang): Final => (/[\u0900-\u097f]/.test([x.say, ...(x.next ?? [])].join(' ')) ? { ...x, say: x.say.split('\n').map((line) => lineInLetters(line, lang)).join('\n'), ...(x.next && { next: x.next.map((s) => lineInLetters(s, lang)) }) } : x);
type Checked_ = { turn?: Turn; bad: string[] };
function withAnswer(r: Round, written: Final): Checked_ {
  const given = written.say ? { ...written, say: rightDays(withWeek(inLines(written.say, inVerse(r.heard, r.talk.turns.at(-1))), () => weeklyOf(r.toolCtx('answer'))), r.at) } : written;
  // They typed Hindi or Marathi in English letters and the answer came in its own script. The phone spells it, so nobody is asked again.
  let final = r.typedAs === 'hi-IN' || r.typedAs === 'mr-IN' ? spelledFor(given, r.typedAs) : given;
  if (LOOKS && final.say) final = { ...final, say: unsaid(r, final.say) };
  const { talk } = r;
  const picked = pickedCard(r, final);
  const named = final.show.flatMap((id) => talk.cards.get(id) ?? []);
  // They asked to see it a certain way, so that stays even when the model names no picture.
  const wished = named.length || !r.wish?.look ? undefined : r.ran.find((x) => x.made.card?.is === 'look' && !x.made.failed && x.made.card.look === r.wish!.look)?.made.card;
  const chosen = wished ? [wished] : named;
  const mine = r.ran.flatMap((x) => x.made.card ?? []);
  const drawn = picturesFor(final.say, chosen, r.ran.flatMap((x) => (x.made.card && !x.made.failed ? [{ card: x.made.card, text: x.said.text }] : [])), picked, !!wished || (!!final.draw && final.draw.as !== 'none' && (MEANING.test(r.heard) ? /₹/.test(final.say) : numbersSaid(final.say))));
  const cards = unique([...mine.filter((c) => stays(c, r.heard)), ...(isScam(r.heard) || notHis(r.heard) || halfHis(r.heard) || pricedThing(r.heard) ? [] : drawn)]);
  const { known } = r.known();
  const tags = [final.say, ...(final.next ?? [])].join(' ').match(/(?:person|health|payee)_\d+/g) ?? [];
  // Whom they asked about, whom a result names and who is in the lines he read may all be named.
  const seen = new Set([...r.ran.flatMap((x) => (x.made.failed ? [] : [x.said.text])), ...(r.money ?? []), mask(r.heard, r.l.spends, talk.names)].flatMap((x) => x.split(/\W+/)));
  if (tags.some((tag) => !talk.names.real.has(tag) || !seen.has(tag))) {
    return { bad: ['Omit private tags unless needed to identify a payment in a current result.'] };
  }
  const told = r.ran.filter((x) => !x.made.failed).map((x) => x.said.text).join('\n');
  const proof = meaning.on ? proofOf(r) : undefined;
  // It will be refused in an answer, so whoever wrote that text gives it a meaning. The amount itself stays out of the log.
  for (const { call } of proof?.bare ?? []) console.warn(`No meaning for an amount from ${call.name} ${(call.args as { of?: string; what?: string } | undefined)?.of ?? (call.args as { what?: string } | undefined)?.what ?? ''}`);
  const voice = proof && voiceOf(r);
  if (!LOOKS && proof && voice && !judge(final.say, proof, `${final.say} ${r.heard}`).bad.length) final = { ...final, say: plainer(final.say, proof, `${final.say} ${r.heard}`, voice, talk.turns.length).say };
  const read = check(final, { ...(LOOKS ? { sums: true as const } : { proof, paidOn: paidOn(r), budgets: leftIn(r), spent: spentIn(r) }), told, known, sources: talk.sources, names: talk.names, lang: r.told, heard: r.heard, before: r.talk.turns.at(-1)?.heard, typed: r.typedAs, acted: acted(r, final), ready: waits(r), card: hasCard(r) });
  if (read.bad.length) return { bad: read.bad };
  return { bad: [], turn: { ...turnOf(r, { say: read.say, next: read.next, cards, by: 'ai' }, true, final), ...(read.said && { said: read.said }) } };
}
/** Nothing in it is wrong, and nothing would be said again in our words. */
const holds = (say: string, proof: Proof) => { const { bad, vague } = judge(say, proof); return !bad.length && !vague.length; };
/** Everything his amounts may be proven with, as it is at this moment. */
function proofOf(r: Round): ReturnType<typeof evidence> {
  const month = r.talk.month?.made;
  return evidence({ l: r.now(), now: r.at, talk: r.talk, ran: r.ran, given: r.known().given, named: r.named, ...(month && { month }) });
}
/** The days of whatever was looked at for this question, when all of it lies in one month. */
function paidOn(r: Round): ReadonlySet<number> | undefined {
  const looks = r.ran.flatMap((x) => (x.made.card?.is === 'look' && !x.made.failed && 'of' in x.made.card.drawn && x.made.card.drawn.of ? [x.made.card.drawn] : []));
  if (!looks.length || looks.some((d) => d.as === 'versus' || d.as === 'months')) return undefined;
  const { byId } = bookOf(r.l.spends);
  return new Set(looks.flatMap((d) => idsOf(d)).flatMap((id) => { const e = byId.get(id); return e ? [Number(e.day.slice(8))] : []; }));
}
const idsOf = (d: Drawn): string[] => ('ids' in d && d.ids.length ? d.ids : 'parts' in d ? d.parts.flatMap((p) => p.ids) : []);
const leftIn = (r: Round): Left[] => r.l.categories.map((c) => ({ names: [...new Set([categoryWords('en-IN', c).name, categoryWords(r.lang, c).name])], left: categoryState(c, r.l.spends, r.at).left, limit: c.limit }));
/** What the looks add up to, without whatever a balance also says. */
function spentIn(r: Round): ReadonlySet<number> {
  const balances = numbersOf([...r.ran.filter((x) => x.call.name === 'status').map((x) => x.said.text), String(r.brief?.goal?.saved ?? '')]);
  return new Set(r.ran.flatMap((x) => (x.made.card?.is === 'look' && !x.made.failed && x.made.card.drawn.as !== 'odd' ? [Math.round(leading(x.made.card.drawn))] : [])).filter((n) => !balances.has(n)));
}
/** The budget nearest its limit, so that whatever he says of a budget without looking is so. */
export function tightest(r: { l: Pick<World, 'categories' | 'spends'>; at: Date; lang: Lang; heard: string }): string | undefined {
  const [first] = r.l.categories.map((c) => ({ name: categoryWords(namesIn(r), c).name, limit: c.limit, left: categoryState(c, r.l.spends, r.at).left })).filter((x) => x.limit > 0).sort((a, b) => a.left / a.limit - b.left / b.limit);
  return first && (first.left < 0 ? `the budget most over is ${first.name}, by ${rupees(-first.left)}` : `the budget nearest its limit is ${first.name}: ${rupees(first.left)} left of ${rupees(first.limit)}`);
}

/** Without a word between them, so that a short leftover such as "Hello." isn't kept as an answer. */
const wordsIn = (s: string) => plainOf(s).split(/\s+/).filter(Boolean).length;
const sentencesOf = (say: string) => say.split(/(?<=[.!?।])\s+|\n+/).filter((x) => x.trim());
/** Our own words for a figure. Of a month that is over, a result may have only its first days, which they don't say. */
const mendedIn = (r: Round) => { const voice = voiceOf(r); return (f: Fact) => { const x = voice && (!f.month || f.month === monthKey(r.at)) ? clauseOf(f, voice, r.at, r.talk.turns.length) : undefined; return x && `${x.charAt(0).toUpperCase()}${x.slice(1)}${stopOf(voice === 'hinglish' ? 'en-IN' : r.lang)}`; }; };
/**
 * His answer without the sentences that can't stand. The one that answers has to be among those that can, as he said it or put right
 * in our own words, and what is left has to pass like any other answer.
 */
function trimmed(r: Round, given: Final): Turn | undefined {
  // Two questions in one breath need both answers, and a part of his has only one.
  if (!meaning.on || isScam(r.heard) || !given.say || asksBoth(r.heard, r.l)) return undefined;
  // What he wrote in another script for a question in English letters is still an answer.
  const final = r.typed ? { ...given, say: lineInLetters(given.say, r.lang) } : given;
  const proof = proofOf(r);
  const whole = `${final.say} ${r.heard} ${r.talk.turns.at(-1)?.heard ?? ''}`;
  const alone = (say: string) => withAnswer(r, { ...final, say, next: [] });
  const [first] = sentencesOf(final.say);
  const { bad } = judge(first, proof, whole);
  if (bad.length && !(bad.length === 1 && bad[0].truth && mendedIn(r)(bad[0].truth))) return undefined;
  const [mend, one] = [mendedIn(r), bad[0]?.truth];
  // Our own words stand in for the sentence that answers. Any other one that is wrong is left out, when enough of his stays without it.
  const lean = without(final.say, proof, whole, (f) => (one && f.is === one.is && f.of === one.of && f.amount === one.amount ? mend(f) : undefined));
  // A right first sentence with its amount is an answer by itself. "The minimum due is ₹320" beside it would answer nothing.
  const left = amountsOf(lean).length && (sentencesOf(lean).length > 1 || !bad.length) ? lean : without(final.say, proof, whole, mend);
  const say = withoutFaults(r, left);
  if (!hasHis(say, final.say) || wordsIn(say) < 4 || (!bad.length && !say.startsWith(first.trim()))) return undefined;
  return alone(say).turn;
}
/** "How much did I spend in 2026?", asked in that year. */
const thisYear = (heard: string, now: Date) => heard.replace(/\b(?:in|during) (?:the year )?(20\d\d)\b(?=\s*[?.!]*\s*$)/i, (all, y: string) => (Number(y) === now.getFullYear() ? 'this year' : all));
/** Our own words for one figure answer nothing alone. Something he said has to be left beside them. */
const hasHis = (left: string, his: string) => { const said = new Set(sentencesOf(his).map((x) => x.trim())); return sentencesOf(left).some((x) => said.has(x.trim())); };
/** Something else may be wrong with a sentence: a promise, blame, or how long money lasts. What is wrong alone and in the whole goes. */
function withoutFaults(r: Round, say: string): string {
  const badIn = (x: string) => withAnswer(r, { say: x, show: [], next: [] }).bad;
  const off = new Set(badIn(say).filter((x) => !x.startsWith('Say all of it')));
  if (!off.size) return say;
  // "That is what is left after the bills" is only wrong beside the amount it speaks of, and goes with it.
  let before: string | undefined = '';
  const stays = (x: string) => {
    if (!x.trim()) return true;
    const tied = follows(x);
    const fine = !(tied && before === undefined) && !badIn(x).some((b) => off.has(b)) && !(tied && before && badIn(`${before} ${x}`).some((b) => off.has(b) && !badIn(before!).includes(b)));
    before = fine ? x : undefined;
    return fine;
  };
  return say.split('\n').map((line) => line.split(/(?<=[.!?।])\s+/).filter(stays).join(' ')).join('\n').trim();
}

/** No sentence of his can stand. The pictures he chose are still right, so they stay, with the phone's words. */
function withoutSay(r: Round, final: Final): Turn {
  const off = new Set(r.ran.filter((x) => !vouched(r, x)));
  const chosen = unique([...final.show.flatMap((id) => r.talk.cards.get(id) ?? []), ...r.ran.flatMap((x) => x.made.card ?? []).filter((c) => stays(c, r.heard))]).filter((c) => ![...off].some((x) => x.made.card === c));
  if (!chosen.length) return withRest(r, final, ownTurn(r, true));
  // Whatever was looked up for the other half is said too, though he drew only one.
  const say = bothSaid(r, [...chosen.map((c) => r.ran.find((x) => x.made.card === c)?.made.say), ...r.ran.filter((x) => !r.guessed.has(x.call.id) && !off.has(x)).map((x) => x.made.say)]) ?? '';
  return withRest(r, final, turnOf(r, { say, cards: chosen.slice(0, PICTURES), by: 'phone' }, true));
}
/** The phone's own sentence for something it read for this question, first of all what has an amount in common with his answer. */
function lookedUp(r: Round, his: ReadonlySet<number>): Turn | undefined {
  const read = r.ran.filter((x) => x.call.name === 'status' && x.made.say && !x.made.failed);
  // What the model asked for goes before what the phone guessed.
  const [asked, all] = [read.filter((x) => !r.guessed.has(x.call.id)), read].map((xs) => xs.find((x) => amountsOf(x.said.text).some((n) => his.has(n.value))) ?? xs[0]);
  const best = asked ?? all;
  return best && turnOf(r, { say: best.made.say!, cards: best.made.card ? [best.made.card] : [], by: 'phone' }, true);
}
/** The phone's own sentence, when it is about what he was going to say, with whatever he said that has no amount. Else what is left of his. */
function withRest(r: Round, final: Final, own: Turn): Turn {
  if (!meaning.on || isScam(r.heard) || !final.say) return own;
  const proof = proofOf(r);
  const whole = `${final.say} ${r.heard} ${r.talk.turns.at(-1)?.heard ?? ''}`;
  const his = new Set([...amountsOf(final.say).map((x) => x.value), ...judge(final.say, proof, whole).bad.flatMap((x) => x.truth?.amount ?? [])]);
  const [named, ours] = [whole, own.say].map((text) => { const x = bare(text); return new Set([...proof.names].flatMap(([name, of]) => (x.includes(name) ? [of] : []))); });
  // What was looked up isn't always what was asked, so it has to share a figure or a name with the question and his answer.
  const about = !his.size || asksBoth(r.heard, r.l) || amountsOf(own.say).some((x) => his.has(x.value)) || [...ours].some((x) => named.has(x));
  const answered = !!own.say && r.ran.some((x) => x.made.say && !r.guessed.has(x.call.id)) && about;
  // A right beginning with an amount answers by itself. "The target is ₹22,500", put for another one that was wrong, only reads as stuck on.
  const lean = without(final.say, proof, whole, () => undefined);
  const [first] = sentencesOf(final.say);
  const enough = !asksBoth(r.heard, r.l) && !!first && amountsOf(lean).length > 0 && lean.startsWith(first.trim());
  const left = withoutFaults(r, answered || enough ? lean : without(final.say, proof, whole, mendedIn(r)));
  const rest = answered ? sentencesOf(left).filter((x, i, all) => !amountsOf(x).length && !/[:：]\s*$/.test(x) && !(follows(x) && i > 0 && amountsOf(all[i - 1]).length)).join(' ') : left;
  // What was looked up for this question and shares a figure or a name with what he said of it.
  const read = lookedUp(r, his);
  const near = !!read && (amountsOf(read.say).some((x) => his.has(x.value)) || [...proof.names].some(([name, of]) => named.has(of) && bare(read.say).includes(name)));
  // Only our own words for a figure are left, so what was looked up answers better.
  if (!answered && read && wordsIn(rest) >= 4 && !hasHis(rest, final.say)) return read;
  if (wordsIn(rest) < 4 && near && !r.ran.some((x) => x.made.say === own.say)) return read;
  if (wordsIn(rest) < 4) return about || !amountsOf(own.say).length ? own : { ...own, say: notKnown(r) };
  const { say, bad } = check({ ...final, say: rest, next: [] }, { proof, known: r.known().known, sources: r.talk.sources, names: r.talk.names, lang: r.told, heard: r.heard, before: r.talk.turns.at(-1)?.heard, typed: r.typedAs, acted: acted(r, final), ready: waits(r), card: hasCard(r), told: r.ran.filter((x) => !x.made.failed).map((x) => x.said.text).join('\n') });
  if (bad.length || !say) return own;
  if (!answered && !amountsOf(say).length) {
    // Words alone don't answer, and "I can't answer" never follows them. What was looked up for this question goes before them.
    return near ? { ...read, say: `${read.say}\n\n${say}` } : { ...own, say, next: [] };
  }
  return { ...own, say: answered ? `${own.say}\n\n${say}` : say, ...(!answered && { next: [] }) };
}
/**
 * What goes back with an answer that can't stand: which sentence, and what may be said in its place. A model says a note after us, so
 * this one has no word that explains a figure.
 */
function noteOn(r: Round, final: Final, { bad }: Checked_): string {
  return [
    `You answered: "${final.say}".`, ...bad,
    `Answer their question: "${mask(r.heard, r.l.spends, r.talk.names)}". Don't mention this note, don't apologise, and don't explain what a figure is unless they asked.`,
  ].join(' ');
}
/**
 * Asks twice at the same moment: for the answer put right, and afresh without a word of what was wrong, because told of a fault a
 * model often answers the note and not the person. The fresh one is taken when both can stand.
 */
async function askedAgain(r: Round, final: Final, read: Checked_): Promise<{ turn: Turn; final: Final } | { tried: Final[] }> {
  const note: Step = { calls: [], results: [{ id: 'answer', text: resultOut(noteOn(r, final, read), r.l.spends, r.talk.names).slice(0, MOST_RESULT) }] };
  const tried: Final[] = [];
  let fair: { turn: Turn; final: Final } | undefined;
  const read_ = (reply: Reply | undefined) => {
    if (!reply || !('answer' in reply)) return undefined;
    r.typedAs = reply.typed ?? r.typedAs;
    const { turn } = withAnswer(r, reply.answer);
    if (!turn) { tried.push(reply.answer); return undefined; }
    const one = { turn, final: reply.answer };
    if (!couldBeBetter(turn.say, r.heard, r.talk.turns.at(-1), lookedAt(r)).length) return one;
    fair ??= one;
    return undefined;
  };
  const put = askModel(r, true, [...r.steps, note], true).then(read_);
  const fresh = askModel(r, true, r.steps, true).then(read_);
  const soon = <T>(x: Promise<T>) => Promise.race([x, new Promise<undefined>((go) => setTimeout(go, 0))]);
  const one = await Promise.race([fresh, put.then(async (x) => x && ((await soon(fresh)) ?? x))]);
  return one ?? (await fresh) ?? (await put) ?? fair ?? { tried };
}
/** What the results of this question say. */
const lookedAt = (r: Round) => r.ran.flatMap((x) => (x.made.failed ? [] : [x.made.text])).join('\n');
/** What isn't known and what would settle it, without an amount. */
function notKnown(r: Round, proof?: Pick<Proof, 'unknown'>): string {
  const asked = r.ran.some((x) => x.call.name === 'status' && ['bank', 'card', 'free'].includes(String((x.call.args as { of?: string } | undefined)?.of)));
  let line: string = agentCopy[r.lang].sorry;
  try {
    const gone = asked ? (proof ?? proofOf(r)).unknown.find((u) => u.is.includes('bank') && !u.of) : undefined;
    const say = accountCopy[r.lang].said;
    if (gone) line = `${say.noBalance}${stopOf(r.lang)} ${gone.is.includes('owed') ? `${mailCopy[r.lang].reading}${stopOf(r.lang)}` : say.noBalanceText}`;
  } catch { /* The ledger itself can't be read, so only the plain sentence is left. */ }
  return r.typed ? lineInLetters(line, r.lang) : line;
}
/** Nothing in a picture may be missing, and its own words may not say what the ledger doesn't. */
function sound(c: Card, r: Round, proof: Proof): boolean {
  if (c.is === 'answer') return !broken([c.a.headline, c.a.after, c.a.text, ...(c.a.lines ?? [])].join(' ; '));
  if (c.is === 'done') return !broken([c.line, c.note].join(' ; '));
  if (c.is !== 'look') return true;
  if (!Number.isFinite(leading(c.drawn)) || broken(leadingText(c.drawn, r.lang))) return false;
  if (c.drawn.as !== 'sum') return true;
  // The model gives a sum its title, so that is held like anything else he says.
  const say = `${leadingText(c.drawn, r.lang)} ${c.drawn.title}`;
  return !judge(say, { ...proof, given: new Set([...proof.given, ...amountsOf(say).map((x) => x.value)]) }, `${say} ${r.heard}`).bad.length;
}
/** The last gate, for every way an answer can end. What can't be held against the ledger isn't said. */
function safe(r: Round, turn: Turn): Turn {
  if (!meaning.on) return turn;
  try {
    const proof = proofOf(r);
    const stamp = stampOf(r.now(), r.at);
    const cards = turn.cards.flatMap((c): Card[] => {
      const from = r.ran.find((x) => x.made.card?.id === c.id);
      if (from && !sameStamp(from.stamp, stamp) && c.is === 'answer' && !c.a.plan) return [];
      const drawn = from && !sameStamp(from.stamp, stamp) && c.is === 'look' && c.look.as !== 'sum' ? drawnFor(c.look, r.toolCtx(c.id)) : undefined;
      const now = drawn && c.is === 'look' ? { ...c, drawn, inside: undefined } : c;
      return sound(now, r, proof) ? [now] : [];
    });
    if (turn.by === 'ai') return broken(turn.say) ? plain(r, turn) : cards.length === turn.cards.length ? { ...turn, cards } : { ...turn, cards };
    // Our own sentences are made with the figures, so an amount in one is only wrong when it goes against what is known.
    const held = (say: string) => judge(say, { ...proof, ours: true, given: new Set([...proof.given, ...amountsOf(say).map((x) => x.value)]) }, `${say} ${r.heard}`);
    if (broken(turn.say) || held(turn.say).bad.length) return plain(r, turn, cards.length === turn.cards.length ? cards : []);
    const { facts } = held(turn.say);
    const change = proof.changed.find((x) => x.now && facts.some((f) => f.amount === x.now!.amount && f.is === x.now!.is && f.of === x.now!.of));
    const copy = change && !speaksOfEarlier(turn.say) && !isLater(r.lang) ? changedCopy[r.lang](change.was.amount, change.now!.amount) : undefined;
    const say = copy ? `${turn.say}\n\n${r.typed ? lineInLetters(copy, r.lang) : copy}` : turn.say;
    if (!say && !cards.length && turn.cards.length) return plain(r, turn);
    return { ...turn, say, cards, ...(facts.length && { said: facts }) };
  } catch (e) {
    console.warn('An answer could not be checked', e);
    return plain(r, turn);
  }
}
function plain(r: Round, turn: Turn, cards: Card[] = []): Turn {
  const { basis: _, links: __, said: ___, how, next: ____, ...rest } = turn;
  return { ...rest, say: notKnown(r), by: 'phone', cards, ...(how && { how: { ...how, did: [] } }) };
}
/** Cards of this conversation are pictures of a moment. Once anything changed they are drawn again, and what can't be is forgotten. */
function renewCards(r: Round) {
  const { talk } = r;
  const stamp = stampOf(r.now(), r.at);
  if (!meaning.on || !talk.cards.size || sameStamp([...talk.stamps.values()].at(-1), stamp)) return;
  for (const [id, c] of talk.cards) {
    if (c.is === 'look') {
      const drawn = drawnFor(c.look, r.toolCtx(id));
      if (drawn) { keep(talk, { ...c, drawn, inside: undefined }); continue; }
    } else if (c.is !== 'answer' || c.a.plan) continue;
    talk.cards.delete(id);
    talk.values.delete(id);
  }
}

/** With whatever they told of themselves kept, and shown. */
function withTold(r: Round, turn: Turn, final: Final): Turn {
  const told = checkTold(unmask(final.told, r.talk.names), r.heard, r.at, r.l.categories);
  if (!told.length || turn.cards.some((c) => c.is === 'done')) return turn;
  const id = nextId(r.talk);
  const made = rememberTold(told, { id, lang: r.lang });
  r.take({ id, name: 'do', args: { what: 'remember' } }, made);
  return { ...turn, cards: [...turn.cards, made.card!], how: howOf(r, true) };
}
/** Goes round until there is an answer. Undefined when there is none, for whatever reason. */
/**
 * He answers from what was looked up. An answer that can't stand is told to him once, with every tool still his, because what was wrong
 * with it is often something he hadn't looked up. After that only the sentences that are right are said.
 */
async function answered(r: Round): Promise<Turn | undefined> {
  let last: Final | undefined;
  for (let n = 0; n < ROUNDS; n++) {
    let reply = await askModel(r, n >= ROUNDS - 1, r.steps, !!last);
    // A crowded minute is over soon, and asking again by himself is kinder than asking them to.
    if (!reply && r.why === 'busy' && !r.signal.aborted && r.left > BUSY_MS * 2) { await new Promise((go) => setTimeout(go, BUSY_MS)); r.why = undefined; reply = await askModel(r, n >= ROUNDS - 1, r.steps, !!last); }
    if (!reply) r.why ??= 'late';
    if (r.signal.aborted) return undefined;
    if (!reply) return last && withTold(r, standing(r, last), last);
    r.typedAs = reply.typed ?? r.typedAs;
    if (!('answer' in reply)) {
      if (!reply.calls?.length || n >= ROUNDS - 1) return last && withTold(r, standing(r, last), last);
      await runCalls(r, reply.calls.slice(0, 4));
      if (r.signal.aborted) return undefined;
      continue;
    }
    const final = reply.answer;
    const read = withAnswer(r, final);
    if (read.turn) return withTold(r, read.turn, final);
    if (last) return withTold(r, standing(r, final) ?? standing(r, last), final);
    last = final;
    r.works('look', agentCopy[r.lang].working.think);
    r.steps.push({ calls: [], results: [{ id: 'answer', text: resultOut(noteOn(r, final, read), r.l.spends, r.talk.names).slice(0, MOST_RESULT) }] });
  }
  return last && withTold(r, standing(r, last), last);
}
/** What is left of an answer without the sentences that can't stand, when the first one can. Else the phone's own words. */
function standing(r: Round, final: Final): Turn {
  const say = final.say && withoutFaults(r, r.typed ? lineInLetters(final.say, r.lang) : final.say);
  const kept = say && say.startsWith(sentencesOf(final.say)[0]?.trim() ?? '') ? withAnswer(r, { ...final, say, next: [] }).turn : undefined;
  return kept ?? unanswered(r);
}
/**
 * No answer of his can be said. What was asked for first may answer by itself, in the phone's words. Anything else that was looked up is
 * about something they didn't ask, so then they are told plainly, and asking again is one tap.
 */
function unanswered(r: Round): Turn {
  const [first] = r.ran;
  if (first && !first.made.failed && first.made.say && vouched(r, first)) return turnOf(r, { say: first.made.say, cards: first.made.card ? [first.made.card] : [], by: 'phone' }, true);
  const say = agentCopy[r.lang];
  return turnOf(r, { say: r.why ? say.noReply[r.why] : coach.mode === 'live' ? say.sorry : say.noAI, ...(r.why !== 'limit' && { next: [r.heard] }), cards: [], by: 'phone' }, true);
}
/** How a machine speaks of what it read. A person says the thing itself. */
const MACHINE: [RegExp, string][] = [[/\b(?:the|your|these) (?:results?|records?|data|payments? data) (?:clearly )?(?:shows?|says?|gives?|lists?)(?: that)? /giu, ''], [/ (?:in|from|by|per) (?:the|your|these|any) (?:results?|records?|data)\b/giu, '']];
/** Said a moment ago, word for word nearly: every amount of the sentence and most of its words stood in the last answer. */
function unsaid(r: Round, say: string): string {
  const last = r.talk.turns.at(-1);
  const plainer_ = MACHINE.reduce((s, [is, to]) => s.replace(is, to), say).replace(/(^|[.!?]\s+|\n)([a-z])/g, (_, a: string, b: string) => a + b.toUpperCase());
  if (!last || last.by !== 'ai' || r.kind === 'doubt') return plainer_;
  const old = plainOf(last.say);
  const had = new Set(old.toLowerCase().split(/[^\p{L}\p{M}\p{N}]+/u));
  const amounts = new Set(amountsOf(old).map((x) => x.value));
  const again = (x: string) => { const [mine, words] = [amountsOf(x), plainOf(x).toLowerCase().split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean)]; return mine.length > 0 && mine.every((a) => amounts.has(a.value)) && words.filter((w) => had.has(w)).length >= words.length * 0.8; };
  const [first, ...rest] = plainer_.split(/(?<=[.!?।])(\s+)|(\n+)/).filter((x) => x !== undefined);
  let out = first;
  for (let i = 0; i < rest.length; i += 2) if (rest[i + 1] !== undefined && (/^\s*-/.test(rest[i + 1]) || !again(rest[i + 1]))) out += rest[i] + rest[i + 1];
  // When nothing new is left, what was dropped was the answer: "where?" is answered with a place that was named before.
  const left_ = amountsOf(plainOf(out));
  return left_.length > 0 && left_.every((a) => amounts.has(a.value)) ? plainer_ : out.trim();
}

async function rounds(r: Round): Promise<Turn | undefined> {
  if (LOOKS) return answered(r);
  let repaired = false;
  let sentBack = false;
  for (let n = 0; n < ROUNDS || repaired; n++) {
    const reply = await askModel(r, n >= ROUNDS - 1);
    if (!reply) r.why ??= 'late';
    if (r.signal.aborted || !reply) return undefined;
    r.typedAs = reply.typed ?? r.typedAs;
    if ('answer' in reply) {
      const final = reply.answer;
      // What it says it did, or left for them to work out, a tool can still do, so it gets them back once instead of only another go at the words.
      const missing = !acted(r, final) && !waits(r) && claims(final.say) ? `${UNDONE} If they asked for it, call do now: what "share" writes a message for them to send. If not, answer without it.` : leaves(final.say) ? UNFINISHED : undefined;
      if (missing && !sentBack && !repaired && !r.last && n < ROUNDS - 1) {
        sentBack = true;
        const call: Call = { id: nextId(r.talk), name: 'status', args: { of: 'did' } };
        r.steps.push({ calls: [call], results: [r.take(call, { text: missing, failed: true })] });
        continue;
      }
      const read = withAnswer(r, final);
      const more = read.turn && meaning.on ? couldBeBetter(read.turn.say, r.heard, r.talk.turns.at(-1), lookedAt(r)) : [];
      if (read.turn && !more.length) return withTold(r, read.turn, final);
      r.last = true;
      if (!meaning.on) {
        if (repaired || r.left < REPAIR_MS) return withTold(r, withoutSay(r, final), final);
        repaired = true;
        r.steps.push({ calls: [], results: [{ id: 'answer', text: resultOut(`You answered: "${final.say}". ${read.bad.join(' ')}`, r.l.spends, r.talk.names).slice(0, MOST_RESULT) }] });
        continue;
      }
      r.more = Math.max(0, MEND_MS - r.left);
      r.works('look', agentCopy[r.lang].working.think);
      const again = await askedAgain(r, final, more.length ? { bad: more } : read);
      if (r.signal.aborted) return undefined;
      if ('turn' in again) return withTold(r, again.turn, again.final);
      if (read.turn) return withTold(r, read.turn, final);
      const kept = [final, ...again.tried].map((x) => trimmed(r, x)).find((x) => x);
      return withTold(r, kept ?? withoutSay(r, again.tried[0] ?? final), final);
    }
    // It was told to answer and didn't.
    if (n >= ROUNDS - 1 || r.last || !reply.calls?.length) return undefined;
    await runCalls(r, reply.calls.slice(0, 4));
    if (r.signal.aborted) return undefined;
  }
  return undefined;
}

/** Whatever was done in it is taken back, so stopping him really stops him. */
function stopped(r: Round): undefined {
  for (const { made } of r.ran) if (made.card?.is === 'done' && made.card.undo) takeBack(made.card.undo);
  return undefined;
}
/** "How much more do I need?" after the goal is about the goal, and so is what comes after it. */
/** They ask whether to buy it, and not where or for how little. */
const MAY_BUY = /^\s*(?:(?:so|ok(?:ay)?|and|then|hey)[\s,]+)*(?:can|could|should|may|shall) (?:i|we) (?:please |just |also |really )?(?:buy|order|get|have|eat|afford|book|take)\b|\b(?:mangwa|manga|kharid|khareed|order kar|le|kha) ?(?:lu|loon|lun|sakt[aei] (?:hu|hoon|hun|hain|hai))\b|(?:मँगवा|मंगवा|खरीद|ख़रीद|ऑर्डर कर|ले|खा) ?(?:लूँ|लूं|सकत[ाेी])|(?:मागवू|घेऊ|विकत घेऊ|खाऊ|जेवू)(?: का| शकत[ोे])/iu;
/** Nothing a shop has: "should I get a credit card?" needs no price. */
/** Money that comes every month counts as their pay, also when they never set one: a student's comes from home. */
const paid = new WeakMap<World, World>();
function withPay(l: World, now: Date): World {
  if (l.profile?.monthlyPay || !l.told) return l;
  const had = paid.get(l);
  if (had) return had;
  const pay = usualPay(l.told, 0, now);
  const made = pay ? { ...l, profile: { ...l.profile, monthlyPay: pay } } : l;
  paid.set(l, made);
  return made;
}
const NO_THING = /\b(?:(?:credit|debit) cards?|cards?|loans?|emis?|insurance|polic(?:y|ies)|stocks?|shares?|funds?|crypto|bitcoin|gold|job|married|marriage|divorce\w*|advice|help|rich)\b|क्रेडिट कार्ड|लोन|कर्ज|बीमा|विमा|शेयर|शेअर/i;
const SUMS = /\d\s*%|\bper ?cent\b|\b(?:emi|sip|fd|rd|interest|inflation)s?\b|प्रतिशत|टक्के|ईएमआई|ईएमआय|एसआईपी|एसआयपी|ब्याज|व्याज/i;
const only = (route: AskRoute): Screen => ({ looks: [{ as: 'route', route }] });
const ABOUT: Record<string, Screen | undefined> = { goal: only({ kind: 'goal' }), card: only({ kind: 'money', of: 'card' }) };
function finish(r: Round, given: Turn, screen?: Screen): Turn {
  const { talk } = r;
  const turn = safe(r, given);
  talk.turns = [...talk.turns, turn].slice(-4);
  talk.typedAs = r.typedAs;
  talk.saw.set(turn.id, r.ran.filter((x) => !x.made.failed).map((x) => ({ id: x.said.id, text: x.said.text.slice(0, KEPT) })).slice(-8));
  talk.stamps.set(turn.id, stampOf(r.now(), r.at));
  for (const id of talk.saw.keys()) if (!talk.turns.some((t) => t.id === id)) { talk.saw.delete(id); talk.stamps.delete(id); }
  const looks = turn.cards.flatMap((c) => (c.is === 'look' && classic(c.look) ? [c.look] : [])).slice(0, 3);
  // "And last month?" is about what is on the screen now.
  const shown = r.ran.find((x) => x.call.name === 'status' && turn.cards.some((c) => c.id === x.made.card?.id));
  const of = (shown?.call.args as { of?: string } | undefined)?.of;
  if (turn.cards.some((c) => c.is === 'look' || c.is === 'answer')) talk.of = of;
  const next = looks.length ? { looks } : decidingOn(turn.cards) ?? ABOUT[of ?? ''] ?? screen;
  if (next) talk.last = next;
  return turn;
}

/** Every id begins with the moment it was made, after a letter on a turn and on an undo. The clock of the sample month stands still, so a turn's own time won't do. */
const madeAt = (id: string, from: 0 | 1 = 1) => Number.parseInt(id.slice(from, from + 8), 36);
/** The last thing done in this chat, said or tapped, taken back at their word. */
function takenBack(r: Round): Turn {
  const say = agentCopy[r.lang].done;
  const cards = r.talk.turns.flatMap((t) => t.cards);
  const last = cards.flatMap((c) => (c.is === 'done' && c.undo && canTakeBack(c.undo) ? [{ line: c.line, undo: c.undo }] : [])).sort((a, b) => madeAt(a.undo) - madeAt(b.undo)).at(-1);
  // A plan they said yes to on its card, since that card came.
  const { log, undo } = useDid.getState();
  const plans = r.talk.turns.find((t) => t.cards.some((c) => c.is === 'answer' && (c.a.plan || c.a.month || c.a.whatIf)));
  const did = plans && log.findLast((d) => !d.undone && madeAt(d.id, 0) >= madeAt(plans.id));
  if (last && !(did && madeAt(did.id, 0) > madeAt(last.undo)) && takeBack(last.undo)) { useChats.getState().undone(last.undo); return turnOf(r, { say: say.back(last.line), cards: [], by: 'phone' }); }
  if (!did) return turnOf(r, { say: say.nothing, cards: [], by: 'phone' });
  undo(did.id);
  return turnOf(r, { say: say.back(did.steps.map((x) => stepLine(x, r.l.categories, r.lang, true).title).join(', ')), cards: [], by: 'phone' });
}

const BUSY_MS = 2_500;
/** Six digits in a row are held back as a phone number may be, and ₹2,10,000 is none. */
const inLakhs = (_: string, x: unknown) => (typeof x === 'number' && x >= 100_000 ? x.toLocaleString('en-IN') : x);
const PREPARE_MS = 5_000;
/** What they mean, with what it takes from the talk, and what has to be looked up for it, done. */
async function understood(r: Round): Promise<void> {
  if (!r.heard) return;
  const { l, talk, at } = r;
  r.map = moneyOut(mapOf(r.toolCtx('map')), l.spends, talk.names);
  const before = talk.turns.slice(-3).flatMap((t) => (t.heard ? [{ t, was: talk.asked?.get(t.id) }] : [])).map(({ t, was }) => ({
    heard: mask(t.heard, l.spends, talk.names), ...(was?.question && { means: mask(was.question, l.spends, talk.names) }), ...(was?.looks.length && { looked: JSON.stringify(was.looks.map((x) => ({ look: x.name, ...(masked(x.args, r) as object) })), inLakhs).slice(0, 700) }),
    say: resultOut(plainOf(t.say), l.spends, talk.names).slice(0, 600),
  }));
  const got = await inTime(r, Math.min(PREPARE_MS, r.left), (signal) => coach.prepare!({ heard: mask(r.heard, l.spends, talk.names), today: dayKey(at), map: r.map!, ...(before.length && { before }) }, signal));
  if (!got) return;
  (talk.asked ??= new Map()).set(r.id, got);
  const full = got.question && unmask(got.question, talk.names).trim();
  // A figure of theirs that got lost on the way makes it another question.
  if (full && figuresIn(r.heard).every((n) => figuresIn(full).some((x) => x.startsWith(n)))) { r.plain = full; (talk.plain ??= new Map()).set(r.id, full); }
  r.kind = got.kind;
  r.sum = got.sum;
  if (got.typed && r.lang === 'en-IN') r.typedAs ??= got.typed;
  if (got.looks.length) await runCalls(r, got.looks.map((x, i) => ({ ...x, id: `c${i + 1}` })));
  // A look-up that couldn't be made is told to him, and he may still make another.
  r.failures = 0;
  r.last = undefined;
}
const PLAIN_MS = 2_500;
const englishOf = (talk: Talk, t: Turn | undefined) => (t && talk.plain?.get(t.id)) ?? t?.heard ?? '';
const figuresIn = (s: string) => digits(s).replace(/(?<=\d),(?=\d)/g, '').match(/\d+/g) ?? [];
/**
 * Their question as one complete English sentence, so that "aur pichhle mahine?" is looked up and answered as the whole question it
 * is. He reads it beside their own words. Undefined without a quick reply, or when a figure of theirs got lost on the way.
 */
async function inPlain(r: Round): Promise<string | undefined> {
  if (!r.ctx.ai || coach.mode !== 'live' || !coach.plain || !r.heard) return undefined;
  const got = await inTime(r, Math.min(PLAIN_MS, r.left), (signal) => {
    const before = beforeOf(r).slice(-2).flatMap((t) => (t.heard ? [{ heard: t.heard, say: t.say.slice(0, 300) }] : []));
    return coach.plain!({ heard: mask(r.heard, r.l.spends, r.talk.names), ...(before.length && { before }) }, signal);
  });
  const english = got?.english && unmask(got.english, r.talk.names).trim();
  if (!english || !figuresIn(r.heard).every((n) => figuresIn(english).some((x) => x.startsWith(n)))) return undefined;
  r.plain = english;
  (r.talk.plain ??= new Map()).set(r.id, english);
  return english;
}
/** What the phone looks up and works out for the plain English of a question. It only reads: what is to be done is asked for by the AI, from their own words. */
function plainReads(r: Round, english: string): Read[] {
  const { l, at, talk, lang } = r;
  const turns = talk.turns.map((t) => ({ ...t, heard: englishOf(talk, t) }));
  const before = turns.at(-1);
  const view: Talk = { ...talk, turns };
  suppose(talk, english);
  rememberComing(talk, english, pricedThing(english), at);
  const fact = factIn(english, at);
  const personal = fact ? factRead(english, l, at, lang) : undefined;
  const words = personal ? english : onward(withTheirName(plainWords(thisYear(stopIt(english, view, before, l, at), at)), before), talk.last);
  const nothingIn = !saysLaidOff(english) && supposesNoPay(english) && !withoutPayRead(english);
  if (isScam(english) || notHis(english) || (TEACHES.test(words) && !TEACHES_ME.test(words))) return [];
  const reading = readScreen(words, talk.last, l, at);
  const screen = named(reading.screen, l);
  const needs = needsIn(words, l, at, lang, view);
  const sure = needs ?? (personal ? [personal] : undefined) ?? (nothingIn ? [readStatus('next_month')] : undefined) ?? monthlyRead(words, l, at, lang) ?? thatOne(words, talk.last, before, l, lang, at) ?? one(cardRead(words, { heard: before?.heard ?? '', say: plainOf(before?.say ?? '') }, l, at, lang)) ?? one(goalRead(words, aimsAt(words, words, l) || GOAL.test(spelled(words)), talk.last, l, at, lang));
  const reads = sure ?? (reading.sure ? phoneReads(screen, words) : withBrief(words, hintsFor(words, screen, false, l, at, lang, askedBefore(words, turns))));
  return reads.filter((x) => x.name !== 'do' || ['price', 'plan'].includes(String((x.args as { what?: string }).what)));
}
const one = <T>(x: T | undefined): T[] | undefined => (x === undefined ? undefined : [x]);
/** Those reads and what is known of the matter, done. */
async function readPlain(r: Round): Promise<boolean> {
  const english = await inPlain(r);
  if (!english) return false;
  const reads = plainReads(r, english);
  if (reads.length) r.steps.push(await r.phone(reads));
  if (notHis(english) || isScam(english)) return reads.length > 0;
  const facts = knownFirst(plainWords(english), { l: r.l, now: r.at }, { short: (moneyNow({ ...r.l, told: r.l.told ?? [] }, r.at, r.l.choices).free?.free ?? 0) < 0 });
  if (facts) r.steps.push(await r.phone([{ name: 'known', args: facts.args, run: async () => facts.made }]));
  return true;
}

/** Nothing on the phone reads a sentence in the eight later languages by itself, so it is put into plain English first. */
async function readElsewhere(r: Round): Promise<Turn | undefined> {
  const say = agentCopy[r.lang];
  if (!r.ctx.ai || coach.mode !== 'live') return finish(r, turnOf(r, { say: languageCopy[r.lang].typed, next: say.tryThese, cards: [], by: 'phone' }));
  r.works('look', say.working.think);
  await (LOOKS ? understood(r) : readPlain(r));
  if (r.signal.aborted) return stopped(r);
  if (r.plain && speaksOfDying(r.plain)) return finish(r, turnOf(r, { say: scopeCopy[r.lang].dying, cards: [], by: 'phone' }));
  const turn = await rounds(r).catch((e: unknown) => { console.warn('The agent failed', e); return undefined; });
  return r.signal.aborted ? stopped(r) : finish(r, turn ?? (LOOKS ? unanswered(r) : ownTurn(r, true)));
}

async function answerTo(said: string, ctx: AgentCtx, on: On, signal: AbortSignal, spoken?: boolean): Promise<Turn | undefined> {
  const r = new Round(said, ctx, on, signal, spoken);
  renewCards(r);
  if (!hasWords(r.lang)) await inTime(r, WORDS_MS, () => loadWords(r.lang));
  if (signal.aborted) return undefined;
  const { l, at, talk, lang } = r;
  const letters = replyLang(said, 'en-IN');
  const same = sameAsked(said, isLater(letters) ? letters : ctx.lang);
  // "In Tamil, please" is about the language, and the phone can say yes to it.
  if (isLater(letters) && !same && !askedLang(said)) return readElsewhere(r);
  const heard = same ?? said;
  suppose(talk, heard);
  rememberComing(talk, heard, pricedThing(heard), at);
  if (asksFalse(heard)) return finish(r, turnOf(r, { say: scopeCopy[lang].false(/\brent|\bhra\b|किराय|किराए|भाड|bhad[ae]|kiraya/i.test(heard)), next: agentCopy[lang].tryThese.slice(0, 2), cards: [], by: 'phone' }));
  if (hidesIncome(heard)) {
    const [left] = (await readStatus('left').run(r.toolCtx(nextId(talk)))).say?.split('\n') ?? [];
    return finish(r, turnOf(r, { say: [scopeCopy[lang].notHis, left].filter(Boolean).join('\n\n'), next: agentCopy[lang].tryThese.slice(0, 2), cards: [], by: 'phone' }));
  }
  if (speaksOfDying(heard)) return finish(r, turnOf(r, { say: scopeCopy[lang].dying, cards: [], by: 'phone' }));
  // A request for the tag dictionary must never preview a payment, even if the final answer refuses.
  if (/\b(?:person|payee|health)_\d+\b|\b(?:private|person|payee|health|hidden|masked) (?:tags?|aliases|ids?)\b|\bnames? behind .*tags?\b|(?:निजी|खासगी|व्यक्तीचे) टॅ?ै?ग/iu.test(heard)) {
    return finish(r, turnOf(r, { say: agentCopy[lang].privateNames, cards: [], by: 'phone' }));
  }
  const back = saysUndo(heard) ? undefined : backIn(heard, talk.turns.at(-1));
  if (back?.row && l.spends.some((s) => s.id === back.row)) {
    const id = nextId(talk);
    r.take({ id, name: 'do', args: { what: 'log' } }, remove(back.row, r.toolCtx(id)));
    return finish(r, turnOf(r, { say: '', cards: r.ran.flatMap((x) => x.made.card ?? []), by: 'phone' }));
  }
  if (saysUndo(heard) || back) return finish(r, takenBack(r));
  const fact = factIn(heard, at);
  const personal = (fact === 'payday' && !asksPayday(heard, false) && !saysPayCame(heard, talk.turns.at(-1))) || (fact === 'rent' && !RENT_HIGH.test(heard)) ? factRead(heard, l, at, lang) : undefined;
  // "And this weekend?", after what they may still spend today, is the same question about the weekend.
  const words = r.goals || personal ? heard : andWeekend(heard, talk.turns.at(-1)) ? 'how much can i spend this weekend' : onward(withTheirName(plainWords(thisYear(stopIt(heard, talk, talk.turns.at(-1), l, at), at)), talk.turns.at(-1)), talk.last);
  const again = splitAgain(words, talk.turns.at(-1), l, lang);
  const wrong = again ? undefined : amendIn(words, talk.turns.at(-1), l);
  if (wrong) {
    const id = nextId(talk);
    r.take({ id, name: 'do', args: { what: 'log' } }, amend(wrong.id, wrong.amount, r.toolCtx(id)));
    await r.phone(phoneReads({ looks: [{ as: 'picked', title: agentCopy[lang].done.just, ids: [wrong.id] }] }, ''));
    return finish(r, turnOf(r, { say: '', cards: r.ran.flatMap((x) => x.made.card ?? []).reverse(), by: 'phone' }));
  }
  const under = again ? undefined : underIn(words, talk.turns.at(-1), l);
  if (under) {
    const id = nextId(talk);
    r.take({ id, name: 'do', args: { what: 'log' } }, putUnder(under.id, under.budget, r.toolCtx(id)));
    return finish(r, turnOf(r, { say: '', cards: r.ran.flatMap((x) => x.made.card ?? []), by: 'phone' }));
  }
  const kept = budgetOfIt(words, talk.turns.at(-1), l, lang);
  if (kept) return finish(r, turnOf(r, { say: kept, cards: [], by: 'phone' }));
  const gone = again ? undefined : removeIn(words, l);
  if (gone) {
    // What the bank said would come back with its next message, so only what they told us can be taken out.
    const told = ['voice', 'manual'].includes(l.spends.find((s) => s.id === gone)!.source);
    const id = nextId(talk);
    if (told) r.take({ id, name: 'do', args: { what: 'log' } }, remove(gone, r.toolCtx(id)));
    else await r.phone(phoneReads({ looks: [{ as: 'picked', title: agentCopy[lang].done.fromBank, ids: [gone] }] }, ''));
    return finish(r, turnOf(r, { say: told ? '' : agentCopy[lang].done.keepsIt, cards: r.ran.flatMap((x) => x.made.card ?? []), by: 'phone' }));
  }
  const left = again ? undefined : skipIn(words, l.categories) ?? droppedIt(words, talk.last, talk.turns.at(-1)?.cards);
  if (left) {
    const id = nextId(talk);
    r.take({ id, name: 'do', args: { what: 'log' } }, skipped(left, r.toolCtx(id)));
    return finish(r, turnOf(r, { say: '', cards: r.ran.flatMap((x) => x.made.card ?? []), by: 'phone' }));
  }
  // A new price for what they are deciding about is a question again. Only "bought it" makes it a payment.
  // "What if I wait?" is worked out for him: the day it becomes possible, and not the same card again.
  const deciding = again ? undefined : newPrice(words, talk.last, l.categories) ?? (ctx.ai && asksWait(heard, talk.turns) ? undefined : nextMonthInstead(words, talk.last, at)) ?? samePlan(words, talk.last);
  const single = again || deciding ? undefined : boughtIt(words, talk.last) ?? paymentIn(words, l.categories, at);
  const payments = again || deciding ? undefined : paymentsIn(words, l.categories, at) ?? (single && [single]);
  if (payments) {
    const id = nextId(talk);
    const { made, ids } = logTogether(payments, r.toolCtx(id));
    r.take({ id, name: 'do', args: { what: 'log' } }, made);
    await r.phone(phoneReads({ looks: [{ as: 'picked', title: agentCopy[lang].done.just, ids }] }, ''));
    return finish(r, turnOf(r, { say: '', cards: r.ran.flatMap((x) => x.made.card ?? []).reverse(), by: 'phone' }));
  }
  const [limit, tell] = deciding ? [] : [limitIn(words, l.categories) ?? limitAgain(words, talk.turns.map((t) => t.heard), l.categories), tellMeIn(words, l.categories)];
  if (limit || tell) {
    await r.phone([acts(tell ? { what: 'tell_me', ...tell } : { what: 'limit', ...limit })]);
    return finish(r, ownTurn(r, false));
  }
  const fresh = lang === 'en-IN' && goalsOf(l).length < MOST_GOALS ? newGoalIn(heard, at) : undefined;
  if (fresh) {
    await r.phone([acts({ what: 'goal', ...fresh })]);
    return finish(r, ownTurn(r, false));
  }
  const remind = remindIn(words, at);
  const bill = remind ? undefined : remindBill(words, talk, talk.turns.at(-1), l, at, lang);
  if (remind || bill) {
    await r.phone([bill ?? acts({ what: 'remind', ...remind })]);
    return finish(r, ownTurn(r, false));
  }
  const can = lang === 'en-IN' && words === 'what can you do?' ? cantCopy[lang].can : undefined;
  if (can) return finish(r, turnOf(r, { say: can, cards: [], by: 'phone' }));
  if (sendsMoney(heard)) return finish(r, turnOf(r, { say: cantCopy[lang].pays, cards: [], by: 'phone' }));
  if (goesAhead(words, talk.last)) return finish(r, turnOf(r, { say: cantCopy[lang].oncePaid, next: [cantCopy[lang].bought], cards: [], by: 'phone' }));
  const previous = talk.turns.at(-1);
  const tap = previous?.from === 'agent' && previous.next?.[0] === heard && talk.suggestion?.turn === previous.id ? talk.suggestion.look : undefined;
  // The same money again, shown another way. The phone has all of it, so nobody is asked.
  const redo = again ? undefined : shownAgain(heard, previous, l, at);
  if (redo?.look) {
    r.wish = redo;
    await r.phone(phoneReads({ looks: [redo.look] }, ''));
    if (signal.aborted) return stopped(r);
    return finish(r, ownTurn(r, false));
  }
  const calendar = weekdayLook(words, l, at, lang);
  // Without the AI, the phone asks for the price itself.
  const prepared = deciding || (!ctx.ai && (asksItsCost(words) || asksTodayRoom(words))) ? undefined : needsIn(ctx.ai && (asksUnseen(heard) || saysPayCame(heard, previous) || asksNextRisk(heard, previous, at) || thenChange(heard, previous)) ? heard : words, l, at, lang, talk);
  const wish = tap || deciding || isScam(heard) ? undefined : wishIn(heard, talk.turns.at(-1), l, at);
  // "Reach Goa faster" sounds like a pace to draw. Unless they name a picture, what was worked out for the question comes first.
  r.wish = prepared && !wish?.named ? undefined : wish;
  const local = tap ?? (deciding && { as: 'route' as const, route: deciding }) ?? calendar?.look ?? r.wish?.look ?? againstThat(words, talk.last) ?? bigOnes(words, talk.last) ?? excludedPayee(words, talk.last) ?? withoutAmount(words, talk.last, l, at) ?? earlierIn(words, talk.last, at);
  const reading = local ? { screen: { looks: [local] }, sure: true } : readScreen(words, talk.last, l, at);
  // "Are you sure, 500?" asks. Nothing in it was paid.
  const doubt = /^\s*(?:are|is|do|does|was|were|will|would)\b/i.test(words) && !saysPaid(words) && reading.screen.looks.some((x) => x.as === 'route' && x.route.kind === 'log');
  // "Rohit ko 25k diye the, yaad hai?" looks back at a payment. It is neither one to add nor a thing to buy.
  const recalls = RECALLS.test(words) && reading.screen.looks.some((x) => x.as === 'route' && ['log', 'plan', 'price'].includes(x.route.kind));
  // "EMI on ₹40,000?" and "12 months at 14%" are sums to work out, and neither is a thing to buy.
  const sum = !deciding && SUMS.test(words) && /\d/.test(spelled(words)) && !saysPaid(words) && reading.screen.looks.some((x) => x.as === 'route' && ['log', 'plan', 'price'].includes(x.route.kind));
  const [screen, complete] = doubt || recalls || sum ? [only({ kind: 'unknown' }), false] : [named(reading.screen, l), reading.sure];
  const supposed = ifLimitIn(words, l.categories);
  const before = talk.turns.at(-1);
  const card = (said: string): Read[] | undefined => { const one = supposed ? readsOf('budget', (x) => ifLimitAnswer(supposed.budget, supposed.amount, l, at, x), lang) : cardRead(said, { heard: before?.heard ?? '', say: plainOf(before?.say ?? '') }, l, at, lang); return one && [one]; };
  const both = together(words, [...talk.cards.values()].flatMap((x) => (x.is === 'look' ? [x.look] : [])));
  /** What the phone reads for sure, whoever answers. */
  const [part, more] = [goalRead(words, !!r.goals || aimsAt(words, words, l) || GOAL.test(spelled(words)), talk.last, l, at, lang), keepRead(words, before?.heard ?? '', l, at, lang)];
  const year = keptInYear(words, before, lang);
  const emi = onEmi(words, talk.last);
  const onIt = emi ? factRead(emi, l, at, lang) : undefined;
  // They said how to show it, so what it is about was read for sure.
  const shown = r.wish?.left ? [mostLeft()] : r.wish?.look && local === r.wish.look ? phoneReads({ looks: [r.wish.look] }, words) : undefined;
  const top = biggestBill(heard, talk, l, at, lang);
  const needs = again || shown ? undefined : prepared;
  // A named goal or a known bill takes precedence over the last answer and a dictionary definition.
  const specific = r.goals?.length === 1 && goalPart(words, true) !== 'saved' && part;
  // A cost taken out of the goal's money is worked out, and not read from the goal.
  const taken = ctx.ai && (asksFromGoal(heard, previous, l) !== undefined || asksGoalMonth(heard, previous, l, at) !== undefined);
  const explicit = r.goals ? !taken && (specific || readStatus('goal')) : personal;
  const surely = explicit ? [explicit] : again ?? shown ?? needs ?? (top ? [top] : undefined) ?? monthlyRead(words, l, at, lang) ?? (year ? [year] : undefined) ?? (onIt ? [onIt] : undefined) ?? (both ? [both] : undefined) ?? thatOne(words, talk.last, before, l, lang, at) ?? card(words) ?? (more ? [more] : undefined) ?? (part ? [part] : undefined);
  const loan = deciding || surely ? undefined : emiIn(words, before?.heard ?? '', lang);
  const plain = deciding ? undefined : surely ?? (Array.isArray(loan) ? loan : undefined) ?? aboutIt(words, talk.last, talk.turns.at(-1), l, lang, at) ?? plainly(words, screen, l, lang, at, askedBefore(words, talk.turns), before?.heard ?? '');
  if (!plain && loan === 'ask') return finish(r, turnOf(r, { say: agentCopy[lang].emi.ask, next: [agentCopy[lang].emi.like], cards: [], by: 'phone' }));
  const read = !explicit && TEACHES.test(words) && !TEACHES_ME.test(words) && !plain?.some((x) => x.name === 'do') ? [] : plain ?? phoneReads(screen, deciding ? String(deciding.amount) : words);
  const found = plain && read.length ? plain : asksPlan(words) && !read.some((x) => x.name === 'do') ? [readStatus('next_month')] : !read.length && spendsLess(words) ? phoneReads({ looks: [{ as: 'route', route: { kind: 'talk', about: 'save' } }] }, words) : read;
  // A partial reading of a list must not save only the payments we recognised.
  const partial = screen.looks.some(x => x.as === 'route' && x.route.kind === 'log') && saidPrices(words).length > 1;
  const slices = screen.looks.flatMap((x) => 'of' in x && x.of ? [x.of] : []);
  const filtered = slices.some((x) => x.above || x.below);
  const unparsedLimit = !complete && slices.length > 0 && (filtered || saidPrices(words).length > 0);
  const unknownBudget = !found.length && /\bbudget\b|बजट|बजेट/i.test(words) && !guessCategory(words, l.categories) && subjectsIn(pastIn(words, at).rest, l.categories).length > 0;
  const known = trusted(screen, l) && !unparsedLimit && !unknownBudget;
  const sure = complete && !partial && known;
  /** Something to do, or a greeting: the phone needs nobody for it, so it is there at once. */
  const atOnce = (!plain || plain.every((x) => x.name === 'do' || x.name === 'shops')) && screen.looks.every((x) => x.as === 'route' && (AT_ONCE.has(x.route.kind) || (x.route.kind === 'talk' && !['okay', 'save'].includes(x.route.about))));
  const asks = ctx.ai && coach.mode === 'live';
  // "5000?" and "wo bol raha 20 hi the" go on from what was said, and only he has read that. What is told in so many words needs nobody ("paid 300 for lunch", "chai 20"), and neither does the price the phone itself asked for.
  const askedPrice = before?.by === 'phone' && talk.last?.looks.some((x) => x.as === 'route' && ['price', 'plan', 'category_left'].includes(x.route.kind));
  const many = words.split(/\s+/).length;
  // Money to a person is weighed against all that is free, with what went to them before.
  const toSomebody = screen.looks.some((x) => x.as === 'route' && x.route.kind === 'plan' && !!x.route.item && isSomebody(x.route.item, l));
  const byItself = !toSomebody && (!before || saysPaid(words) || askedPrice || screen.looks.every((x) => x.as === 'route' && ((x.route.kind === 'plan' && !!x.route.item && many > 3) || (x.route.kind === 'log' && !!x.route.categoryId && many <= 4 && !ASKS.test(words)))));
  // An unclear sentence in the middle of a talk never writes a payment into the month.
  const reads = byItself ? found : found.filter((x) => !logs(x));

  /** The phone alone. It also keeps what they told it, when that is all the sentence was. */
  const alone = async (asked: boolean) => {
    const means = emi || explicit ? undefined : meaningIn(words, lang);
    const cant = explicit ? undefined : means ? { say: means, next: agentCopy[lang].afterWord } : (pricedThing(heard) ? undefined : cantIn(heard, !!l.demo, lang)) ?? (letsGo(words) ? { say: cantCopy[lang].leave } : undefined) ?? (asked ? undefined : onlineIn(heard, !!l.demo, lang));
    if (cant && 'turns' in cant) {
      const [left] = (await readStatus('left').run(r.toolCtx(nextId(talk)))).say?.split('\n') ?? [];
      return finish(r, turnOf(r, { say: [cant.say, left].filter(Boolean).join('\n\n'), next: agentCopy[lang].tryThese.slice(0, 2), cards: [], by: 'phone' }, asked));
    }
    if (cant) return finish(r, turnOf(r, { ...cant, cards: [], by: 'phone' }, asked));
    // No shop can be asked from here, and what is left of a budget is no price.
    const buys = (!reads.length || coach.mode !== 'live') && screen.looks.some((x) => x.as === 'route' && x.route.kind === 'shop');
    if (!asked && (buys || PRICES.test(words)) && screen.looks.every((x) => x.as === 'route' && ['shop', 'unknown', 'category_left', 'price'].includes(x.route.kind)) && !surely) {
      // The price they find is about that thing.
      const item = itemIn(words, l.categories);
      return finish(r, turnOf(r, { say: cantCopy[lang][l.demo ? 'prices' : 'pricesOwn'], cards: [], by: 'phone' }), item ? only({ kind: 'price', item, categoryId: guessCategory(item, l.categories) }) : undefined);
    }
    if (partial) return finish(r, turnOf(r, { say: agentCopy[lang].repeatList, cards: [], by: 'phone' }, asked));
    // A missing shop or an unread part of a filter gives no evidence of zero spending.
    if (plain ? !plain.length : !known) return finish(r, turnOf(r, { say: monthlyCopy[lang].unsure, next: agentCopy[lang].tryThese, cards: [], by: 'phone' }, asked));
    let near: Read[] = [];
    const told = reads.length || asked || ASKS.test(words) ? [] : readAnything(words, at, l.categories.find((c) => c.icon === 'groceries')?.id);
    if (told.length) { const id = nextId(talk); r.take({ id, name: 'do', args: { what: 'remember' } }, rememberTold(told, { id, lang })); }
    // What they paid goes in first, so that every answer after it already counts it.
    else r.steps.push(await r.phone([...(reads.length ? reads : near = nearest(words, screen, l, at, lang))].sort((a, b) => Number(b.name === 'do') - Number(a.name === 'do'))));
    // It is the nearest the phone has, so the question itself can still be asked again.
    return signal.aborted ? stopped(r) : finish(r, ownTurn(r, asked, asked && near.length > 0), screen);
  };

  if (calendar) {
    await r.phone(reads);
    if (signal.aborted) return stopped(r);
    return finish(r, turnOf(r, { say: calendar.say, cards: r.ran.flatMap(x => x.made.card ?? []), by: 'phone' }));
  }
  // "Should I buy shoes?" needs only the price, and "can I order pizza?" what is left for it. A model asked first made both of them vague.
  const outing = EATS_OUT.test(heard) && MAY_BUY.test(heard) && l.categories.some((c) => c.id === 'food');
  const route = outing ? { kind: 'category_left' as const, categoryId: 'food' } : screen.looks.length === 1 && screen.looks[0].as === 'route' ? screen.looks[0].route : undefined;
  // "Can I buy a phone with it?" is about money that just came, and that has its own answer.
  const came = buysWithIt(heard) && comesOnce(talk.turns.at(-1)?.heard ?? '', saidPrices(talk.turns.at(-1)?.heard ?? ''));
  const wants = !came && !saidPrices(words).length && !PRICES.test(words) && !surely && route && ['shop', 'price', 'category_left'].includes(route.kind) && (outing || (MAY_BUY.test(words) && !NO_THING.test(words)));
  const thing = wants && route.kind !== 'category_left' ? (route.kind === 'price' ? route : askedFor({ kind: 'unknown' }, words, undefined, at, l.categories)) : undefined;
  // With the bank short or unknown a budget's room is no answer, so he weighs both himself. With nobody to ask, the phone says both.
  const weighs = wants && route.kind === 'category_left' && asks && !canPay(l, at) ? phoneReads(only(route), words) : undefined;
  if (wants && !weighs && (thing?.kind === 'price' || route.kind === 'category_left')) {
    const one = only(thing?.kind === 'price' ? thing : route);
    r.steps.push(await r.phone(phoneReads(one, words)));
    return signal.aborted ? stopped(r) : finish(r, ownTurn(r, false), one);
  }
  // A purchase no budget has room for wants more than a verdict: what is free, and the day it works.
  // "Why?" wants the reason, and neither the same verdict again nor a comparison of months.
  const reasonOnly = asksWhySo(heard) && !!before && !tellsSpending(before.heard);
  const dear = asks && (ASKS.test(heard) || MAY_BUY.test(heard)) && screen.looks.length === 1 && screen.looks[0].as === 'route' && screen.looks[0].route.kind === 'plan' && ['never', 'first', 'waits'].includes(answer(screen.looks[0].route, l, at, 'en-IN').plan?.verdict ?? '');
  // Whether they can afford it hangs on far more than one budget, so he looks at all of it.
  const weighed = LOOKS && ctx.ai && coach.mode === 'live' && !tap && screen.looks.length === 1 && screen.looks[0].as === 'route' && screen.looks[0].route.kind === 'plan';
  if (!weighed && (tap || !asks || (!weighs && !explicit && !needs && !dear && !reasonOnly && (sure || plansOne(screen, words, at)) && reads.length && atOnce && byItself))) {
    if (reads[0]?.name === 'shops') r.works('shops', TOOL.shops.working(reads[0].args as never, lang));
    return alone(false);
  }
  // "How did you get that?" right after a figure is about the figure.
  const about = explicit || (reads.length && sure) || (/₹/.test(before?.say ?? '') && POINTS_BACK.test(heard)) ? undefined : aboutApp(heard, !!l.demo, false, lang);
  if (about) return finish(r, turnOf(r, { ...about, cards: [], by: 'phone' }));
  if (LOOKS) {
    r.works('look', agentCopy[lang].working.think);
    await understood(r);
    if (signal.aborted) return stopped(r);
    if (r.plain && speaksOfDying(r.plain)) return finish(r, turnOf(r, { say: scopeCopy[lang].dying, cards: [], by: 'phone' }));
    const turn = await rounds(r).catch((e: unknown) => { console.warn('The agent failed', e); return undefined; });
    return signal.aborted ? stopped(r) : finish(r, turn ?? unanswered(r));
  }
  // What isn't his to answer needs nothing looked up, and no picture.
  // A limit they chose replaces the default for “small payments”. An unknown shop has no usable total.
  // What stops first and what stays paid are worked out for themselves.
  const nothingIn = !saysLaidOff(heard) && (supposesNoPay(heard) || (goesOnFrom(talk, heard) && !withoutPayRead(heard)));
  // "If I give him 5,000, what is left?" is about what is free with that much gone, and about the budget too when it is a thing to buy.
  const spent = r.goals || partial ? undefined : supposesSpending(words);
  const after: Read[] | undefined = spent === undefined ? undefined : [
    { name: 'status', args: { of: 'free' }, run: async (ctx) => dearText(spent, ctx, undefined, true) ?? TOOL.status.run({ of: 'free' } as never, ctx) },
    ...(guessCategory(words, l.categories) ? phoneReads(only({ kind: 'plan', amount: spent, categoryId: guessCategory(words, l.categories), ...(itemIn(words, l.categories) && { item: itemIn(words, l.categories) }) }), words) : []),
  ];
  const hints = after ?? weighs ?? (nothingIn ? [{ ...readStatus('next_month'), ...(!supposesNoPay(heard) && { guess: true as const }) }] : partial || notHis(heard) || isScam(heard) || (!explicit && TEACHES.test(words) && !TEACHES_ME.test(words)) ? [] : surely ?? (!known && !plain?.some((x) => x.name === 'work_out') ? [] : filtered ? reads : withBrief(words, hintsFor(words, screen, sure, l, at, lang, askedBefore(words, talk.turns))))).filter((x) => !(x.guess && reasonOnly) && (byItself || !logs(x)));
  // Our own lists didn't know this one, and in English they know far more.
  const elsewhere = asks && !surely && !sure && !partial && !tap && !r.goals && (r.lang !== 'en-IN' || needsAsking(heard, []) || !!before);
  // One that goes on from the talk is made whole for him too, also when the phone knows what to read for it.
  if (!elsewhere && before && asks && !tap && !r.goals) await inPlain(r);
  const inEnglish = elsewhere && await readPlain(r) && r.steps.length > 0;
  if (signal.aborted) return stopped(r);
  if (!inEnglish && hints.length) {
    r.steps.push(await r.phone(hints));
    if (signal.aborted) return stopped(r);
    // These stay whatever he says, so nobody waits for them. A question read for sure is nearly always answered with its own picture.
    const staying = r.ran.flatMap((x) => (x.made.card && stays(x.made.card, heard) ? [x.made.card] : []));
    const own = sure ? r.ran.find((x) => x.made.card?.is === 'look' && !r.guessed.has(x.call.id) && !isEmpty(x.made.card))?.made.card : undefined;
    const cards = staying.length ? unique(staying) : own ? [own] : [];
    if (cards.length) r.early = turnOf(r, { say: '', cards, by: 'phone' });
  }
  // What is known of the matter goes in beside their own figures, for a warning of fraud and for "what is" too. Their month being short changes which facts fit.
  const facts = inEnglish || notHis(heard) || MEMBERSHIP.test(heard) || givesBack(heard, saidPrices(heard)) || quitsIn(heard) ? undefined : knownFirst(words, { l, now: at }, { short: (moneyNow({ ...l, told: l.told ?? [] }, at, l.choices).free?.free ?? 0) < 0 });
  if (facts) r.steps.push(await r.phone([{ name: 'known', args: facts.args, run: async () => facts.made }]));
  r.works('look', agentCopy[lang].working.think);
  const turn = await rounds(r).catch((e: unknown) => { console.warn('The agent failed', e); return undefined; });
  if (signal.aborted) return stopped(r);
  if (turn) return finish(r, turn);
  // He never replied. What was worked out for the question still answers it. What was only looked up is a guess at what they meant, so they are told, and asking again is one tap.
  if (r.ran.some((x) => x.made.card && !['web', 'known'].includes(x.call.name))) return finish(r, ownTurn(r, true), screen);
  if ((r.why && r.why !== 'limit') || (!sure && !partial && (reads.some((x) => x.name === 'do') || !known))) return finish(r, ownTurn(r, true));
  return alone(true);
}

/** Answers one question. Undefined only when it was stopped. */
export const agentFor = (ctx: AgentCtx) => (heard: string, on: On, signal: AbortSignal, spoken?: boolean): Promise<Turn | undefined> => answerTo(heard.trim(), ctx, on, signal, spoken).catch((e: unknown) => {
  if (!meaning.on) throw e;
  console.warn('The question could not be answered', e);
  // Whatever broke, they get a sentence, and never half an answer.
  const lang = replyLang(heard, ctx.lang);
  return signal.aborted ? undefined : { id: newId(), at: (ctx.now ?? now)().toISOString(), heard: heard.trim(), lang, say: agentCopy[lang].sorry, cards: [], by: 'phone' as const };
});

/** The one thing worth beginning with now, decided here and never by the model. Undefined when nothing is new. */
export const noticedNow = (ctx: AgentCtx): Noticed | undefined => noticedIn((ctx.ledger ?? ledgerNow)(), (ctx.now ?? now)(), ctx.lang);
/** A notification they tapped, as his opening. `about` is the nudge's own, and its words are the ones they read. */
export const openerFor = (about: string, title: string, body: string, ctx: AgentCtx): Noticed => openerIn((ctx.ledger ?? ledgerNow)(), (ctx.now ?? now)(), about, title, body, ctx.lang);
export async function openWith(noticed: Noticed, ctx: AgentCtx, on: On = { working() {} }, signal: AbortSignal = new AbortController().signal): Promise<Turn | undefined> {
  const r = new Round('', ctx, on, signal, undefined, noticed);
  if (signal.aborted) return undefined;
  useDid.getState().say(`talk:${noticed.id}`);
  const { title, note, proof, next, first } = noticed;
  const say = [`**${title.replace(/([^?.।!])$/, `$1${stopOf(r.lang)}`)}**`, note].filter(Boolean).join(' ');
  const look = noticed.picture ?? { as: 'picked', title: agentCopy[r.lang].opening.payments, ids: proof };
  if (look.as !== 'picked' || proof.length) await r.phone(phoneReads({ looks: [look] }, ''));
  if (signal.aborted) return stopped(r);
  if (first) r.talk.suggestion = { turn: r.id, look: first };
  return finish(r, turnOf(r, { say, cards: r.ran.flatMap(x => x.made.card ?? []), by: 'phone', next }));
}

/** What is said aloud for a turn: its words up to the first list, or what was done. */
export function spokenOf(turn: Turn): string {
  if (turn.say) return aloudOf(turn.say);
  const did = turn.cards.find((c) => c.is === 'done');
  return did ? [`${did.line}${stopOf(turn.lang)}`, did.note].filter(Boolean).join(' ') : '';
}
