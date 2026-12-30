import { answer, budgetFor, paidRow, type AskRoute } from '../../../core/ask.ts';
import type { Tell } from '../../../core/about.ts';
import { withLimit } from '../../../core/budgets.ts';
import { exactly, rupees } from '../../../core/format.ts';
import { skipsIn, sumOf } from '../../../core/skips.ts';
import { sharesOut } from '../../../core/sum.ts';
import { categoryState, dayKey, goalName } from '../../../core/money.ts';
import type { Category, Lang } from '../../../core/types.ts';
import { dayIn, digits } from '../../../core/when.ts';
import { factLine } from '../../../i18n/about.ts';
import { agentCopy } from '../../../i18n/agent.ts';
import { askedCopy } from '../../../i18n/asked.ts';
import { planCopy } from '../../../i18n/plan.ts';
import { skipAmount } from '../../../i18n/skips.ts';
import { categoryWords } from '../../../i18n/words.ts';
import { saysNo, saysYesterday, setsAside } from '../../../services/paid.ts';
import { guessCategory, saidPrices } from '../../../services/parse.ts';
import { refused, settle } from '../../../services/route.ts';
import { useAbout } from '../../../state/about.ts';
import { useDid } from '../../../state/did.ts';
import { andBack } from '../../../state/justDid.ts';
import { undoable, useStore } from '../../../state/store.ts';
import { useTells } from '../../../state/tells.ts';
import { checkTold } from '../../told.ts';
import { failed, type Made, type Tool, type ToolCtx } from '../context.ts';
import { isKnown, saidIn } from '../numbers.ts';
import { limitIn } from '../payments.ts';
import { asksFalse } from '../scope.ts';
import type { Tap } from '../types.ts';
import { undoWith } from '../undo.ts';
import { placeSaid } from '../which.ts';
import { aloud, answerCard } from './status.ts';
import { moneyNow } from '../../../core/moneyNow.ts';
import { bookOf } from '../../../core/book.ts';
import { newNames, whoIs } from '../../names.ts';
import { matching } from '../../../core/things.ts';
import { OUTSIDE, REASON_ONLY, asksWhySo, dearText } from '../further.ts';
import { monthKey } from '../reader.ts';
import type { Fact } from '../meaning.ts';

/** Somebody they have paid, and no shop that is known. */
export function isSomebody(item: string, { spends }: Pick<ToolCtx['l'], 'spends'>) {
  const rows = new Set(matching(item, spends));
  const names = newNames();
  return rows.size > 0 && bookOf(spends).rows.every((e) => !rows.has(e.s) || /^(?:person|payee)_/.test(whoIs(e, spends, names)));
}

/**
 * Changes something in the app, at once and with a way back, or gets something ready for one tap of theirs. Paying, ordering
 * and sending are never done here. An amount they didn't say, a "maybe" and a "no" change nothing.
 */

export type DoArgs = {
  what: 'log' | 'plan' | 'move' | 'limit' | 'goal' | 'remember' | 'quiet' | 'remind' | 'share' | 'open' | 'tell_me';
  amount?: number; item?: string; budget?: string; to_budget?: string; on?: string; time?: string; text?: string; url?: string; fact?: Tell;
};

/** Thinking aloud. "Could you add 500" is a request, so "could" isn't here. */
const MAYBE = /\b(?:maybe|perhaps|might|should i|shall i|what if|thinking of|not sure|shayad|sochta|sochti|soch raha|soch rahi|agar)\b|शायद|अगर|सोच रह|कदाचित|जर |विचार करत/i;
const READY = ['remind', 'share', 'open'];

const done = (ctx: Pick<ToolCtx, 'id' | 'lang'>, line: string, undo: () => void, text: string, note?: string, rows?: string[]): Made =>
  ({ text: `Done, and they can undo it: ${text}`, say: '', card: { id: ctx.id, is: 'done', line, ...(note && { note }), undo: undoWith(undo), ...(rows && { rows }) } });
const ready = (ctx: ToolCtx, line: string, tap: Tap, text: string, note?: string): Made =>
  ({ text: `Ready, and nothing was sent, set or opened yet. Say it is ready and that one tap on the card does it: ${text}`, say: '', card: { id: ctx.id, is: 'done', line, ...(note && { note }), tap } });

const nameOf = (id: string, l: ToolCtx['l'], lang: Lang) => { const c = l.categories.find((x) => x.id === id); return c ? categoryWords(lang, c).name : id; };
const said = (heard: string, now: Date) => saidPrices(dayIn(digits(heard), now).rest);

/** Keeps what they told us about themselves. Shared with what the answer itself says they told. */
export function rememberTold(told: Tell[], ctx: Pick<ToolCtx, 'id' | 'lang'>): Made {
  const [{ book }, { goal, otherGoals, profile }] = [useAbout.getState(), useStore.getState()];
  useAbout.getState().tell(told, 'said');
  // A goal or a salary also went to the main store. That goes back first, because the book listens to it.
  // "I'll remember that" has to say what, or nobody can tell whether it was understood.
  const kept = useAbout.getState().book.facts.filter((f) => told.some((t) => t.key === f.key && t.subject === f.subject)).slice(-3).map((f) => factLine(f, ctx.lang, useStore.getState().categories));
  return done(ctx, agentCopy[ctx.lang].done.knows, () => { useStore.setState({ goal, otherGoals, profile }); useAbout.setState({ book }); }, 'remembered', kept.join('. ') || undefined);
}
export function logTogether(routes: Extract<AskRoute, { kind: 'log' }>[], ctx: ToolCtx): { made: Made; ids: string[] } {
  const { lang, l, now, id } = ctx;
  const rows = routes.map((r, i) => paidRow(r, `said-${Date.now().toString(36)}-${id}-${i}`, ctx.spoken ? 'voice' : 'manual', l.categories, now, lang));
  const back = undoable(() => useStore.getState().importSpends(rows));
  // One line for each budget it came out of, two at most.
  const after = { ...l, spends: useStore.getState().spends };
  const left = [...new Map(routes.map((r) => [r.categoryId, r])).values()].slice(0, 2).map((r) => answer(r, after, now, lang).text);
  const [only] = rows;
  const line = rows.length > 1 ? agentCopy[lang].done.several(rows.length) : agentCopy[lang].done.added(only.amount, routes[0].item || only.merchant, routes[0].on ?? (routes[0].yesterday && dayKey(new Date(only.at))));
  return { made: done(ctx, line, back, rows.map(r => `${r.merchant} ${rupees(r.amount)}`).join(', '), left.join(' '), rows.map((r) => r.id)), ids: rows.map((r) => r.id) };
}

/** An amount that was heard wrong, put right on the payment they just added. */
export function amend(id: string, amount: number, ctx: ToolCtx): Made {
  const { lang, l, now } = ctx;
  const was = useStore.getState().spends.find((x) => x.id === id)!;
  const back = undoable(() => useStore.setState((s) => ({ spends: s.spends.map((x) => (x.id === id ? { ...x, amount } : x)) })));
  const { text } = answer({ kind: 'log', amount, item: was.merchant, categoryId: was.categoryId }, { ...l, spends: useStore.getState().spends }, now, lang);
  return done(ctx, agentCopy[lang].done.amended(was.merchant, amount, was.amount), back, `${was.merchant} is ${rupees(amount)} now, and not ${rupees(was.amount)}`, text, [id]);
}

/** One payment they asked to take out of the month. */
export function remove(id: string, ctx: ToolCtx): Made {
  const { lang } = ctx;
  const row = useStore.getState().spends.find((x) => x.id === id)!;
  const back = undoable(() => useStore.setState((s) => ({ spends: s.spends.filter((x) => x.id !== id) })));
  return done(ctx, agentCopy[lang].done.removed(row.merchant, row.amount, dayKey(new Date(row.at))), back, `${row.merchant}, ${rupees(row.amount)}, is taken out of the month`);
}

/** Something they nearly bought. The amount moves nothing out of a budget, and counts as kept. */
export function skipped({ amount, budget, item }: { amount: number; budget: string; item?: string }, ctx: ToolCtx): Made {
  const { lang, l, now } = ctx;
  const c = l.categories.find((x) => x.id === budget)!;
  const w = categoryWords(lang, c);
  const back = andBack(useStore, () => useStore.getState().skip({ heard: ctx.heard, item: item ? item.replace(/^\p{L}/u, (x) => x.toUpperCase()) : w.name, amount, categoryId: budget }));
  const { skips } = useStore.getState();
  const kept = skipAmount(lang, sumOf(skipsIn(skips, now)));
  const { left } = categoryState(c, l.spends, now);
  const copy = askedCopy[lang].skipped;
  return done(ctx, copy.line(item ?? w.inline, amount), back, `${item ?? c.name}, ${rupees(amount)}, is kept as skipped and not as spent`, copy.note(kept, left > 0 ? planCopy[lang].log.left(left, w) : ''));
}

/** The payment they just added, put under the budget they name. */
export function putUnder(id: string, budget: string, ctx: ToolCtx): Made {
  const { lang, l, now } = ctx;
  const { spends, recategorise } = useStore.getState();
  const w = categoryWords(lang, l.categories.find((c) => c.id === budget)!);
  const was = spends.find((x) => x.id === id)!;
  const back = was.categoryId === budget ? undefined : recategorise(id, budget);
  const { text } = answer({ kind: 'log', amount: was.amount, item: was.merchant, categoryId: budget }, { ...l, spends: useStore.getState().spends }, now, lang);
  const line = agentCopy[lang].done.under(was.merchant, w.name);
  return back ? done(ctx, line, back, `${was.merchant} is under ${budget} now`, text, [id]) : { text: `${was.merchant} is under ${budget} already`, say: '', card: { id: ctx.id, is: 'done', line, note: text } };
}

function log(a: DoArgs, ctx: ToolCtx): Made {
  const { l, now, lang, heard } = ctx;
  const spoken = heard || ctx.earlier;
  const today = dayKey(now);
  if (a.on && a.on > today) return failed('That day is still to come. Use plan to keep money aside.');
  const yesterday = a.on ? a.on === dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1)) : saysYesterday(spoken);
  const route = settle({ kind: 'log', amount: a.amount!, ...(a.budget && { categoryId: a.budget }), ...(a.item && { item: a.item }), ...(yesterday && { yesterday: true as const }) }, spoken, undefined, now, l.categories);
  if (route.kind !== 'log') return failed('That is not one payment.');
  const row = paidRow(route, `said-${Date.now().toString(36)}-${ctx.id}`, ctx.spoken ? 'voice' : 'manual', l.categories, now, lang);
  const older = a.on && a.on !== today && !yesterday;
  const back = undoable(() => useStore.getState().importSpends([older ? { ...row, at: new Date(`${a.on}T12:00:00`).toISOString() } : row]));
  const after = { ...l, spends: useStore.getState().spends };
  const shown = answer(route, after, now, 'en-IN');
  return done(ctx, agentCopy[lang].done.added(route.amount, row.merchant, older ? a.on : yesterday ? dayKey(new Date(row.at)) : undefined), back, aloud(shown), answer(route, after, now, lang).text, [row.id]);
}

function plan(a: DoArgs, ctx: ToolCtx): Made {
  const { l, now, lang, heard } = ctx;
  // "What if I spent 800 on shoes?" after a question about food is still about shoes.
  const budget = guessCategory(heard, l.categories) ?? a.budget;
  const route = settle({ kind: 'plan', amount: a.amount!, ...(budget && { categoryId: budget }), ...(a.item && { item: a.item }) }, heard, undefined, now, l.categories) as Extract<AskRoute, { kind: 'plan' }>;
  const full = { ...route, ...(a.on && a.on >= dayKey(now) && { on: a.on }) };
  const shown = answer(full, l, now, lang);
  const text = aloud(answer(full, l, now, 'en-IN'));
  // Asked outright and needing no change: it is kept. Anything else is theirs to say yes to.
  if (shown.plan?.verdict === 'fits' && setsAside(heard) && !MAYBE.test(heard) && !heard.includes('?')) {
    const id = useDid.getState().doIt(budgetFor(full.categoryId, l.categories).id, shown.plan.steps);
    return done(ctx, agentCopy[lang].done.aside(full.amount, full.item ?? nameOf(budgetFor(full.categoryId, l.categories).id, l, lang)), () => void useDid.getState().undo(id), text);
  }
  // No budget has room for it, so the bank decides, and a day.
  // Money to somebody is no purchase, so no budget is asked about it. What is free answers it, as it does for what they kept out of their budgets.
  const apart = OUTSIDE.test(heard) || (!!full.item && isSomebody(full.item, l));
  const dear = !shown.plan?.later && (apart || ['never', 'first', 'waits'].includes(shown.plan?.verdict ?? '')) ? dearText(full.amount, ctx, shown.plan!.verdict === 'waits' ? { budget: categoryWords('en-IN', budgetFor(full.categoryId, l.categories)).name } : undefined, apart) : undefined;
  if (dear && apart) return dear;
  if (dear) return { ...answerCard(shown, dear.text, ctx), facts: dear.facts };
  const moved = (shown.plan?.steps ?? []).flatMap((x) => (x.do === 'move' ? (['need', 'suggested', 'to_go', 'keeps'] as const).flatMap((is): Fact[] => [{ amount: Math.round(x.amount), is, of: x.from }, { amount: Math.round(x.amount), is, of: 'move' }]) : []));
  if (asksWhySo(heard)) {
    const k = budgetFor(full.categoryId, l.categories);
    const { spent, left } = categoryState(k, l.spends, now);
    return { text: `${REASON_ONLY}\nIt was: ${text}\n${k.name}: ${rupees(Math.round(spent))} of ${rupees(k.limit)} is spent this month, so ${left >= 0 ? `${rupees(Math.round(left))} is left before it` : `it is ${rupees(Math.round(-left))} over already`}.`, facts: [{ amount: Math.round(Math.abs(left)), is: left >= 0 ? 'left' : 'over', of: k.id }, { amount: Math.round(spent), is: 'spent', of: k.id, month: monthKey(now) }] };
  }
  // Moving money between budgets is one way. When enough is free, nothing has to move.
  const free = moved.length && !shown.plan?.later ? moneyNow({ ...l, told: l.told ?? [] }, now, l.choices).free?.free : undefined;
  const instead = free !== undefined && free >= full.amount ? ` Or no budget has to move: ${rupees(Math.round(free))} is free in the bank after the bills, the budgets and the goals, and ${rupees(Math.round(free - full.amount))} of it stays if this is paid from there.` : '';
  return { ...answerCard(shown, `The card under your words says this, so say the same: ${text}${instead}${shown.plan?.steps.length ? ' Nothing is changed yet. A button on their screen does it.' : ''}`, ctx), ...(moved.length && { facts: instead ? [...moved, { amount: Math.round(free! - full.amount), is: 'stays' as const, of: 'coming' }] : moved }) };
}

function limit(a: DoArgs, k: Category, ctx: ToolCtx): Made {
  const { saveCategory } = useStore.getState();
  const next = a.amount!;
  const back = andBack(useStore, () => saveCategory(withLimit(k, next)));
  return done(ctx, agentCopy[ctx.lang].done.limit(categoryWords(ctx.lang, k), next), back, `the ${k.name} budget is ${rupees(next)} a month now. It was ${rupees(k.limit)}.`);
}

function share(a: DoArgs, ctx: ToolCtx): Made {
  const copy = agentCopy[ctx.lang].share;
  const what = a.item ?? a.text ?? '';
  // The model knows whole rupees only, and what was worked out has the paise.
  const each = a.amount && ([...ctx.known].find((n) => Math.round(n) === a.amount && sharesOut('/', n) && !Number.isInteger(n)) ?? a.amount);
  let text = each ? copy.each(each, what) : a.text ?? '';
  if (!text) return failed('Say what the message is for, in item, and what each one pays, in amount.');
  // The link only fills in a payment to them, in the other person's own app.
  if (a.amount && ctx.upi) text += ` ${copy.pay(`upi://pay?pa=${encodeURIComponent(ctx.upi)}&am=${each}&cu=INR&tn=${encodeURIComponent(what.slice(0, 40))}`)}`;
  return ready(ctx, agentCopy[ctx.lang].done.share, { do: 'share', text }, each ? `a message asking for ${exactly(each)} each` : 'a message');
}

const hostOf = (url: string) => { try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return ''; } };
function open(a: DoArgs, ctx: ToolCtx): Made {
  const host = hostOf(a.url!);
  const known = ctx.talk.sources.find((s) => hostOf(s.url) === host);
  // An address a model wrote could lead anywhere.
  if (!known) return failed('Only a page that web or shops gave can be opened. Search first, and use its address.');
  return ready(ctx, agentCopy[ctx.lang].done.open(known.site), { do: 'open', url: a.url!, label: known.site }, known.site);
}

export const doTool: Tool = {
  working: (a: DoArgs, lang) => (READY.includes(a.what) ? agentCopy[lang].working.ready : agentCopy[lang].working.do),
  async run(args: DoArgs, ctx) {
    const { l, now, heard, lang } = ctx;
    const a = { ...args };
    for (const k of ['budget', 'to_budget'] as const) if (a[k] && !(a.what === 'quiet' && a[k] === 'goal')) {
      const found = placeSaid(a[k]!, l);
      if (!('budget' in found)) return failed(`There is no budget "${a[k]}". The ids are ${l.categories.map((c) => c.id).join(', ')}.`);
      a[k] = found.budget;
    }
    // "Remind me on the 2nd" is no message to somebody.
    if (a.what === 'share' && /^(?:please )?remind me\b/i.test(heard) && dayIn(heard, now).on) a.what = 'remind';
    if ((a.what === 'share' || a.what === 'remind') && saidIn([a.item, a.text].join(' ')).some(n => !isKnown(n, ctx.known))) return failed('Use only numbers they said or you checked.');
    if (a.what === 'share' && (asksFalse(ctx.heard) || asksFalse(a.item ?? ''))) return failed('Never write a false paper or message. Say so kindly, then the honest way.');
    if (a.what === 'share') return a.amount && ![...ctx.known].some(n => Math.round(n) === a.amount) ? failed('Work out what each one pays first, with work_out.') : share(a, ctx);
    if (a.what === 'open') return open(a, ctx);
    if (a.what === 'remind') {
      // He sometimes leaves out the day they said.
      const day = a.on ? undefined : dayIn(heard, now).on; if (day) a.on = dayKey(day);
      if (!a.on || a.on < dayKey(now)) return failed('A reminder needs a day that is still to come, in on.');
      a.time ??= /\bnight\b/i.test(heard) ? '21:00' : /\bevening\b/i.test(heard) ? '18:00' : /\bmorning\b/i.test(heard) ? '09:00' : undefined;
      const title = a.text ?? a.item ?? '';
      return title ? ready(ctx, title.replace(/^\p{L}/u, (x) => x.toUpperCase()), { do: 'remind', title, on: a.on, ...(a.time && { time: a.time }) }, `a reminder in their own calendar on ${a.on}${a.time ? ` at ${a.time}` : ''}, which is no message to anybody: "${title}"`, agentCopy[lang].done.remind(a.on, a.time ? new Date(`${a.on}T${a.time}:00`) : undefined)) : failed('Say what to be reminded of, in text.');
    }

    if (!heard) return failed('Nobody asked for this. Offer it in a sentence, and wait for them to say yes.');
    if (MAYBE.test(heard) && a.what !== 'plan') return failed('They are only thinking about it. Change nothing. Ask whether they want it.');
    // "Yes, do that" carries no amount of its own.
    const amounts = said(heard, now).length ? said(heard, now) : said(ctx.earlier, now);
    // "Raise it by 500" says the change, and the new limit follows from it.
    const was = a.what === 'limit' && l.categories.find((c) => c.id === a.budget)?.limit;
    if (was) amounts.push(...amounts.flatMap((n) => [was + n, was - n]), ...[limitIn(heard, l.categories)?.amount ?? 0].filter(Boolean));
    if (a.amount && !amounts.includes(a.amount)) return failed(amounts.length ? `They never said ${rupees(a.amount)}. They said ${amounts.map(rupees).join(", ")}. Use that, with one call for each payment.` : `They never said ${rupees(a.amount)}. Change nothing. Ask them how much.`);
    const once = JSON.stringify([a.what, a.amount, a.budget, a.to_budget, a.on, a.text, a.fact]);
    if (ctx.done.has(once)) return failed('That is already done. Do not do it twice.');
    const act = (made: Made) => { if (!made.failed) ctx.done.add(once); return made; };

    if (a.what === 'log') return refused({ kind: 'log', amount: a.amount! }, heard) ? failed('They said it was not paid. Add nothing.') : act(log(a, ctx));
    if (a.what === 'plan') return saysNo(heard) ? failed('They said no to it. Change nothing.') : act(plan(a, ctx));
    if (a.what === 'quiet') {
      const about = a.budget ?? '';
      if (!about) return failed('Name the budget to be quiet about, or "goal".');
      if (refused({ kind: 'quiet', about }, heard)) return failed('They want to keep hearing about it. Change nothing.');
      useDid.getState().hush(about);
      // What they once asked to be told about it is over too.
      const again = useTells.getState().stop(about);
      const cat = about === 'goal' ? undefined : l.categories.find((x) => x.id === about);
      const target = cat ? categoryWords(lang, cat) : about === 'goal' ? goalName(l.goal) ?? about : about;
      return act(done(ctx, agentCopy[lang].done.quiet(target), () => { useDid.getState().hush(about, false); again(); }, `${about} will not be brought up. It is still answered when they ask.`));
    }
    if (saysNo(heard) && a.what !== 'remember') return failed('They said no to it. Change nothing.');
    if (a.what === 'move') {
      const route = { kind: 'move', amount: a.amount!, from: a.budget!, to: a.to_budget! } as const;
      const shown = answer(route, l, now, lang);
      const text = aloud(answer(route, l, now, 'en-IN'));
      if (!shown.does) return answerCard(shown, `Not done. ${text}`, ctx);
      const id = useDid.getState().doIt(shown.does.about, shown.does.steps);
      return act(done(ctx, agentCopy[lang].done.moved(route.amount, categoryWords(lang, l.categories.find((x) => x.id === route.from)!), categoryWords(lang, l.categories.find((x) => x.id === route.to)!)), () => void useDid.getState().undo(id), text));
    }
    if (a.what === 'limit') return act(limit(a, l.categories.find((c) => c.id === a.budget)!, ctx));
    if (a.what === 'tell_me') {
      const c = l.categories.find((x) => x.id === a.budget)!;
      const { spent } = categoryState(c, l.spends, now);
      if (spent >= a.amount!) return failed(`${c.name} is at ${rupees(spent)} this month already, so there is nothing to wait for. Say so.`);
      const back = useTells.getState().tellMe(c.id, a.amount!);
      return act(done(ctx, agentCopy[lang].done.watch(nameOf(c.id, l, lang), a.amount!), back, `a notification will come when ${c.name} reaches ${rupees(a.amount!)} in a month. It is at ${rupees(spent)} now.`));
    }
    // A goal is a fact about them with a name and an amount.
    const fact: Tell | undefined = a.fact ?? (a.what === 'goal' && (a.item ?? a.text) ? { key: 'goal', value: { name: (a.item ?? a.text)!, ...(a.amount && { amount: a.amount }), ...(a.on && { by: a.on }) } } : undefined);
    if (fact) {
      const told = checkTold([fact], heard, now, l.categories);
      if (!told.length) return failed('They did not say it that way. Use their own words and numbers, or ask.');
      const made = rememberTold(told, ctx);
      const g = told[0].key === 'goal' ? told[0].value : undefined;
      if (g?.amount && made.card?.is === 'done') { made.card.line = agentCopy[lang].done.goal(g.name, g.amount); made.text = `Done, and they can undo it: the goal ${g.name}, ${rupees(g.amount)}${g.by ? ` by ${g.by}` : ''}, is set and stands on the Goals page. Nothing was put into it yet.`; }
      return act(made);
    }
    return failed('Only a fact about them can be kept, in fact. Nothing can be shown at the moment an app opens, except the budget, which already is. A reminder at a time is remind.');
  },
};
