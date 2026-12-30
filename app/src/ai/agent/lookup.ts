import { repeatIs, type RepeatIs } from '../../brain/nextMonth.ts';
import { isCard } from '../../core/banks.ts';
import { rupees } from '../../core/format.ts';
import { goalsNow } from '../../core/goal.ts';
import { categoryState, dayKey, hasGoal } from '../../core/money.ts';
import { moneyNow } from '../../core/moneyNow.ts';
import { monthlyCost, running } from '../../core/repeats.ts';
import { matching } from '../../core/things.ts';
import { payeeOf, type Made, type ToolCtx } from './context.ts';
import { accountName, bank, cardName, day, listed, nextPay, partOf, payee } from './facts.ts';
import { workOut, type Form, type Part } from './form.ts';
import type { Fact } from './meaning.ts';
import { billsPaid } from './months.ts';
import { duesOf } from './sheet.ts';
import { aheadText, monthText } from './tools/ahead.ts';
import { found, stretch, type FindArgs } from './tools/find.ts';
import type { Call } from './types.ts';
import { WORKED } from './worked.ts';

/**
 * What a form (`form.ts`) asks for, looked up and worked out. Each part brings the whole record of its thing, because a bill is of no
 * use without its day, its minimum and what the bank has. The figures of the parts are taken from the ledger here, exactly, and the sum
 * is done with them, so the model that words the answer never does one.
 */
type Look = Omit<Call, 'id'>;
const KIND: Record<string, RepeatIs> = { rent: 'rent', loans: 'loan', subscriptions: 'plan', investing: 'invest', insurance: 'insurance', bills: 'bills', people: 'person' };
const same = (a: string, b: string) => { const [x, y] = [a, b].map((s) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '')); return x === y || (Math.min(x.length, y.length) > 3 && (x.includes(y) || y.includes(x))); };
const DAY = 86_400_000;
const at = (key: string) => new Date(`${key}T00:00:00`);

/** The two days a part is about, when all or some of them are still to come. */
function toCome(when: string | undefined, ctx: ToolCtx): { from: string; to: string } {
  const { now } = ctx, tomorrow = dayKey(new Date(+now + DAY)), pay = duesOf(ctx).pay?.on;
  if (when === 'next_month') return { from: dayKey(new Date(now.getFullYear(), now.getMonth() + 1, 1)), to: dayKey(new Date(now.getFullYear(), now.getMonth() + 2, 0)) };
  const until = pay ? dayKey(new Date(+pay - DAY)) : dayKey(new Date(+now + 31 * DAY));
  if (!when || when === 'until_pay' || when === 'ever') return { from: '', to: until };
  if (when === 'this_month') return { from: '', to: dayKey(new Date(now.getFullYear(), now.getMonth() + 1, 0)) };
  const s = stretch(when.replace('until_pay', until), now);
  return s ? { from: s.from && s.from > tomorrow ? s.from : '', to: s.to } : { from: '', to: until };
}
/** A budget split by budget is itself, so what is in it is shown. */
const splitOf = (p: Part) => (p.by === 'budget' && p.of ? 'place' as const : p.by);
const findOf = (p: Part): FindArgs => ({
  of: p.get === 'received' ? ['money_in', ...(p.of ?? []).filter((x) => !['all', 'pay'].includes(x))] : p.only === 'by_itself' && !p.of ? ['all'] : p.of ?? ['all'],
  when: p.when && !/until_pay|next_month/.test(p.when) ? p.when : p.of || p.give === 'last' ? 'ever' : 'this_month',
  ...(p.without && { without: p.without }), ...(p.account && { account: p.account }), ...(p.above && { above: p.above }), ...(p.below && { below: p.below }), ...(p.days && { days: p.days }),
  ...(p.give === 'a_month' ? { by: 'month' as const } : p.by && { by: splitOf(p) }), ...(['each', 'last', 'first', 'smallest'].includes(p.give ?? '') && !p.by && { each: 'yes' as const }),
});

/** What they want to pay is often a bill that is kept aside already, and would be taken off twice. And what is free "after the pay" is asked for that day. */
export function settled(form: Form, ctx: ToolCtx): Form {
  const s = form.suppose, { all, pay } = duesOf(ctx), what = `${s?.what ?? ''} ${form.meant}`.toLowerCase();
  const due = s?.spend ? all.find((d) => Math.abs(d.amount - s.spend!) < 1 && d.name.toLowerCase().split(/\W+/).some((w) => w.length > 2 && what.includes(w))) : undefined;
  if (due) { const { spend: _, what: __, on: ___, ...rest } = s!; return { ...form, how: form.how, suppose: Object.keys(rest).length ? rest : undefined, parts: [...form.parts, { id: 'kept', get: 'due', of: [due.name.replace(/, [^,]+,$/, '')], when: 'ever' }] }; }
  // The own share of a bill that was split isn't split once more.
  const cut = /^\s*(\w+)\s*\/\s*\d+\s*$/.exec(form.sum ?? ''), part = cut && form.parts.find((p) => p.id === cut[1] && p.get === 'spent'), rows = part && found(findOf(part), ctx).paid?.rows;
  if (rows?.length && rows.every((r) => r.e?.s.shared)) return { ...form, sum: undefined };
  if (pay && !form.until && !s?.pay_on && form.parts.some((p) => p.get === 'free') && /\bafter (?:the |my |next |this )*(?:pay|salary|payday|stipend)\b/i.test(form.meant)) return { ...form, until: dayKey(pay.on) };
  return form;
}
/** The look-ups a form takes. Two parts of one record are one look-up. */
export function looksOf(form: Form, ctx: ToolCtx): Look[] {
  const all: Look[] = [], s = form.suppose, today = dayKey(ctx.now);
  const add = (name: Look['name'], args: object) => { if (!all.some((x) => x.name === name && JSON.stringify(x.args) === JSON.stringify(args))) all.push({ name, args }); };
  // Money for something that is due after the next pay has to last until its own day.
  const { all: dues, pay } = duesOf(ctx), named = form.parts.filter((p) => (p.get === 'regular' || p.get === 'due') && p.of).flatMap((p) => dues.filter((d) => p.of!.some((x) => KIND[x] === d.is || same(d.name, x)))).map((d) => dayKey(d.on)).sort().at(-1);
  const until = form.until && form.until !== 'pay' ? form.until : pay && named && named >= dayKey(pay.on) ? named : undefined;
  const aheadArgs = { ...(s?.spend && { spend: s.spend, ...(s.what && { what: s.what }), ...(s.budget && { budget: s.budget }), ...(s.on && { on: s.on }) }), ...(s?.get && { get: s.get, ...(s.get_on && { get_on: s.get_on }) }), ...(s?.pay_on && { pay_on: s.pay_on }), ...(s?.skip && { skip: s.skip }), ...(until && until > today && !s?.on && { on: until }) };
  const monthArgs = { ...(s?.pay && { pay: s.pay }), ...(s?.everyday && { everyday: s.everyday }), ...(s?.budget && s.limit && { budget: s.budget, limit: s.limit }), ...(s?.save && { save: s.save }) };
  for (const p of form.parts) {
    if (p.get === 'spent' || p.get === 'received') { if (p.get === 'received' && !p.when && !p.of) add('read', { topic: 'pay' }); else add('find', findOf(p)); }
    else if (p.get === 'due') { const { from, to } = toCome(p.when, ctx); if (from) add('find', { of: ['all'], when: `${from} to ${to}` }); else add('read', { topic: 'bills' }); }
    else if (p.get === 'regular') add('read', { topic: String(p.of) === 'loans' ? 'loans' : 'regular' });
    else if (p.get === 'bank') add('read', { topic: 'bank' });
    else if (p.get === 'free') { if (Object.keys(aheadArgs).length) add('ahead', aheadArgs); else add('read', { topic: 'bank' }); }
    else if (p.get.startsWith('card_')) add('read', { topic: 'cards' });
    else if (p.get.startsWith('budget_')) add('read', { topic: 'budgets' });
    else if (p.get.startsWith('goal_')) add('read', { topic: 'goals' });
    else if (p.get === 'pay') add('read', { topic: 'pay' });
    else if (p.get === 'usual_month') add('month', monthArgs);
    else if (p.get === 'cut_back') add('read', { topic: 'cut_back', ...(p.of && ctx.l.categories.some((c) => c.id === p.of![0]) && { place: p.of[0] }) });
    else if (p.get === 'best_card') add('read', { topic: 'best_card', ...(p.of && { place: p.of[0] }) });
    else if (p.get === 'rule' && p.about) add('known', { about: p.about });
    else if (p.get === 'web' && p.about) add('web', { query: p.about });
  }
  // What they suppose has to be walked through, also when no part asked for it.
  if (Object.keys(monthArgs).length && !all.some((x) => x.name === 'month') && !['do', 'cannot'].includes(form.kind)) add('month', monthArgs);
  if ((s?.spend || s?.get || s?.pay_on || (s?.skip && !Object.keys(monthArgs).length)) && !all.some((x) => x.name === 'ahead') && !['do', 'cannot'].includes(form.kind)) add('ahead', aheadArgs);
  if (form.kind === 'plan' && !all.some((x) => x.name === 'month')) add('month', monthArgs);
  return all.slice(0, 6);
}

type Got = { value?: number; says: string; /** What it is in two or three words, for a comparison. */ short?: string; /** The payments before the latest one, and what they come to. */ more?: string; /** Where the figure can't be told. */ unknown?: true };
const sum = (all: { amount: number }[]) => Math.round(all.reduce((n, x) => n + x.amount, 0));

/** The day the last bill of a card was made. */
const madeOn = (account: string, { l, now }: ToolCtx): string | undefined => (l.told ?? []).filter((r) => r.kind === 'bill' && r.account === account && Date.parse(r.at) <= +now).map((r) => dayKey(new Date(r.at))).sort().at(-1);

/** One figure of a form, to the rupee, with what it is in words. */
function figure(p: Part, form: Form, ctx: ToolCtx): Got | undefined {
  const { l, now } = ctx, money = moneyNow({ ...l, told: l.told ?? [] }, now, l.choices), a = money.accounts, s = form.suppose;
  const cards = (a.sure ?? a.cards).filter((c) => !p.account || cardName(c.account) === p.account), theirs = p.account ?? (cards.length === 1 ? cardName(cards[0].account) : cards.length ? 'all cards' : 'a card');
  switch (p.get) {
    case 'spent': case 'received': {
      if (p.get === 'received' && !p.when && !p.of) { const pay = nextPay(ctx); return pay && { value: pay.amount, says: 'the usual pay' }; }
      const { paid } = found(findOf(p), ctx);
      if (!paid) return undefined;
      const rows = p.only === 'everyday' ? paid.everyday : p.only === 'by_itself' ? paid.rows.filter((r) => !paid.everyday.includes(r)) : paid.rows, total = sum(rows);
      const of = `${p.only === 'everyday' ? 'everyday spending' : p.only === 'by_itself' ? 'what left by itself' : paid.whom}, ${paid.when}`;
      const one = (r: (typeof rows)[number]) => [r.e && `to ${payeeOf(ctx, r.e.s.id)}`, r.ts && `on ${day(dayKey(new Date(r.ts)))}`].filter(Boolean).join(' ');
      const short = `${p.give === 'average' ? 'an average payment to ' : p.give === 'count' ? 'the number of payments to ' : ''}${p.only ? of : `${paid.whom}${/^in all their/.test(paid.when) ? '' : ` ${paid.when}`}`}`;
      // "Where did the most go?" has a place for an answer, and not the whole.
      if ((p.by === 'place' || p.by === 'day') && !p.give && !form.sum && /\b(?:most|highest|largest|biggest)\b/i.test(form.meant)) {
        // A rent or a SIP leaves by itself and is no shop, so days and places are told by what was chosen, as on the card.
        const days = p.by === 'day', on = days ? 'on ' : 'to ';
        const by = new Map<string, typeof rows>(); for (const r of !p.of && paid.everyday.length ? paid.everyday : rows) if (days ? r.ts : r.e) { const k = days ? day(dayKey(new Date(r.ts!))) : payeeOf(ctx, r.e!.s.id); by.set(k, [...(by.get(k) ?? []), r]); }
        const top = [...by].map(([name, its]) => ({ name, n: sum(its), many: its.length })).sort((x, y) => y.n - x.n), one_ = (x: (typeof top)[number]) => `${rupees(x.n)} ${on}${x.name}${x.many > 1 ? ` in ${x.many} payments` : ''}`;
        if (top.length > 1) return { short, value: top[0].n, says: `the most went ${on}${top[0].name}${top[0].many > 1 ? `, in ${top[0].many} payments` : ''}: ${!p.of && paid.everyday.length ? `everyday spending, ${paid.when}` : of}`, more: `After it: ${top.slice(1, 4).map(one_).join('; ')}.` };
      }
      if (p.give === 'count') return { short, value: rows.length, says: `payments: ${of}` };
      if (!rows.length) return { short, value: 0, says: of };
      // "Four orders fewer" takes what one of them costs.
      if (p.give === 'average' || (p.give === 'each' && form.sum && new RegExp(`\\b${p.id}\\s*\\*|\\*\\s*${p.id}\\b`).test(form.sum))) return { short, value: total / rows.length, says: `an average payment: ${of}` };
      if (p.give === 'largest' || p.give === 'smallest') { const n = Math.round(rows.map((r) => r.amount).sort((x, y) => x - y).at(p.give === 'largest' ? -1 : 0)!); const r = rows.find((y) => Math.round(y.amount) === n); return { value: n, says: `the ${p.give} payment${r ? `, ${one(r)}` : ''}: ${of}` }; }
      if (p.give === 'last' || p.give === 'first') { const r = rows.at(p.give === 'last' ? 0 : -1)!; const beside = (p.give === 'last' ? rows.slice(1, 4) : rows.slice(-4, -1).reverse()).map((y) => `${rupees(Math.round(y.amount))} ${one(y)}`); return { value: Math.round(r.amount), says: `the ${p.give === 'last' ? 'latest' : 'first'} payment, ${one(r)}`, ...(beside.length && { more: `The ones ${p.give === 'last' ? 'before' : 'after'} it: ${beside.join('; ')}. In all ${rupees(total)} in ${rows.length} payments: ${of}.` }) }; }
      if (p.give === 'a_month') {
        // The month that isn't over yet and one that began before the first payment was seen would make it too small.
        const months = new Map<string, number>(); for (const r of rows) if (r.ts) { const k = dayKey(new Date(r.ts)).slice(0, 7); months.set(k, (months.get(k) ?? 0) + r.amount); }
        const whole = [...months].filter(([k]) => k < dayKey(now).slice(0, 7) && `${k}-05` >= paid.from), used = whole.length ? whole : [...months];
        return { value: Math.round(used.reduce((n, [, x]) => n + x, 0) / used.length), says: `an average month (${used.length === 1 ? '1 month' : `${used.length} months`}${whole.length ? ' that are over' : ', not over yet'}): ${paid.whom}` };
      }
      // A few payments are told with their days.
      const split = rows.length === 1 ? rows[0].e?.s.shared : undefined;
      if (split) return { short, value: total, says: `their own share of a bill of ${rupees(Math.round(split.paid))}, split between ${split.people}, ${one(rows[0])}` };
      const few = rows.length <= 3 && !p.by && p.only === undefined && rows.every((r) => r.ts) ? `: ${rows.map((r) => `${rupees(Math.round(r.amount))} ${one(r)}`).join('; ')}` : '';
      return { short, value: total, says: `${of}${few}` };
    }
    case 'due': {
      const { from, to } = toCome(p.when, ctx), all = duesOf(ctx).all.filter((d) => (!from || dayKey(d.on) >= from) && dayKey(d.on) <= to), is = (d: (typeof all)[number], x: string) => KIND[x] === d.is || same(d.name, x) || (x === 'cards' && d.is === 'card');
      const mine = all.filter((d) => (!p.of || p.of.some((x) => is(d, x))) && !p.without?.some((x) => is(d, x)));
      if (p.give === 'first' && mine.length) return { value: mine[0].amount, says: `the next to be paid: ${mine[0].name} on ${day(mine[0].on)}`, ...(mine.length > 1 && { more: `After it: ${mine.slice(1, 5).flatMap((d, i) => { const pay = duesOf(ctx).pay?.on, was = mine[i].on, row = `${d.name} ${rupees(d.amount)} on ${day(d.on)}`; return pay && dayKey(was) < dayKey(pay) && dayKey(d.on) >= dayKey(pay) ? [`then the pay comes, around ${day(pay)}`, row] : [row]; }).join('; ')}.` }) };
      return { value: sum(mine), short: 'what is due', says: `due ${from ? `from ${day(from)} ` : ''}to ${day(to)}${mine.length ? `: ${listed(mine.map((d) => `${d.name} ${rupees(d.amount)} on ${day(d.on)}`))}` : ', nothing'}` };
    }
    case 'regular': {
      const all = running(l.spends, now, l.choices).map((u) => ({ u, is: repeatIs(u, l), name: payee(u, ctx) })), is = (x: (typeof all)[number], of: string) => KIND[of] === x.is || same(x.name, of) || same(x.u.merchant, of);
      const its = (q: Part) => all.filter((x) => (!q.of || q.of.some((of) => is(x, of))) && !q.without?.some((of) => is(x, of)));
      // The landlord is among "everybody I pay", and the rent comes off once.
      const sign = (q: Part) => (form.sum && !/[*/()]/.test(form.sum) ? new RegExp(`(^|[-+])\\s*${q.id}\\b`).exec(form.sum)?.[1] || '+' : undefined), before = form.parts.slice(0, form.parts.indexOf(p)).filter((q) => q.get === 'regular' && sign(q) && sign(q) === sign(p)).flatMap(its);
      const mine = its(p).filter((x) => !before.some((y) => y.u === x.u));
      if (!mine.length && before.length && its(p).length) return { value: 0, says: 'in the figures above already, so it comes off once' };
      if (!mine.length) return p.of ? { says: `no payment that comes back every month was seen for ${listed(p.of)}`, unknown: true } : undefined;
      return { value: Math.round(monthlyCost(mine.map((x) => x.u))), short: `${p.of ? listed(p.of.map((of) => (KIND[of] ? of : mine[0].name))) : 'what leaves by itself'} a month`, says: `a month: ${listed(mine.map((x) => `${x.is === 'rent' ? `rent (${x.name})` : x.name} ${rupees(Math.round(monthlyCost([x.u])))}, next on ${day(x.u.on)}`))}` };
    }
    case 'bank': {
      const own = p.account && a.banks.find((b) => accountName(b.account) === p.account || bank(b.account) === p.account);
      if (own) return { value: Math.round(own.amount), says: `in ${bank(own.account)}` };
      return a.inBank === undefined || a.reading ? { says: 'what the bank has isn\'t known', unknown: true } : { value: Math.round(a.inBank), says: `in ${a.banks.length === 1 ? bank(a.banks[0].account) : 'all banks'} now, money for goals included` };
    }
    case 'free': {
      const [look] = looksOf({ ...form, parts: [p] }, ctx);
      if (look?.name === 'ahead') { const { value } = aheadText(look.args as never, ctx); return value === undefined ? undefined : { value: value - (s?.spend ?? 0), short: 'free', says: s?.spend ? `free after ${rupees(s.spend)} for it is taken off` : 'free with what they suppose' }; }
      return money.free ? { value: Math.round(money.free.free), says: money.free.free < 0 ? `so nothing is free to spend until the pay, and ${rupees(-Math.round(money.free.free))} is missing for the bills, budgets and goals` : 'free until the pay, after bills, budgets and goals' } : { says: 'what is free isn\'t known', unknown: true };
    }
    case 'card_bill': { const bills = cards.filter((c) => c.bill); return { short: 'the bill', value: sum(bills.map((c) => ({ amount: c.bill!.left }))), says: bills.length ? `the bill of ${theirs}${bills.length === 1 && madeOn(bills[0].account, ctx) ? `, made on ${day(madeOn(bills[0].account, ctx)!)}` : ''}, to be paid by ${listed(bills.map((c) => day(c.bill!.due)))}` : `no bill of ${theirs} waits` }; }
    case 'card_paid': {
      const all = cards.flatMap((c) => billsPaid(ctx, c.account).map((b) => ({ ...b, name: cardName(c.account) }))).sort((x, y) => y.on.localeCompare(x.on)), in_ = (b: (typeof all)[number]) => `${rupees(b.amount)} to ${b.name} on ${day(b.on)}${b.due ? `, ${b.on <= b.due ? 'in time' : 'late'} for its day, ${day(b.due)}` : ''}`;
      if (!all.length) return { says: `no payment of a bill of ${theirs} was seen`, unknown: true };
      return { value: all[0].amount, short: 'the last bill that was paid', says: `the last bill that was paid: ${in_(all[0])}`, ...(all.length > 1 && { more: `Paid before it: ${all.slice(1, 4).map(in_).join('; ')}.` }) };
    }
    case 'card_minimum': { const bills = cards.filter((c) => c.bill?.least); return bills.length ? { short: 'the minimum', value: sum(bills.map((c) => ({ amount: c.bill!.least! }))), says: `the minimum of ${theirs}, by ${listed(bills.map((c) => day(c.bill!.due)))}` } : undefined; }
    case 'card_new': return { value: Math.round(cards.reduce((n, c) => n + c.owed - (c.bill?.left ?? 0), 0)), says: `bought on ${theirs} after ${cards.length === 1 && madeOn(cards[0].account, ctx) ? `its bill of ${day(madeOn(cards[0].account, ctx)!)}` : 'the bill'}` };
    case 'card_owed': return { value: Math.round(cards.reduce((n, c) => n + c.owed, 0)), says: `owed on ${theirs} in all, bill and new purchases` };
    case 'card_fees': {
      const span = stretch(p.when ?? 'ever', now), mine = matching('fees', l.spends.filter((x) => x.account && isCard(x.account) && (!p.account || cardName(x.account) === p.account) && x.source !== 'plan' && Date.parse(x.at) <= +now)).filter((x) => { const k = dayKey(new Date(x.at)); return !span || ((!span.from || k >= span.from) && k <= span.to); });
      const [late, rest] = [mine.filter((x) => /\blate\b/i.test(x.merchant)), mine.filter((x) => !/\blate\b/i.test(x.merchant))];
      if (late.length && rest.length) return { value: sum(mine), says: `late fees and interest of ${theirs} together: ${rupees(sum(late))} of late fees (${listed(late.map((x) => `${rupees(x.amount)} on ${day(dayKey(new Date(x.at)))}`))}) and ${rupees(sum(rest))} of interest and other charges (${listed(rest.map((x) => `${rupees(x.amount)} on ${day(dayKey(new Date(x.at)))}`))})` };
      return { value: sum(mine), says: `late fees and interest of ${theirs}${mine.length ? `: ${listed(mine.map((x) => `${rupees(x.amount)} on ${day(dayKey(new Date(x.at)))}`))}` : ', none seen'}` };
    }
    case 'budget_limit': case 'budget_left': {
      const mine = l.categories.filter((c) => c.limit > 0 && (!p.of || p.of.includes(c.id))).map((c) => ({ c, ...categoryState(c, l.spends, now) }));
      if (!mine.length) return { says: 'there is no such budget', unknown: true };
      const names = mine.length === l.categories.length && mine.length > 1 ? 'all budgets' : `the ${listed(mine.map((x) => partOf(x.c.id, ctx)))} ${mine.length > 1 ? 'budgets' : 'budget'}`;
      const left = Math.round(mine.reduce((n, x) => n + x.left, 0));
      return p.get === 'budget_limit' ? { value: Math.round(mine.reduce((n, x) => n + x.c.limit, 0)), says: `the limit of ${names}` } : { value: left, says: `${left < 0 ? `${names}, over the limit` : `left in ${names} this month`}${s?.spend && !form.sum && mine.length === 1 ? `. ${s.spend > left ? `${rupees(s.spend)} more puts the budget ${rupees(s.spend - left)} over` : `After ${rupees(s.spend)} more, ${rupees(left - s.spend)} of it is still left`}` : ''}` };
    }
    case 'goal_saved': case 'goal_target': case 'goal_left': {
      if (!hasGoal(l.goal)) return { says: 'there is no goal yet', unknown: true };
      const mine = goalsNow(l, now).filter((x) => !p.of || p.of.some((of) => same(x.goal.name, of))); if (!mine.length) return undefined;
      const add = (f: (x: (typeof mine)[number]) => number) => Math.round(mine.reduce((n, x) => n + f(x), 0)), name = listed(mine.map((x) => x.goal.name));
      return p.get === 'goal_saved' ? { value: add((x) => x.g.saved), says: `saved for ${name}` } : p.get === 'goal_target' ? { value: add((x) => x.goal.target), says: `the target of ${name}` } : { value: add((x) => x.g.left), says: `still to go for ${name}` };
    }
    case 'pay': { const pay = nextPay(ctx); return pay ? { value: Math.round(s?.pay ?? pay.amount), says: s?.pay ? 'the pay they suppose' : `a usual pay, the next around ${day(pay.on)}` } : { says: 'the pay isn\'t known', unknown: true }; }
    case 'usual_month': { const look = looksOf({ ...form, parts: [p] }, ctx).find((x) => x.name === 'month'), { value } = monthText((look?.args ?? {}) as never, ctx); return value === undefined ? undefined : { value, says: 'what a month leaves' }; }
    case 'months': {
      const until = p.when && stretch(p.when, now)?.to, goal = goalsNow(l, now).find((x) => hasGoal(x.goal))?.g.by, end = until || (goal && dayKey(goal)), pay = nextPay(ctx)?.on;
      if (!end || end <= dayKey(now)) return undefined;
      const first = pay ?? new Date(now.getFullYear(), now.getMonth() + 1, 1); let n = 0; while (n < 600 && dayKey(new Date(first.getFullYear(), first.getMonth() + n, first.getDate())) <= end) n++;
      return { value: Math.max(1, n), says: `paydays until ${day(end)}` };
    }
    case 'days': {
      // What was spent so far is shared among the days that are over, today included.
      const spent = form.parts.find((q) => q.get === 'spent' && new RegExp(`\\b${q.id}\\b[^/]*/\\s*\\(?\\s*${p.id}\\b`).test(form.sum ?? '')), went = spent && found(findOf(spent), ctx).paid;
      if (went?.from) { const span = stretch(findOf(spent!).when ?? 'this_month', now), to = span && span.to < dayKey(now) ? span.to : dayKey(now); return { value: Math.round((+at(to) - +at(went.from)) / DAY) + 1, says: `days from ${day(went.from)} to ${day(to)}, both included` }; }
      const span = p.when && /\d{4}/.test(p.when) ? stretch(p.when, now) : undefined;
      if (span && span.to > dayKey(now)) { const from = span.from && span.from > dayKey(now) ? span.from : dayKey(now); return { value: Math.round((+at(span.to) - +at(from)) / DAY) + 1, says: `days from ${from === dayKey(now) ? 'today' : day(from)} to ${day(span.to)}, both included` }; }
      const pay = duesOf(ctx).pay?.on, end = p.when === 'this_month' || !pay ? new Date(now.getFullYear(), now.getMonth() + 1, 1) : pay;
      return { value: Math.max(1, Math.round((+at(dayKey(end)) - +at(dayKey(now))) / DAY)), says: `days ${pay && p.when !== 'this_month' ? `until the pay around ${day(pay)}` : 'left in this month'}, today included` };
    }
    case 'unknown': return /^a (?:goal|budget) /.test(p.about ?? '') ? { says: `there is no ${p.about!.slice(2)}`, unknown: true } : { says: `${p.about ?? 'this'}: no message of a bank or a shop shows it, so it isn't known`, unknown: true };
    default: return undefined;
  }
}

/** "(groceries - blinkit) - 10800": which side is the larger, because "minus ₹559" was read the wrong way round. */
function apart(sum: string, values: Map<string, number>): string {
  let depth = 0, at = -1; for (let i = 0; i < sum.length; i++) { if (sum[i] === '(') depth++; else if (sum[i] === ')') depth--; else if (!depth && sum[i] === '-' && i) at = i; else if (!depth && sum[i] === '+') at = -1; }
  if (at < 0) return '';
  const [x, y] = [workOut(sum.slice(0, at), values), workOut(sum.slice(at + 1), values)]; if (x === undefined || y === undefined || Math.abs(x) < 100 || Math.abs(y) < 100) return '';
  const d = Math.round(x - y); return d ? ` So ${rupees(Math.round(Math.abs(x)))} is ${rupees(Math.abs(d))} ${d > 0 ? 'more' : 'less'} than ${rupees(Math.round(Math.abs(y)))}.` : ` So both are ${rupees(Math.round(Math.abs(x)))}.`;
}
const MAY_BE: Fact['is'][] = ['stays', 'short', 'need', 'to_go', 'monthly', 'keeps', 'bill', 'spent', 'diff', 'free', 'saved', 'left', 'over', 'usual', 'interest'];
const written = (n: number) => `${n < 0 ? 'minus ' : ''}${rupees(Math.abs(Math.round(n * 100) / 100))}`;
const plain = (n: number) => String(Math.round(n * 10) / 10);
const NO_FIGURE = new Set<Form['kind']>(['learn', 'do', 'cannot', 'chat', 'other', 'feeling', 'invest', 'fraud', 'stolen', 'save', 'why']);
const COUNTS = (p?: Part) => p?.give === 'count' || p?.get === 'days' || p?.get === 'months';

/** What is taken from money of theirs and doesn't fit is missing. Between two other figures it is only a difference. */
const HAVE = new Set<Part['get']>(['bank', 'free', 'pay', 'goal_saved', 'received']);
/** 32.1% is said as "just under a third". */
const PIECES: [number, string][] = [[50, 'half'], [33.33, 'a third'], [25, 'a quarter'], [20, 'a fifth'], [10, 'a tenth']];
const piece = (n: number) => { const x = PIECES.find(([p]) => Math.abs(p - n) < 2); return x ? `, ${Math.abs(x[0] - n) < 0.1 ? '' : n < x[0] ? 'a little less than ' : 'a little more than '}${x[1]}` : ''; };
/** Two readings that come to the same are one. */
export const sameFigures = (a?: Made, b?: Made): boolean => { const of = (m?: Made) => (m?.value !== undefined ? String(Math.round(Math.abs(m.value))) : (m?.text.match(/(?<=^\w+: )[^,\n]*₹[\d,]+/gm) ?? []).sort().join()); const [x, y] = [of(a), of(b)]; return x === y && !!x; };
/** What a goal comes to with another amount put aside every month. */
function atThatRate(form: Form, ctx: ToolCtx): { line: string; amounts: number[] } | undefined {
  const part = form.parts.find((p) => p.get.startsWith('goal_')), all = goalsNow(ctx.l, ctx.now).filter((x) => hasGoal(x.goal) && x.g.left > 0 && (!part?.of || part.of.some((of) => same(x.goal.name, of)))), save = form.suppose!.save!;
  if (all.length !== 1 || all[0].goal.paused || all[0].g.fed) return undefined;
  if (!/\b(?:month(?:ly)?|every|each|per)\b/i.test(form.meant)) { const left = Math.round(all[0].g.left - save), saved = Math.round(all[0].g.saved + save); return { amounts: [save, left, saved], line: `RESULT: with ${rupees(save)} put into ${all[0].goal.name} once, ${rupees(saved)} of ${rupees(all[0].goal.target)} is saved${left > 0 ? `, and ${rupees(left)} is still missing` : ', so it is reached'}.` }; }
  const [{ goal, g }] = all, first = nextPay(ctx)?.on ?? new Date(ctx.now.getFullYear(), ctx.now.getMonth() + 1, 1), on = (n: number) => new Date(first.getFullYear(), first.getMonth() + n, first.getDate());
  let pays = 0; while (pays < 600 && dayKey(on(pays)) <= dayKey(g.by)) pays++;
  const need = Math.ceil(g.left / save), short = Math.round(g.left - save * pays), full = (d: Date) => `${day(d)} ${d.getFullYear()}`;
  return { amounts: [save, g.left, save * pays, short, g.saved + save * pays], line: `RESULT: with ${rupees(save)} a month, ${goal.name} ${short > 0 ? `isn't there by its day, ${full(g.by)}: ${rupees(Math.round(g.saved + save * pays))} of ${rupees(goal.target)} is saved by then and ${rupees(short)} is missing. It is reached` : `is there in time for its day, ${full(g.by)}, reached`} with the pay around ${full(on(need - 1))}.` };
}
/** The figures of a form and what comes out of them, the answer last. Nothing when the look-ups say it all by themselves. */
export function tally(form: Form, ctx: ToolCtx): Made | undefined {
  const used = (p: Part) => !form.sum || !['days', 'months'].includes(p.get) || new RegExp(`\\b${p.id}\\b`, 'i').test(form.sum);
  const got = form.parts.filter(used).flatMap((p) => { const f = figure(p, form, ctx); return f ? [{ p, ...f }] : []; });
  const facts: Fact[] = [], fact = (n: number, not?: Fact['is']) => { for (const is of MAY_BE) if (is !== not) facts.push({ amount: Math.round(Math.abs(n)), is, of: WORKED }); };
  const amount = (p: Part, n: number) => (COUNTS(p) ? plain(n) : written(n));
  const lines = got.flatMap(({ p, value, says, more }) => { if (value !== undefined && !COUNTS(p)) fact(value, p.get === 'bank' ? 'free' : undefined); return [value === undefined ? `${says[0].toUpperCase()}${says.slice(1)}.` : `${p.id}: ${amount(p, value)}, ${says}`, ...(more ? [more] : [])]; });
  if (got.some((x) => x.p.get === 'bank') && got.some((x) => x.p.get === 'goal_saved')) lines.push('The money saved for goals is inside what the bank has. It isn\'t beside it.');
  // The day of the payment settles which bill it was for.
  for (const c of got.some((x) => x.p.get === 'card_bill') && got.some((x) => x.p.get === 'card_paid') ? moneyNow({ ...ctx.l, told: ctx.l.told ?? [] }, ctx.now, ctx.l.choices).accounts.cards.filter((x) => x.bill) : []) {
    const made = madeOn(c.account, ctx), paid = billsPaid(ctx, c.account).at(-1); if (made && paid && paid.on < made) lines.push(`What was paid on ${day(paid.on)} was for the bill before this one. The bill that waits was made after it, on ${day(made)}, so nothing of it is paid yet.`);
  }
  const known = got.filter((x) => x.value !== undefined);
  const against = (x: (typeof got)[number], y: (typeof got)[number]) => { const d = x.value! - y.value!, by = COUNTS(x.p) ? plain(Math.abs(d)) : rupees(Math.abs(Math.round(d))); return `${x.short ?? x.says} is ${d ? `${by} ${d > 0 ? 'more' : 'less'} than` : 'the same as'} ${y.short ?? y.says}`; };
  let value: number | undefined;
  // A budget that is over by less than what was bought would not have been over without it.
  const [, bought, over] = /^\s*(\w+)\s*-\s*(\w+)\s*$/.exec(form.sum ?? '') ?? [], [p, q] = [bought, over].map((id) => got.find((g) => g.p.id === id));
  if (p?.p.get === 'spent' && q?.p.get === 'budget_left' && (q.value ?? 0) < 0) form = { ...form, sum: `${over} + ${bought}` };
  const goal = form.suppose?.save && !form.sum && form.parts.some((p) => p.get.startsWith('goal_')) ? atThatRate(form, ctx) : undefined, free = !form.sum && form.kind === 'afford' && !form.suppose && !looksOf(form, ctx).some((x) => x.name === 'ahead') ? got.find((x) => x.p.get === 'free') : undefined;
  if (goal) { goal.amounts.forEach((n) => fact(n)); lines.push(goal.line); }
  // Whether it is enough is what is free. With a bill named, it is also what the bank has for that bill.
  else if (free?.value !== undefined && got.every((x) => ['free', 'pay', 'days', 'bank', 'card_bill', 'card_minimum', 'due', 'regular'].includes(x.p.get))) {
    const bill = got.find((x) => x.p.get === 'card_bill'), has = moneyNow({ ...ctx.l, told: ctx.l.told ?? [] }, ctx.now, ctx.l.choices).accounts.inBank, pay = duesOf(ctx).pay?.on, till = pay ? `the pay around ${day(pay)}` : 'the end of the month';
    value = free.value; fact(value);
    if (bill?.value && has !== undefined) { const stays = Math.round(has) - bill.value; fact(stays); fact(has); lines.push(`RESULT: ${stays < 0 ? `no, the bank has ${rupees(Math.round(has))}, which is ${rupees(-stays)} too little for the whole bill of ${rupees(bill.value)}` : `${value < 0 ? 'the bank has enough for' : 'yes, there is enough for'} the whole bill of ${rupees(bill.value)}`}. ${value < 0 ? `With everything else until ${till}, budgets and goals too, ${rupees(-value)} is missing in all` : `The bill is kept aside already, so with it, all other bills, the budgets and the goals covered, ${rupees(value)} is free`}.`); }
    else lines.push(value < 0 ? `RESULT: no, ${rupees(-value)} is missing until ${till}, for the bills, the budgets and the goals.` : `RESULT: ${rupees(value)} is free until ${till}, with all bills until then, the budgets and the goals covered already. So the money lasts until then.`);
  } else if (form.sum) {
    const by = (n: number) => new Map(form.parts.flatMap((p): [string, number][] => { const v = got.find((x) => x.p === p)?.value; return v === undefined ? [] : [[p.id.toLowerCase(), COUNTS(p) ? v : v * n]]; }));
    value = workOut(form.sum, by(1));
    // What has to be put aside each time is rounded up, or the last rupee is missing.
    if (value && value > 100 && /\//.test(form.sum) && form.parts.some((p) => p.get === 'goal_left') && !form.parts.some((p) => p.get === 'goal_saved')) value = Math.ceil(value / 10) * 10;
    if (value === undefined) lines.push(`The sum can't be done, because this isn't known: ${form.parts.filter((p) => new RegExp(`\\b${p.id}\\b`, 'i').test(form.sum!) && !known.some((x) => x.p === p)).map((p) => p.of?.join(', ') ?? p.id).join(', ') || 'one of its figures'}.`);
    else {
      // With every rupee twice as large, a share stays what it is and an amount doubles.
      const twice = workOut(form.sum.replace(/(?<![\w.])\d+(?:\.\d+)?(?![\w.])/g, (n) => (Number(n) > 31 && ![100, 365, 360, 52].includes(Number(n)) ? String(Number(n) * 2) : n)), by(2)) ?? value;
      const share = known.length > 0 && Math.abs(twice - value) < Math.abs(value) * 0.01, percent = share && /\*\s*100\b|\b100\s*\*/.test(form.sum);
      const working = form.sum.replace(/[A-Za-z_]\w*/g, (id) => { const x = got.find((y) => y.p.id === id); return x?.value === undefined ? id : `${id} ${amount(x.p, x.value)}`; });
      const two = /^\s*(\w+)\s*-\s*(\w+)\s*$/.exec(form.sum), [x, y] = two ? [got.find((g) => g.p.id === two[1]), got.find((g) => g.p.id === two[2])] : [], first = got.find((g) => new RegExp(`^[(\\s]*${g.p.id}\\b`, 'i').test(form.sum!))?.p.get;
      if (!share) fact(value, first === 'bank' ? 'free' : undefined);
      const n = rupees(Math.abs(Math.round(value)));
      const beside = first === 'bank' && !share ? moneyNow({ ...ctx.l, told: ctx.l.told ?? [] }, ctx.now, ctx.l.choices).free?.free : undefined; if (beside !== undefined && beside >= 0) fact(beside);
      // What is left of a budget with something more or less spent is still that budget. Any other sum with it is not.
      const gets = got.map((g) => g.p.get), room = (first === 'budget_left' && gets.every((g) => g === 'budget_left' || g === 'spent') && !/[*/]/.test(form.sum)) || (first === 'budget_limit' && !gets.includes('budget_left') && /^\s*\w+\s*-\s*\w+\s*$/.test(form.sum));
      // "0.4 of a rent" says less than what is missing for one.
      const cut = share && !percent ? /^(.+)\/\s*(\w+|\([^()]*\))\s*$/.exec(form.sum) : null, [have, one] = cut ? [workOut(cut[1], by(1)), workOut(cut[2], by(1))] : [];
      const goes = have !== undefined && one !== undefined && have > 0 && one >= 100 ? (value < 1 ? `. So it doesn't reach for one: ${rupees(Math.round(one - have))} is missing` : `. So it is enough for ${Math.floor(value + 1e-9)}, and ${rupees(Math.round(have - Math.floor(value + 1e-9) * one))} stays over`) : undefined;
      if (goes) for (const x of [have!, one!, Math.abs(one! - have!), have! - Math.floor(value + 1e-9) * one!]) fact(x);
      const comes = goes ? `${plain(value)}${goes}` : percent ? `${plain(value)}%${piece(value)}` : share ? `${plain(value)}${value > 1 && !Number.isInteger(value) ? `, so ${Math.floor(value)} whole` : ''}` : written(value);
      const means = share || !value ? '' : first && HAVE.has(first) ? (value < 0 ? ` So it isn't enough: ${n} is missing.` : `${form.kind === 'afford' ? ' So it is enough, and' : ' So'} ${n} is left${first === 'bank' ? ` in the bank${beside === undefined ? '' : `. That isn't free money: ${beside < 0 ? 'nothing is free' : `${rupees(Math.round(beside))} is free`}, with all bills, the budgets and the goals kept aside`}` : ''}.`) : room && first === 'budget_left' && /^\s*\w+(?:\s*\+\s*\w+)+\s*$/.test(form.sum) ? (value < 0 ? ` So also without that the budget would be over, by ${n}.` : ` So without that the budget would not be over, and ${n} of it would be left.`) : room ? (value < 0 ? ` So it is ${n} over the budget.` : ` So ${n} of the budget is left.`) : x && y && x.value !== undefined && y.value !== undefined ? ` So ${against(x, y)}.` : apart(form.sum, by(1));
      // Asked for by the day, it is said by the day.
      const byDay = !share && /\//.test(form.sum) && (/\b(?:per|a|each|every) day\b|\bdaily\b/i.test(form.meant) || form.parts.some((p) => p.get === 'days' && new RegExp(`/\\s*${p.id}\\s*$`).test(form.sum!)));
      lines.push(`RESULT: ${working} = ${comes}${byDay ? ' a day' : ''}.${byDay ? '' : means}`);
    }
  } else if (known.length === 2 && known[0].p.get === known[1].p.get && known[0].p.give === known[1].p.give && ['spent', 'received', 'goal_saved', 'goal_left', 'card_fees'].includes(known[0].p.get) && !NO_FIGURE.has(form.kind)) {
    const [x, y] = known; value = x.value! - y.value!; if (!COUNTS(x.p)) fact(value);
    lines.push(`RESULT: ${against(x, y)}.`);
  } else if (known.length === 1) {
    value = known[0].value;
    // What they suppose is judged by the look at the days ahead, and what they want done or explained is no figure.
    if (got.length === 1 && !form.suppose && !NO_FIGURE.has(form.kind)) lines[0] = `RESULT: ${amount(known[0].p, known[0].value!)}, ${known[0].says}.`;
  }
  return lines.length ? { text: lines.join('\n'), facts, ...(value !== undefined && { value: Math.round(value * 100) / 100 }) } : undefined;
}
