import { chargesOf } from '../../../brain/insights/look.ts';
import { nextMonth, repeatIs, type RepeatIs } from '../../../brain/nextMonth.ts';
import { bookOf, groupOf, isSpent } from '../../../core/book.ts';
import { rupees } from '../../../core/format.ts';
import { goalsNow } from '../../../core/goal.ts';
import { categoryState, dayKey, hasGoal, monthState } from '../../../core/money.ts';
import { moneyNow } from '../../../core/moneyNow.ts';
import { paydaysTo } from '../../../core/pay.ts';
import { monthlyCost, running } from '../../../core/repeats.ts';
import { agentCopy } from '../../../i18n/agent.ts';
import { failed, type Made, type Tool, type ToolCtx } from '../context.ts';
import { accountName, day, listed, nextPay, partOf, payee } from '../facts.ts';
import { guessCategory } from '../../../services/parse.ts';
import { ALL, type Fact } from '../meaning.ts';
import { dueRow, duesOf, payMoves, type Due } from '../sheet.ts';
import { placeSaid } from '../which.ts';

/**
 * What they suppose, worked out: an amount spent on some day, a pay that comes late or never, money that may come, a budget left alone.
 * The figures begin with `moneyNow` and `nextMonth`, as every page of the app does, so "free" here is the "free" on Home.
 */
export type AheadArgs = { spend?: number; what?: string; on?: string; budget?: string; get?: number; get_on?: string; pay_on?: string; skip?: string[] };
const WHAT_NOW = /\bwhat (?:can|should|do|could|shall) (?:i|we) (?:do|pay)\b|\bhow (?:do|can|should|will) (?:i|we) (?:manage|pay|get|cover|arrange)\b|\bneed (?:the )?money\b/i;
const LENT = /\b(?:lend|lent|loan|give|giving|gift)\b/i;
const at = (key: string) => new Date(`${key}T00:00:00`);
const total = (all: Due[]) => Math.round(all.reduce((n, d) => n + d.amount, 0));
/** The sum behind a figure. Said without being asked, its parts are taken for more that has to come off. */
export const HOW = 'Only if they ask how that is made';
const left = (n: number) => (n < 0 ? `${rupees(-n)} is missing` : `${rupees(n)} stays`);

export function aheadText(a: AheadArgs, ctx: ToolCtx): Made {
  const { l, now } = ctx;
  const today = dayKey(now);
  const budgetIn = (said: string) => { const found = placeSaid(said, l); return 'budget' in found ? l.categories.find((c) => c.id === found.budget) : undefined; };
  const skipped = (a.skip ?? []).flatMap((id) => budgetIn(id) ?? []);
  // "If I stop my SIP": something that leaves by itself, and no budget.
  const loose = (a.skip ?? []).filter((id) => !budgetIn(id));
  const goes = running(l.spends, now, l.choices).map((u) => ({ u, name: payee(u, ctx), is: repeatIs(u, l) }));
  const stops = goes.filter((x) => loose.some((said) => meansIt(said, x)));
  const strange = loose.filter((said) => !goes.some((x) => meansIt(said, x)));
  // A phone comes out of Shopping, whether or not they say so.
  const guess = a.what && !LENT.test(a.what) ? guessCategory(a.what, l.categories) : undefined;
  const c = a.budget ? budgetIn(a.budget) : l.categories.find((x) => x.id === guess);
  if (a.budget && !c) return failed(`There is no budget "${a.budget}". There are ${l.categories.map((x) => x.id).join(', ')}.`);
  // A budget they would leave alone needs nothing.
  const { free, accounts } = moneyNow({ ...l, told: l.told ?? [], categories: skipped.length ? l.categories.filter((x) => !skipped.includes(x)) : l.categories }, now, l.choices);
  const facts: Fact[] = [];
  const add = (amount: number, ...is: Fact['is'][]) => { for (const x of is) facts.push({ amount: Math.round(Math.abs(amount)), is: x, of: 'coming' }); return amount; };
  const lines: string[] = [];
  const usual = nextMonth(l, now);
  const due = duesOf(ctx);
  const stopped = (d: Due) => stops.some((x) => d.of === `${x.is}:${x.u.key}`);
  const spared = total([...due.late, ...due.soon].filter(stopped));
  const real = nextPay(ctx);
  const never = a.pay_on === 'never';
  const moves = a.pay_on && /^\d{4}-\d\d-\d\d$/.test(a.pay_on) && a.pay_on > today ? at(a.pay_on) : undefined;
  const pay = never || !real ? undefined : { amount: real.amount, on: moves ?? real.on };
  // What somebody will give back one day isn't there before it comes.
  const gets = a.get && (a.get_on || !LENT.test(a.what ?? '')) ? a.get : 0;
  const supposed = [
    never && 'no pay comes', moves && pay && real && +pay.on !== +real.on && `the pay comes on ${day(pay.on)} and not on ${day(real.on)}`, gets > 0 && `${rupees(gets)} more comes${a.get_on ? ` on ${day(a.get_on)}` : ''}`,
    stops.length > 0 && `${listed(stops.map((x) => `${x.name} ${rupees(x.u.amount)}`))} is stopped`,
    skipped.length > 0 && `nothing more is spent on ${listed(skipped.map((x) => partOf(x.id, ctx)))}`,
  ].filter(Boolean) as string[];
  const until = pay ? `before the pay on ${day(pay.on)}` : 'in the next month';
  const spend = a.spend === undefined ? undefined : Math.round(a.spend);
  const early = gets > 0 && (!a.get_on || !pay || at(a.get_on) < pay.on);
  // When the pay comes later, what falls due until then and what the budgets need until then come out of the bank too.
  const late = pay && real && +pay.on > +real.on ? Math.round((+pay.on - +real.on) / 86_400_000) : 0;
  const moved = late ? due.then.filter((d) => +d.on < +pay!.on) : [];
  const limits = l.categories.reduce((n, x) => n + (skipped.includes(x) ? 0 : x.limit), 0);
  const more = late && free ? Math.max(0, Math.min(Math.round((limits * late) / 30), Math.max(0, Math.round(limits) - free.budgets))) : 0;
  // Money in the wallet of the very thing they want is there for it.
  const goal = a.what && spend !== undefined ? goalsNow(l, now).find((x) => x.goal.name.toLowerCase().split(/\s+/).some((w) => w.length > 3 && a.what!.toLowerCase().includes(w))) : undefined;
  const kept = goal ? Math.min(Math.round(goal.g.saved), free?.goal ?? 0) : 0;
  const before = free && Math.round(free.free) - total(moved.filter((d) => !stopped(d))) - more + (early ? gets : 0) + kept + spared;
  const later = !!a.on && !!pay && at(a.on) >= pay.on;
  const after = spend !== undefined && later;
  let verdict = '';
  const say = (fits: boolean, text: string) => { verdict = `VERDICT: ${fits ? 'yes' : 'no'}, ${text}`; };

  // "By the 3rd": only what has to be paid until that day, which may fit though nothing is free after it.
  if (a.on && spend === undefined && accounts.inBank !== undefined && at(a.on) > now && !(pay && at(a.on) >= pay.on)) {
    const near = [...due.late, ...due.soon].filter((d) => +d.on <= +at(a.on!));
    const [behind, coming] = [near.filter((d) => d.when === 'late'), near.filter((d) => d.when !== 'late')];
    const has = Math.round(accounts.inBank) + (early ? gets : 0);
    const stands = (rest: number) => { add(rest, rest < 0 ? 'short' : 'stays'); return rest < 0 ? `${rupees(-rest)} is missing` : `${rupees(rest)} is left`; };
    add(total(near), 'bill'); add(total(coming), 'bill');
    verdict = `RESULT: until ${day(a.on)} ${coming.length ? `${rupees(total(coming))} has to be paid (${coming.map(dueRow).join('; ')})` : 'nothing new has to be paid'}. The bank has ${rupees(accounts.inBank)}, so ${stands(has - total(coming))}.${behind.length ? ` What is late already comes on top (${behind.map(dueRow).join('; ')}): with it ${stands(has - total(near))}.` : ''}`;
  }
  if (free && before !== undefined) {
    const parts = [[free.card, 'owed on cards'], [free.coming + total(moved.filter((d) => !stopped(d))) - spared, 'of regular payments'], [free.budgets + more, 'the budgets still need'], [free.goal - kept, 'in the goal wallets'], [free.cushion, 'they always keep']] as [number, string][];
    for (const [n] of parts) if (n > 0) add(n, 'need', 'bill');
    if (spend !== undefined && !after) {
      const rest = add(before - spend, before - spend < 0 ? 'short' : 'stays');
      if (rest < 0) add(rest, 'need', 'to_go');
      say(rest >= 0, rest >= 0 ? `${rupees(spend)} fits now. ${rupees(rest)} is still free after it.` : `${rupees(spend)} doesn't fit ${until}. ${before > 0 ? `${rupees(before)} is free, so ${rupees(-rest)} is missing` : before < 0 ? `${rupees(-before)} is missing even without it` : 'Nothing is free'}.`);
    }
    add(before, before < 0 ? 'short' : 'free');
    if (stops.length) {
      const [each, n] = [Math.round(monthlyCost(stops.map((x) => x.u))), listed(stops.map((x) => x.name))];
      add(each, 'keeps', 'monthly'); add(spared, 'keeps');
      lines.push(`RESULT: stopping ${n} leaves ${rupees(each)} a month more${spared ? `, and ${rupees(spared)} of that already ${until}` : `, and nothing more ${until}, because nothing of it falls due by then`}.`);
    }
    lines.push(`${spend === undefined && !verdict && !stops.length && !later ? 'RESULT: ' : ''}${before < 0 ? `nothing is free to spend ${until}, ${rupees(-before)} is missing for what has to be paid` : `${before > 0 ? rupees(before) : 'nothing'} is free to spend ${until}, with every bill, budget and goal already kept aside${pay && spend === undefined ? '. So the money lasts until that pay, also when every budget is used up' : ''}`}.`, `${HOW}: ${rupees(free.bank)} in the bank${early ? ` and the ${rupees(gets)} that comes` : ''}, less ${listed(parts.filter(([n]) => n > 0).map(([n, what]) => `${rupees(n)} ${what}`)) || 'nothing'}.`);
    if (kept) lines.push(`${rupees(kept)} set aside for the goal ${goal!.goal.name} is counted as there for it.`);
  } else {
    // One balance or bill that nobody told: what is known still says something.
    const has = accounts.banks.filter((b) => b.amount > 0);
    const known = Math.round(has.reduce((n, b) => n + b.amount, 0)) + (early ? gets : 0);
    const month = +now + 31 * 86_400_000;
    const near = due.soon.filter((d) => +d.on < month);
    const owed = total(near) + total(due.late);
    const unknown = [...accounts.quiet.map(accountName), ...due.unsure.map((x) => `what is due on the ${accountName(x)}`)];
    if (has.length) {
      add(known, 'bank'); add(owed, 'bill'); const rest = add(known - owed - (spend ?? 0), known - owed - (spend ?? 0) < 0 ? 'short' : 'stays');
      if (spend !== undefined) { add(known - spend, 'stays'); verdict = rest < 0 ? `VERDICT: not yet, by what is known. ${rupees(-rest)} is missing for ${rupees(spend)} and the ${rupees(owed)} of payments ${until}. ${listed(unknown) || 'A part of their money'} isn't known, and with that much there it would work.` : `VERDICT: not for sure. What is known has room for it: ${rupees(rest)} stays after ${rupees(spend)}${owed ? ` and the ${rupees(owed)} of payments ${until}` : ''}, before any everyday spending. But ${listed(unknown) || 'a part of their money'} isn't known, so neither a plain yes nor a plain no can be said.`; }
      if (spend === undefined && !verdict) verdict = `RESULT: what is free can't be told, because ${listed(unknown) || 'a part of their money'} isn't known. What a budget has left is no money on top.`;
      lines.push(`Known: ${has.map((b) => `${accountName(b.account)} ${rupees(b.amount)}`).join('; ')}${early ? `, and the ${rupees(gets)} that comes` : ''}. ${owed ? `${rupees(owed)} of it is due ${until}. ` : ''}${unknown.length ? `Not known: ${listed(unknown)}.` : ''}`);
    } else {
      verdict = `VERDICT: it can't be told, neither yes nor no, because no balance of their bank is known.${owed ? ` ${rupees(owed)} has to be paid ${until}, so that much has to be in the bank${spend ? `, and ${rupees(owed + spend)} with this` : ''}.` : ''}`;
      add(owed, 'bill', 'need'); if (spend) add(owed + spend, 'need');
      lines.push('They can add today\'s balance once, under "Your bank" on Home, and then it can be told.');
    }
    if (goal) { add(goal.g.saved, 'saved'); add(goal.g.left, 'to_go'); lines.push(`The goal ${goal.goal.name}: ${rupees(goal.g.saved)} is set aside, ${rupees(goal.g.left)} still to go.`); }
  }
  if (pay && usual && before !== undefined) {
    const skippedUsual = Math.round(skipped.reduce((n, x) => n + (usual.parts.find((p) => p.id === x.id)?.usual ?? 0), 0));
    const takes = Math.round(usual.usual + usual.apart) - skippedUsual - Math.round(monthlyCost(stops.map((x) => x.u)));
    const over = Math.round(pay.amount) - takes + (gets && !early ? gets : 0);
    const there = add(before + Math.round(pay.amount) + (gets && !early ? gets : 0), 'stays');
    const then = add(before + over, before + over < 0 ? 'short' : 'free');
    // Until a day months away more than one pay comes, and each month leaves something or takes from it.
    const comes = later ? paydaysTo(at(a.on!), l, now).filter((d) => +d >= +pay.on) : [];
    const pays = Math.max(1, comes.length);
    const until_ = () => {
      // The month after the last of these pays has taken its part by that day.
      const lived = Math.round(takes * Math.min(1, (+at(a.on!) - +comes.at(-1)!) / (30 * 86_400_000)));
      const sum = there + over * (pays - 1) - lived;
      return add(sum, sum < 0 ? 'short' : 'stays');
    };
    if (later && spend === undefined && !verdict) {
      const by = until_();
      verdict = `RESULT: by ${day(a.on!)}, if every month until then goes as usual, ${pays === 1 ? 'one pay comes' : `${pays} pays come`} and ${by < 0 ? `${rupees(-by)} is missing` : `${rupees(by)} is there beyond bills, budgets and goals`}.`;
    } else if (after && pays > 1) {
      const by = until_();
      const rest = add(by - spend!, by - spend! < 0 ? 'short' : 'stays');
      say(rest >= 0, `${rupees(spend!)} ${rest >= 0 ? `fits on ${day(a.on!)}, if every month until then goes as usual. ${pays} pays come by then, and what they leave comes to ${rupees(by)}, so ${rupees(rest)} stays` : `doesn't fit on ${day(a.on!)} either, also when every month until then goes as usual. ${pays} pays come by then, and what they leave comes to ${by < 0 ? 'nothing' : rupees(by)}, so ${rupees(-rest)} is missing`}.`);
      if (l.goal && hasGoal(l.goal)) lines.push(`What the goal still needs, ${listed(goalsNow(l, now).filter(({ g }) => g.left > 0).map(({ goal: x, g }) => `${rupees(g.left)} for ${x.name}`)) || 'nothing'}, comes out of the same money.`);
    } else if (after) {
      const rest = add(there - spend!, there - spend! < 0 ? 'short' : 'stays');
      const end = add(then - spend!, then - spend! < 0 ? 'short' : 'stays');
      say(rest >= 0 && end >= 0, rest < 0 ? `${rupees(spend!)} doesn't fit on ${day(a.on!)} either, ${rupees(-rest)} is missing.` : end < 0 ? `${rupees(spend!)} could be paid on ${day(a.on!)}, but then the month after it is ${rupees(-end)} short.` : `${rupees(spend!)} fits on ${day(a.on!)}, after the pay. ${rupees(rest)} is there right after it, and ${rupees(end)} is still free once a usual month is paid from that.`);
    }
    add(over, over < 0 ? 'short' : 'stays'); add(takes, 'usual', 'monthly');
    lines.push(`After the pay on ${day(pay.on)}: ${rupees(pay.amount)} comes, so ${rupees(there)} is there. A usual month then takes ${rupees(takes)}, and ${left(then)}.`);
    if (spend !== undefined && !after && before - spend < 0 && over > 0) { const months = Math.ceil((spend - before) / over); lines.push(months > 24 ? 'What a month leaves is too little for it within two years.' : `It works ${months === 1 ? `after that pay, from ${day(pay.on)}` : `after about ${months} pays`}.`); }
  }
  if (!pay && usual) {
    const monthly = Math.round(usual.usual + usual.apart);
    const has = free ? free.bank - free.card + (early ? gets : 0) : 0;
    const days = monthly > 0 ? Math.floor((Math.max(0, has) / monthly) * 30) : 0;
    if (monthly > 0 && free) { add(monthly, 'usual', 'monthly'); lines.push(`Without any pay: a usual month takes ${rupees(monthly)}, so what the bank has after the cards lasts about ${days < 60 ? `${Math.floor(days / 7)} weeks` : `${Math.floor(days / 30)} months`}.`); }
  }
  if (c && spend !== undefined) {
    const has = Math.round(categoryState(c, l.spends, now).left);
    facts.push({ amount: Math.abs(has - spend), is: has - spend < 0 ? 'over' : 'left', of: c.id }, { amount: Math.abs(has), is: has < 0 ? 'over' : 'left', of: c.id });
    lines.push(`The ${partOf(c.id, ctx)} budget has ${has < 0 ? `nothing left, it is ${rupees(-has)} over` : `${rupees(has)} left this month`}. With this ${has - spend < 0 ? `it would be ${rupees(spend - has)} over` : `${rupees(has - spend)} stays in it`}.`);
  } else if (l.categories.length) { const m = monthState(l.categories, l.spends, now); facts.push({ amount: Math.abs(Math.round(m.left)), is: m.left < 0 ? 'over' : 'left', of: ALL }); lines.push(`Another thing than what is free: this month's budgets have ${m.left < 0 ? `nothing left, they are ${rupees(-m.left)} over` : `${rupees(m.left)} left`} in all.`); }
  const first = [...due.late, ...due.soon, ...moved].filter((d) => !stopped(d));
  if (strange.length) lines.push(`Nothing was taken off for ${listed(strange)}: it is no budget of theirs, and nothing they pay every month.`);
  for (const d of first) facts.push({ amount: d.amount, is: 'bill', of: d.of });
  if (first.length) lines.push(`Kept aside for already, to be paid ${until}: ${first.slice(0, 8).map(dueRow).join('; ')}.`);
  if (spend !== undefined) facts.push({ amount: spend, is: 'target', of: 'wish' });
  // "What do I do now" wants a way through, and not the gap once more. So does whoever can't pay all that is due.
  const way = (free && free.free < 0 && WHAT_NOW.test(ctx.heard)) || (accounts.inBank !== undefined && total([...due.late, ...due.soon]) > accounts.inBank) ? wayThrough(ctx) : '';
  // What they ask for is the first thing he reads.
  if (way && WHAT_NOW.test(ctx.heard) && spend === undefined) verdict = [verdict, way.replace('What can be done', 'RESULT, what can be done')].filter(Boolean).join('\n');
  else if (way) lines.push(way);
  const { paid, moves: unsure } = payMoves(ctx);
  if (pay && unsure && !a.pay_on) lines.unshift(`Not sure is the day of that pay, ${day(pay.on)}: the last ones came on ${listed(paid.map((x) => day(x.at)))}. If it comes later, the same money has to do for longer, so say "if the pay comes by ${day(pay.on)}".`);
  return { text: [verdict, supposed.length > 0 && `Supposed: ${listed(supposed)}.`, ...lines].filter(Boolean).join('\n') || 'Nothing about the days ahead is known yet.', facts };
}
/** "My SIP", "the Navi one", "netflix": the payment it is, by its name or by what it is. */
const SORT_OF: Partial<Record<RepeatIs, RegExp>> = { invest: /\b(?:sips?|invest\w*|mutual funds?)\b/i, plan: /\bsubscriptions?\b/i, rent: /\brent\b/i, insurance: /\b(?:insurance|premium|policy)\b/i, loan: /\b(?:emis?|loans?)\b/i };
function meansIt(said: string, x: { name: string; is: RepeatIs }): boolean {
  const words = (s: string) => s.toLowerCase().split(/[^\p{L}\p{M}\p{N}_]+/u).filter((w) => w.length > 2 && !/^(?:sip|emi|the|autopay|subscription|payment)$/.test(w));
  const [his, own] = [words(said), words(x.name)];
  return his.length ? his.some((w) => own.includes(w)) : !!SORT_OF[x.is]?.test(said);
}

/**
 * The way through when the bank doesn't reach for all that is due: the smallest amounts that keep a bill in order first, then what
 * stays on a credit record, then the home, each only when the money for it is there.
 */
const RANK: (RepeatIs | 'card')[] = ['card', 'loan', 'insurance', 'bills', 'rent', 'person', 'other'];
export function wayThrough(ctx: ToolCtx): string {
  const { accounts: a } = moneyNow({ ...ctx.l, told: ctx.l.told ?? [] }, ctx.now, ctx.l.choices);
  if (a.inBank === undefined || a.reading) return '';
  const { late, soon, then, pay } = duesOf(ctx);
  const due = [...late, ...soon].map((d) => ({ d, least: d.is === 'card' ? Math.round((a.sure ?? a.cards).find((k) => d.of === `cards:${k.account}`)?.bill?.least ?? d.amount) : d.amount }));
  const has = Math.round(a.inBank);
  const on = pay ? `on ${day(pay.on)}, when the pay comes` : 'when money comes';
  const waits = due.filter(({ d }) => !RANK.includes(d.is));
  const must = due.filter(({ d }) => RANK.includes(d.is)).sort((x, y) => RANK.indexOf(x.d.is) - RANK.indexOf(y.d.is) || +x.d.on - +y.d.on);
  if (!must.length) {
    const next = then.filter((d) => RANK.includes(d.is)).slice(0, 4);
    return `What can be done, in this order: 1. nothing that can't wait is due ${pay ? `before the pay on ${day(pay.on)}` : 'now'}, so the ${rupees(has)} in the bank is for food and travel, and what they choose themselves waits; 2. ${on}, put aside first what is due after it${next.length ? `: ${next.map(dueRow).join('; ')}` : ''}. ${waits.length ? `Can wait or stop: ${waits.map(({ d }) => `${d.name} ${rupees(d.amount)}`).join('; ')}. ` : ''}No new loan for it.`;
  }
  const all = must.reduce((n, x) => n + x.d.amount, 0);
  if (all <= has) return `What can be done, in this order: the ${rupees(has)} in the bank covers what has to be paid (${must.map(({ d }) => dueRow(d)).join('; ')}). Put that aside first. ${rupees(has - all)} is left of it for food and travel${pay ? ` until the pay on ${day(pay.on)}` : ''}, so everything they choose themselves waits.`;
  let rest = has;
  const [pays, cant]: (typeof must)[] = [[], []];
  for (const x of must) if (x.least <= rest) { pays.push(x); rest -= x.least; } else cant.push(x);
  const when = (d: Due) => (d.when === 'late' ? `today, because it was due on ${day(d.on)}` : `on ${day(d.on)}`);
  const steps = [
    ...pays.sort((x, y) => +x.d.on - +y.d.on).map(({ d, least }) => (least < d.amount ? `at least the minimum of the ${d.name}, ${rupees(least)}, ${when(d)}` : `${d.name} ${rupees(d.amount)}, ${when(d)}`)),
    ...cant.map(({ d }) => `${d.name} ${rupees(d.amount)} on ${day(d.on)} doesn't fit: ask now for time until ${pay ? `the pay on ${day(pay.on)}` : 'money comes'}, or to take a part of it`),
    ...pays.filter((x) => x.least < x.d.amount).map(({ d, least }) => `the rest of the ${d.name}, ${rupees(d.amount - least)}, ${on}, because it costs interest until then`),
  ];
  return `What can be done with the ${rupees(has)} in the bank, in this order: ${steps.map((x, i) => `${i + 1}. ${x}`).join('; ')}. ${pays.length ? `After the payments that fit, ${rupees(rest)} is left for food and travel. ` : ''}${waits.length ? `Can wait or stop: ${waits.map(({ d }) => `${d.name} ${rupees(d.amount)}`).join('; ')}. ` : ''}No new loan for it.`;
}
export const ahead: Tool = { working: (_, lang) => agentCopy[lang].working.bank, run: async (a: AheadArgs, ctx) => aheadText(a, ctx) };

export type MonthArgs = { pay?: number; everyday?: number; save?: number; extra?: number; what?: string; months?: number };
const CALLED: Record<string, string> = { plan: 'subscriptions', loan: 'loans and EMIs', rent: 'rent', insurance: 'insurance', invest: 'investing', bills: 'phone, internet and other bills', person: 'to people, every month', other: 'other regular payments' };
export function monthText(a: MonthArgs, ctx: ToolCtx): Made {
  const { l, now } = ctx;
  const usual = nextMonth(l, now);
  const own = usual?.pay ?? nextPay(ctx)?.amount;
  const pay = a.pay ?? own;
  const facts: Fact[] = [];
  const add = (amount: number, is: Fact['is'], of = 'month') => { facts.push({ amount: Math.round(Math.abs(amount)), is, of }); return amount; };
  const lines: string[] = [];
  // Whatever comes back every month leaves by itself, also when a budget holds it, such as rent. Everyday spending is all the rest.
  const all = running(l.spends, now, l.choices).map((u) => { const last = chargesOf(u, l.spends).at(-1); const e = last && bookOf(l.spends).byId.get(last.id); return { is: repeatIs(u, l), cost: monthlyCost([u]), name: payee(u, ctx), group: e && isSpent(e) ? groupOf(e, l.categories) : undefined }; });
  const regular = Math.round(all.reduce((n, x) => n + x.cost, 0));
  const inGroup = (id: string) => all.reduce((n, x) => n + (x.group === id ? x.cost : 0), 0);
  const parts = (usual?.parts ?? []).map((p) => ({ id: p.id, usual: Math.round(Math.max(0, p.usual - inGroup(p.id))) })).filter((p) => p.usual > 0).sort((x, y) => y.usual - x.usual);
  const usually = usual && parts.reduce((n, p) => n + p.usual, 0);
  const live = a.everyday ?? usually;
  if (live === undefined) lines.push('What a usual month takes isn\'t known yet, because no whole month was seen.');
  const out = regular + (live ?? 0) + (a.extra ?? 0) + (a.save ?? 0);
  const [before, over_] = [regular + (a.save ?? 0) + (a.extra ?? 0), [`${rupees(regular)} leaves by itself`, a.save && `${rupees(a.save)} is put aside`, a.extra && `${rupees(a.extra)} goes for ${a.what ?? 'the extra'}`].filter(Boolean) as string[]];
  if (a.pay && own && Math.round(own) !== a.pay) { add(a.pay - own, 'diff'); lines.push(`RESULT: ${rupees(a.pay)} a month is ${rupees(Math.abs(a.pay - own))} ${a.pay > own ? 'more' : 'less'} than their pay now, ${rupees(own)}.`); }
  if (pay === undefined) lines.push(`RESULT: ${rupees(out)} is needed for the month. Their pay isn't known, so what stays can't be told. They can say how much comes in.`);
  else {
    add(pay, 'pay');
    const [there, rest] = [pay - before, pay - out];
    add(there, there < 0 ? 'short' : 'stays'); add(there, 'free'); add(rest, rest < 0 ? 'short' : 'stays');
    lines.push(`RESULT: ${rupees(pay)} comes in. ${listed(over_)}, so ${there < 0 ? `${rupees(-there)} is missing before any everyday spending` : `${rupees(there)} is there to live on`}.`);
    if (live !== undefined && there >= 0) lines.push(`${a.everyday ? `With ${rupees(live)} for everyday spending` : `Everyday spending is usually ${rupees(live)}, so with that`} ${rest < 0 ? `${rupees(-rest)} is missing` : `${rupees(rest)} stays${a.save ? ' on top of what is put aside' : ', and that is the most that can be saved in the month'}`}.`);
    if (a.months) { add(rest * a.months, rest < 0 ? 'short' : 'stays', 'months'); if (a.save) add(a.save * a.months, 'saved', 'months'); lines.push(`Over ${a.months} months: ${rest < 0 ? `${rupees(-rest * a.months)} is missing` : `${rupees(rest * a.months)} stays`}${a.save ? `, and ${rupees(a.save * a.months)} is put aside` : ''}.`); }
  }
  // What they would put aside, held against each goal of theirs.
  if (a.save && hasGoal(l.goal)) for (const { goal, g } of goalsNow(l, now)) if (g.left > 0 && !goal.paused) {
    const months = Math.ceil(g.left / a.save);
    const on = new Date(now.getFullYear(), now.getMonth() + months, now.getDate());
    add(g.monthly, 'monthly'); add(g.left, 'to_go');
    lines.push(`${rupees(a.save)} a month brings the ${rupees(g.left)} still to go for ${goal.name} in ${months} ${months === 1 ? 'month' : 'months'}, around ${day(on)} ${on.getFullYear()}. Its day is ${day(g.by)} ${g.by.getFullYear()}, which takes ${rupees(g.monthly)} a month, so ${a.save >= g.monthly ? 'it is on time' : `${rupees(g.monthly - a.save)} a month is missing for that`}.`);
  }
  add(regular, 'monthly', 'regular'); if (live !== undefined) add(live, 'usual', 'everyday'); if (usually !== undefined) add(usually, 'usual', 'everyday'); add(out, 'monthly', 'month');
  const kinds = [...new Set(all.map((x) => x.is))].map((is) => ({ is, of: all.filter((x) => x.is === is), cost: Math.round(all.reduce((n, x) => n + (x.is === is ? x.cost : 0), 0)) })).sort((x, y) => y.cost - x.cost);
  if (kinds.length) lines.push(`Leaves by itself: ${kinds.map((k) => { add(k.cost, 'monthly', k.is); return `${CALLED[k.is]} ${rupees(k.cost)}${k.of.length > 1 ? ` (${k.of.slice(0, 5).map((x) => { add(x.cost, 'monthly', k.is); return `${x.name} ${rupees(x.cost)}`; }).join(', ')})` : ` (${k.of[0].name})`}`; }).join('; ')}.`);
  if (parts.length) lines.push(`Usual everyday spending by part, for limits: ${parts.slice(0, 8).map((p) => { add(p.usual, 'usual', p.id); const c = l.categories.find((x) => x.id === p.id); if (c) add(c.limit, 'limit', p.id); return `${partOf(p.id, ctx)} ${rupees(p.usual)}${c ? ` (its limit is ${rupees(c.limit)})` : ''}`; }).join('; ')}.`);
  return { text: lines.join('\n'), facts };
}
export const month: Tool = { working: (_, lang) => agentCopy[lang].working.bank, run: async (a: MonthArgs, ctx) => monthText(a, ctx) };
