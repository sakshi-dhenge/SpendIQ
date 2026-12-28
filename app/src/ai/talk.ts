import { current, type Tell } from '../core/about.ts';
import { BILL_KINDS } from '../core/aboutAnswer.ts';
import { readAnything } from '../core/aboutTell.ts';
import type { AskRoute, Ledger } from '../core/ask.ts';
import { dayKey } from '../core/money.ts';
import { replyLang } from '../core/replyLang.ts';
import { draw, leading, type Drawn, type Look, type Money, type Screen } from '../core/screen.ts';
import type { Lang } from '../core/types.ts';
import { dayIn, digits, wordsOf } from '../core/when.ts';
import { wordsFor } from '../i18n/screen.ts';
import { coach } from '../services/coach.ts';
import { numberWord, saidPrices, tokens } from '../services/parse.ts';
import { refused, settle } from '../services/route.ts';
import { checkScreen, readScreen } from '../services/screenRead.ts';
import type { PickedFile } from '../services/types.ts';
import { useAbout } from '../state/about.ts';
import { newNames, unmask, type Names } from './names.ts';
import { briefFor, closerFor, mask, monthFor, questionFor, rowsFor, screenFor, type Month, type Turn } from './outbound.ts';
import { fill, type Say } from './say.ts';
import { MOST, type Brief, type Out, type Picked, type Question } from './wire.ts';

export type Shown = {
  heard: string;
  screen: Screen;
  /** Empty when the screen leads with a route, whose own answer has its words. */
  say: Say;
  /** Things about them worth keeping, already checked against what they said. */
  told?: Tell[];
  by: 'phone' | 'sarvam';
};
export type Ctx = { ledger: Ledger; lang: Lang; now: Date; last?: Screen; /** They agreed that Sarvam may see their payments. */ ai: boolean };

/** How long the model may take before the phone's own reading is shown. */
const WAIT_MS = 4000;
const STAND_IN_MS = 25_000;

/** Writes a recording down, and gives nothing when nobody could be heard. */
export const hear = (clip: PickedFile, lang: Lang): Promise<string> => coach.hear(clip, lang);

/** Runs one call until it answers, the time is up or they moved on. Undefined for all but an answer. */
async function inTime<T>(signal: AbortSignal, run: (signal: AbortSignal) => Promise<T>): Promise<T | undefined> {
  if (signal.aborted) return undefined;
  const stop = new AbortController();
  const end = () => stop.abort();
  signal.addEventListener('abort', end);
  const timer = setTimeout(end, coach.standIn?.() ? STAND_IN_MS : WAIT_MS);
  try {
    return await Promise.race([run(stop.signal), new Promise<undefined>((r) => stop.signal.addEventListener('abort', () => r(undefined)))]);
  } catch {
    return undefined;
  } finally {
    clearTimeout(timer);
    signal.removeEventListener('abort', end);
  }
}

/** The conversation going on. A question with nothing on the screen before it begins another. */
type Talk = { names: Names; demo?: boolean; before: Turn[]; month?: { of: unknown[]; made: Month } };
let talk: Talk = { names: newNames(), before: [] };

/** The month as it was when they began to talk, until a payment, a budget or the goal changes. */
function monthOf({ ledger, now }: Ctx): Month {
  const of = [ledger.spends, ledger.categories, ledger.skips, ledger.goal, dayKey(now)];
  if (!talk.month || of.some((x, i) => x !== talk.month!.of[i])) {
    talk.month = { of, made: monthFor(ledger, now, talk.names) };
    // {p1} may be another shop now, so what she said before would mean something else.
    talk.before = talk.before.map(({ heard }) => ({ heard }));
  }
  return talk.month.made;
}

const drawable = (s: Screen) => s.looks.find((x) => x.as !== 'route');
const drawnOf = (s: Screen, { ledger, now }: Ctx): Drawn | undefined => { const look = drawable(s); return look && draw(look, ledger, now); };
/** The phone's own sentence. */
function own(s: Screen, ctx: Ctx, lang: Lang): Say {
  const [first, second] = s.looks;
  // "How much, and where?" has its amount on the screen, so the sentence says where.
  const look = first?.as === 'total' && second?.as === 'split' ? second : first;
  const d = look && look.as !== 'route' ? draw(look, ctx.ledger, ctx.now) : undefined;
  if (!d) return { text: '', aloud: '' };
  const { note, spoken } = wordsFor(d, ctx.ledger, ctx.now, lang);
  return { text: note, aloud: spoken };
}
const UNKNOWN: Screen = { looks: [{ as: 'route', route: { kind: 'unknown' } }] };
const isAction = (x: Look) => x.as === 'route' && ['log', 'move', 'quiet', 'plan'].includes(x.route.kind);

/** The model's routes, held against their words again: an amount they didn't say, or something they said no to, isn't done. */
function settled(screen: Screen, heard: string, { ledger, now }: Ctx): Screen | undefined {
  const said = saidPrices(dayIn(digits(heard), now).rest);
  const looks: Look[] = [];
  for (const look of screen.looks) {
    if (look.as !== 'route') { looks.push(look); continue; }
    const r: AskRoute = look.route;
    if (r.kind === 'unknown') continue;
    if (refused(r, heard) || ('amount' in r && !said.includes(r.amount))) return undefined;
    looks.push({ as: 'route', route: r.kind === 'plan' || r.kind === 'log' ? settle(r, heard, undefined, now, ledger.categories) : r });
  }
  return looks.length ? { looks } : undefined;
}

/** What the model says they told us, kept only when they really said it. */
export function checkTold(told: Tell[] | undefined, heard: string, now: Date, categories: { id: string }[]): Tell[] {
  const prices = saidPrices(heard);
  const words = new Set(wordsOf(heard));
  const said = (s: unknown) => typeof s === 'string' && s.length <= 60 && wordsOf(s).length > 0 && wordsOf(s).every((w) => words.has(w));
  const count = (n: number) => tokens(heard.toLowerCase()).some((w) => numberWord(w) === n);
  const isDay = (d: unknown) => Number.isInteger(d) && (d as number) >= 1 && (d as number) <= 31;
  return (Array.isArray(told) ? told : []).slice(0, MOST.knows).filter((t) => {
    if (t.key === 'goal') return said(t.value?.name) && (t.value.amount === undefined || prices.includes(t.value.amount)) && (t.value.by === undefined || (/^\d{4}-\d\d-\d\d$/.test(t.value.by) && t.value.by > dayKey(now)));
    if (t.key === 'payday') return t.value === 'last' || isDay(t.value);
    if (t.key === 'pay') return prices.includes(t.value);
    if (t.key === 'bill') return (BILL_KINDS as readonly string[]).includes(t.subject) && prices.includes(t.value?.amount) && (t.value.day === undefined || isDay(t.value.day));
    // "With three friends" is four people.
    if (t.key === 'splits') return categories.some((c) => c.id === t.subject) && t.value > 1 && (count(t.value) || count(t.value - 1));
    return t.key === 'worth' && (t.value === 'yes' || t.value === 'no') && said(t.subject);
  });
}

/** The payments the model asked for go once, and it picks from them. */
async function pickedFrom(of: Money, heard: Out<string>, ctx: Ctx, lang: Lang, brief: Brief, names: Names, signal: AbortSignal): Promise<Pick<Shown, 'screen' | 'say'> | undefined> {
  const { rows, ids } = rowsFor(unmask(of, names), ctx.ledger, ctx.now, names);
  if (!rows.length) return undefined;
  const reply = await inTime<Picked>(signal, (s) => coach.closer(closerFor(heard, lang, rows), s));
  const [picked, title] = [Array.isArray(reply?.rows) ? [...new Set(reply.rows)] : [], reply?.title?.trim()];
  if (!picked.length || picked.some((n) => ids[n] === undefined) || !title || title.length > MOST.title || /[\p{N}₹@{}]/u.test(title.replace(/(?:person|health|payee)_\d+/g, ''))) return undefined;
  const screen: Screen = { looks: [{ as: 'picked', title: unmask(title, names), ids: picked.map((n) => ids[n]) }] };
  return { screen, say: fill(reply!.say, { brief, drawn: drawnOf(screen, ctx), names, ledger: ctx.ledger, lang }) ?? own(screen, ctx, lang) };
}

/**
 * Answers one question. It calls `show` once, or twice when the phone was sure at once and the model then has a better
 * sentence or something to remember. The second time the picture is the same, and the sentence is only for a voice that hasn't
 * begun yet.
 */
export async function converse(heard: string, ctx: Ctx, show: (x: Shown) => void, signal: AbortSignal): Promise<void> {
  const { ledger, now, last } = ctx;
  const lang = replyLang(heard, ctx.lang);
  const { categories } = ledger;
  if (!last || talk.demo !== ledger.demo) talk = { names: newNames(), demo: ledger.demo, before: [] };
  const mineTalk = talk;
  const { names } = talk;
  const { screen, sure } = readScreen(heard, last, { categories }, now);
  const mine: Shown = { heard, screen, say: own(screen, ctx, lang), by: 'phone' };
  /** The phone alone. It also keeps what they told it, when that is all the sentence was. */
  const alone = (): Shown => {
    const lead = screen.looks[0];
    const told = lead?.as === 'route' && lead.route.kind === 'unknown' ? readAnything(heard, now, categories.find((c) => c.icon === 'groceries')?.id) : [];
    return { ...mine, ...(told.length && { told }) };
  };
  const asks = ctx.ai && coach.mode === 'live';
  if (signal.aborted) return;
  if (sure || !asks) show(sure ? mine : alone());
  if (!asks) return;

  let question: Out<Question> | undefined;
  let words: Out<string> | undefined;
  try {
    words = mask(heard, ledger.spends, names);
    const brief = briefFor(ledger, current(useAbout.getState().book, now), now, names, heard, monthOf(ctx));
    question = questionFor(words, lang, brief, screenFor(last, ledger.spends, names), talk.before);
  } catch { /* Something in it may say who somebody is, so the phone answers alone. */ }
  /** Keeps this turn for "why?" and "the second one": their words, and her sentence when it was used. */
  const remember = (said?: string) => { if (words) talk.before = [...talk.before, { heard: words, ...(said && { say: said.trim() }) }].slice(-2); };
  // A route already has the whole answer, with its own words.
  if (sure && !drawable(screen)) return remember();
  const made = question;
  const reply = made && await inTime(signal, (s) => coach.converse(made, s));
  if (signal.aborted) return;
  if (!question || !words || !reply || reply.by !== 'sarvam') { remember(); if (!sure) show(alone()); return; }

  // A stand-in's answer is never called Sarvam's.
  const by = coach.standIn?.() ? 'phone' : 'sarvam';
  const told = checkTold(unmask(reply.told, names), heard, now, categories);
  const kept = told.length ? { told } : {};
  const checked = reply.screen && checkScreen(reply.screen, question.heard, categories, question.last, now, question.brief.places.map((p) => p.who));
  const read = checked && settled(unmask(checked, names), heard, ctx);
  // A sum of nothing has no answer to show.
  const theirs = read && (!drawable(read) || drawnOf(read, ctx)) ? read : undefined;
  const { brief } = question;
  const sentence = (on: Drawn | undefined) => fill(reply.say, { brief, drawn: on, names, ledger, lang });

  if (sure) {
    const [a, b] = [drawnOf(screen, ctx), theirs && drawnOf(theirs, ctx)];
    // Their sentence is about their own look, so it has to be the one on the screen.
    const same = !reply.screen || (a && b && a.as === b.as && leading(a) === leading(b) && ('by' in a ? a.by : 0) === ('by' in b ? b.by : 0));
    const say = same ? sentence(a) : undefined;
    remember(say && reply.say);
    if (say || told.length) show({ ...mine, ...(say && { say, by }), ...kept });
    return;
  }
  if (reply.closer) {
    const picked = await pickedFrom(reply.closer, words, ctx, lang, brief, names, signal);
    if (signal.aborted) return;
    remember();
    show(picked ? { heard, ...picked, ...kept, by } : { ...alone(), ...kept });
    return;
  }
  if (theirs) {
    const say = sentence(drawnOf(theirs, ctx));
    remember(say && reply.say);
    return show({ heard, screen: theirs, say: say ?? own(theirs, ctx, lang), ...kept, by });
  }
  const say = reply.screen ? undefined : sentence(undefined);
  remember(say && reply.say);
  // Asked for a picture and got one we can't use. The phone's own reading is the best there is.
  if (reply.screen || (!say && !told.length)) return show({ ...alone(), ...kept });
  // They told us something or asked for advice. An action the phone only guessed at must not be done.
  const calm = told.length || screen.looks.some(isAction) ? UNKNOWN : screen;
  show({ heard, screen: calm, say: say ?? own(calm, ctx, lang), ...kept, by });
}
