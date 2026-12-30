import { chargesOf } from '../../../brain/insights/look.ts';
import { goesMonthly, repeatIs, subscriptionProduct, type RepeatIs } from '../../../brain/nextMonth.ts';
import { bookOf, creditsOf, dayPart, groupOf, refundsOf, type Entry } from '../../../core/book.ts';
import { isCard } from '../../../core/banks.ts';
import { monthName, rupees } from '../../../core/format.ts';
import { categoryState, dayKey, hasGoal } from '../../../core/money.ts';
import { running } from '../../../core/repeats.ts';
import type { Look, Money } from '../../../core/screen.ts';
import { paidOf } from '../../../core/share.ts';
import { isThing, kindsSaid, matching } from '../../../core/things.ts';
import { agentCopy } from '../../../i18n/agent.ts';
import { maskName } from '../../names.ts';
import { failed, payeeOf, type Made, type Tool, type ToolCtx } from '../context.ts';
import { accountName as account, bank, day, groupsOf, listed, partOf } from '../facts.ts';
import { ALL, placeKey, type Fact } from '../meaning.ts';
import { SORTS, WHEN, type GROUPED } from '../tools.ts';
import { placeSaid } from '../which.ts';
import { drawnFor, lookCard } from './look.ts';
import { goalLines } from './read.ts';
import { billsPaid } from '../months.ts';
import { dueOf, dueRow, duesOf } from '../sheet.ts';

type Sort = (typeof SORTS)[number];
export type FindArgs = {
  of: string[]; when: string; without?: string[]; account?: string; above?: number; below?: number;
  days?: Money['days']; time?: Money['time']; by?: (typeof GROUPED)[number]; each?: 'yes';
};
const SIZE = /\b(?:average|typical|smallest|cheapest|most expensive|biggest|largest|highest|costliest)\b/i;
const LARGEST = /\b(?:biggest|largest|highest|costliest|most expensive) (?:single |one )?(?:expenses?|payments?|purchases?|transactions?|thing|spend)\b/i;
const APART: Partial<Record<Sort, string>> = { loans: 'loan', investing: 'invest', insurance: 'insurance', subscriptions: 'subscription' };
const SORT: Record<Sort, string> = { all: 'everything spent', loans: 'loans and EMIs', investing: 'investing', insurance: 'insurance', subscriptions: 'subscriptions', cash: 'cash taken out', refunds: 'refunds', money_in: 'money that came in' };
const sortOf = (s: string) => SORTS.find((x) => x === s.trim().toLowerCase().replace(/[ -]/g, '_'));
const [ROWS, FEW, PARTS] = [12, 4, 8];
const EVERY = { rent: 'rent', person: 'to people', bills: 'phone, gas and other bills' };
const GAVE_BACK = /\b(?:return(?:ed|s)?|repa(?:y|id)|(?:pa(?:y|id)|g(?:ive|ave|iven)|sen[dt]|got|get)\b[^.?!]*\bback|owes?|still owe)\b/i;
/** The app calls it so on every page, and whoever asks for it doesn't want the rent and the SIP in it. */
const EVERYDAY = /\b(?:everyday|every-day|day[- ]to[- ]day|daily) (?:spend\w*|expenses?|costs?)\b/i;
/** Money that came, asked of a bank: "Did ₹14,000 come into SBI?" */
const CAME = /\b(?:credit(?:ed|s)?|receiv\w+|deposit(?:ed|s)?|c[ao]mes? (?:in|to|into)|arrived?)\b/i;
/** "What was the last thing I bought?" */
const LATEST = /\b(?:(?:pay|paid|buy|bought|spen[dt]|sen[dt]|order(?:ed)?) last\b(?! (?:week|month|year|night|sunday|monday|tuesday|wednesday|thursday|friday|saturday))|(?:last|latest|most recent|newest) (?:(?:single|one|card|upi|online|\d{1,2}|two|three|four|five) )?(?:payments?|purchases?|transactions?|orders?|things?|expenses?|spends?|one)|last (?:bought|paid|spent|ordered|sent|time)|did i last|most recently)\b/i;
/** They ask about what comes, and not only about what went. */
const COMES = /\b(?:next|upcoming|coming|due|will|again)\b/i;
const pays = (n: number) => (n === 1 ? '1 payment' : `${n} payments`);
const total = (all: Row[]) => Math.round(all.reduce((n, e) => n + e.amount, 0));
const at = (key: string) => new Date(`${key}T00:00:00`);
const monthOf = (key: string) => key.slice(0, 7);
const lastDay = (key: string) => dayKey(new Date(at(key).getFullYear(), at(key).getMonth() + 1, 0));
const monthSaid = (m: string, now: Date) => { const d = at(`${m}-01`); return `${monthName(d, 'en-IN')}${d.getFullYear() === now.getFullYear() ? '' : ` ${d.getFullYear()}`}`; };
function whenSaid(from: string | undefined, to: string, first: string, now: Date): string {
  if (!from) return `in all their payments, which are seen from ${day(first)} on`;
  if (from === to) return `on ${day(from)}`;
  if (monthOf(from) === monthOf(to) && from.endsWith('-01') && (to === lastDay(from) || to === dayKey(now))) return `in ${monthSaid(monthOf(from), now)}${to === lastDay(from) ? '' : `, 1 to ${day(to)}`}`;
  return `from ${day(from)} to ${day(to)}`;
}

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

/** What comes back every month and is seldom called by its kind in a message. */
const REGULAR: Record<string, RepeatIs> = { rent: 'rent', bills: 'bills', 'phone bill': 'bills' };
type Part = { has(e: Entry): boolean; label: string; budget?: string; name?: string; sort?: Sort };
function partFor(said: string, all: Entry[], ctx: ToolCtx, notes: string[], hide: (s: string) => string, first: string): Part | undefined {
  const { l } = ctx;
  const sort = sortOf(said);
  if (sort) return { sort, label: SORT[sort], has(e) {
    if (sort === 'all') return true;
    if (sort === 'cash') return e.kind === 'cash';
    if (sort === 'refunds') return !!e.s.refunded;
    if (sort === 'money_in') return false;
    if (sort === 'subscriptions') return e.apart === 'subscription' || e.kind === 'subscription' || subscriptionProduct(e.s.merchant);
    return e.apart === APART[sort] || e.kind === APART[sort];
  } };
  const key = said.trim().toLowerCase();
  const own = [...groupsOf(ctx)].find(([id, name]) => id.toLowerCase() === key || name.toLowerCase() === key)?.[0];
  const at = own ? { budget: own } : placeSaid(said, l);
  if ('budget' in at) {
    const booked = l.categories.some((c) => c.id === at.budget);
    return { budget: at.budget, label: partOf(at.budget, ctx), has: (e) => !e.apart && (booked ? e.s.categoryId : groupOf(e, l.categories)) === at.budget };
  }
  // An amount instead of a name is a payment of that amount.
  const worth = /^(?:₹|rs\.?)?\s*([\d,]+)$/i.exec(said.trim()), n = worth && Number(worth[1].replace(/,/g, ''));
  if (n && n > 12) return { label: `payments of ${rupees(n)}`, has: (e) => Math.abs(e.s.amount - n) <= 1 || Math.abs(paidOf(e.s) - n) <= 1 };
  const name = 'name' in at ? at.name : said;
  if ('was' in at && at.was) notes.push(`"${hide(at.was)}" was read as ${hide(name)}.`);
  const exact = all.filter((e) => e.name === name);
  const mine = [...(exact.length ? exact.map((e) => e.s) : matching(name, l.spends))];
  // Rent goes to a person, and only its coming back every month says what it is.
  const regular = REGULAR[key];
  if (regular) for (const u of running(l.spends, ctx.now, l.choices)) if (repeatIs(u, l) === regular) for (const x of chargesOf(u, l.spends)) if (!mine.some((m) => m.id === x.id)) mine.push(x);
  if (!mine.length) { notes.push(`No payment to "${hide(said)}" was ever seen, from ${day(first)} to today.${'near' in at ? ` Names near it: ${at.near.map(hide).join(', ')}.` : ''}`); return undefined; }
  const ids = new Set(mine.map((s) => s.id));
  return { name, label: hide(name), has: (e) => ids.has(e.s.id) };
}

function narrower(p: Part, all: Entry[], ctx: ToolCtx): Part {
  if (!p.budget) return p;
  const text = ctx.heard.toLowerCase().replace(/[^\p{L}\p{M}]+/gu, ' ').trim();
  const words = [...kindsSaid(text), ...text.split(' ')].filter((w) => w !== p.budget && w !== p.label.toLowerCase() && isThing(w));
  if (!words.length) return p;
  const inside = all.filter(p.has).map((e) => e.s);
  for (const word of words) {
    const hits = matching(word, inside);
    if (!hits.length) continue;
    const literal = hits.filter((s) => `${s.merchant} ${s.item ?? ''}`.toLowerCase().includes(word.replace(/s$/, '')));
    const ids = new Set((literal.length && isThing(p.budget) ? literal : hits).map((s) => s.id));
    return { label: word, has: (e) => ids.has(e.s.id) };
  }
  return p;
}

function nowhere(said: string[], notes: string[], ctx: ToolCtx): Made {
  const facts: Fact[] = [];
  const goals = hasGoal(ctx.l.goal) ? goalLines(ctx, facts).filter((x) => said.some((w) => w.toLowerCase().split(/\s+/).some((y) => y.length > 3 && x.toLowerCase().includes(y)))) : [];
  return { text: [...notes, ...goals.map((x) => `But there is a ${x}`)].join('\n'), facts: goals.length ? facts : [] };
}

export type Row = { amount: number; ts?: number; account?: string; e?: Entry; transfer?: boolean; bill?: boolean };
const dateOf = (r: Row) => r.ts === undefined ? '' : dayKey(new Date(r.ts));
const APARTS: Record<string, string> = { rent: 'rent', loan: 'loans and EMIs', invest: 'investing', insurance: 'insurance', subscription: 'subscriptions', goal: 'paid for a goal' };
const DAY = 86_400_000;
const WEEK = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export type Paid = { rows: Row[]; from: string; to: string; /** Of these, what they choose day by day. */ everyday: Row[]; when: string; whom: string };
export function found(asked: FindArgs, ctx: ToolCtx): Made & { paid?: Paid } {
  const { l, now } = ctx;
  const today = dayKey(now);
  const span = stretch(asked.when ?? 'ever', now);
  if (!span) return failed(`when can't be "${asked.when}". Give ${WHEN.join(', ')}, a month as 2026-11, or two days as 2026-11-03 to 2026-11-09.`);
  const { from } = span;
  // "Is something going out on the 26th?" is about what is due then.
  if (from && from > today) {
    const due = duesOf(ctx).all.filter((d) => dayKey(d.on) >= from && dayKey(d.on) <= span.to);
    return { text: `RESULT: ${from === span.to ? day(from) : `${day(from)} to ${day(span.to)}`} is still to come. ${due.length ? `Due then, as far as the payments show${due.length > 1 ? `, ${rupees(Math.round(due.reduce((n, d) => n + d.amount, 0)))} in all` : ''}: ${due.map(dueRow).join('; ')}.` : 'Nothing that comes back every month is due then.'}`, facts: [...due.map((d) => ({ amount: d.amount, is: 'bill' as const, of: d.of })), { amount: Math.round(due.reduce((n, d) => n + d.amount, 0)), is: 'bill' as const, of: 'due' }] };
  }
  const to = span.to < today ? span.to : today;
  const real = new Set(ctx.talk.names.real.values());
  const known = new Set(l.spends.map((s) => s.merchant));
  const hide = (s: string) => (real.has(s) || known.has(s) ? maskName(s, l.spends, ctx.talk.names) : s);
  const told = (l.told ?? []).filter((t) => !t.early && Date.parse(t.at) <= +now);
  const all = bookOf(l.spends).rows.filter((e) => e.s.source !== 'plan' && (e.s.amount > 0 || e.s.refunded) && e.ts <= +now);
  const accounts = [...new Set([...all.map((e) => e.s.account), ...told.map((t) => t.account)].filter((x): x is string => !!x))];
  // A bank or a card of theirs is where it was paid from or came in, and nobody they paid.
  const only_ = asked.of.length === 1 ? asked.of[0].trim().toLowerCase().replace(/ (?:bank(?: account)?|account|card)$/, '') : undefined;
  const its = accounts.filter((x) => only_ && (account(x).toLowerCase() === asked.of[0].trim().toLowerCase() || bank(x).toLowerCase().replace(/ (?:bank|card)$/, '') === only_));
  const card = its.find(isCard), own = its.length ? (CAME.test(ctx.heard) ? its.find((x) => !isCard(x)) : undefined) ?? card ?? its[0] : undefined;
  const a = own ? { ...asked, of: [CAME.test(ctx.heard) && !isCard(own) ? 'money_in' : 'all'], account: account(own) } : asked;
  const alias = a.account?.toLowerCase().trim();
  const paidWith = alias ? accounts.filter((x) => account(x).toLowerCase() === alias || !isCard(x) && bank(x).toLowerCase() === alias.replace(/ bank(?: account)?$/, '')) : undefined;
  if (paidWith && !paidWith.length) return failed(`No known account matches "${hide(a.account!)}". Known accounts: ${accounts.map(account).join(', ') || 'none'}.`);
  const credit = a.of.some((x) => sortOf(x) === 'money_in');
  const refund = a.of.some((x) => sortOf(x) === 'refunds');
  const debits = !credit && !refund && a.of.some((x) => sortOf(x) === 'all') && /\b(?:left (?:my |our |the |their )?(?:bank|accounts?)|bank debits?|bank outflows?)\b/i.test(ctx.heard);
  const gross = !credit && !refund && !debits && /\b(?:before refunds?|gross)\b/i.test(ctx.heard);
  const first = all.reduce((day, e) => e.day < day ? e.day : day, today);
  const notes: string[] = [];
  if (!credit && !all.length && !told.some((t) => t.kind === 'bill paid')) return { text: 'No payment of theirs was seen yet.' };
  if (!credit && !refund && all.length && to < first && !told.some((t) => t.kind === 'bill paid' && dayKey(new Date(t.at)) <= to)) return { text: `Not known: their payments were seen only from ${day(first)} ${first.slice(0, 4)}. Never say that it was ₹0.`, facts: [{ amount: 0, is: 'spent', of: ALL }] };
  const subjects = refund && a.of.some((x) => sortOf(x) !== 'refunds') ? a.of.filter((x) => sortOf(x) !== 'refunds') : a.of;
  const parts = credit ? [] : subjects.flatMap((x) => partFor(x, all, ctx, notes, hide, first) ?? []);
  const out = credit ? [] : (a.without ?? []).flatMap((x) => partFor(x, all, ctx, [], hide, first) ?? []);
  if (!credit && !parts.length) return nowhere(a.of, notes, ctx);
  if (parts.length === 1 && !out.length && !refund) parts[0] = narrower(parts[0], all, ctx);
  const only = parts.length === 1 ? parts[0] : undefined;
  const everything = parts.some((p) => p.sort === 'all');
  const names = parts.flatMap((p) => p.name ?? []);
  const month = from && monthOf(from) === monthOf(to) ? monthOf(from) : undefined;
  const back = month && from!.endsWith('-01') ? dayKey(new Date(at(from!).getFullYear(), at(from!).getMonth() - 1, 1)) : undefined;
  const until = back && (to === lastDay(to) ? lastDay(back) : [lastDay(back), monthOf(back) + to.slice(7)].sort()[0]);
  const mine: Row[] = [], before: Row[] = [], bills: Row[] = [], transfers: Row[] = [], unknown: Row[] = [], reversed: Row[] = [];
  const select = (r: Row) => {
    if (paidWith && (!r.account || !paidWith.includes(r.account))) return;
    if (r.amount <= (a.above ?? -1) || r.amount >= (a.below ?? Infinity)) return;
    if (r.ts === undefined && (from || a.time || a.days)) { unknown.push(r); return; }
    const date = r.ts === undefined ? undefined : new Date(r.ts);
    if (date && (date > now || (a.days && (a.days === 'weekends') !== [0, 6].includes(date.getDay())) || (a.time && dayPart(date) !== a.time))) return;
    const key = dateOf(r);
    if (from && key < from) {
      if (r.amount && back && until && key >= back && key <= until && (!r.bill || debits) && !r.transfer) before.push(r);
      return;
    }
    if (key > to) return;
    if (r.bill && !debits) bills.push(r);
    else if (r.transfer) transfers.push(r);
    else if (r.amount) mine.push(r);
    else if (r.e?.s.refunded) reversed.push(r);
  };
  if (credit) {
    for (const t of creditsOf(told)) if (!isCard(t.account)) select({ amount: t.amount, ts: Date.parse(t.at), account: t.account, transfer: t.transfer });
  } else {
    for (const e of all) {
      if (!parts.some((p) => p.has(e)) || out.some((p) => p.has(e))) continue;
      if (debits && (!e.s.account || isCard(e.s.account) || e.s.source === 'upi_lite')) continue;
      if (refund) for (const x of refundsOf(e.s)) select({ ...x, e, account: e.s.account });
      else select({ e, amount: gross || debits ? paidOf(e.s) : e.s.amount, ts: e.ts, account: e.s.account });
    }
    if (everything && !refund) for (const t of told) if (t.kind === 'bill paid') select({ amount: t.amount, ts: Date.parse(t.at), account: t.account, bill: true });
  }
  mine.sort((x, y) => (y.ts ?? 0) - (x.ts ?? 0));
  const facts: Fact[] = [];
  const is = credit ? 'pay' : refund ? 'diff' : 'spent';
  const accountOf = (id: string) => isCard(id) ? `cards:${id}` : id;
  const place = (e: Entry) => ({ of: placeKey(e.name), names: [...new Set([payeeOf(ctx, e.s.id), e.name])] });
  const of: Partial<Fact> = only?.name ? { of: placeKey(only.name), names: [only.label, only.name] }
    : paidWith?.length === 1 ? { of: accountOf(paidWith[0]), part: 'account' }
    : everything ? { of: debits ? 'bank debits' : ALL, part: debits ? 'account' : 'everything' }
    : { of: only?.budget ?? (only?.sort === 'subscriptions' ? 'plan' : APART[only?.sort ?? 'all'] ?? only?.sort), names };
  const show = (amount: number, tags: Partial<Fact> = {}) => {
    facts.push({ amount: Math.round(amount), is, month, ...(tags.of ? {} : of), ...tags });
    return rupees(amount);
  };
  const tail = [out.length && `leaving out ${listed(out.map((p) => p.label))}`, paidWith && `${credit ? 'to' : 'paid with'} ${listed([...new Set(paidWith.map(account))])}`, a.above && `only above ${show(a.above, { is: 'each' })}`, a.below && `only below ${show(a.below, { is: 'each' })}`, a.days && `only on ${a.days}`, a.time && `only ${a.time === 'night' ? 'at night' : `in the ${a.time}`}`].filter(Boolean).join(', ');
  const whom = listed(parts.map((p) => p.label));
  const refunds = `${unknown.length && mine.length ? 'Dated refunds' : 'Refunds'}${only?.sort === 'refunds' || everything ? '' : ` for ${whom}`}`;
  const paid = names.length === parts.length ? `Paid to ${whom}` : only?.sort ? `Paid for ${whom}` : `Spent on ${whom}`;
  const what = debits ? 'Known bank debits for payments and card bills'
    : credit ? (transfers.length ? 'Bank credits excluding likely own transfers' : 'Bank credits seen')
    : refund ? refunds : everything ? 'Everything spent' : paid;
  const when = !from && (credit || refund || debits) ? 'in all records' : whenSaid(from, to, first, now);
  const sum = total(mine);
  const missing = !mine.length && (credit || debits || unknown.length > 0);
  const basis = gross ? ' before refunds or sharing' : mine.some((r) => r.e?.s.shared) && !debits && !refund ? ' (own share only)' : '';
  const empty = unknown.length ? 'date not known' : credit ? 'none seen from outside' : 'none seen';
  // What the app calls spent, on Home and on every page, is everyday spending. What leaves by itself stands beside it.
  const daily = (rows: Row[]) => (everything && !debits && !refund ? rows.filter((r) => !r.e?.apart) : rows);
  const everyday = daily(mine), both = everyday.length > 0 && everyday.length < mine.length;
  // Rent and what goes to the same people every month are in it too, and are nothing they decide day by day.
  const monthly = everything && !debits && !refund ? goesMonthly(l, now) : new Map<string, string>();
  const fixed = everyday.filter((r) => r.e && monthly.has(r.e.s.id)), chosen = fixed.length ? everyday.filter((r) => !fixed.includes(r)) : everyday;
  /** With rent in it, nobody would call it everyday spending. */
  const spending = fixed.length ? 'spending' : 'everyday spending';
  const result = both ? `${show(total(everyday), { of: ALL, part: undefined })} of ${spending} in ${pays(everyday.length)}, and ${show(sum - total(everyday), { of: 'regular' })} that leaves by itself in ${mine.length - everyday.length}. That is ${show(sum)} in all` : mine.length ? `${show(sum)} in ${pays(mine.length)}` : missing ? empty : `nothing, ${show(0)}`;
  const lines = [`${what}${basis}${tail ? ` (${tail})` : ''} ${when}: ${result}.`, ...notes];
  if (fixed.length && chosen.length) lines.push(`In the ${rupees(total(everyday))} is ${show(total(fixed), { of: 'regular' })} that goes every month: ${(['rent', 'person', 'bills'] as const).flatMap((is) => { const some = fixed.filter((r) => monthly.get(r.e!.s.id) === is); return some.length ? `${EVERY[is]} ${show(total(some), { of: is })}` : []; }).join(', ')}. The other ${show(total(chosen), { of: 'chosen' })}, in ${pays(chosen.length)}, is everyday spending.`);
  if (both && EVERYDAY.test(ctx.heard)) lines.unshift(`RESULT: everyday spending ${when}: ${show(total(chosen), { of: 'chosen' })} in ${pays(chosen.length)}. The rest of what follows leaves by itself, and isn't asked about.`);
  // "Why is it so much more?" is answered by the names of what left by itself.
  const alone_ = both ? mine.filter((r) => !everyday.includes(r) && r.e) : [];
  if (alone_.length) lines.push(`Left by itself: ${alone_.slice(0, PARTS).map((r) => `${payeeOf(ctx, r.e!.s.id)} ${show(r.amount, { ...place(r.e!), part: 'one' })} on ${day(dateOf(r))}`).join('; ')}${alone_.length > PARTS ? `; and ${alone_.length - PARTS} more` : ''}.`);
  const split_ = gross || debits || refund ? [] : mine.filter((r) => r.e?.s.shared);
  if (split_.length && (!everything || split_.length <= FEW)) lines.push(...split_.slice(0, FEW).map((r) => {
    const { paid: whole, people } = r.e!.s.shared!;
    return `${payeeOf(ctx, r.e!.s.id)} on ${day(dateOf(r))} was a bill of ${show(whole, { ...place(r.e!), part: 'one' })}, paid whole and split between ${people} people. So the own share is ${show(r.amount, { ...place(r.e!), part: 'one' })}, which is what counts, and ${show(whole - r.amount, { is: 'diff', ...place(r.e!) })} is for the other${people > 2 ? ` ${people - 1}, ${show(r.amount, { is: 'each' })} each` : ''}. Who they are and whether they gave it back isn't known, because the bank doesn't say it.`;
  }));
  // Whoever asks what they paid to a card means its bills.
  if (card && a.of[0] === 'all') for (const b of billsPaid(ctx, card).slice(-3)) lines.push(`${show(b.amount, { is: 'bill', of: `cards:${card}:paid` })} was paid to the ${account(card)} on ${day(b.on)}, for ${b.due ? `the bill due ${day(b.due)}, ${b.on <= b.due ? 'in time' : 'late'}` : 'an older bill'}.`);
  if (only?.sort === 'cash' && mine.length) lines.push("What the cash was used for can't be seen, and neither whether some of it is still there.");
  if (credit && (a.of.some((x) => !sortOf(x)) || a.without?.length)) lines.unshift("The bank doesn't say who sent it. These are credits from any sender.");
  if (!refund && only?.name && mine.some((r) => r.e?.kind === 'person') && GAVE_BACK.test(ctx.heard)) lines.unshift("RESULT: it can't be told whether any of it was given back. The bank doesn't say who sent it.");
  if (transfers.length) lines.push(`Kept separate: ${show(total(transfers), { of: 'transfer' })} looks like money moved between their own accounts.`);
  if (unknown.length) lines.push(`${show(total(unknown), { month: undefined })} came back on an unknown date. It cannot be placed in this period.`);
  if (bills.length) lines.push(`Separate bank debits for card bills, excluded from spending: ${bills.map((r) => `${show(r.amount, { is: 'bill', of: 'cards' })} on ${day(dateOf(r))} from ${account(r.account!)}`).join('; ')}.`);
  if (from && from < first && !credit && !refund && !debits) lines.push(`Only payments seen since ${day(first)} are known.`);
  const c = !refund && only?.budget && month === monthOf(today) && l.categories.find((x) => x.id === only.budget);
  if (c && c.limit > 0) {
    const { left } = categoryState(c, l.spends, now);
    if (left >= 0 && /\b(?:over|overspent|overspend\w*|exceed\w*|cross\w*|above)\b/i.test(ctx.heard)) lines.unshift(`RESULT: the ${partOf(c.id, ctx)} budget isn't over. ${show(Math.abs(left), { is: 'left', of: c.id })} of its ${show(c.limit, { is: 'limit', of: c.id })} is left this month. Say that first.`);
    lines.push(`Whole ${partOf(c.id, ctx)} budget this month: ${show(c.limit, { is: 'limit', of: c.id })} limit, ${show(Math.abs(left), { is: left < 0 ? 'over' : 'left', of: c.id })} ${left < 0 ? 'over' : 'left'}.`);
  }
  // Up to a day that is still to come, and for "when is the next one", what was paid is only half of it.
  const later = span.to > today && !/^\d{4}-\d\d$/.test(asked.when.trim());
  if (!credit && !refund && !debits && (later || (to === today && !everything && COMES.test(ctx.heard)))) {
    const its = everything ? duesOf(ctx).all : running(l.spends, now, l.choices)
      .filter((u) => { const ids = new Set(chargesOf(u, l.spends).map((s) => s.id)); return all.some((e) => ids.has(e.s.id) && parts.some((p) => p.has(e))); })
      .map((u) => dueOf({ is: 'repeat', amount: u.amount, on: u.on, u }, ctx)).sort((x, y) => +x.on - +y.on);
    const next = its.filter((d) => dayKey(d.on) >= today && (!later || dayKey(d.on) <= span.to)).slice(0, ROWS);
    for (const d of next) facts.push({ amount: d.amount, is: 'bill', of: d.of });
    if (later) lines.push(`Still to come from today until ${day(span.to)}, as far as their payments show: ${next.length ? next.map(dueRow).join('; ') : 'nothing that comes back every month'}.`);
    else if (next.length) lines.unshift(`RESULT: the next one is still to come: ${next.map(dueRow).join('; ')}. What follows was paid already.`);
  }
  const stamp = (r: Row) => r.ts === undefined ? 'date unknown' : day(dateOf(r));
  const who = (r: Row) => r.bill ? 'card bill' : r.e ? payeeOf(ctx, r.e.s.id) : r.account ? account(r.account) : 'bank unknown';
  const one = (r: Row) => show(r.amount, { ...(r.e ? place(r.e) : {}), month: dateOf(r).slice(0, 7) || undefined, part: 'one' });
  if (mine.length > 1 && (LARGEST.test(ctx.heard) || !a.by && SIZE.test(ctx.heard))) {
    const top = mine.reduce((x, y) => x.amount >= y.amount ? x : y);
    const low = mine.reduce((x, y) => x.amount <= y.amount ? x : y);
    // A SIP or an EMI is the largest payment, and seldom what somebody means by an expense.
    const own = chosen.length && !chosen.includes(top) ? chosen.reduce((x, y) => x.amount >= y.amount ? x : y) : undefined;
    const largest = `The largest single ${credit ? 'credit' : refund ? 'refund' : gross ? 'payment before refunds' : 'payment'}: ${one(top)} ${refund ? 'from' : 'to'} ${who(top)} on ${stamp(top)}.${own ? ` Without what goes every month it is ${one(own)} to ${who(own)} on ${stamp(own)}.` : ''}`;
    const mean = `On average ${show(sum / mine.length, { is: 'each' })} each.`;
    const smallest = `The smallest: ${one(low)} on ${stamp(low)}.`;
    const size = /average|typical|usual/i.test(ctx.heard) ? [mean, largest, smallest] : /smallest|cheapest/i.test(ctx.heard) ? [smallest, mean, largest] : [largest, mean, smallest];
    lines.unshift(`RESULT: ${size.join(' ')}`);
  }
  else if (mine.length && LATEST.test(ctx.heard)) lines.unshift(`RESULT: the last one: ${one(mine[0])} ${credit || refund ? 'from' : 'to'} ${who(mine[0])} on ${stamp(mine[0])}.`);
  const by = (credit && (a.by === 'place' || a.by === 'budget')) ? 'account' : a.by ?? (credit || debits ? 'account' : only?.name || refund ? undefined : everything ? 'budget' : 'place');
  if (by && mine.length > 1) {
    const budgets = new Set(l.categories.map((c) => c.id));
    const budgetOf = (e: Entry) => !budgets.has(e.s.categoryId) && budgets.has(e.outside) ? 'no budget' : groupOf(e, l.categories);
    const keyOf = {
      month: (r: Row) => monthOf(dateOf(r)), day: dateOf, weekday: (r: Row) => r.ts === undefined ? '' : WEEK[new Date(r.ts).getDay()],
      account: (r: Row) => r.account ?? '', place: (r: Row) => r.e?.key ?? 'card bill',
      budget: (r: Row) => r.e ? r.e.apart ?? (monthly.get(r.e.s.id) === 'rent' ? 'rent' : budgetOf(r.e)) : 'card bill',
    }[by];
    const groups = new Map<string, Row[]>();
    // An EMI makes its day the costliest one, though nobody chose it that day.
    const alone = both && by !== 'budget' && by !== 'account', byDay = (by === 'day' || by === 'weekday') && fixed.length > 0;
    for (const r of byDay ? chosen : alone ? everyday : mine) {
      const key = keyOf(r), group = groups.get(key);
      if (group) group.push(r); else groups.set(key, [r]);
    }
    const sorted = [...groups].sort(([a, x], [b, y]) => by === 'month' ? a.localeCompare(b) : total(y) - total(x));
    const top = by === 'month' ? sorted : sorted.slice(0, PARTS);
    const split = top.map(([key, some]) => {
      const part = (label: string, tags: Partial<Fact> = {}) => `${label} ${show(total(some), tags)} in ${some.length}`;
      if (!key) return part(by === 'account' ? 'account unknown' : 'date unknown');
      if (by === 'month') return part(monthSaid(key, now), { month: key });
      if (by === 'day') return part(day(key), { month: monthOf(key) });
      if (by === 'account') return part(account(key), { of: accountOf(key), part: 'account' });
      if (by === 'place' && some[0].e) return part(who(some[0]), place(some[0].e));
      if (by !== 'budget' || key === 'no budget' || key === 'card bill') return part(key);
      return part(APARTS[key] ?? partOf(key, ctx), { of: key === 'subscription' ? 'plan' : key });
    });
    const rest = sorted.slice(top.length).flatMap(([, rows]) => rows);
    if (rest.length) split.push(`all others ${show(total(rest), { of: 'rest' })} in ${rest.length}`);
    if (split.length > 1 || a.by) lines.push(`By ${by}${byDay ? ', without what goes every month' : alone ? `, ${spending} only` : ''}${by === 'month' ? '' : ', the most first'}: ${split.join('; ')}.`);
  }
  const months = by === 'month' || credit || refund || debits || (from && +at(to) - +at(from) < 45 * DAY) ? [] : [...new Set(everyday.map((r) => monthOf(dateOf(r))))].sort();
  if (months.length > 1) lines.push(`By month${both ? `, ${spending} only` : ''}: ${months.map((m) => { const some = everyday.filter((r) => monthOf(dateOf(r)) === m); return `${monthSaid(m, now)}${m === monthOf(today) ? ' so far' : ''} ${show(total(some), { month: m })} in ${some.length}`; }).join('; ')}.`);
  if (month && back && until && first <= monthOf(back) + '-04' && !credit && !refund && !debits) {
    const compared = (rows: Row[], then: Row[]) => { const [n, was] = [total(rows), total(then)]; return `${show(was, { month: monthOf(back) })} in ${pays(then.length)}, so ${n === was ? 'it is the same' : `${show(Math.abs(n - was), { is: 'diff' })} ${n > was ? 'more' : 'less'} in ${monthSaid(month, now)}`}`; };
    const label = `${monthSaid(monthOf(back), now)}${until < lastDay(back) ? `, only its days 1 to ${Number(until.slice(8))}` : ''}`;
    // Split into parts, the whole is what is compared. Two totals beside each other were taken for one another.
    lines.push(both ? `${label}: ${a.by ? '' : `${spending} ${compared(everyday, daily(before))}. `}${a.by ? 'in' : 'In'} all ${compared(mine, before)}.` : `${label}: ${compared(mine, before)}.`);
    // Beside the same days, the whole month before is what they remember.
    if (until < lastDay(back) && !(both && a.by) && !paidWith && !a.above && !a.below && !a.days && !a.time) {
      const month_ = daily(all.filter((e) => monthOf(e.day) === monthOf(back) && parts.some((p) => p.has(e)) && !out.some((p) => p.has(e)) && e.s.amount > 0).map((e) => ({ e, amount: e.s.amount, ts: e.ts, account: e.s.account })));
      if (month_.length) lines.push(`The whole of ${monthSaid(monthOf(back), now)}, which is no fair comparison before this month is over: ${show(total(month_), { month: monthOf(back) })} in ${pays(month_.length)}.`);
    }
  }
  if (mine.length && (a.each || mine.length === 1 || LATEST.test(ctx.heard) || !a.by && !SIZE.test(ctx.heard) && (only?.name || credit || refund || by !== 'place' && mine.length <= FEW))) {
    const rows = mine.slice(0, ROWS);
    lines.push(`${mine.length > rows.length ? `The last ${rows.length} of them` : mine.length > 1 ? 'Each, newest first' : 'It was'}: ${rows.map((r) => `${stamp(r)} ${who(r)}${mine.length > 1 ? ` ${one(r)}` : ''}${(r.e || r.bill) && r.account ? `, ${refund ? 'to' : 'from'} ${account(r.account)}` : ''}`).join('; ')}.`);
  }
  if (!credit && !refund && !gross && !debits) {
    const returned = mine.filter((r) => r.e?.s.refunded);
    if (reversed.length) lines.push(`Fully refunded: ${reversed.slice(0, FEW).map((r) => `${show(paidOf(r.e!.s), { is: 'diff', ...place(r.e!) })} paid to ${who(r)} on ${stamp(r)}`).join('; ')}.`);
    if (returned.length) lines.push(`Refunds already taken off: ${returned.slice(0, FEW).map((r) => `${show(r.e!.s.refunded!.amount, { is: 'diff', ...place(r.e!) })} of ${show(paidOf(r.e!.s), place(r.e!))} paid to ${who(r)} on ${day(r.e!.day)}`).join('; ')}.`);
  }
  const picture = !mine.length || credit || refund || gross || debits ? undefined : cardOf(a, only?.budget, names, from, to, both && by !== 'account' ? everyday : mine, by, ctx);
  return { text: lines.join('\n'), value: missing ? undefined : sum, facts, ...picture, paid: { rows: mine, from: from ?? first, to, everyday: everyday.filter((r) => !fixed.includes(r)), when, whom: credit ? 'money that came in' : everything ? 'everything spent' : `${whom}${out.length ? ` without ${listed(out.map((p) => p.label))}` : ''}` } };
}

function picked(mine: Row[], ctx: ToolCtx) {
  const look: Look = { as: 'picked', title: agentCopy[ctx.lang].each, ids: mine.map((r) => r.e!.s.id) };
  const drawn = drawnFor(look, ctx);
  if (drawn) return { card: lookCard(look, drawn, ctx).card };
}

/** Two different sets of payments can have the same total. */
function cardOf(a: FindArgs, budget: string | undefined, names: string[], from: string | undefined, to: string, mine: Row[], by: string | undefined, ctx: ToolCtx): Pick<Made, 'card' | 'say'> | undefined {
  const { now } = ctx;
  const today = dayKey(now);
  const start = `${monthOf(today)}-01`;
  const last = dayKey(new Date(now.getFullYear(), now.getMonth() - 1, 1));
  const span: Pick<Money, 'period' | 'span'> = from === start && to === today ? { period: 'this_month' } : from === last && to === lastDay(last) ? { period: 'last_month' } : { period: 'this_month', span: { from: from ?? '2000-01-01', to } };
  const of: Money = { ...span, ...(budget && { budget }), ...(names.length && { names }), ...(a.above && { above: a.above }), ...(a.below && { below: a.below }), ...(a.days && { days: a.days }), ...(a.time && { time: a.time }) };
  if (a.account || a.without?.length || a.by === 'account' || mine.some((r) => r.e?.apart)) return picked(mine, ctx);
  const look: Look = a.by === 'month' || !from && !a.by ? { as: 'months', of: { ...of, period: 'this_month', span: undefined } } : by === 'place' || by === 'budget' || by === 'day' || by === 'weekday' ? { as: 'split', of, by } : { as: 'list', of, order: 'latest' };
  const drawn = drawnFor(look, ctx);
  if (!drawn || !('amount' in drawn) || drawn.amount !== total(mine)) return picked(mine, ctx);
  const ids = new Set(drawn.as === 'months' ? drawn.months.flatMap((m) => m.ids) : drawn.as === 'split' ? drawn.parts.flatMap((p) => p.ids) : drawn.as === 'list' ? drawn.ids : []);
  if (ids.size !== mine.length || mine.some((r) => !ids.has(r.e!.s.id))) return picked(mine, ctx);
  const { card, say } = lookCard(look, drawn, ctx);
  return { card, say };
}

export const find: Tool = {
  working: (a: FindArgs, lang) => { const say = agentCopy[lang].working; return a.of.some((x) => !(SORTS as readonly string[]).includes(x)) ? say.lookAt(a.of.slice(0, 2)) : a.by === 'month' ? say.compare : say.look; },
  run: async (a: FindArgs, ctx) => found(a, ctx),
};
