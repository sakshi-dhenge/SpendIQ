import { bookOf, groupOf, isSpent, type Entry } from '../../../core/book.ts';
import { isCard } from '../../../core/banks.ts';
import { monthName, rupees } from '../../../core/format.ts';
import { dayKey, hasGoal } from '../../../core/money.ts';
import { running } from '../../../core/repeats.ts';
import type { Look, Money } from '../../../core/screen.ts';
import { paidOf } from '../../../core/share.ts';
import { isThing, matching } from '../../../core/things.ts';
import { agentCopy } from '../../../i18n/agent.ts';
import { maskName } from '../../names.ts';
import { failed, payeeOf, type Made, type Tool, type ToolCtx } from '../context.ts';
import { accountName as account, bank, day, groupsOf, listed, partOf } from '../facts.ts';
import { ALL, placeKey, type Fact } from '../meaning.ts';
import { SORTS, WHEN, type GROUPED } from '../tools.ts';
import { placeSaid } from '../which.ts';
import { drawnFor, lookCard } from './look.ts';
import { alsoSubscribed, goalLines } from './read.ts';
import { dueRow, duesOf } from '../sheet.ts';

/**
 * One question to all their payments: whose or what for, when, paid from where, and how to group it. The result is always the whole of
 * that slice, worked out here: the total, how many, the average, the largest, each month, each part. So the right row is never picked
 * out of a long list, and it takes five years of payments as it takes one month. What was never seen is told apart from nothing.
 */
type Sort = (typeof SORTS)[number];
export type FindArgs = {
  of: string[]; when: string; without?: string[]; account?: string; above?: number; below?: number;
  days?: Money['days']; time?: Money['time']; by?: (typeof GROUPED)[number]; each?: 'yes';
};
/** One payment by its size is told when they ask for that. Beside a split it was taken for the answer to "where did my money go". */
const SIZE = /\b(?:average|usual\w*|typical\w*|each|largest|biggest|highest|smallest|cheapest|costliest|most)\b/i;
/** What came back is taken off, and the largest they paid may be the one that came back. */
function beforeRefund(mine: Entry[], top: Entry, ctx: ToolCtx): string {
  const was = mine.filter((e) => e.s.refunded).sort((x, y) => paidOf(y.s) - paidOf(x.s))[0];
  return was && paidOf(was.s) > top.s.amount ? ` Before refunds it was ${rupees(paidOf(was.s))} to ${payeeOf(ctx, was.s.id)} on ${day(was.day)}, and ${rupees(was.s.refunded!.amount)} of it came back.` : '';
}
/** "My biggest expense" is one payment, and no budget. */
const LARGEST = /\b(?:biggest|largest|highest|costliest|most expensive) (?:single |one )?(?:expenses?|payments?|purchases?|transactions?|thing|spend)\b/i;
const APART: Partial<Record<Sort, string>> = { loans: 'loan', investing: 'invest', insurance: 'insurance', subscriptions: 'subscription' };
const SORT: Record<Sort, string> = { all: 'everything they spent', loans: 'loans and EMIs', investing: 'investing', insurance: 'insurance', subscriptions: 'subscriptions', cash: 'cash taken out', refunds: 'refunds', money_in: 'money that came in' };
const [ROWS, FEW, PARTS] = [12, 4, 8];
const GAVE_BACK = /\b(?:return(?:ed|s)?|repa(?:y|id)|(?:pa(?:y|id)|g(?:ive|ave|iven)|sen[dt]|got|get)\b[^.?!]*\bback|owes?|still owe)\b/i;
const pays = (n: number) => (n === 1 ? '1 payment' : `${n} payments`);
const total = (all: Entry[]) => Math.round(all.reduce((n, e) => n + e.s.amount, 0));
const at = (key: string) => new Date(`${key}T00:00:00`);
const monthOf = (key: string) => key.slice(0, 7);
const lastDay = (key: string) => dayKey(new Date(at(key).getFullYear(), at(key).getMonth() + 1, 0));
const monthSaid = (m: string, now: Date) => { const d = at(`${m}-01`); return `${monthName(d, 'en-IN')}${d.getFullYear() === now.getFullYear() ? '' : ` ${d.getFullYear()}`}`; };
const grouped = (all: Entry[], of: (e: Entry) => string) => { const out = new Map<string, Entry[]>(); for (const e of all) out.set(of(e), [...(out.get(of(e)) ?? []), e]); return [...out].sort((a, b) => total(b[1]) - total(a[1])); };
/** "in November 2026", "from 1 to 26 December, so far", "in every payment that was seen". */
function whenSaid(from: string | undefined, to: string, first: string, now: Date): string {
  if (!from) return `in all their payments, which are seen from ${day(first)} on`;
  if (from === to) return `on ${day(from)}`;
  if (monthOf(from) === monthOf(to) && from.endsWith('-01') && (to === lastDay(from) || to === dayKey(now))) return `in ${monthSaid(monthOf(from), now)}${to === lastDay(from) ? '' : `, 1 to ${day(to)}`}`;
  return `from ${day(from)} to ${day(to)}`;
}


/** "this_month", "2026-11" or "2026-11-03 to 2026-11-09", as days. Anything else is told back with what may stand there. */
export function stretch(when: string, now: Date): { from?: string; to: string } | undefined {
  const today = dayKey(now);
  const back = (days: number) => dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - days));
  const monday = (now.getDay() + 6) % 7;
  const [last, w] = [dayKey(new Date(now.getFullYear(), now.getMonth() - 1, 1)), when.trim().toLowerCase().replace(/ (?=month|week)/, '_')];
  switch (w as (typeof WHEN)[number]) {
    case 'ever': return { to: today };
    case 'today': return { from: today, to: today };
    case 'yesterday': return { from: back(1), to: back(1) };
    case 'this_week': return { from: back(monday), to: today };
    case 'last_week': return { from: back(monday + 7), to: back(monday + 1) };
    case 'this_month': return { from: `${monthOf(today)}-01`, to: today };
    case 'last_month': return { from: last, to: lastDay(last) };
  }
  const days = w.match(/\d{4}-\d\d(?:-\d\d)?/g) ?? [];
  if (!days.length || days.length > 2 || days.some((d) => Number.isNaN(+at(d.length === 7 ? `${d}-01` : d)))) return undefined;
  const [a, b] = [days[0], days.at(-1)!].sort() as [string, string];
  return { from: a.length === 7 ? `${a}-01` : a, to: b.length === 7 ? lastDay(`${b}-01`) : b };
}

/** Money that came into a bank. Who sent it isn't in a bank's message, so it is never said to be from somebody. */
function cameIn(a: FindArgs, from: string | undefined, to: string, who: string[], ctx: ToolCtx): Made {
  const all = (ctx.l.told ?? []).filter((r) => r.kind === 'came' && Date.parse(r.at) <= +ctx.now && (!a.account || account(r.account).toLowerCase().includes(a.account.toLowerCase()))).sort((x, y) => y.at.localeCompare(x.at));
  const mine = all.filter((r) => (!from || r.at.slice(0, 10) >= from) && r.at.slice(0, 10) <= to && (!a.above || r.amount > a.above) && (!a.below || r.amount < a.below));
  const whose = who.length ? `Whether any of it is from ${listed(who)} can't be told: the bank's messages don't say who sent it.` : '';
  if (!all.length) return { text: `No money that came into a bank was seen, because no message of a bank told of any.${who.length ? ` So nothing was seen coming back from ${listed(who)}. They can look in the bank's own app.` : ''}` };
  if (!mine.length) return { text: `Nothing was seen coming in then. The last that came was ${rupees(all[0].amount)} on ${day(all[0].at)}. ${whose}`.trim(), facts: [{ amount: Math.round(all[0].amount), is: 'pay' }] };
  const sum = Math.round(mine.reduce((n, r) => n + r.amount, 0));
  return { text: `${rupees(sum)} came in ${from ? `from ${day(from)} to ${day(to)}` : `since ${day(all.at(-1)!.at)}`}, ${mine.length} ${mine.length === 1 ? 'time' : 'times'}. ${whose}\nEach: ${mine.slice(0, ROWS).map((r) => `${rupees(r.amount)} on ${day(r.at)}, to ${account(r.account)}${r.pay ? ', their pay' : ''}`).join('; ')}${mine.length > ROWS ? `; and ${mine.length - ROWS} before those` : ''}.`, value: sum, facts: [...new Set([sum, ...mine.map((r) => Math.round(r.amount))])].map((amount) => ({ amount, is: 'pay' })) };
}

/** The month before with its loans and EMIs too, so that both months are said on the same basis. */
function withApart(all: Entry[], out: Part[], back: string, until: number, was: number, name: string, facts: Fact[]): string {
  const more = total(all.filter((e) => e.apart && e.paid && !out.some((p) => p.has(e)) && monthOf(e.day) === monthOf(back) && Number(e.day.slice(8)) <= until));
  if (more) facts.push({ amount: was + more, is: 'spent', of: ALL, part: 'everything', month: monthOf(back) }, { amount: more, is: 'spent', of: 'regular', month: monthOf(back) });
  return more ? ` With the ${rupees(more)} that came on top then, ${name} had ${rupees(was + more)} in all.` : '';
}
/** Money that came in since and isn't their pay, which may be from anybody. */
function pays_(ctx: ToolCtx, since: string): string {
  const came = (ctx.l.told ?? []).filter((r) => r.kind === 'came' && !r.pay && Date.parse(r.at) <= +ctx.now && r.at.slice(0, 10) >= since);
  return came.length ? ` Since then this came in besides their pay: ${came.slice(-4).map((r) => `${rupees(r.amount)} on ${day(r.at)}`).join('; ')}.` : ' Nothing besides their pay was seen coming in since.';
}

/** What a word in `of` stands for: which payments, how it is called, and what an amount of it is for the check. */
type Part = { said: string; has(e: Entry): boolean; label: string; budget?: string; name?: string; sort?: Sort; ids?: string[] };
function partFor(said: string, all: Entry[], ctx: ToolCtx, notes: string[], hide: (s: string) => string, first: string): Part | undefined {
  const { l } = ctx;
  const sort = SORTS.find((x) => x === said.trim().toLowerCase().replace(/[ -]/g, '_'));
  if (sort) return { said, sort, label: SORT[sort], has: (e) => (APART[sort] ? e.apart === APART[sort] : sort === 'cash' ? e.kind === 'cash' : sort === 'refunds' ? !!e.s.refunded : isSpent(e)) };
  const key = said.trim().toLowerCase();
  const own = [...groupsOf(ctx)].find(([id, name]) => id.toLowerCase() === key || name.toLowerCase() === key)?.[0];
  const at = own ? { budget: own } : placeSaid(said, l);
  if ('budget' in at) return { said, budget: at.budget, label: partOf(at.budget!, ctx), has: (e) => isSpent(e) && groupOf(e, l.categories) === at.budget };
  const name = 'name' in at ? at.name : said;
  if ('was' in at && at.was) notes.push(`"${hide(at.was)}" was read as ${hide(name)}.`);
  const exact = all.filter((e) => e.name === name);
  const mine = exact.length ? exact.map((e) => e.s) : matching(name, l.spends);
  if (!mine.length) { notes.push(`No payment to "${hide(said)}" was ever seen, from ${day(first)} to today.${'near' in at ? ` Names near it: ${at.near.map(hide).join(', ')}.` : ''}`); return undefined; }
  const ids = new Set(mine.map((s) => s.id));
  return { said, name, label: hide(name), ids: [...ids], has: (e) => ids.has(e.s.id) };
}

/** They ask for flights, and the search is for the whole Travel budget: what they named is looked for, when that budget holds it. */
function narrower(said: string, ctx: ToolCtx): string | undefined {
  const { l } = ctx;
  const at = placeSaid(said, l);
  if (!('budget' in at) || !at.budget) return undefined;
  const own = [at.budget, l.categories.find((c) => c.id === at.budget)?.name ?? '', partOf(at.budget, ctx)].join(' ').toLowerCase();
  const words = [...new Set(ctx.heard.toLowerCase().split(/[^\p{L}]+/u))].filter((w) => w.length > 3);
  if (words.some((w) => own.includes(w))) return undefined;
  return words.find((w) => isThing(w) && matching(w, l.spends).some((s) => s.categoryId === at.budget));
}

/** No payment has that word, but some that nobody could place may be of it: a hall for "the wedding". They are named, to be asked about. */
function nowhere(said: string[], notes: string[], all: Entry[], ctx: ToolCtx): Made {
  const regular = new Set(running(ctx.l.spends, ctx.now, ctx.l.choices).map((u) => u.merchant));
  const loose = grouped(all.filter((e) => e.paid && !e.apart && !regular.has(e.s.merchant) && !ctx.l.categories.some((c) => c.id === e.s.categoryId)), (e) => e.key).slice(0, 5);
  const goals = hasGoal(ctx.l.goal) ? goalLines(ctx, []).filter((x) => said.some((w) => w.toLowerCase().split(/\s+/).some((y) => y.length > 3 && x.toLowerCase().includes(y)))) : [];
  return { text: [...(goals.length ? notes.map((x) => x.replace(/ Names near it:.*$/, '')) : notes), ...goals.map((x) => `But there is a ${x}`), 'A name of a card, such as Millennia, is no payee: read cards has its bill.', loose.length > 0 && `Payments without a kind or a budget, the largest first, that may belong to it. Only they can say, so ask: ${loose.map(([, some]) => `${payeeOf(ctx, some[0].s.id)} ${rupees(total(some))} in ${pays(some.length)}`).join('; ')}.`].filter(Boolean).join('\n'), facts: loose.map(([, some]) => ({ amount: total(some), is: 'spent', of: placeKey(some[0].name), names: [...new Set([payeeOf(ctx, some[0].s.id), some[0].name])] })) };
}

export function found(asked: FindArgs, ctx: ToolCtx): Made {
  const { l, now } = ctx;
  // Nothing is paid to a card: its bill is paid from a bank, and stands beside everything else that left in those days.
  const cards = new Set(l.spends.flatMap((s) => (s.account && isCard(s.account) ? [account(s.account).toLowerCase()] : [])));
  const a = asked.of.every((x) => cards.has(x.trim().toLowerCase())) ? { ...asked, of: ['all'], account: undefined } : { ...asked };
  const today = dayKey(now);
  const thing = a.of.length === 1 && narrower(a.of[0], ctx);
  if (thing) a.of = [thing];
  const span = stretch(a.when, now);
  if (!span) return failed(`when can't be "${a.when}". Give ${WHEN.join(', ')}, a month as 2026-11, or two days as 2026-11-03 to 2026-11-09.`);
  const { from } = span;
  // "Is something going out on the 26th?" is about what is due then.
  if (from && from > today) {
    const due = duesOf(ctx).all.filter((d) => dayKey(d.on) >= from && dayKey(d.on) <= span.to);
    return { text: `RESULT: ${from === span.to ? day(from) : `${day(from)} to ${day(span.to)}`} is still to come. ${due.length ? `Due then, as far as their payments show: ${due.map(dueRow).join('; ')}.` : 'Nothing that comes back every month is due then.'}`, facts: due.map((d) => ({ amount: d.amount, is: 'bill' as const, of: d.of })) };
  }
  const to = span.to < today ? span.to : today;
  // A word he said himself is no name of somebody, unless it is one we know.
  const real = new Set(ctx.talk.names.real.values());
  const known = new Set(l.spends.map((s) => s.merchant));
  const hide = (s: string) => (real.has(s) || known.has(s) ? maskName(s, l.spends, ctx.talk.names) : s);
  if (a.of.some((x) => x.trim().toLowerCase().replace(/[ -]/g, '_') === 'money_in')) return cameIn(a, from, to, a.of.filter((x) => !(SORTS as readonly string[]).includes(x)).map(hide), ctx);
  const all = bookOf(l.spends).rows.filter((e) => (e.paid || e.s.refunded) && e.ts <= +now).sort((x, y) => y.ts - x.ts);
  if (!all.length) return { text: 'No payment of theirs was seen yet.' };
  const first = all.at(-1)!.day;
  const notes: string[] = [];
  const parts_ = a.of.flatMap((x) => partFor(x, all, ctx, notes, hide, first) ?? []);
  if (!parts_.length) return nowhere(a.of, notes, all, ctx);
  const out = (a.without ?? []).flatMap((x) => partFor(x, all, ctx, [], hide, first) ?? []);
  const names = parts_.flatMap((p) => p.name ?? []);
  const budget = parts_.length === 1 ? parts_[0].budget : undefined;
  const sort = parts_.length === 1 ? parts_[0].sort : undefined;
  const everything = parts_.some((p) => p.sort === 'all');
  const accounts = [...new Set(all.flatMap((e) => e.s.account ?? []))];
  const paidWith = a.account && accounts.filter((x) => { const [mine, said] = [account(x).toLowerCase(), a.account!.toLowerCase()]; return mine === said || (/\bcard\b/.test(said) ? isCard(x) && said.includes(bank(x).toLowerCase()) : mine.includes(said) || said.includes(mine)); });
  if (a.account && !paidWith?.length) return failed(`No payment was made with "${hide(a.account)}". There are ${accounts.map(account).join(', ')}.`);

  // A service that a budget holds is still a subscription, and only the list of what renews knows it.
  if (sort === 'subscriptions') notes.push(alsoSubscribed(ctx, []));
  // What was never seen is not nothing.
  if (to < first) return { text: [`Not known: their payments were seen only from ${day(first)} ${first.slice(0, 4)}, so what they spent ${whenSaid(from, to, first, now)} can't be told. Never say that it was ₹0.`, ...notes].join('\n') };
  const same = (e: Entry) => parts_.some((p) => p.has(e)) && !out.some((p) => p.has(e)) && (!paidWith || (!!e.s.account && paidWith.includes(e.s.account)))
    && (!a.above || e.s.amount > a.above) && (!a.below || e.s.amount < a.below) && (!a.days || (a.days === 'weekends') === [0, 6].includes(e.weekday)) && (!a.time || e.part === a.time);
  const ever = all.filter(same);
  const mine = ever.filter((e) => (!from || e.day >= from) && e.day <= to);
  const whom = listed(parts_.map((p) => p.label));
  const tail = [out.length > 0 && `leaving out ${listed(out.map((p) => p.label))}`, paidWith && `paid with ${listed(paidWith.map(account))}`, a.above && `only payments above ${rupees(a.above)}`, a.below && `only payments below ${rupees(a.below)}`, a.days && `only on ${a.days}`, a.time && `only ${a.time === 'night' ? 'at night' : `in the ${a.time}`}`].filter(Boolean).join(', ');
  const what = `${names.length === parts_.length ? `Paid to ${whom}` : sort && sort !== 'all' && sort !== 'refunds' ? `Paid for ${whom}` : sort ? `${whom.charAt(0).toUpperCase()}${whom.slice(1)}` : `Spent on ${whom}`}${tail ? ` (${tail})` : ''}`;
  const when = whenSaid(from, to, first, now);
  // What an amount of this slice is, for the check of the answer.
  const single = names.length === 1 && parts_.length === 1 ? placeKey(names[0]) : undefined;
  const of: Pick<Fact, 'of' | 'names'> = single ? { of: single, names: [...new Set([payeeOf(ctx, parts_[0].ids![0]), names[0]])] } : budget ? { of: budget } : sort && sort !== 'all' ? { of: APART[sort] === 'subscription' ? 'plan' : APART[sort] ?? sort } : names.length ? { names: names.map(hide) } : paidWith ? { of: isCard(paidWith[0]) ? `cards:${paidWith[0]}` : paidWith[0] } : { of: ALL };
  const part: Pick<Fact, 'part'> = paidWith ? { part: 'account' } : {};
  if (!mine.length) {
    if (sort === 'subscriptions' && notes.some((x) => x.startsWith('RESULT'))) return { text: notes.join('\n') };
    // Single payments of other days would be added up as if they were of these, so only whole months stand here.
    const months = [...new Set(ever.map((e) => monthOf(e.day)))].slice(0, 3).map((m) => ({ m, sum: total(ever.filter((e) => monthOf(e.day) === m)), n: ever.filter((e) => monthOf(e.day) === m).length }));
    return { text: [`${what} ${when}: nothing, ₹0. No such payment was made in those days.`, ...notes, months.length > 0 && `In other months, not in these days: ${months.map((x) => `${monthSaid(x.m, now)} ${rupees(x.sum)} in ${pays(x.n)}`).join('; ')}.`].filter(Boolean).join('\n'), value: 0, facts: months.map((x) => ({ amount: x.sum, is: 'spent' as const, ...of, month: x.m })) };
  }
  const facts: Fact[] = [];
  const sum = total(mine);
  const apart = everything && !a.above && !a.below && !a.days && !a.time ? all.filter((e) => e.apart && e.paid && !out.some((p) => p.has(e)) && (!from || e.day >= from) && e.day <= to && (!paidWith || (!!e.s.account && paidWith.includes(e.s.account)))) : [];
  const bills = everything && !paidWith ? (l.told ?? []).filter((x) => x.kind === 'bill paid' && (!from || x.at.slice(0, 10) >= from) && x.at.slice(0, 10) <= to) : [];
  const month = from && monthOf(from) === monthOf(to) ? monthOf(from) : undefined;
  facts.push({ amount: sum, is: 'spent', ...of, ...part, ...(month && { month }) });
  const byMonth = [...new Set(mine.map((e) => monthOf(e.day)))].sort();
  const whole = apart.length > 0 ? `${what} ${when}: ${rupees(sum)} of everyday spending in ${pays(mine.length)}, and ${listed(grouped(apart, (e) => e.apart!).map(([key, some]) => `${rupees(total(some))} on ${APARTS[key] ?? key}`))}. That is ${rupees(sum + total(apart))} in all.` : `${what} ${when}: ${rupees(sum)} in ${pays(mine.length)}.`;
  const lines: (string | false | undefined)[] = [single && mine.some((e) => e.kind === 'person') && GAVE_BACK.test(ctx.heard) && `RESULT: it can't be told whether any of it was given back, neither yes nor no, because the bank's messages don't say who money came from.${pays_(ctx, mine.at(-1)!.day)}`,
    whole, ...notes];
  if (apart.length) {
    facts.push({ amount: total(apart), is: 'spent', of: 'regular', ...(month && { month }) }, { amount: sum + total(apart), is: 'spent', of: ALL, part: 'everything', ...(month && { month }) });
    for (const [key, some] of grouped(apart, (e) => e.apart!)) facts.push({ amount: total(some), is: 'spent', of: key === 'subscription' ? 'plan' : key, ...(month && { month }) });
  }
  if (bills.length) { const n = Math.round(bills.reduce((x, b) => x + b.amount, 0)); facts.push({ amount: n, is: 'bill', of: 'cards' }, { amount: sum + total(apart) + n, is: 'spent', of: ALL, part: 'everything' }); lines.push(`Paying a card bill isn't in any of these amounts, because what was bought with the card is. Card bills paid in those days: ${bills.map((b) => `${rupees(b.amount)} on ${day(b.at)} from ${account(b.account)}`).join('; ')}. With them, ${rupees(sum + total(apart) + n)} left their accounts.`); }
  const c = budget && month && l.categories.find((x) => x.id === budget);
  if (c && c.limit > 0) { const over = sum - Math.round(c.limit); facts.push({ amount: Math.round(c.limit), is: 'limit', of: c.id }, { amount: Math.abs(over), is: over > 0 ? 'over' : 'left', of: c.id, month }); lines.push(`The limit of this budget is ${rupees(c.limit)} a month, so ${over > 0 ? `${rupees(over)} over it` : `${rupees(-over)} under it`}${month === monthOf(today) ? ' so far' : ''}.`); }
  if (from && from < first) lines.push(`Only a part of it: their payments were seen from ${day(first)}, so what they spent before that day isn't in it and isn't known.`);
  if (mine.length > 1) {
    const [top, low] = [[...mine].sort((x, y) => y.s.amount - x.s.amount)[0], [...mine].sort((x, y) => x.s.amount - y.s.amount)[0]];
    const each = Math.round(sum / mine.length);
    facts.push({ amount: each, is: 'spent', ...of });
    const largest = `The largest${LARGEST.test(ctx.heard) ? ' single payment' : ''}: ${rupees(top.s.amount)} to ${payeeOf(ctx, top.s.id)} on ${day(top.day)}. ${mine.length > 2 ? `On average ${rupees(each)} a payment. The smallest: ${rupees(low.s.amount)} on ${day(low.day)}.` : ''}`.trim();
    if (LARGEST.test(ctx.heard)) lines.unshift(`RESULT: ${largest}${beforeRefund(all.filter((e) => (!from || e.day >= from) && e.day <= to && !out.some((p) => p.has(e))), top, ctx)}`); else if (SIZE.test(ctx.heard) || mine.length <= FEW) lines.push(largest);
  }
  if (byMonth.length > 1 && (!from || a.by === 'month' || +at(to) - +at(from) > 45 * 86_400_000)) lines.push(`By month: ${byMonth.map((m) => { const some = mine.filter((e) => monthOf(e.day) === m); facts.push({ amount: total(some), is: 'spent', ...of, ...part, month: m }); return `${monthSaid(m, now)}${m === monthOf(today) ? ' so far' : ''} ${rupees(total(some))} in ${some.length}`; }).join('; ')}.`);
  // One month stands beside the one before it, up to the same day.
  if (month) {
    const back = dayKey(new Date(at(from!).getFullYear(), at(from!).getMonth() - 1, 1));
    const [d1, d2] = [Number(from!.slice(8)), Math.min(Number(to.slice(8)), Number(lastDay(back).slice(8)))];
    const until = to === lastDay(to) ? Number(lastDay(back).slice(8)) : d2;
    const before = ever.filter((e) => monthOf(e.day) === monthOf(back) && Number(e.day.slice(8)) >= d1 && Number(e.day.slice(8)) <= until);
    if (first <= `${monthOf(back)}-04` && d1 === 1) {
      const was = total(before);
      facts.push({ amount: was, is: 'spent', ...of, ...part, month: monthOf(back) }, { amount: Math.abs(sum - was), is: 'diff', ...of });
      lines.push(`${monthSaid(monthOf(back), now)}${until < Number(lastDay(back).slice(8)) ? `, also 1 to ${until}` : ''}: ${rupees(was)} in ${pays(before.length)}, so ${sum === was ? 'it is the same' : `${rupees(Math.abs(sum - was))} ${sum > was ? 'more' : 'less'} in ${monthSaid(month, now)}`}.${apart.length ? withApart(all, out, back, until, was, monthSaid(monthOf(back), now), facts) : ''}`);
    }
  }
  const by = a.by === 'month' ? undefined : a.by ?? (names.length === 1 ? undefined : budget || names.length || (sort && sort !== 'all') ? 'place' : 'budget');
  if (by) {
    const WEEK = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const parts = grouped(mine, (e) => (by === 'place' ? e.key : by === 'budget' ? e.apart ?? groupOf(e, l.categories) : by === 'day' ? e.day : by === 'weekday' ? String(e.weekday) : e.s.account ?? ''));
    const name = (key: string, some: Entry[]) => (by === 'place' ? payeeOf(ctx, some[0].s.id) : by === 'budget' ? APARTS[key] ?? partOf(key, ctx) : by === 'day' ? day(key) : by === 'weekday' ? WEEK[Number(key)] : key ? account(key) : 'account not known');
    if (parts.length > 1) {
      for (const [key, some] of parts.slice(0, PARTS)) facts.push({ amount: total(some), is: 'spent', ...(by === 'place' ? { of: placeKey(some[0].name), names: [...new Set([payeeOf(ctx, some[0].s.id), some[0].name])] } : by === 'budget' ? { of: key === 'subscription' ? 'plan' : key } : by === 'account' && key ? { of: isCard(key) ? `cards:${key}` : key, part: 'account' as const } : of), ...(month && { month }) });
      const rest = parts.slice(PARTS).flatMap(([, some]) => some);
      if (rest.length) facts.push({ amount: total(rest), is: 'spent', of: 'rest' });
      const split = `By ${by}, the most first: ${parts.slice(0, PARTS).map(([key, some]) => `${name(key, some)} ${rupees(total(some))} in ${some.length}`).join('; ')}${rest.length ? `; all others ${rupees(total(rest))} in ${rest.length}` : ''}.`;
      // How they asked for it to be told stands right behind the total.
      if (a.by) lines.splice(lines.findIndex((x) => x === whole) + 1, 0, split); else lines.push(split);
    }
  }
  // "How much SIP do I do" is about what goes on, and the payments made only show what was.
  const goesOn = everything || paidWith ? [] : running(l.spends, now, l.choices).filter((u) => mine.some((e) => e.s.merchant === u.merchant)).slice(0, 4);
  if (goesOn.length) lines.push(`It goes on by itself: ${goesOn.map((u) => { facts.push({ amount: Math.round(u.amount), is: 'bill', of: placeKey(u.merchant) }); return `${hide(u.merchant)} ${rupees(u.amount)} every ${u.every}, next on ${day(u.on)}`; }).join('; ')}.`);
  const refunds = mine.filter((e) => e.s.refunded);
  if (refunds.length) lines.push(`Refunds are taken off already: ${refunds.slice(0, 4).map((e) => { facts.push({ amount: Math.round(paidOf(e.s)), is: 'spent', of: placeKey(e.name) }, { amount: Math.round(e.s.refunded!.amount), is: 'diff', of: placeKey(e.name) }); return `${rupees(e.s.refunded!.amount)} of the ${rupees(paidOf(e.s))} paid to ${payeeOf(ctx, e.s.id)} on ${day(e.day)}`; }).join('; ')}.`);
  for (const e of mine.slice(0, 40)) facts.push(rowFact(e, ctx));
  // The payments themselves only when they are few or were asked for: in a long list a row is easily taken for its neighbour.
  const rows = mine.slice(0, a.each || single || mine.length <= FEW ? ROWS : 0);
  if (rows.length) lines.push(`${mine.length > rows.length ? `The last ${rows.length} of them` : mine.length > 1 ? 'Each, newest first' : 'It was'}: ${rows.map((e) => `${day(e.day)} ${payeeOf(ctx, e.s.id)} ${rupees(e.s.amount)}${e.s.account ? `, from ${account(e.s.account)}` : ''}`).join('; ')}.`);
  // Nobody's name stands in what comes into a bank, so "did they pay me back" has no answer in it.
  if (single && mine.some((e) => e.kind === 'person') && !GAVE_BACK.test(ctx.heard)) lines.push(`Whether they gave any of it back can't be told: the bank's messages don't say who money came from.${pays_(ctx, mine.at(-1)!.day)}`);
  const card = paidWith || out.length || parts_.length > 1 && names.length !== parts_.length || (sort && sort !== 'all') ? undefined : cardOf(a, budget, names, from, to, sum, by, ctx);
  return { text: lines.filter(Boolean).join('\n'), value: sum, facts, ...card };
}
const APARTS: Record<string, string> = { loan: 'loans and EMIs', invest: 'investing', insurance: 'insurance', subscription: 'subscriptions', goal: 'paid for a goal' };
const rowFact = (e: Entry, ctx: ToolCtx): Fact => ({ amount: Math.round(e.s.amount), is: 'spent', of: placeKey(e.name), names: [...new Set([payeeOf(ctx, e.s.id), e.name])], month: monthOf(e.day), part: 'one' });

/** The same slice as a picture, when the app has one for it that adds up to the same. */
function cardOf(a: FindArgs, budget: string | undefined, names: string[], from: string | undefined, to: string, sum: number, by: string | undefined, ctx: ToolCtx): Pick<Made, 'card' | 'say'> | undefined {
  const { now } = ctx;
  const today = dayKey(now);
  const start = `${monthOf(today)}-01`;
  const last = dayKey(new Date(now.getFullYear(), now.getMonth() - 1, 1));
  const span: Pick<Money, 'period' | 'span'> = from === start && to === today ? { period: 'this_month' } : from === last && to === lastDay(last) ? { period: 'last_month' } : { period: 'this_month', span: { from: from ?? '2000-01-01', to } };
  const of: Money = { ...span, ...(budget && { budget }), ...(names.length && { names }), ...(a.above && { above: a.above }), ...(a.below && { below: a.below }), ...(a.days && { days: a.days }), ...(a.time && { time: a.time }) };
  const look: Look = a.by === 'month' || !from ? { as: 'months', of: { ...of, period: 'this_month', span: undefined } } : by === 'place' || by === 'budget' || by === 'day' || by === 'weekday' ? { as: 'split', of, by } : { as: 'list', of, order: 'latest' };
  const drawn = drawnFor(look, ctx);
  if (!drawn || (drawn.as !== 'months' && 'amount' in drawn && Math.round(drawn.amount) !== sum)) return undefined;
  const { card, say } = lookCard(look, drawn, ctx);
  return { card, say };
}

export const find: Tool = {
  working: (a: FindArgs, lang) => { const say = agentCopy[lang].working; return a.of.some((x) => !(SORTS as readonly string[]).includes(x)) ? say.lookAt(a.of.slice(0, 2)) : a.by === 'month' ? say.compare : say.look; },
  run: async (a: FindArgs, ctx) => found(a, ctx),
};
