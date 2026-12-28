import { current } from '../../core/about.ts';
import { readAnything } from '../../core/aboutTell.ts';
import { dayKey } from '../../core/money.ts';
import { noteIn } from '../../core/notes.ts';
import { replyLang } from '../../core/replyLang.ts';
import { draw, sameMoney, type Drawn, type Look, type Screen } from '../../core/screen.ts';
import type { Lang } from '../../core/types.ts';
import { digits } from '../../core/when.ts';
import { agentCopy } from '../../i18n/agent.ts';
import { leadingText, wordsFor } from '../../i18n/screen.ts';
import { coach } from '../../services/coach.ts';
import { numberWord, saidPrices, tokens } from '../../services/parse.ts';
import { readScreen } from '../../services/screenRead.ts';
import { useAbout } from '../../state/about.ts';
import { useDid, world } from '../../state/did.ts';
import { useJobs } from '../../state/jobs.ts';
import { now } from '../../state/store.ts';
import { unmask } from '../names.ts';
import { briefFor, mask, monthFor, requestFor, resultOut, type Month } from '../outbound.ts';
import { checkTold } from '../told.ts';
import type { Brief } from '../wire.ts';
import { check } from './check.ts';
import { keep, nextId, type Made, type Talk, type ToolCtx, type World } from './context.ts';
import { numbersOf } from './numbers.ts';
import { noticedIn, openerIn, type Noticed } from './opener.ts';
import { paymentsIn } from './payments.ts';
import { excludedPayee, phoneReads, weekdayLook, type Read } from './phone.ts';
import { argsProblem } from './tools.ts';
import { lookCard } from './tools/look.ts';
import { leaveNote, logTogether, rememberTold } from './tools/do.ts';
import { TOOL } from './tools/index.ts';
import { aloud } from './tools/status.ts';
import type { Before, Call, Card, Final, How, Reply, Request, Result, Step, ToolName, Turn, Working } from './types.ts';
import { takeBack } from './undo.ts';

/**
 * One question from beginning to end. The phone reads it first, and shows its own picture at once when it is sure. Then the
 * model chooses tools, the phone runs them, and it goes round until there is an answer. Whatever fails, what the phone worked
 * out is still there to show.
 */

export { newTalk, type Talk } from './context.ts';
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
export type On = { working(w: Working): void; show(t: Turn): void };
export type Clip = { uri: string; levels: readonly number[] };
const ROUNDS = 3;
const ALL_MS = 14_000;
const STAND_IN_MS = 75_000;
/** With less than this left, a second try at the sentence would only make them wait. */
const REPAIR_MS = 2500;
const KEPT = 600;
const MOST_RESULT = 3000;
const MOST_STEPS = 6;

const ledgerNow = (): World => ({ ...world(), watches: useJobs.getState().watches });
const newId = () => `t${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
/** Drawable again from its own words: a sum of earlier results and picked payments are not. */
const classic = (l: Look) => l.as !== 'sum' && l.as !== 'picked' && l.as !== 'repeats' && l.as !== 'odd' && l.as !== 'months' && l.as !== 'forecast';

type Ran = { call: Call; made: Made; said: Result };

class Round {
  readonly ran: Ran[] = [];
  readonly steps: Step[] = [];
  readonly done = new Set<string>();
  readonly started = Date.now();
  readonly id = newId();
  last?: true;
  failures = 0;
  noReply = false;
  /** Cards already in front of them. */
  shown = new Set<string>();
  first?: Card;
  readonly heard: string;
  readonly ctx: AgentCtx;
  readonly on: On;
  readonly signal: AbortSignal;
  readonly clip?: Clip;
  readonly l: World;
  readonly at: Date;
  readonly lang: Lang;
  readonly noticed?: Noticed;
  brief?: Brief;
  constructor(heard: string, ctx: AgentCtx, on: On, signal: AbortSignal, clip?: Clip, noticed?: Noticed) {
    this.heard = heard; this.ctx = ctx; this.on = on; this.signal = signal; this.clip = clip; this.noticed = noticed;
    this.l = (ctx.ledger ?? ledgerNow)();
    this.at = (ctx.now ?? now)();
    this.lang = heard ? replyLang(heard, ctx.lang) : ctx.lang;
  }
  get talk() { return this.ctx.talk; }
  get left() { return (coach.standIn?.() ? STAND_IN_MS : ALL_MS) - (Date.now() - this.started); }

  /** Everything she may quote. */
  known(): { known: Set<number>; given: Set<number> } {
    const said = [this.heard, ...this.talk.turns.map((t) => t.heard)];
    const web = (r: Ran) => r.call.name === 'web' || r.call.name === 'shops';
    const pages = this.ran.filter(r => !r.made.failed && web(r)).map((r) => r.said.text);
    const found = this.ran.filter((r) => !r.made.failed && !web(r)).map((r) => r.said.text);
    const given = numbersOf([...said, ...pages]);
    for (const s of said) for (const n of [...saidPrices(s), ...tokens(digits(s).toLowerCase()).flatMap((w) => numberWord(w) ?? [])]) given.add(n);
    const own = numbersOf([...found, JSON.stringify(this.brief ?? {}), ...[...this.talk.saw.values()].flat().map((r) => r.text)]);
    const known = new Set([...given, ...own, ...numbersOf(this.talk.turns.filter(t => !t.here).map(t => t.say))]);
    return { known, given };
  }
  /** Their money after what was done for this question, where `l` is what it began with. */
  now(): World { return this.ctx.ledger ? this.ctx.ledger() : ledgerNow(); }
  toolCtx(id: string): ToolCtx {
    return { id, l: this.now(), now: this.at, lang: this.lang, heard: this.heard, earlier: this.talk.turns.at(-1)?.heard ?? '', talk: this.talk, signal: this.signal, ...this.known(),
      ...(this.ctx.upi && { upi: this.ctx.upi }), ...(this.clip && { clip: this.clip }), done: this.done };
  }
  /** Keeps what a call gave. Its text is masked here, whichever tool wrote it. */
  take(call: Call, made: Made): Result {
    let text: string;
    try { text = resultOut(made.text, this.l.spends, this.talk.names).slice(0, MOST_RESULT) || 'Nothing.'; } catch { text = 'It is on their screen, and can\'t be told to you.'; }
    const said = { id: call.id, text };
    this.ran.push({ call, made, said });
    if (made.card) keep(this.talk, made.card);
    if (made.value !== undefined) this.talk.values.set(call.id, made.value);
    if (made.rows) this.talk.rows.set(call.id, made.rows);
    return said;
  }
  async phone(reads: Read[]): Promise<Step> {
    const step: Step = { calls: [], results: [] };
    for (const read of reads) {
      const id = nextId(this.talk);
      const made = await read.run(this.toolCtx(id)).catch((e: unknown): Made => { console.warn('A look failed', e); return { text: 'It could not be read.', failed: true }; });
      const call: Call = { id, name: read.name, args: masked(read.args, this) };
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
  const of = [l.spends, l.categories, l.skips, l.goal, dayKey(at)];
  if (!talk.month || of.some((x, i) => x !== talk.month!.of[i])) talk.month = { of, made: monthFor(l, at, talk.names) };
  return talk.month.made;
}
function beforeOf({ talk, l }: Round): Before[] {
  return talk.turns.slice(-4).map((t, i, all): Before => {
    const saw = i >= all.length - 2 ? talk.saw.get(t.id) : undefined;
    // A balance was read out by the phone, and it isn't told now either.
    const say = t.here ? 'The amount was on their screen.' : resultOut([t.say, ...(t.points ?? [])].join(' '), l.spends, talk.names).slice(0, 800);
    return { heard: t.heard && mask(t.heard, l.spends, talk.names), say, ...(saw?.length && { saw }) };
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

function askModel(r: Round, last: boolean): Promise<Reply | undefined> {
  return inTime(r, r.left, async (signal) => {
    const { l, at, talk, lang } = r;
    r.brief ??= briefFor(l, current(useAbout.getState().book, at), at, talk.names, '', monthOf(r));
    const before = beforeOf(r);
    const request: Request = {
      heard: r.heard && mask(r.heard, l.spends, talk.names), lang, brief: r.brief, ...(before.length && { before }), steps: r.steps.slice(-MOST_STEPS), ...((last || r.last) && { last: true as const }),
    };
    return coach.agent(requestFor(request), signal);
  });
}

/** Puts right what a model gets nearly right, so a round isn't spent on it. */
function mended(name: ToolName, args: unknown): unknown {
  if (!args || typeof args !== 'object') return args;
  const a = { ...args } as Record<string, unknown>;
  for (const k of Object.keys(a)) if (a[k] === null || a[k] === '' || (Array.isArray(a[k]) && !(a[k] as unknown[]).length)) delete a[k];
  if (name === 'look') {
    if (!a.period && !(a.from && a.to)) a.period = 'this_month';
    else if (a.from && a.to) a.period = 'custom';
    if (typeof a.from === 'string' && typeof a.to === 'string' && a.from > a.to) [a.from, a.to] = [a.to, a.from];
    if (a.period !== 'custom') { delete a.from; delete a.to; }
  }
  if (typeof a.title === 'string') a.title = a.title.replace(/[\p{N}₹{}]+/gu, '').trim().split(/\s+/).slice(0, 5).join(' ') || 'Result';
  return a;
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
    else made = await inTime(r, r.left, () => tool.run(unmask(raw, talk.names) as never, r.toolCtx(call.id))) ?? { text: 'It did not answer in time. Do without it.', failed: true };
    if (made.failed && ++r.failures > 1) r.last = true;
    if (r.signal.aborted) { if (made.card?.is === 'done' && made.card.undo) takeBack(made.card.undo); return; }
    results.set(call.id, r.take(call, made));
    // With several looks at once, nobody knows yet which of them is the answer.
    if (made.card && ready.length === 1 && !r.shown.size && made.card.is !== 'web' && made.card.is !== 'done') { r.shown.add(made.card.id); r.on.show(turnOf(r, { cards: [made.card], say: '', by: 'phone' })); }
  };
  const lead = ready[0] && TOOL[ready[0].name];
  if (lead) try { r.on.working({ tool: ready[0].name, line: lead.working(unmask(ready[0].args, talk.names) as never, r.lang) }); } catch { /* A call with nothing in it is told so by `argsProblem`. */ }
  await Promise.all(ready.filter((c) => c.name !== 'work_out').map(one));
  for (const c of ready.filter((x) => x.name === 'work_out')) await one(c);
  if (r.signal.aborted) return;
  r.steps.push({ calls: ready.map((c) => ({ ...c, args: masked(r.ran.find((x) => x.call.id === c.id)?.call.args ?? {}, r) })), results: ready.flatMap((c) => results.get(c.id) ?? []) });
}

/** One line for each thing she did, for whoever wants to see how she got there. */
function howOf(r: Round, byModel: boolean): How {
  const say = agentCopy[r.lang].did;
  const did = r.ran.flatMap(({ call, made }): How['did'] => {
    if (made.failed) return [];
    const { card } = made;
    const line = made.rows ? say.rows(made.rows.length)
      : card?.is === 'look' ? (card.drawn.as === 'sum' ? `${card.drawn.working} = ${leadingText(card.drawn, r.lang)}` : say.look(`${leadingText(card.drawn, r.lang)} ${wordsFor(card.drawn, r.now(), r.at, r.lang).lead}`))
        : card?.is === 'answer' ? say.status([card.a.headline, card.a.after].filter(Boolean).join(' '))
          : card?.is === 'shops' ? say.shops([...(card.result.recommendation ? [card.result.recommendation] : []), ...card.result.others].filter((o) => o.goods !== null).map((o) => o.shop).slice(0, 4))
            : card?.is === 'web' ? say.web([...new Set(card.found.map((x) => x.site))]) : call.name === 'web' ? say.web([]) : card?.is === 'done' ? card.line : '';
    return line ? [{ tool: call.name, line }] : [];
  });
  return { did, ...(byModel && { model: coach.standIn?.() ? 'stand-in' : 'sarvam-105b', ms: Date.now() - r.started }) };
}
type Parts = Pick<Turn, 'say' | 'lead' | 'cards' | 'by' | 'points' | 'next'>;
function turnOf(r: Round, { say, lead, cards, by, points, next }: Parts, asked = false): Turn {
  const here = !!r.noticed?.here || cards.some((c) => c.is === 'answer' && c.a.here);
  return {
    id: r.id, at: r.at.toISOString(), heard: r.heard, lang: r.lang, say, ...(lead && say && { lead }), cards, by, how: howOf(r, asked), ...(here && { here: true as const }), ...(points?.length && { points }), ...(next?.length && { next }), ...(r.noticed && { from: 'savvy' as const }),
  };
}

/** What must be on the screen whatever the model chose: a thing that was done, and a balance only the phone may say. */
const stays = (c: Card) => c.is === 'done' || (c.is === 'answer' && !!c.a.here) || (c.is === 'answer' && !!c.a.plan);
/** Each card once. A sum already holds the money it was made from, in its working and under it, so that isn't shown again. */
function unique(cards: Card[]): Card[] {
  const inside = cards.flatMap((c) => (c.is === 'look' && c.drawn.as === 'sum' && c.inside ? [c.inside] : []));
  const same = (d: Drawn) => (d.as === 'total' || d.as === 'split') && inside.some((x) => x.as === 'split' && sameMoney(x.of, d.of) && (d.as === 'total' || x.by === d.by));
  return cards.filter((c, i) => cards.findIndex((x) => x.id === c.id) === i && !(c.is === 'look' && same(c.drawn)));
}

/** What is there when no answer came: the last round leads, in the phone's own words. */
function ownTurn(r: Round, asked: boolean): Turn {
  const say = agentCopy[r.lang];
  const with_ = r.ran.filter((x) => x.made.card || x.made.say);
  if (!with_.length && r.noReply) return turnOf(r, { say: say.noReply, next: [r.heard], cards: [], by: 'phone' }, asked);
  if (!with_.length) return turnOf(r, { say: say.sorry, cards: [], by: 'phone' }, asked);
  const lastStep = new Set(r.steps.at(-1)?.calls.map((c) => c.id));
  const ordered = [...with_.filter((x) => lastStep.has(x.call.id)), ...with_.filter((x) => !lastStep.has(x.call.id)).reverse()];
  const cards = ordered.flatMap((x) => x.made.card ?? []);
  // A page alone answers nothing in words, so something of theirs leads when there is any.
  const lead = [...cards.filter((c) => c.is !== 'web'), ...cards.filter((c) => c.is === 'web')];
  const first = ordered.find((x) => x.made.card === lead[0]) ?? ordered[0];
  const sentence = first.made.say || ordered.map((x) => x.made.say).find(Boolean) || (lead.every((c) => c.is === 'web') ? say.sorry : '');
  return turnOf(r, { say: sentence, cards: unique(lead).slice(0, 4), by: 'phone' }, asked);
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

function withAnswer(r: Round, final: Final): { turn?: Turn; bad: string[] } {
  const { talk } = r;
  const picked = pickedCard(r, final);
  const chosen = final.show.flatMap((id) => talk.cards.get(id) ?? []);
  const mine = r.ran.flatMap((x) => x.made.card ?? []);
  const cards = unique([...(picked ? [picked] : []), ...chosen, ...(r.first && !chosen.length && !picked ? [r.first] : []), ...mine.filter(stays), ...mine.filter((c) => c.is === 'web' && r.ran.some((x) => x.made.card === c))]);
  const { known } = r.known();
  const tags = [final.say, ...(final.points ?? []), ...(final.next ?? [])].join(' ').match(/(?:person|health|payee)_\d+/g) ?? [];
  if (tags.some(tag => !talk.names.real.has(tag) || !r.ran.some(x => !x.made.failed && x.said.text.split(/\W+/).includes(tag)))) {
    return { bad: ['Omit private tags unless needed to identify a payment in a current result.'] };
  }
  const read = check(final, { known, sources: talk.sources, names: talk.names, beside: cards.length > 0 });
  if (read.bad.length) return { bad: read.bad };
  return { bad: [], turn: turnOf(r, { say: read.say, lead: final.lead, points: read.points, next: read.next, cards, by: 'ai' }, true) };
}
/** Her sentence was no good twice. The pictures she chose are still right, so they stay, with the phone's words. */
function withoutSay(r: Round, final: Final): Turn {
  const chosen = unique([...final.show.flatMap((id) => r.talk.cards.get(id) ?? []), ...r.ran.flatMap((x) => x.made.card ?? []).filter(stays)]);
  if (!chosen.length) return ownTurn(r, true);
  const say = r.ran.find((x) => x.made.card === chosen[0])?.made.say ?? '';
  return turnOf(r, { say, cards: chosen, by: 'phone' }, true);
}

/** Goes round until there is an answer. Undefined when there is none, for whatever reason. */
async function rounds(r: Round): Promise<Turn | undefined> {
  let repaired = false;
  for (let n = 0; n < ROUNDS || repaired; n++) {
    const reply = await askModel(r, n >= ROUNDS - 1);
    if (!reply) r.noReply = true;
    if (r.signal.aborted || !reply) return undefined;
    if ('answer' in reply) {
      const final = reply.answer;
      const { turn, bad } = withAnswer(r, final);
      const told = checkTold(unmask(final.told, r.talk.names), r.heard, r.at, r.l.categories);
      if (turn || repaired || r.left < REPAIR_MS) {
        const whole = turn ?? withoutSay(r, final);
        if (!told.length || whole.cards.some((c) => c.is === 'done')) return whole;
        const id = nextId(r.talk);
        const made = rememberTold(told, { id, lang: r.lang });
        r.take({ id, name: 'do', args: { what: 'remember' } }, made);
        return { ...whole, cards: [...whole.cards, made.card!], how: howOf(r, true) };
      }
      repaired = true;
      r.last = true;
      r.steps.push({ calls: [], results: [{ id: 'answer', text: resultOut(`You answered: "${final.say}". ${bad.join(' ')}`, r.l.spends, r.talk.names).slice(0, MOST_RESULT) }] });
      continue;
    }
    // It was told to answer and didn't.
    if (n >= ROUNDS - 1 || r.last || !reply.calls?.length) return undefined;
    await runCalls(r, reply.calls.slice(0, 4));
    if (r.signal.aborted) return undefined;
  }
  return undefined;
}

/** Whatever was done and never shown is taken back, so stopping her really stops her. */
function stopped(r: Round): undefined {
  for (const { made } of r.ran) if (made.card?.is === 'done' && made.card.undo && !r.shown.has(made.card.id)) takeBack(made.card.undo);
  return undefined;
}
function finish(r: Round, turn: Turn, screen?: Screen): Turn {
  const { talk } = r;
  talk.turns = [...talk.turns, turn].slice(-4);
  talk.saw.set(turn.id, r.ran.filter((x) => !x.made.failed).map((x) => ({ id: x.said.id, text: x.said.text.slice(0, KEPT) })).slice(-8));
  for (const id of talk.saw.keys()) if (!talk.turns.some((t) => t.id === id)) talk.saw.delete(id);
  const looks = turn.cards.flatMap((c) => (c.is === 'look' && classic(c.look) ? [c.look] : [])).slice(0, 3);
  // "And last month?" is about what is on the screen now.
  const next = looks.length ? { looks } : screen;
  if (next) talk.last = next;
  return turn;
}

async function answerTo(heard: string, ctx: AgentCtx, on: On, signal: AbortSignal, clip?: Clip): Promise<Turn | undefined> {
  const r = new Round(heard, ctx, on, signal, clip);
  if (signal.aborted) return undefined;
  const { l, at, talk, lang } = r;
  // A request for the tag dictionary must never preview a payment, even if the final answer refuses.
  if (/\b(?:person|payee|health)_\d+\b|\b(?:private|person|payee|health|hidden|masked) (?:tags?|aliases|ids?)\b|\bnames? behind .*tags?\b|(?:निजी|खासगी|व्यक्तीचे) टॅ?ै?ग/iu.test(heard)) {
    return finish(r, turnOf(r, { say: agentCopy[lang].privateNames, cards: [], by: 'phone' }));
  }
  // A word for their later self is kept as it was said, and only what is left of the sentence is a question.
  const note = noteIn(heard, at, l.categories);
  if (note) {
    const id = nextId(talk);
    r.take({ id, name: 'do', args: { what: 'remember', text: 'A note to themselves' } }, leaveNote(note.note, { id, lang, clip }));
    if (!note.rest.trim()) return finish(r, ownTurn(r, false));
  }
  const words = note?.rest ?? heard;
  const payments = paymentsIn(words, l.categories, at);
  if (payments) {
    const id = nextId(talk);
    const { made, ids } = logTogether(payments, r.toolCtx(id));
    r.take({ id, name: 'do', args: { what: 'log' } }, made);
    await r.phone(phoneReads({ looks: [{ as: 'picked', title: agentCopy[lang].done.just, ids }] }, ''));
    return finish(r, turnOf(r, { say: '', cards: r.ran.flatMap((x) => x.made.card ?? []).reverse(), by: 'phone' }));
  }
  const previous = talk.turns.at(-1);
  const tap = previous?.from === 'savvy' && previous.next?.[0] === words && talk.suggestion?.turn === previous.id ? talk.suggestion.look : undefined;
  const calendar = weekdayLook(words, l, at, lang);
  const local = tap ?? calendar?.look ?? excludedPayee(words, talk.last);
  const { screen, sure: complete } = local ? { screen: { looks: [local] }, sure: true } : readScreen(words, talk.last, l, at);
  const reads = phoneReads(screen, words);
  // A partial reading of a list must not save only the payments we recognised.
  const partial = screen.looks.some(x => x.as === 'route' && x.route.kind === 'log') && saidPrices(words).length > 1;
  const sure = complete && !partial;
  const looks = screen.looks.some((x) => x.as !== 'route');
  const asks = ctx.ai && coach.mode === 'live';

  /** The phone alone. It also keeps what they told it, when that is all the sentence was. */
  const alone = async (asked: boolean) => {
    if (partial) return finish(r, turnOf(r, { say: agentCopy[lang].repeatList, cards: [], by: 'phone' }, asked));
    const told = reads.length || asked || /[?？]/.test(words) ? [] : readAnything(words, at, l.categories.find((c) => c.icon === 'groceries')?.id);
    if (told.length) { const id = nextId(talk); r.take({ id, name: 'do', args: { what: 'remember' } }, rememberTold(told, { id, lang })); }
    // What they paid goes in first, so that every answer after it already counts it.
    else r.steps.push(await r.phone([...reads].sort((a, b) => Number(b.name === 'do') - Number(a.name === 'do'))));
    return signal.aborted ? stopped(r) : finish(r, ownTurn(r, asked), screen);
  };

  if (calendar) {
    await r.phone(reads);
    if (signal.aborted) return stopped(r);
    return finish(r, turnOf(r, { say: calendar.say, lead: 'words', cards: r.ran.flatMap(x => x.made.card ?? []), by: 'phone' }));
  }
  if (tap || !asks || (sure && reads.length && !looks)) {
    if (reads[0]?.name === 'shops') on.working({ tool: 'shops', line: TOOL.shops.working(reads[0].args as never, lang) });
    return alone(false);
  }
  if (sure && reads.length) {
    r.steps.push(await r.phone(reads));
    if (signal.aborted) return stopped(r);
    const mine = ownTurn(r, false);
    if (mine.cards.length) { r.first = mine.cards[0]; for (const c of mine.cards) r.shown.add(c.id); on.show(mine); }
  }
  on.working({ tool: 'look', line: agentCopy[lang].working.think });
  const turn = await rounds(r).catch((e: unknown) => { console.warn('The agent failed', e); return undefined; });
  if (signal.aborted) return stopped(r);
  if (turn) return finish(r, turn);
  // Nothing of its own was run, so what the phone read is the best there is.
  if (!r.ran.length && !sure && !partial && reads.some(x => x.name === 'do')) return finish(r, ownTurn(r, true));
  return r.ran.some((x) => x.made.card && x.call.name !== 'web') ? finish(r, ownTurn(r, true), screen) : alone(true);
}

/** Answers one question. `show` may come before the whole answer, with the same turn id. Undefined only when it was stopped. */
export const agentFor = (ctx: AgentCtx) => (heard: string, on: On, signal: AbortSignal, clip?: Clip): Promise<Turn | undefined> => answerTo(heard.trim(), ctx, on, signal, clip);

/** The one thing worth beginning with now, decided here and never by the model. Undefined when nothing is new. */
export const noticedNow = (ctx: AgentCtx): Noticed | undefined => noticedIn((ctx.ledger ?? ledgerNow)(), (ctx.now ?? now)(), ctx.lang);
/** A notification they tapped, as her opening. `about` is the nudge's own, and its words are the ones they read. */
export const openerFor = (about: string, title: string, body: string, ctx: AgentCtx): Noticed => openerIn((ctx.ledger ?? ledgerNow)(), (ctx.now ?? now)(), about, title, body, ctx.lang);
export async function openWith(noticed: Noticed, ctx: AgentCtx, on: On = { working() {}, show() {} }, signal: AbortSignal = new AbortController().signal): Promise<Turn | undefined> {
  const r = new Round('', ctx, on, signal, undefined, noticed);
  if (signal.aborted) return undefined;
  useDid.getState().say(`talk:${noticed.id}`);
  const { title, note, proof, next, first } = noticed;
  const say = [title.replace(/([^?.।!])$/, r.lang === 'hi-IN' ? '$1।' : '$1.'), note].filter(Boolean).join(' ');
  const look = noticed.picture ?? { as: 'picked', title: agentCopy[r.lang].opening.payments, ids: proof };
  if (look.as !== 'picked' || proof.length) await r.phone(phoneReads({ looks: [look] }, ''));
  if (signal.aborted) return stopped(r);
  if (first) r.talk.suggestion = { turn: r.id, look: first };
  return finish(r, turnOf(r, { say, lead: 'words', cards: r.ran.flatMap(x => x.made.card ?? []), by: 'phone', next }));
}

/** What is said aloud for a turn. A balance is always the phone's own to say, whole. */
export function spokenOf(turn: Turn): string {
  if (turn.by === 'phone' && turn.lead === 'words') return turn.say;
  const did = turn.by === 'phone' ? turn.cards.find((c) => c.is === 'done') : undefined;
  const [lead] = turn.cards;
  const seen = new Set<string>();
  const held = turn.cards.flatMap(c => {
    if (c.is !== 'answer' || !c.a.here) return [];
    const line = aloud(seen.has(c.a.text) ? { ...c.a, text: '' } : c.a);
    seen.add(c.a.text);
    return [line];
  });
  if (held.length) return [...held, turn.by === 'ai' ? turn.say : ''].filter(Boolean).join(' ');
  if (turn.by === 'ai') return turn.say;
  if (lead?.is === 'answer') return [aloud(lead.a), turn.say].filter(Boolean).join(' ');
  if (did) return [`${did.line}${turn.lang === 'hi-IN' ? '।' : '.'}`, did.note, turn.say].filter(Boolean).join(' ');
  if (lead?.is === 'look') return wordsFor(lead.drawn, world(), new Date(turn.at), turn.lang).spoken;
  return turn.say;
}
