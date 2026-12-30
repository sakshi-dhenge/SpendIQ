import { repeatIs, type RepeatIs, nextMonth } from '../../brain/nextMonth.ts';
import { accountsNow, cardBills } from '../../core/accounts.ts';
import type { Out } from '../../core/ahead.ts';
import { dueDate, monthName, rupees } from '../../core/format.ts';
import { goalsNow } from '../../core/goal.ts';
import { categoryState, dayKey, hasGoal, missingStart, monthState, validLimits } from '../../core/money.ts';
import { isFresh, moneyNow, rentWaits } from '../../core/moneyNow.ts';
import { maybePaid, moneyLasts, paydays, type Paid } from '../../core/pay.ts';
import { chargeDays, mayRepeat, monthlyTotal, running } from '../../core/repeats.ts';
import { matching } from '../../core/things.ts';
import { billsPaid, monthsSheet, paidBill, usedLately } from './months.ts';
import type { Spend } from '../../core/types.ts';
import type { Names } from '../names.ts';
import { resultOut } from '../outbound.ts';
import { MOST } from '../wire.ts';
import type { ToolCtx } from './context.ts';
import { withoutPay, nextPayday, bank, cardLines, cardName, day, held, lateBill, listed, nextPay, partOf, payee, whyQuiet } from './facts.ts';
import { outsideBudgets, type Fact } from './meaning.ts';

/**
 * Their money at this moment, in lines he reads before every question. The phone guesses from the words what a question needs, and a
 * guess can miss. With this in front of him he still has the true figure, and why another one isn't known. Everything in it is worked
 * out here, sums included, from the same places the check in `evidence.ts` takes its figures from.
 */

/** Something that is to be paid. */
export type Due = { name: string; /** Whose it is, as in a figure's `of`. */ of: string; amount: number; on: Date; is: 'card' | RepeatIs; /** The least a card takes. */ least?: number; held?: true; undated?: true; when?: 'late' | 'soon' | 'then' };
/** A payment of the days ahead, with the name and the kind it has everywhere. */
export function dueOf(x: Out, ctx: ToolCtx): Due {
  const more = { amount: Math.round(x.amount), on: x.on, ...(x.least && x.least < x.amount && { least: x.least }), ...(x.held && { held: x.held }), ...(x.undated && { undated: x.undated }) };
  if (!x.u) return x.is === 'card' ? { name: `${cardName(x.account!)} bill`, of: `cards:${x.account}`, is: 'card', ...more } : { name: 'rent', of: 'rent', is: 'rent', ...more };
  const is = repeatIs(x.u, ctx.l);
  return { name: calledFor(payee(x.u, ctx), is), of: `${is}:${x.u.key}`, is, ...more };
}
const AHEAD_DAYS = 45;
const sum = (all: { amount: number }[]) => Math.round(all.reduce((n, x) => n + x.amount, 0));
/** Every bill in the order of its day, a late one first. Whoever speaks of bills takes them from here, so that no two answers differ. */
export function duesOf(ctx: ToolCtx): { all: Due[]; /** Card bills whose day has passed. */ late: Due[]; /** Before the next pay. */ soon: Due[]; /** On its day or after it. */ then: Due[]; /** The next payday, with the pay when it is known. */ pay?: { on: Date; amount?: number }; /** Cards whose bill can't be told. */ unsure: string[] } {
  const { l, now } = ctx;
  const on = nextPayday(ctx);
  const pay = nextPay(ctx) ?? (on && { on });
  const a = accountsNow(l.told ?? [], l.spends, now);
  const known = a.sure ?? a.cards;
  const all = [
    ...cardBills({ ...a, cards: known }, now).map((b): Out => ({ is: 'card', amount: b.amount, on: b.on, account: b.name, least: known.find((k) => k.account === b.name)?.bill?.least })),
    ...running(l.spends, now, l.choices).filter((u) => u.inDays <= AHEAD_DAYS).map((u): Out => ({ is: 'repeat', amount: u.amount, on: u.on, u })),
  ].map((x): Due => { const d = dueOf(x, ctx); return { ...d, when: d.is === 'card' && dayKey(d.on) < dayKey(now) ? 'late' : !pay || dayKey(d.on) < dayKey(pay.on) ? 'soon' : 'then' }; }).sort((a, b) => +a.on - +b.on);
  const of = (x: Due['when']) => all.filter((d) => d.when === x);
  return { all, late: of('late'), soon: of('soon'), then: of('then'), unsure: a.unsure ?? [], ...(pay && { pay }) };
}
export const dueRow = (d: Due) => `${d.name} ${rupees(d.amount)}${d.undated ? ', its day isn\'t known' : ` on ${day(d.on)}`}`;
/** "No bill is late", or which one, and what to do about it. */
export function lateLine(ctx: ToolCtx): string {
  const { late, unsure } = duesOf(ctx);
  return [...late.map((d) => `The ${d.name} ${lateBill({ left: d.amount, due: dayKey(d.on) }, ctx.now)}.`), !late.length && !unsure.length && 'No bill that was seen is late.', unsure.length > 0 && unsureLine(unsure)].filter(Boolean).join(' ');
}
/** An old bill that nothing was seen paid for. It may be paid and it may be late, so neither is said. */
export const unsureLine = (cards: string[]) => `Whether ${listed(cards.map(cardName))} ${cards.length === 1 ? 'is' : 'are'} late can't be told: the last bill seen there is old or doesn't add up, and no payment for it was seen. The card's own app shows it.`;

const GROUP: Record<RepeatIs, string> = { plan: 'subscriptions', loan: 'loans and EMIs', rent: 'rent', insurance: 'insurance', invest: 'investing', bills: 'phone, internet and other bills', person: 'to people, every month', other: 'other regular payments' };
const KIND: Partial<Record<RepeatIs, string>> = { loan: 'a loan', rent: 'rent', insurance: 'insurance', invest: 'investing' };
/** A name that is held back still says what the payment is for. */
const calledFor = (name: string, is: RepeatIs) => (/^(?:payee|person)_\d+$/.test(name) && KIND[is] ? `${name}, ${KIND[is]},` : name);
const inDays = (on: Date, now: Date) => { const n = Math.round((+new Date(on.getFullYear(), on.getMonth(), on.getDate()) - +new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 86_400_000); return n <= 0 ? 'today' : n === 1 ? 'tomorrow' : `in ${n} days`; };

/** The last pays, and whether their days or their amounts are so different that neither can be named for the next. */
export function payMoves({ l, now }: Pick<ToolCtx, 'l' | 'now'>): { paid: Paid[]; moves: boolean; varies: boolean } {
  const paid = paydays(l.told ?? [], now).slice(-3);
  // Counted from the middle of each month's pays, so that the 31st and the 1st are a day apart.
  const at = paid.map((x) => { const d = new Date(x.at).getDate(); return d > 20 ? d - 30 : d; });
  const amounts = paid.map((x) => x.amount);
  return { paid, moves: paid.length > 1 && Math.max(...at) - Math.min(...at) > 6, varies: paid.length > 1 && Math.max(...amounts) > Math.min(...amounts) * 1.2 };
}

/**
 * What nobody can tell of the money that is free before a day: a card whose bill was never seen, and a payment that came in each of the
 * last two months and may go on. Every place that says what is free says these beside it.
 */
export function notCertain(ctx: ToolCtx, until: Date): { /** What has to be so for it to be right. */ card: string; /** What the payments come to that may go on. */ again: number; /** To whom they go. */ names: string[]; say: (free: number, facts: Fact[]) => string } {
  const { l, now } = ctx;
  const { accounts: a } = moneyNow({ ...l, told: l.told ?? [] }, now, l.choices);
  const cards = a.reading ? [] : [...a.cards.filter((k) => !k.billed && k.owed > 0).map((k) => k.account), ...usedLately(ctx, [...a.cards, ...(a.settled ?? [])].map((k) => k.account).concat(a.unsure ?? []))];
  const fees = new Set(matching('fees', l.spends).map((x) => x.merchant));
  const may = mayRepeat(l.spends, now).filter((u) => u.on < until && !fees.has(u.merchant));
  const again = sum(may.flatMap((u) => chargeDays(u, until).map(() => u)));
  return {
    card: cards.length ? `nothing more is owed on ${listed(cards.map(cardName))}, ${cards.length > 1 ? 'whose bills were' : 'whose bill was'} never seen` : '', again, names: may.map((u) => payee(u, ctx)),
    say: (free, facts) => {
      if (!may.length) return '';
      const rest = Math.round(free - again);
      facts.push({ amount: Math.abs(rest), is: rest < 0 ? 'short' : 'stays', of: 'coming' }, { amount: Math.abs(rest), is: rest < 0 ? 'short' : 'free', of: 'coming' }, ...may.map((u): Fact => ({ amount: Math.round(u.amount), is: 'bill', of: 'coming' })));
      return `Not certain: ${listed(may.map((u) => `${rupees(u.amount)} went to ${payee(u, ctx)} in each of the last two months, and would leave next on ${day(u.on)}`))}. If that goes on, ${rupees(Math.abs(rest))} is ${rest < 0 ? 'missing' : 'free'}`;
    },
  };
}

export type Sheet = { lines: string[]; /** What the sums in it mean, where no other part of the ledger says so. */ facts: Fact[] };
export function sheetOf(ctx: ToolCtx): Sheet {
  const { l, now } = ctx;
  const { accounts: a, free } = moneyNow({ ...l, told: l.told ?? [] }, now, l.choices);
  const { late, soon, then, pay, unsure } = duesOf(ctx);
  const known = a.sure ?? a.cards;
  const facts: Fact[] = [];
  const total = (all: Due[], of: string) => { const n = sum(all); if (n) facts.push({ amount: n, is: 'bill', of }); return rupees(n); };
  const lines: (string | false | undefined)[] = [];
  const paidLine = (account: string) => { const b = paidBill(ctx, account); if (!b) return ''; facts.push({ amount: b.amount, is: 'bill', of: `cards:${account}:paid` }); return `its last bill of ${rupees(b.amount)} was paid on ${day(b.on)}`; };
  /** A bill that waits beside one that was paid: "didn't I pay 14 thousand already?" */
  const before = (account: string) => {
    const all = billsPaid(ctx, account).slice(-2);
    for (const b of all) facts.push({ amount: b.amount, is: 'bill', of: `cards:${account}:paid` });
    return all.length ? ` Paid to it before, for older bills: ${listed(all.map((b) => `${rupees(b.amount)} on ${day(b.on)}${b.due ? `, ${b.on <= b.due ? 'in time' : 'late'} for its day, ${day(b.due)}` : ''}`))}.` : '';
  };
  /** What a card took in fees and interest, because nobody finds that by themselves. */
  const took = (account: string) => {
    const all = matching('fees', l.spends.filter((s) => s.account === account && s.source !== 'plan' && Date.parse(s.at) <= +now));
    const now_ = dayKey(now).slice(0, 7), before_ = dayKey(new Date(now.getFullYear(), now.getMonth() - 1, 1)).slice(0, 7);
    // The month they ask about stands first, because the first one is taken.
    const [this_, last_] = [/\bthis month\b/i.test(ctx.heard), /\blast month\b/i.test(ctx.heard)];
    const months = [...new Set(all.map((s) => s.at.slice(0, 7)))].sort().slice(-2).filter((m) => (this_ === last_ ? true : m === (this_ ? now_ : before_)));
    return months.length ? ` It took fees and interest: ${this_ === last_ && months.length > 1 ? `${rupees(sum(all))} in all, ` : ''}${listed(months.map((m) => { const n = sum(all.filter((s) => s.at.startsWith(m))); facts.push({ amount: n, is: 'spent', of: 'fees', month: m }); return `${rupees(n)} in ${monthName(new Date(`${m}-01T00:00:00`), 'en-IN')}`; }))}.` : '';
  };
  const least = known.flatMap((k) => (k.bill?.least ? [{ amount: k.bill.least }] : []));
  if (least.length > 1) facts.push({ amount: sum(least), is: 'minimum', of: 'cards' });

  const lasts = moneyLasts(l.told ?? [], now, l.payday).bills;
  const doubt = notCertain(ctx, lasts);
  /** What has to be paid now, before what is owed in all, because the second one holds what no bill asks for yet. */
  const toPayOnCards = () => {
    const bills = known.flatMap((k) => (k.bill ? [{ name: cardName(k.account), ...k.bill }] : [])), never = known.filter((k) => !k.billed && k.owed > 0).map((k) => cardName(k.account));
    facts.push({ amount: sum(bills.map((b) => ({ amount: b.left }))), is: 'bill', of: 'cards' });
    return `cards: ${bills.length ? `${rupees(sum(bills.map((b) => ({ amount: b.left }))))} is to be paid on their cards now: ${bills.map((b) => `${b.name} ${rupees(b.left)} by ${day(b.due)}`).join('; ')}` : 'no bill of a card is waiting'}.${least.length > 1 ? ` Their minimums come to ${rupees(sum(least))}.` : ''}${never.length ? ` What is due on ${listed(never)} isn't known.` : ''} With what no bill asks for yet, ${rupees(a.onCards)} is owed on all of them.`;
  };
  if (a.reading) lines.push('bank and cards: not known yet. Their bank emails are still being read from the beginning, and in a few minutes it can be told.');
  else {
    const has = a.banks.map((b) => {
      const said = (l.told ?? []).filter((r) => r.kind === 'balance' && r.account === b.account && Date.parse(r.at) <= +now).sort((x, y) => y.at.localeCompare(x.at))[0]?.amount;
      if (!b.worked || said === undefined || said < 0) return `${bank(b.account)} ${held(b.amount)}${isFresh(b, now) ? ' now' : `, last told on ${day(b.at)}`}`;
      facts.push({ amount: Math.round(said), is: 'bank', of: `${b.account}:told`, names: [bank(b.account)] });
      return `${bank(b.account)} ${held(b.amount)} now (its message of ${day(b.at)} said ${rupees(said)}, and what came and went since is counted in)`;
    });
    lines.push(
      has.length > 0 && `bank: ${has.join('; ')}${a.banks.length > 1 && a.inBank !== undefined ? `; all together ${held(a.inBank)}` : ''}.`,
      a.quiet.length > 0 && `bank not known: ${listed(a.quiet.map(bank))}. ${whyQuiet(ctx, a.quiet)}`,
      !has.length && !a.quiet.length && `bank: not known. ${a.stale ? `The last balance is from ${day(a.stale)}, too old to count on.` : 'No message of their bank says a balance.'} They can add today's once, under "Your bank" on Home.`,
      free && a.inBank === undefined && free.free === 0 && `free: nothing for sure. What ${listed(a.banks.map((b) => bank(b.account)))} has is all needed, and what is in ${listed(a.quiet.map(bank))} comes on top.`,
      free && !(a.inBank === undefined && free.free === 0) && (free.free < 0 ? `short: ${rupees(-free.free)} is missing. ` : `free: ${a.inBank === undefined ? 'at least ' : ''}${rupees(free.free)} has no job yet${doubt.card && `, if ${doubt.card}`}. `) + `That is ${free.bank < 0 ? `a bank ${rupees(-free.bank)} below zero` : `${rupees(free.bank)} in the bank`}, less ${rupees(free.card)} owed on cards, ${rupees(free.coming)} of regular payments ${pay ? 'before the next pay' : `before ${day(lasts)}`}, ${rupees(free.budgets)} the budgets still need${free.cushion ? `, ${rupees(free.cushion)} they always keep` : ''}${free.goal ? `, ${rupees(free.goal)} in their goal wallets` : ''}. All of that is off already, so nothing of it comes off again.${doubt.again ? ` ${doubt.say(free.free, facts)}.` : ''}`,
      !free && 'free: not known, because the bank or a card isn\'t.',
      !a.uncertainCard && a.cards.filter((k) => k.owed > 0).length > 1 && toPayOnCards(),
      ...known.map((k) => { const paid = k.bill ? '' : paidLine(k.account); return `card: ${cardLines(ctx, [k])[0]}${paid ? ` ${paid[0].toUpperCase()}${paid.slice(1)}.` : ''}${k.bill ? before(k.account) : ''}${took(k.account)}`; }),
      unsure.length > 0 && `card not known: ${unsureLine(unsure)}`,
      ...(a.settled ?? []).map((k) => `card: ${cardName(k.account)}: ${paidLine(k.account) || 'its bill is paid'}, and nothing is waiting.`),
      ...usedLately(ctx, [...known, ...(a.settled ?? [])].map((k) => k.account).concat(unsure)).map((account) => `card: ${cardName(account)} was used lately, and nothing on it this month. No bill for it was seen, so what is due on it isn't known.`),
      !a.uncertainCard && !a.cards.length && !a.settled?.length && !usedLately(ctx, []).length && 'cards: no credit card was seen, so there is no card bill.',
      `late: ${late.length ? `${late.map(dueRow).join('; ')}, unpaid as far as their messages show` : unsure.length ? 'none of the others' : 'no bill that was seen is late'}.`,
    );
  }

  const cards = soon.filter((d) => d.is === 'card');
  /** "Is it enough till payday?" is about these bills alone. What is free also keeps what the budgets need, and what a card's next bill holds already. */
  const afterDue = () => {
    if (a.inBank === undefined || a.inBank < 0 || a.uncertainCard || a.reading) return '';
    const all = sum(soon) + sum(late);
    const rest = Math.round(a.inBank) - all;
    facts.push({ amount: Math.abs(rest), is: rest < 0 ? 'short' : 'stays', of: 'due' }, ...(late.length ? [{ amount: all, is: 'bill', of: 'due' } as Fact] : []));
    return ` ${late.length ? `With what is late it is ${rupees(all)}. ` : ''}The bank has ${rupees(a.inBank)}, so ${rest < 0 ? `${rupees(-rest)} is missing for these alone` : `${rupees(rest)} is left after these alone, before any everyday spending`}.`;
  };
  const came = (l.told ?? []).filter((r) => r.kind === 'came' && Date.parse(r.at) <= +now).sort((x, y) => x.at.localeCompare(y.at));
  const last = paydays(l.told ?? [], now).at(-1);
  const early = maybePaid(l, now);
  const { paid, moves } = payMoves(ctx);
  const pays = paid.map((x) => `${rupees(x.amount)} on ${day(x.at)}`).join(', ');
  const rent = rentWaits(l, now);
  const same = then.filter((d) => pay && dayKey(d.on) === dayKey(pay.on)), after = then.filter((d) => !same.includes(d));
  lines.push(
    pay?.amount && moves ? `pay: it came as ${pays}. Neither its day nor its amount is fixed, so no day of the next one can be told. Going by these it comes between the ${Math.min(...paid.map((x) => new Date(x.at).getDate()))}. and the ${Math.max(...paid.map((x) => new Date(x.at).getDate()))}. of a month. Say that, and never one day.` : pay?.amount ? `pay: ${rupees(pay.amount)} a month.${last ? ` The last one is in already: ${rupees(last.amount)} came on ${day(last.at)}, and what the bank has now counts it.` : ''} The next is expected on ${day(pay.on)}, ${inDays(pay.on, now)}.${early && last ? ` Whether one comes on ${day(early)} too can't be told, because the one of ${day(last.at)} may have been for that day.` : ''}` : pay ? `pay: next on ${day(pay.on)}, ${inDays(pay.on, now)}, as they told it. How much comes isn't known.` : ctx.talk?.noPay || withoutPay(ctx.heard) ? 'pay: they suppose that none comes.' : l.profile?.monthlyPay ? `pay: ${rupees(l.profile.monthlyPay)} a month. Which day it comes isn't known, because none was seen in the bank yet.` : came.length ? `pay: no fixed one. What came in: ${came.slice(-3).reverse().map((r) => `${rupees(r.amount)} on ${day(r.at)}`).join('; ')}. It isn't the same each month, so neither the next day nor its amount can be told.` : 'pay: not known, neither how much nor which day, because none was seen in the bank yet. They can tell it in the app.',
    `due ${pay ? 'before the next pay' : 'next'}: ${soon.length ? `${total(soon, 'due')} in all. ${soon.map(dueRow).join('; ')}.${cards.length && cards.length < soon.length ? ` The card part of it is ${total(cards, 'due cards')}.` : ''}${afterDue()}` : `nothing${late.length ? ' besides what is late' : ''}.`}`,
    rent > 0 && `rent: ${rupees(rent)}, as they told it, hasn't left this month yet. Its day isn't known, and it comes on top of what is due.`,
    same.length > 0 && `due on the day of the pay itself: ${same.map(dueRow).join('; ')}. Whether the pay is there first can't be told, so the bank should have ${total(same, 'due payday')} before it.`,
    after.length > 0 && `due after ${pay ? 'the pay' : 'that'}: ${after.slice(0, 8).map(dueRow).join('; ')}${after.length > 8 ? `; and ${after.length - 8} more later` : ''}.`,
  );
  const regular = running(l.spends, now, l.choices).map((u) => ({ u, is: repeatIs(u, l) }));
  for (const is of Object.keys(GROUP) as RepeatIs[]) {
    const all = regular.filter((x) => x.is === is).map((x) => x.u);
    if (all.length) { const n = Math.round(monthlyTotal(all)); facts.push({ amount: n, is: 'monthly', of: is }, { amount: n, is: 'bill', of: is }); lines.push(`${GROUP[is]}: ${all.length}, ${rupees(n)} a month. ${all.map((u) => `${payee(u, ctx)} ${rupees(u.amount)}${u.every === 'month' ? '' : ` a ${u.every}`}, next on ${day(u.on)}`).join('; ')}.${is === 'loan' ? ' When they end, and how much of them is left, no message of the bank says. The lender\'s app does.' : ''}`); }
  }
  if (!regular.some((x) => x.is === 'plan')) lines.push('subscriptions: none was seen.');

  if (l.categories.length && validLimits(l.categories)) {
    const m = monthState(l.categories, l.spends, now);
    const outside = outsideBudgets(l, now);
    const each = l.categories.map((c) => ({ c, left: categoryState(c, l.spends, now).left }));
    const over = each.filter((x) => x.left < 0).sort((x, y) => x.left - y.left);
    const others = each.reduce((sum, x) => sum + Math.max(0, x.left), 0);
    if (over.length) facts.push({ amount: Math.round(others), is: 'left', of: 'others' });
    lines.push(`budgets: ${rupees(m.spent)} spent of ${rupees(m.limit)}, ${rupees(Math.abs(m.left))} ${m.left < 0 ? 'over' : 'left'} in all of them together. ${outside > 0 ? `${rupees(outside)} more went on things that have no budget, so spending this month totals ${rupees(m.spent + outside)}${l.profile?.rent ? ', rent included' : ''}. ` : ''}${missingStart(l, now) ? 'Only payments since they began here are counted, and the month began before that. ' : ''}${over.length ? `Over: ${over.map((x) => `${partOf(x.c.id, ctx)} by ${rupees(-x.left)}`).join('; ')}. The others still have ${rupees(others)} between them` : 'None is over'}. They start again on ${day(new Date(now.getFullYear(), now.getMonth() + 1, 1))}, ${inDays(new Date(now.getFullYear(), now.getMonth() + 1, 1), now)}.`);
  }
  const months = monthsSheet(ctx);
  lines.push(...months.lines);
  facts.push(...months.facts);
  const n = nextMonth(l, now);
  if (n) lines.push(`a usual month: ${rupees(n.usual + n.apart)} goes out, ${rupees(n.usual)} of everyday spending and ${rupees(n.apart)} that leaves by itself.${n.over === undefined ? '' : n.over < 0 ? ` That is ${rupees(-n.over)} more than the pay.` : ` ${rupees(n.over)} of the pay stays.`}`);
  if (!hasGoal(l.goal)) lines.push('goal: none is set.');
  else for (const { goal, g } of goalsNow(l, now)) lines.push(`goal ${goal.name}: ${g.left <= 0 ? `all ${rupees(goal.target)} is there` : `${rupees(goal.target)} in all, ${rupees(g.saved)} saved, ${rupees(g.left)} to go by ${dueDate(g.by, now, 'en-IN')}${goal.paused ? ', paused' : g.checked !== 'now' ? '. The bank can\'t be checked, so give no day for it' : `, which takes ${rupees(g.monthly)} a month. ${g.fits ? 'It is on time' : `That is more than a month leaves${g.arrivesOn ? `, so it is reached on ${day(g.arrivesOn)} ${g.arrivesOn.getFullYear()}` : ''}`}`}`}.`);
  return { lines: lines.filter((x): x is string => !!x), facts };
}

/** The lines as they leave the phone. */
export const moneyOut = (lines: string[], spends: Spend[], names: Names) => lines.slice(0, MOST.money).flatMap((x) => { try { return [resultOut(x, spends, names).slice(0, 900)]; } catch { return []; } });
