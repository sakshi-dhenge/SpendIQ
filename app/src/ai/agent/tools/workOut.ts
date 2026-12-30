import { exactly, longDate, rupees } from '../../../core/format.ts';
import { goalState } from '../../../core/goal.ts';
import { hasGoal } from '../../../core/money.ts';
import { bookOf } from '../../../core/book.ts';
import { draw, plainNumber, type Drawn, type Look } from '../../../core/screen.ts';
import { asksSplit, blocksIn, folded, numbersIn, sharesOut, workOut, written } from '../../../core/sum.ts';
import { agentCopy } from '../../../i18n/agent.ts';
import { splitCopy } from '../../../i18n/split.ts';
import { failed, type Made, type Tool, type ToolCtx } from '../context.ts';
import { isKnown } from '../numbers.ts';
import { depositAfter, emiFor, monthsFor, owedOn, payEarly, priceAfter, savedAfter } from '../sums.ts';
import { insideOf } from './look.ts';
import { whatIfMade } from './whatIf.ts';

/** Every number that isn't already shown is worked out here, from numbers that were said or found. The model never does sums. */

export type WorkArgs = {
  what: 'sum' | 'emi' | 'loan_left' | 'deposit' | 'monthly_saving' | 'months_to_goal' | 'sip' | 'inflation' | 'what_if';
  /** For what_if: what it is about, and how much less of it. */
  names?: string[]; budget?: string; keep?: 'half' | 'none'; fewer?: number;
  sum?: string; amount?: number; rate?: number; months?: number; extra?: number; title: string; unit: 'rupees' | 'number' | 'percent';
};

/** Days in a week, a month or a year, weeks and months in a year, and a whole in percent. */
const CALENDAR = [7, 30, 31, 52, 100, 365];
/** A small count needs no source, "with three friends" is four people, and twelve months are a year. */
export const counts = (n: number, known: ReadonlySet<number>) => (Number.isInteger(n) && n >= 0 && n <= 12) || CALENDAR.includes(n) || known.has(n - 1) || (n % 12 === 0 && (n <= 144 || known.has(n / 12)));
export const isSaid = (n: number, known: ReadonlySet<number>) => isKnown({ value: n, text: '', about: false, slack: 0.5 }, known) && (n > 12 || known.has(n) || n === 0);
const unsaid = (n: number, what: string) => failed(`${what} ${n} is in no result and they never said it. Use a number from a result or from their words, look it up, or ask them.`);

/** A bill shared with friends has a card of its own. Any other division is only a number. */
function splitFor(a: WorkArgs, sum: string, value: number, ids: string[], names: string[] | undefined, ctx: ToolCtx): Pick<Extract<Drawn, { as: 'sum' }>, 'split'> {
  const blocks = a.unit === 'rupees' ? blocksIn(sum) : undefined;
  if (blocks?.lit !== 1 || blocks.all > 12 || !(ctx.shares || asksSplit(`${ctx.heard} ${ctx.earlier}`))) return {};
  const e = ids.length === 1 ? bookOf(ctx.l.spends).byId.get(ids[0]) : undefined;
  const what = e?.name ?? names?.join(', ') ?? ctx.shares?.what;
  const on = e?.s.at ?? ctx.shares?.on;
  return { split: { people: blocks.all, total: Math.round(value * blocks.all * 100) / 100, ...(what && { what }), ...(on && { on }) } };
}

function card(a: WorkArgs, value: number, working: string, text: string[], ctx: ToolCtx, from?: { sum: string; drawn?: Drawn }): Made {
  if (!Number.isSafeInteger(Math.round(value)) || value < 0) return failed('The result is outside the range I can calculate reliably. Check the inputs.');
  const unit = a.unit === 'rupees' ? {} : { unit: a.unit };
  const one = from?.drawn && 'of' in from.drawn && (from.drawn.as === 'total' || from.drawn.as === 'split' || from.drawn.as === 'list') ? from.drawn : undefined;
  const list = one && (one.as === 'list' ? one : draw({ as: 'list', of: one.of, order: 'latest' }, ctx.l, ctx.now));
  const ids = list?.as === 'list' ? list.ids : [];
  const of = one?.of ?? { period: 'this_month' as const };
  const look: Look = { as: 'sum', ...(one && { of }), sum: from?.sum ?? String(Math.round(value)), title: a.title, ...unit };
  const { split } = splitFor(a, look.sum, value, ids, of.names, ctx);
  const drawn: Drawn = { as: 'sum', of, sum: look.sum, title: a.title, ...unit, value, working, amount: one?.amount ?? 0, count: ids.length, ids, ...(split && { split }) };
  const inside = one?.as === 'list' ? one : insideOf(drawn, ctx);
  const shown = a.unit === 'rupees' ? (sharesOut(look.sum, value) ? exactly(value) : rupees(value)) : `${Math.round(value * 10) / 10}${a.unit === 'percent' ? '%' : ''}`;
  return { text: [`${shown}: ${a.title}. ${text[0] ?? working}.`, ...text.slice(1)].join('\n'), card: { id: ctx.id, is: 'look', look, drawn, ...(inside && { inside }) }, say: split ? splitCopy[ctx.lang].says(value, split.total, split.people, split.what, split.on && longDate(new Date(split.on), ctx.lang)) : `${a.title} **${shown}**${ctx.lang === 'hi-IN' ? '।' : '.'} ${working}` };
}

function sum(a: WorkArgs, ctx: ToolCtx): Made {
  const { talk, known } = ctx;
  const asked = a.sum!.replace(/₹|,(?=\d)|\s/g, '');
  const refs = [...new Set([...asked.matchAll(/\{(c\d+)\}/g)].map((m) => m[1]))];
  const missing = refs.find((r) => !talk.values.has(r));
  if (missing) return failed(talk.cards.has(missing) ? `${missing} has no amount you may use. It is private, or it is only a list.` : `There is no result ${missing} yet. Call the tool that gives it first, and work_out in the next round.`);
  const loose = numbersIn(asked).find((n) => !counts(n, known) && !isSaid(n, known));
  if (loose !== undefined) return unsaid(loose, 'The number');
  const plain = folded(asked);
  /** A payment they count only their part of was still paid whole, and the whole is what friends share. */
  const valueOf = (s: string) => {
    const c = talk.cards.get(s);
    const [id, more] = c?.is === 'look' && c.drawn.as === 'list' ? c.drawn.ids : [];
    const shared = id && !more && blocksIn(plain)?.lit === 1 ? bookOf(ctx.l.spends).byId.get(id)?.s.shared : undefined;
    return shared ? shared.paid : talk.values.get(s);
  };
  const year = /\*\s*12(?!\d)|(?<!\d)12\s*\*/.test(plain) && numbersIn(plain).find((n) => n > 12 && [...talk.saw.values()].flat().some((x) => new RegExp(`${rupees(n)} (?:a|in a|every) year`).test(x.text)));
  if (year) return failed(`${rupees(year)} is for a whole year already, so twelve times it is wrong. Say ${rupees(year)} a year.`);
  // ₹339 less than last month, taken from this month's total once more, is nobody's money.
  const twice = /[+-]/.test(plain) ? [...talk.cards].flatMap(([id, c]) => (c.is === 'look' && c.drawn.as === 'versus' ? [{ id, by: Math.round(Math.abs(c.drawn.slices[0].amount - c.drawn.slices[1].amount)), of: c.drawn.slices.map((x) => Math.round(x.amount)) }] : [])).find((d) => {
    const all = [...refs.flatMap((r) => (r === d.id ? [d.by] : [Math.round(valueOf(r) ?? 0)])), ...numbersIn(plain).map(Math.round)];
    return all.includes(d.by) && all.some((n) => d.of.includes(n));
  }) : undefined;
  if (twice) return failed(`${rupees(twice.by)} is the difference between the two times already, so it isn't taken from or added to a total again. Say it as the result has it.`);
  const value = workOut(plain, valueOf);
  if (value === undefined) return failed(`${a.sum} can't be worked out, or comes to nothing or less. Use + - * / ( ), numbers and {c1}. When one side is smaller, turn it around and say which is more.`);
  const amount = (s: string) => {
    const c = talk.cards.get(s);
    return c?.is === 'look' && ((c.drawn.as === 'sum' && c.drawn.unit) || ('show' in c.drawn && c.drawn.show === 'times')) ? String(talk.values.get(s)) : exactly(valueOf(s)!);
  };
  const lead = refs.length === 1 ? talk.cards.get(refs[0]) : undefined;
  return card(a, value, written(plain, amount, plainNumber), [], ctx, { sum: plain, ...(lead?.is === 'look' && { drawn: lead.drawn }) });
}

export const workOutTool: Tool = {
  working: (_: WorkArgs, lang) => agentCopy[lang].working.work,
  async run(a: WorkArgs, ctx) {
    if (a.what === 'sum') return a.sum ? sum(a, ctx) : failed('Supply a sum.');
    if (a.amount !== undefined && !Number.isFinite(a.amount)) return failed('Check the amount.');
    const { known, given, l, now } = ctx;
    if (a.what === 'what_if') return a.amount && !isSaid(a.amount, known) ? unsaid(a.amount, 'The amount') : whatIfMade(a, ctx);
    const say = agentCopy[ctx.lang].work;
    const en = agentCopy['en-IN'].work;
    const { rate, months = 0 } = a;
    const amount = a.amount;
    if (!amount || amount < 0 || (a.what !== 'months_to_goal' && (!Number.isInteger(months) || months < 1 || months > 1200))) return failed('Ask for a positive amount and a term in whole months.');
    if (rate === undefined && !['monthly_saving', 'months_to_goal'].includes(a.what)) return failed('Ask for the yearly rate.');
    if (rate !== undefined && (!Number.isFinite(rate) || rate < 0 || rate > 100 || (rate > 0 && 1 + rate / 1200 === 1))) return failed('Check the yearly rate before calculating.');
    if (a.extra !== undefined && (!Number.isFinite(a.extra) || a.extra < 0)) return failed('Check the extra amount.');
    if (!isSaid(amount, known)) return unsaid(amount, 'The amount');
    if (a.extra && !isSaid(a.extra, known)) return unsaid(a.extra, 'The amount');
    if (months > 12 && !counts(months, known) && !known.has(months)) return unsaid(months, 'The term');
    // A rate we made up would be a promise nobody can keep.
    if (rate !== undefined && !given.has(rate)) return failed(`They never said ${rate}% and no page did. Look the rate up with web, or ask them. Never guess one.`);
    const r = rate ?? 0;
    const args = { ...a, unit: a.what === 'months_to_goal' ? 'number' as const : 'rupees' as const };
    // "₹1,28,405 for the Goa trip" is what comes of a sum that only stands beside their goal.
    const named = hasGoal(l.goal) && `${ctx.heard} ${ctx.earlier}`.toLowerCase().includes(l.goal.name.split(' ')[0].toLowerCase());
    const own = a.what !== 'months_to_goal' && hasGoal(l.goal) && !named && !/\bgoals?\b|लक्ष्य|ध्येय/i.test(ctx.heard) ? [`This sum has nothing to do with ${l.goal.name}, so don't name it.`] : [];
    const make = (value: number, words: string, inEnglish: string, ...more: string[]) => card(args, value, words, [inEnglish, ...more, ...own], ctx);
    if (a.what === 'emi') {
      const emi = emiFor(amount, r, months);
      const rounded = Number.isInteger(emi) ? '' : ' The EMI shown is rounded. The total uses the unrounded instalment.';
      return make(emi, say.emi(amount, r, months), en.emi(amount, r, months), `In all ${rupees(emi * months)} is paid, and ${rupees(emi * months - amount)} of it is interest.${rounded}`);
    }
    if (a.what === 'loan_left') {
      const owed = owedOn(amount, r, months);
      if (!a.extra) return make(owed, say.left(amount, r, months), en.left(amount, r, months), `That is what is owed today. The EMIs come to ${rupees(amount * months)}, so closing it now saves ${rupees(amount * months - owed)} of interest, before any closing fee.`);
      const payment = Math.min(owed, a.extra);
      const early = payEarly(amount, r, months, payment);
      if (!early) return failed('That EMI never pays the loan off at this rate. Check the numbers with them.');
      return make(early.saved, `${say.left(amount, r, months)}. ${say.early(payment, early.months)}`, en.left(amount, r, months), `Paying ${rupees(payment)} now saves that much interest and leaves ${early.months} EMIs, before any fee. Owed today: ${rupees(owed)}.`);
    }
    if (a.what === 'deposit') {
      const value = depositAfter(amount, r, months);
      return make(value, say.deposit(amount, r, months), en.deposit(amount, r, months), `${rupees(value - amount)} of it is interest, before tax.`);
    }
    if (a.what === 'inflation') return make(priceAfter(amount, r, months), say.price(amount, r, months), en.price(amount, r, months));
    if (a.what === 'months_to_goal') {
      const goal = a.extra === undefined && hasGoal(l.goal) ? goalState(l, now) : undefined;
      if (goal && l.told?.length && goal.checked !== 'now') return failed('The goal wallet is unverified. Ask how much is still needed.');
      const needed = a.extra ?? goal?.left;
      if (!needed) return failed('There is no goal with something left to save. Give what is needed in extra, or ask them.');
      const n = Math.max(1, monthsFor(needed, amount, r));
      if (!Number.isFinite(n) || n > 1200) return failed('That would take more than a hundred years. Say so kindly, and ask what they could put in.');
      return make(n, say.months(needed, amount, rate), en.months(needed, amount, rate), ...(goal && goal.checked !== 'now' ? ['This assumes the recorded wallet is intact. Its balance is unverified.'] : []));
    }
    const value = savedAfter(amount, months, r, a.extra);
    const put = amount * months + (a.extra ?? 0);
    return make(value, say.saving(amount, months, rate, a.extra), en.saving(amount, months, rate, a.extra), rate ? `${rupees(put)} of it is what they put in. The rest is only if the rate holds${a.what === 'sip' ? ', and a fund promises none' : ''}.` : 'It is only what they put in.');
  },
};
