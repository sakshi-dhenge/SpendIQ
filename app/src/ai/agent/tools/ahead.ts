import { everyday, groupIn, nextMonth, repeatIs, type RepeatIs } from '../../../brain/nextMonth.ts';
import { daysAhead, type Days, type Out, type Suppose } from '../../../core/ahead.ts';
import { rupees } from '../../../core/format.ts';
import { goalsNow, reachedWith } from '../../../core/goal.ts';
import { categoryState, dayKey, hasGoal, monthState } from '../../../core/money.ts';
import { rentUnseen } from '../../../core/moneyNow.ts';
import { usualPay } from '../../../core/pay.ts';
import { monthlyCost, running, type Upcoming } from '../../../core/repeats.ts';
import { agentCopy } from '../../../i18n/agent.ts';
import { guessCategory, saidPrices } from '../../../services/parse.ts';
import { failed, type Made, type Tool, type ToolCtx } from '../context.ts';
import { accountName, cardName, day, HOW_LONG, listed, partOf, payee, withoutPay } from '../facts.ts';
import { ALL, type Fact } from '../meaning.ts';
import { dueOf, dueRow, notCertain, payMoves, type Due } from '../sheet.ts';
import { placeSaid } from '../which.ts';

/**
 * What they suppose, worked out: an amount spent on some day, a pay that comes late or never, money that may come, a budget left alone.
 * Every figure is read from the one dated list of `core/ahead.ts`. Here it is only put in words.
 */
export type AheadArgs = { spend?: number; what?: string; on?: string; budget?: string; get?: number; get_on?: string; pay_on?: string; skip?: string[] };
const WHAT_NOW = /\bwhat (?:can|should|do|could|shall) (?:i|we) (?:do|pay)\b|\bhow (?:do|can|should|will) (?:i|we) (?:manage|pay|get|cover|arrange)\b|\bneed (?:the )?money\b/i;
const PER_DAY = /\b(?:per|a|each|every) day\b|\bdaily\b/i;
const LENT = /\b(?:lend|lent|loan|give|giving|gift)\b/i;
/** The sum behind a figure. Said without being asked, its parts are taken for more that has to come off. */
export const HOW = 'Only if they ask how that is made';
const TOO_FAR = 10, DAY = 86_400_000;
const at = (key: string) => new Date(`${key}T00:00:00`);
const total = (all: { amount: number }[]) => Math.round(all.reduce((n, x) => n + x.amount, 0));
const rows = (all: Due[], most = 10) => [...all.slice(0, most).map((d) => `${dueRow(d)}${d.held ? ', out of its budget' : ''}`), all.length > most && `and ${all.length - most} more, ${rupees(total(all.slice(most)))}`].filter(Boolean).join('; ');
const gone = (n: number) => (n < 0 ? `${rupees(-n)} is missing` : `${rupees(n)} is left`);

export function aheadText(a: AheadArgs, ctx: ToolCtx): Made {
  const { l, now } = ctx;
  const facts: Fact[] = [];
  const add = (amount: number, ...is: Fact['is'][]) => { for (const x of is) facts.push({ amount: Math.round(Math.abs(amount)), is: x, of: 'coming' }); return Math.round(amount); };
  const later = (key?: string) => (key && key > dayKey(now) ? at(key) : undefined);

  // What they suppose, by the names they gave.
  const budgetIn = (said: string) => { const found = placeSaid(said, l); return 'budget' in found ? l.categories.find((c) => c.id === found.budget) : undefined; };
  const skipped = [...new Set((a.skip ?? []).flatMap((id) => budgetIn(id) ?? []))];
  const loose = (a.skip ?? []).filter((id) => !budgetIn(id));
  const goes = running(l.spends, now, l.choices).map((u) => ({ u, name: payee(u, ctx), is: repeatIs(u, l) }));
  const inSkipped = (x: (typeof goes)[number]) => skipped.some((c) => c.id === groupIn(x.u, l));
  const meant = loose.map((said) => ({ said, ...whichOf(said, goes) }));
  const stops = goes.filter((x) => !inSkipped(x) && meant.some((m) => m.is.includes(x)));
  const asRent = (said: string) => !!l.profile?.rent && !goes.some((x) => x.is === 'rent') && SORT_OF.rent!.test(said);
  const stopsRent = meant.some((m) => !m.is.length && asRent(m.said));
  const strange = meant.filter((m) => !m.is.length && !asRent(m.said));
  const unnamed = loose.some((said) => SORT_OF.plan!.test(said)) ? goes.filter((x) => x.is === 'other' && !stops.includes(x) && !inSkipped(x)) : [];
  // A phone comes out of Shopping, whether or not they say so.
  const guess = a.what && !LENT.test(a.what) ? guessCategory(a.what, l.categories) : undefined;
  const c = a.budget ? budgetIn(a.budget) : l.categories.find((x) => x.id === guess);
  if (a.budget && !c) return failed(`There is no budget "${a.budget}". There are ${l.categories.map((x) => x.id).join(', ')}.`);
  if ([a.on, a.get_on, a.pay_on].some((x) => x && x !== 'never' && at(x).getFullYear() > now.getFullYear() + TOO_FAR)) return failed(`More than ${TOO_FAR} years ahead can't be told.`);
  const spend = a.spend === undefined ? undefined : Math.round(a.spend);
  // What somebody will give back one day isn't there before it comes.
  const gets = a.get && (a.get_on || !LENT.test(a.what ?? '')) ? a.get : 0;
  const asked = later(a.on);
  const on = asked ?? (gets ? later(a.get_on) : undefined) ?? at(dayKey(now));
  // Money in the wallet of the very thing they want is there for it.
  const goal = a.what && spend !== undefined ? goalsNow(l, now).find((x) => x.goal.name.toLowerCase().split(/\s+/).some((w) => w.length > 3 && a.what!.toLowerCase().includes(w))) : undefined;
  const never = a.pay_on === 'never' || (!a.pay_on && (!!ctx.talk?.noPay || withoutPay(ctx.heard)));
  const saved = goal && !goal.goal.paused ? Math.round(Math.min(goal.g.wallet, spend!)) : 0;
  const suppose: Suppose = {
    day: on, ...(gets && { gets: { amount: gets, on: later(a.get_on) ?? at(dayKey(now)) } }), ...((never || later(a.pay_on)) && { pay: never ? 'never' : later(a.pay_on)! }),
    stops: stops.map((x) => x.u), stopsRent, skip: skipped.map((x) => x.id), ...(spend !== undefined && { buys: { amount: spend, on, saved, ...(c && { budget: c.id }) } }),
  };
  const d = daysAhead(l, now, suppose);
  // The pay that is here may have been for that day already. Another one is counted only beside this, and never in a plain yes.
  const two = d.maybe && d.pay ? daysAhead(l, now, { ...suppose, also: d.maybe }) : undefined;
  const { pays, pay, ends, accounts, gets: comes } = d;
  const [first, usually] = [pays[0], daysAhead(l, now).pays[0]];
  const supposed = [
    never && 'no pay comes', !never && later(a.pay_on) && dayKey(first) !== (usually && dayKey(usually)) && `the pay comes on ${day(first)}${usually ? ` and not on ${day(usually)}` : ''}`, gets > 0 && `${rupees(gets)} more comes${a.get_on ? ` on ${day(a.get_on)}` : ''}`,
    (stops.length > 0 || stopsRent) && `${listed([...stops.map((x) => `${x.name} ${rupees(x.u.amount)}`), ...(stopsRent ? [`rent ${rupees(l.profile!.rent!)}`] : [])])} ${stops.length + Number(stopsRent) > 1 ? 'are' : 'is'} stopped`,
    skipped.length > 0 && `nothing more is spent on ${listed(skipped.map((x) => partOf(x.id, ctx)))}`,
  ].filter(Boolean) as string[];

  const n = pays.filter((p) => p <= on).length;
  /** Until when the money there on a day has to last. */
  const till = (i: number) => (never ? (ends[i] > ends[0] || asked ? `before ${day(ends[i])}` : 'in the next month') : pays[i] && ends[i] >= pays[i] ? `before the pay on ${day(pays[i])}` : `before ${day(ends[i])}`);
  const [until, then] = [till(0), d.on(on)];
  const due = (end: Date, from?: Date) => d.due(end).filter((x) => !from || x.on >= from).map((x) => dueOf(x, ctx));
  const { paid, moves, varies } = payMoves(ctx);
  const lines: string[] = [];
  let [verdict, approved] = ['', false];

  // What a yes rests on. A plain no needs none of it, because each of these can only take more away.
  const doubt = notCertain(ctx, ends[n]);
  const rests = (fits: number) => [
    !!first && (moves && !a.pay_on ? `${n && varies && pay ? `a pay of about ${rupees(pay)}` : 'the pay'} comes by ${day(first)}` : n > 0 && varies && pay && `the pay is about ${rupees(pay)}`),
    doubt.card,
    fits >= 0 && fits < doubt.again && `nothing goes to ${listed(doubt.names)} again`,
  ].filter(Boolean) as string[];
  const sure = (fits: number) => { const all = rests(fits); return all.length ? `if ${listed(all)}: ` : ''; };

  // "By the 3rd": only what has to be paid until that day, which may fit though nothing is free after it.
  if (asked && spend === undefined && !n && accounts.inBank !== undefined) {
    const near = due(new Date(+on + 1));
    const [behind, coming] = [near.filter((x) => x.on < d.today), near.filter((x) => x.on >= d.today)];
    const stands = (all: Due[]) => gone(add(d.bank(on) - total(all), d.bank(on) < total(all) ? 'short' : 'stays'));
    add(total(coming), 'bill'); add(d.bank(d.today), 'bank');
    verdict = `RESULT: until ${day(on)} ${coming.length ? `${rupees(total(coming))} has to be paid (${rows(coming)})` : 'nothing new has to be paid'}. The bank ${accounts.inBank < 0 ? `is ${rupees(-accounts.inBank)} below zero` : `has ${rupees(accounts.inBank)}`}${comes && comes.on <= on ? ` and ${rupees(gets)} comes` : ''}${coming.length || (comes && comes.on <= on) || accounts.inBank < 0 ? `, so ${stands(coming)}` : ''}, before any everyday spending.${behind.length ? ` What is late already comes on top (${rows(behind)}): with it ${stands(near)}.` : ''}`;
  }
  // "Is there enough for the rent on the 3rd?" asks for that day, and what the whole month after it lacks is another matter.
  const near = asked && spend === undefined && n === 1 && pay && accounts.inBank !== undefined ? due(new Date(+on + 1)) : [];
  const it = near.filter((x) => (x.is === 'card' ? /\bcard\b/i : SORT_OF[x.is])?.test(ctx.heard) || ctx.heard.toLowerCase().includes(x.name.toLowerCase()));
  let forIt = '';
  if (it.length) {
    const rest = add(d.bank(on) - total(near), d.bank(on) < total(near) ? 'short' : 'stays');
    add(total(near), 'bill'); add(total(it), 'bill'); add(accounts.inBank!, 'bank'); add(pay!, 'pay');
    forIt = `RESULT: ${rest < 0 ? 'no, there isn\'t' : 'yes, there is'} enough for ${rows(it)}: ${rupees(accounts.inBank!)} is in the bank now, the pay of ${rupees(pay!)} comes on ${day(first)}, and ${rupees(total(near))} has to be paid until ${day(on)}, this included (${rows(near)}). So ${rest < 0 ? `${rupees(-rest)} is missing` : `${rupees(rest)} is left then, before any everyday spending`}.`;
  }
  if (then) {
    const f = then.free;
    // The last moment before the pay, when all that comes before it is there.
    const eve = new Date(first ? +first - 1 : +on);
    const from = n ? d.on(eve)! : then;
    const part = accounts.inBank === undefined;
    const missing = listed([...accounts.quiet.map(accountName)]);
    const [free, before] = [add(f.free, f.free < 0 ? 'short' : 'free'), add(from.free.free, from.free.free < 0 ? 'short' : 'free')];
    const rest = add(free - d.fresh, free < d.fresh ? 'short' : 'stays');
    const fits = rest >= 0;
    const why = then.unknown && (then.unknown === 'pay' ? 'how much the pay brings isn\'t known' : 'what a month takes isn\'t known, because no whole month was seen');
    // Money that comes later pays for nothing before it.
    const gap = why || !fits ? undefined : d.dry(on, true);
    const runsOut = gap && `the bank runs out on ${day(gap.from)}, and ${rupees(add(gap.short, 'short'))} is missing until ${comes && +gap.until === +comes.on ? `the ${rupees(gets)} comes` : 'the pay comes'} on ${day(gap.until)}`;
    const other = two?.on(on);
    const own = ([[add(saved, 'saved'), `is set aside for ${goal?.goal.name}`], [add(d.covered, 'need'), `${c && partOf(c.id, ctx)} has ${n ? 'in a usual month' : 'left'}`]] as [number, string][]).filter(([amount]) => amount > 0);
    const made = !own.length ? '' : d.fresh ? ` ${listed([...own.map(([amount, what]) => `${rupees(amount)} of it ${what.startsWith('is') ? what : `is what ${what} anyway`}`), `only ${rupees(add(d.fresh, 'need'))} is new`])}.` : ` It comes out of ${listed(own.map(([, what]) => `what ${what}`))}, so nothing is new.`;
    if (spend !== undefined) {
      approved = fits && !why;
      const cost = rupees(spend), when = n || asked ? `on ${day(on)}` : comes && on > d.today ? `once that comes on ${day(on)}` : 'now';
      const lacks = `${free > 0 ? `${rupees(free)} is free${n ? ' then' : ''}, so ${rupees(-rest)} is missing` : free < 0 ? `${rupees(-free)} is missing even without it` : `nothing is free, so ${rupees(-rest)} is missing`}${free >= 0 && f.goal >= -rest ? ', unless the goal wallets give it' : ''}`;
      if (why) verdict = `VERDICT: it can't be told for ${day(on)}, neither yes nor no, because ${why}.${fits ? '' : ` Without that pay ${rupees(-rest)} is missing.`}`;
      else if (fits) verdict = `VERDICT: ${runsOut ? `not before a gap is covered: ${runsOut}. With that covered, ` : ''}yes, ${sure(rest)}${cost} fits ${when}${n > 1 ? `, if every month until then goes as usual. ${n} pays come by then, and what they leave comes to ${rupees(free)}, so ${rupees(rest)} stays` : `${n ? ', after the pay' : ''}.${made} ${rupees(rest)} is still free after it${n ? `, with everything due ${till(n)} kept aside` : ''}`}.${n > 1 ? made : ''}`;
      else if (part) verdict = `VERDICT: not for sure. By what is known ${cost} doesn't fit, because ${free > 0 ? `only ${rupees(free)}` : 'nothing'} is free. What ${missing} has isn't known: with ${rupees(add(d.fresh - then.room, 'short', 'need'))} there it works${f.goal < d.promised - saved ? ', and all that is set aside for goals is kept' : ''}.`;
      else if (two && other && other.free.free >= two.fresh) verdict = `VERDICT: it depends on the ${rupees(paid.at(-1)!.amount)} that came on ${day(paid.at(-1)!.at)}. If that was the pay for ${day(d.maybe!)} already, ${cost} doesn't fit on ${day(on)}: ${lacks}. If a pay of ${rupees(pay!)} comes on ${day(d.maybe!)} too, it fits, and ${rupees(add(other.free.free - two.fresh, 'stays'))} is still free after it.`;
      else verdict = `VERDICT: no, ${n && varies && pay ? `not with a pay of about ${rupees(pay)}: ` : ''}${n ? `${cost} doesn't fit on ${day(on)} either, ${n > 1 ? `also when every month until then goes as usual: ${n} pays come by then, and` : 'after the pay:'}` : `${cost} doesn't fit ${asked ? `on ${day(on)}` : until}:`} ${lacks}.${made}`;
    } else if (n && !verdict) {
      verdict = why ? `RESULT: what is there on ${day(on)} can't be told, because ${why}.` : `RESULT: ${free < 0 ? '' : sure(free)}by ${day(on)}, if every month until then goes as usual, ${n === 1 ? 'one pay comes' : `${n} pays come`} and ${free < 0 ? `${rupees(-free)} is missing` : `${rupees(free)} is free`}, with everything due ${till(n)} kept aside.`;
    }
    if (forIt) verdict = `${forIt}\n${verdict.replace(/^RESULT: (.)/, (_, x: string) => `Another thing, for the whole month after that pay: ${x}`)}`;
    if (runsOut && spend === undefined && free >= 0) verdict = `RESULT: ${runsOut}.${verdict.replace(/^RESULT: (.)/, (_, x: string) => ` With that covered, ${x}`)}`;
    if (stops.length || stopsRent) {
      const [each, soon, names] = [add(monthlyCost(stops.map((x) => x.u)) + (stopsRent ? l.profile!.rent! : 0), 'keeps', 'monthly'), add(d.spared(ends[0]), 'keeps'), listed([...stops.map((x) => x.name), ...(stopsRent ? ['rent'] : [])])];
      lines.push(`RESULT: stopping ${names} leaves ${rupees(each)} a month more${soon ? `, and ${rupees(soon)} of that already ${until}` : `, and nothing more ${until}, because nothing of it falls due by then`}.`);
    }
    // The sum behind it, in the order in which each thing has its money.
    const x = from.free;
    const parts = ([[x.card, 'owed on cards'], [x.coming, 'of regular payments'], [x.budgets, 'the budgets still need'], [x.goal, 'in the goal wallets'], [x.cushion, 'they always keep']] as [number, string][]).filter(([amount]) => amount > 0);
    for (const [amount] of parts) add(amount, 'need', 'bill');
    const cushion = l.profile?.cushion ?? 0;
    const lacking = ([[d.promised, x.goal, 'set aside for goals'], [cushion, x.cushion, 'they always keep']] as [number, number, string][]).filter(([all, has]) => has < all).map(([all, has, what]) => `of the ${rupees(add(all, 'saved', 'need'))} ${what} ${has ? `only ${rupees(add(has, 'saved', 'need'))}` : 'nothing'} is there`);
    const kept = doubt.card ? `every budget${lacking.length ? '' : ', every goal'} and every bill that was seen` : lacking.length ? 'every bill and budget' : 'every bill, budget and goal';
    const early = comes && comes.on <= (n ? eve : on);
    const lead = spend === undefined && !verdict && !lines.length;
    const said = before < 0 ? `nothing is free to spend ${until}, ${rupees(-before)} is missing for what has to be paid${d.promised > 0 ? `, also with the ${rupees(add(d.promised, 'need'))} set aside for goals` : ''}` : `${before > 0 ? `${part ? 'at least ' : ''}${rupees(before)} is free` : `nothing is ${part ? 'surely ' : ''}free`} to spend ${until}, with ${kept} already kept aside${lacking.length ? `, but ${listed(lacking)}` : ''}${spend === undefined && first && ends[0] >= first ? '. So the money lasts until that pay, also when every budget is used up' : ''}`;
    lines.push(`${lead ? `RESULT: ${before > 0 ? sure(before) : ''}` : ''}${said}.${part && spend === undefined ? ` What ${missing} has isn't known and comes on top.` : ''}`, `${HOW}: ${x.bank - (early ? gets : 0) < 0 ? `a bank ${rupees(-(x.bank - (early ? gets : 0)))} below zero` : `${rupees(x.bank - (early ? gets : 0))} in the bank`}${early ? ` and the ${rupees(gets)} that comes` : ''}, less ${listed(parts.map(([amount, what]) => `${rupees(amount)} ${what}`)) || 'nothing'}.`);

    if (PER_DAY.test(ctx.heard) && spend === undefined && before > 0 && first && !n) { const days = Math.round((+first - +at(dayKey(now))) / DAY); if (days > 1) lines.push(`Spread evenly that is ${rupees(add(Math.floor(before / days), 'free'))} a day for the ${days} days from today to ${day(eve)}.`); }
    if (two && (spend === undefined || fits)) lines.push(`Not counted: a pay on ${day(d.maybe!)}, because the ${rupees(paid.at(-1)!.amount)} that came on ${day(paid.at(-1)!.at)} may have been that one. If ${rupees(pay!)} comes then too, it is on top.`);
    if (first && pay) {
      // With the purchase paid when it fits before that pay, and without it when it doesn't.
      const bought = spend !== undefined && fits && !n;
      const [start, after] = [d.on(eve, bought)!.free, d.on(first, bought)!];
      const there = add(start.free + (after.free.bank - start.bank), 'stays');
      const takes = after.free.coming + after.free.budgets - start.coming - start.budgets;
      const over = there - takes, back = after.free.goal + after.free.cushion - start.goal - start.cushion;
      const comesThen = comes && +comes.on === +first ? ` with the ${rupees(gets)}` : '';
      lines.push(`After the pay on ${day(first)}${bought ? ', with this bought' : spend !== undefined ? ', without this purchase' : ''}: ${rupees(pay)} comes${comesThen}, so ${there < 0 ? `${rupees(-there)} is still missing` : `${part ? 'at least ' : ''}${rupees(there)} is there`}. ${after.unknown ? 'What a month takes then isn\'t known, because no whole month was seen.' : `${Math.abs(+ends[1] - +ends[0] - 29.5 * DAY) < 3 * DAY ? 'A usual month then' : `Until ${day(ends[1])} everything`} takes ${rupees(add(takes, 'usual', 'monthly'))}, and ${over < 0 ? `${rupees(add(-over, 'short'))} is missing` : `${rupees(add(over, 'free', 'stays'))} stays${back > 0 ? `, ${back >= over ? 'all' : rupees(add(back, 'keeps'))} of it for the goal wallets, which lack it` : ''}`}.`}`);
    }
    if (spend !== undefined && !fits && !part && (first || comes)) {
      const days = [...(comes && comes.on > on ? [comes.on] : []), ...pays.filter((p) => p > on).slice(0, 24)].sort((p, q) => +p - +q);
      const works = days.find((x) => { const t = d.on(x)!; return !t.unknown && t.free.free >= d.fresh; });
      const count = works && pays.filter((p) => p <= works).length;
      if (works) lines.push(count === 0 || works === comes?.on ? `It works from ${day(works)}, when the ${rupees(gets)} comes.` : count === 1 ? `It works after that pay, from ${day(works)}.` : `It works after about ${count} pays, from ${day(works)}, if every month goes as usual.`);
      else if (days.length && !d.on(days.at(-1)!)!.unknown) lines.push('What a month leaves is too little for it within two years.');
    }
    if (!first) {
      const bought = spend !== undefined && fits, reaches = d.live ? d.lasts(bought) : undefined;
      if (!never) lines.push('When the next pay comes isn\'t known, so none is counted.');
      // "How long will it last?" is answered by its day, and what is free comes after that.
      if (HOW_LONG.test(ctx.heard)) lines.forEach((x, i) => { lines[i] = x.replace(/^RESULT: /, ''); });
      if (d.live) lines[HOW_LONG.test(ctx.heard) ? 'unshift' : 'push'](`${HOW_LONG.test(ctx.heard) ? 'RESULT: w' : 'W'}ith ${listed([bought && 'this', x.card > 0 && 'the cards'].filter(Boolean) as string[]) || 'the bills'} paid and ${comes && (!reaches || comes.on <= reaches) ? `only the ${rupees(gets)} of ${day(comes.on)}` : 'nothing'} coming in, the bank ${!reaches ? 'reaches for more than two years' : reaches < d.today ? 'has nothing left today' : `reaches until about ${day(reaches)}`}, when every budget is used.`);
    }
    if (doubt.again) lines.push(`${doubt.say(free, facts)}${spend === undefined ? '' : ' without this purchase'}.`);
  } else {
    // One balance or bill that nobody told: what is known still says something.
    const all = due(ends[n]);
    const [has, owed] = [Math.round(d.bank(on)), add(total(all), 'bill')];
    const unknown = listed([...accounts.quiet.map(accountName), ...(accounts.unsure ?? []).map((x) => `what is due on the ${accountName(x)}`)]) || 'a part of their money';
    if (accounts.banks.length) {
      const rest = add(has - owed - (spend ?? 0), has < owed + (spend ?? 0) ? 'short' : 'stays');
      add(has, 'bank');
      verdict = spend === undefined ? `RESULT: what is free can't be told, because ${unknown} isn't known. What a budget has left is no money on top.`
        : rest < 0 ? `VERDICT: not yet, by what is known. ${rupees(-rest)} is missing for ${rupees(spend)} and the ${rupees(owed)} of payments ${till(n)}. ${unknown[0].toUpperCase()}${unknown.slice(1)} isn't known, and with that much there it would work.`
          : `VERDICT: not for sure. What is known has room for it: ${rupees(rest)} stays after ${rupees(spend)}${owed ? ` and the ${rupees(owed)} of payments ${till(n)}` : ''}, before any everyday spending. But ${unknown} isn't known, so neither a plain yes nor a plain no can be said.`;
      // How long a part of the money lasts can be told, and the rest only makes it longer.
      const usual = never && spend === undefined && nextMonth(l, now), [takes, own] = [usual ? Math.round(usual.usual + usual.apart) : 0, has - Math.round(accounts.onCards)];
      if (takes && own > 0) verdict = `RESULT: with nothing coming in, the ${rupees(has)} that is known${accounts.onCards ? `, less the ${rupees(add(accounts.onCards, 'owed'))} owed on cards,` : ''} lasts for about ${(own / add(takes, 'usual', 'monthly')).toFixed(1)} months, at the ${rupees(takes)} a usual month takes. ${unknown[0].toUpperCase()}${unknown.slice(1)} isn't known, and changes that.`;
      lines.push(`Known: ${accounts.banks.map((b) => `${accountName(b.account)} ${b.amount < 0 ? `${rupees(-b.amount)} below zero` : rupees(b.amount)}`).join('; ')}${comes && comes.on <= on ? `, and the ${rupees(gets)} that comes` : ''}${n && pay ? `, and ${n === 1 ? 'a pay' : `${n} pays`} of ${rupees(pay)}` : ''}. Not known: ${unknown}.`);
    } else {
      // What has to be there today, so that every payment finds its money on its day.
      const opening = (of: Paid[]) => Math.max(0, -least(d, of.map((x) => ({ on: onDay(d, x), amount: x.amount }))));
      const some = (amount: number) => (amount ? rupees(add(amount, 'need')) : 'nothing');
      const income = [comes && comes.on <= on && `the ${rupees(gets)} that comes`, n > 0 && pay && `${n === 1 ? 'a pay' : `${n} pays`} of ${rupees(pay)}`].filter(Boolean) as string[];
      verdict = `VERDICT: it can't be told, neither yes nor no, because no balance of their bank is known.${owed ? ` ${rupees(add(owed, 'need'))} has to be paid ${till(n)}, so ${income.length ? `with ${listed(income)} ${some(opening(all))}` : 'that much'} has to be in the bank${income.length ? ' today' : ''}${spend ? `, and ${some(opening([...all, { on, amount: spend }]))} with this` : ''}.` : ''}`;
      lines.push('They can add today\'s balance once, under "Your bank" on Home, and then it can be told.');
    }
    if (goal) { add(goal.g.saved, 'saved'); add(goal.g.left, 'to_go'); lines.push(`The goal ${goal.goal.name}: ${rupees(goal.g.saved)} is set aside, ${rupees(goal.g.left)} still to go.`); }
  }

  // "Does it fit in my food budget?" is about that budget, and what is free in all is another matter.
  if (c && spend !== undefined && /\bbudget\b/i.test(ctx.heard) && dayKey(on).slice(0, 7) === dayKey(now).slice(0, 7)) {
    const has = Math.round(categoryState(c, l.spends, now).left), stays = has - spend;
    verdict = `RESULT: ${stays >= 0 ? 'yes, it fits' : 'no, it doesn\'t fit'} in the ${partOf(c.id, ctx)} budget: ${has < 0 ? `that is ${rupees(-has)} over already` : `${rupees(has)} is left there`}, so with ${rupees(spend)} ${stays >= 0 ? `${rupees(stays)} stays` : `it would be ${rupees(-stays)} over`}.\nAnother thing, from all the money that is there: ${verdict.replace(/^VERDICT: (.)/, (_, x: string) => x)}`;
  }
  if (c && spend !== undefined) {
    // Every budget starts again on the 1st, so a later purchase has that month's money.
    const same = dayKey(on).slice(0, 7) === dayKey(now).slice(0, 7);
    const has = same ? Math.round(categoryState(c, l.spends, now).left) : c.limit;
    facts.push({ amount: Math.abs(has - spend), is: has - spend < 0 ? 'over' : 'left', of: c.id }, { amount: Math.abs(has), is: has < 0 ? 'over' : 'left', of: c.id });
    lines.push(`The ${partOf(c.id, ctx)} budget ${same ? `has ${has < 0 ? `nothing left, it is ${rupees(-has)} over` : `${rupees(has)} left this month`}` : `starts again with ${rupees(has)} in that month`}. With this ${has - spend < 0 ? `it would be ${rupees(spend - has)} over` : `${rupees(has - spend)} stays in it`}.`);
  } else if (l.categories.length && !n) { const m = monthState(l.categories, l.spends, now); facts.push({ amount: Math.abs(Math.round(m.left)), is: m.left < 0 ? 'over' : 'left', of: ALL }); lines.push(`Another thing than what is free: this month's budgets have ${m.left < 0 ? `nothing left, they are ${rupees(-m.left)} over` : `${rupees(m.left)} left`} in all.`); }
  if (unnamed.length) lines.push(`Not counted as subscriptions: ${listed(unnamed.map((x) => { add(x.u.amount, 'bill'); return `${x.name} ${rupees(x.u.amount)}`; }))}. What ${unnamed.length > 1 ? 'they are for isn\'t known, so they stay' : 'it is for isn\'t known, so it stays'} in the sum.`);
  for (const m of strange) lines.push(m.many ? `Nothing was taken off for ${m.said}, because it can be ${listed(m.many.map((x) => x.name)).replace(/ and (?!.* and )/, ' or ')}. They have to say which.` : `Nothing was taken off for ${m.said}: it is no budget of theirs, and nothing they pay every month.`);
  if (a.get && !gets) lines.push(`The ${rupees(a.get)} they may get back isn't counted, because no day for it was said.`);
  // Those until the day they named stand in the first line already.
  const aside = !then ? due(ends[n]) : n > 1 ? [] : n ? due(ends[1], ends[0]) : asked && verdict.startsWith('RESULT') ? due(ends[0], new Date(+on + 1)) : due(ends[0]);
  for (const x of [...aside, ...due(ends[0])]) facts.push({ amount: x.amount, is: 'bill', of: x.of });
  if (aside.length) lines.push(`${then ? `Kept aside for already, to be paid ${till(n)}` : `To be paid ${till(n)}, ${rupees(add(total(aside), 'bill'))} in all`}: ${rows(aside)}.`);
  if (spend !== undefined) facts.push({ amount: spend, is: 'target', of: 'wish' });
  // "What do I do now" wants a way through, and not the gap once more. So does whoever can't pay all that is due.
  const asks = WHAT_NOW.test(ctx.heard);
  const way = (asks && d.home && d.home.free < 0) || falls(d) ? wayThrough(ctx, d, add, approved ? { on, amount: spend! } : undefined) : '';
  if (way && asks && spend === undefined) verdict = [way.replace('What can be done', 'RESULT, what can be done'), verdict].filter(Boolean).join('\n');
  else if (way) lines.push(way);
  if (first && !a.pay_on && (moves || varies)) lines.push(`Their last pays: ${listed(paid.map((x) => { add(x.amount, 'pay'); return `${rupees(x.amount)} on ${day(x.at)}`; }))}. So ${moves ? 'its day' : 'its amount'}${moves && varies ? ' and its amount aren\'t' : ' isn\'t'} sure.`);
  return { text: [verdict, supposed.length > 0 && `Supposed: ${listed(supposed)}.`, ...lines].filter(Boolean).map((x) => `${(x as string)[0].toUpperCase()}${(x as string).slice(1)}`).join('\n') || 'Nothing about the days ahead is known yet.', facts, ...(then && { value: Math.round(then.free.free) }) };
}
/** "My SIP", "the Navi one", "subscriptions": the payment it is, by its name or by what it is. */
const SORT_OF: Partial<Record<RepeatIs, RegExp>> = { invest: /\b(?:sips?|invest\w*|mutual funds?)\b/i, plan: /\bsubscriptions?\b/i, rent: /\brent\b/i, insurance: /\b(?:insurance|premium|policy)\b/i, loan: /\b(?:emis?|loans?)\b/i };
const SORTS = /^(?:sips?|invest\w*|mutual|funds?|subscriptions?|rent|insurance|premiums?|polic(?:y|ies)|emis?|loans?|the|all|every|and|autopay|payments?)$/;
type Goes = { u: Upcoming; name: string; is: RepeatIs };
/** Its whole name first, then what it is, and a word of its name only when no other payment has that too. */
function whichOf(said: string, goes: Goes[]): { is: Goes[]; many?: Goes[] } {
  const words = (s: string) => s.toLowerCase().split(/[^\p{L}\p{M}\p{N}_]+/u).filter(Boolean);
  const has = (all: string, one: string) => ` ${words(all).join(' ')} `.includes(` ${words(one).join(' ')} `);
  const whole = goes.filter((x) => has(said, x.name));
  if (whole.length) return { is: whole.filter((x) => !whole.some((y) => y.name.length > x.name.length && has(y.name, x.name))) };
  const own = (s: string) => words(s).filter((w) => w.length > 2 && !SORTS.test(w));
  const [his, sort] = [own(said), goes.filter((x) => SORT_OF[x.is]?.test(said))];
  if (!his.length) return { is: sort };
  const near = goes.filter((x) => his.some((w) => own(x.name).includes(w)));
  const both = near.filter((x) => sort.includes(x));
  const found = both.length ? both : near;
  return found.length > 1 ? { is: [], many: found } : { is: found };
}

/**
 * The way through when the bank doesn't reach for all that is due: the smallest amounts that keep a bill in order first, then what
 * stays on a credit record, then the home, each only when the money for it is there on its day.
 */
const RANK: (RepeatIs | 'card')[] = ['card', 'loan', 'insurance', 'bills', 'rent', 'person'];
type Paid = { on: Date; amount: number };
/** What the bank has left after these payments, on the day it has the least. */
function least(d: Days, paid: Paid[], from = d.today): number {
  const days = [...paid.map((x) => x.on), from].filter((x) => x >= from);
  return Math.min(...days.map((x) => d.bank(x) - total(paid.filter((p) => p.on <= x))));
}
const onDay = (d: Days, x: { on: Date }) => (x.on < d.today ? d.today : x.on);
/** Whether a payment before the next pay finds too little in the bank. */
function falls(d: Days): boolean {
  if (d.accounts.inBank === undefined || d.accounts.reading) return false;
  const all = d.due(d.pays[0] ?? d.ends[0]);
  return all.length > 0 && least(d, all.map((x) => ({ on: onDay(d, x), amount: x.amount }))) < 0;
}
function wayThrough(ctx: ToolCtx, d: Days, add: (amount: number, is: Fact['is']) => number, buys?: Paid): string {
  const { accounts: a, pays: [first], today } = d;
  if (a.inBank === undefined || a.reading) return '';
  const named = (all: Out[]) => all.map((x) => dueOf(x, ctx));
  const due = named(d.due(first ?? d.ends[0]));
  const must = due.filter((x) => RANK.includes(x.is)).sort((x, y) => RANK.indexOf(x.is) - RANK.indexOf(y.is) || +x.on - +y.on);
  const [waits, open] = [due.filter((x) => x.is === 'invest' || x.is === 'plan'), due.filter((x) => x.is === 'other')];
  const has = Math.round(a.inBank);
  const comes = d.gets && d.gets.on < (first ?? d.ends[0]) ? ` and the ${rupees(d.gets.amount)} that comes on ${day(d.gets.on)}` : '';
  const there = `${has > 0 ? `the ${rupees(has)} in the bank` : has < 0 ? `the bank ${rupees(-has)} below zero` : 'nothing in the bank'}${comes}`;
  const end = `${waits.length ? ` Can wait or stop: ${waits.map((x) => `${x.name} ${rupees(x.amount)}`).join('; ')}.` : ''}${open.length ? ` Only they know whether these can wait: ${open.map((x) => `${x.name} ${rupees(x.amount)}`).join('; ')}.` : ''} No new loan for it.`;
  const left = (paid: Paid[]) => { const n = has + (comes ? d.gets!.amount : 0) - total(paid); return n > 0 ? `${rupees(add(n, 'stays'))} is left for food and travel` : 'nothing is left for food and travel'; };
  if (!must.length) {
    const next = first && d.ends[1] ? named(d.due(d.ends[1])).filter((x) => x.on >= first && RANK.includes(x.is)).slice(0, 4) : [];
    return `What can be done, in this order: 1. nothing that can't wait is due ${first ? `before the pay on ${day(first)}` : 'now'}, ${has > 0 || comes ? `so ${there} is for food and travel` : `and with ${there} nothing can be paid from it`}, and what they choose themselves waits; 2. ${first ? `on ${day(first)}, when the pay comes` : 'when money comes'}, put aside first what is due after it${next.length ? `: ${rows(next)}` : ''}.${end}`;
  }
  const ins = [...(comes ? [d.gets!.on] : []), ...(first ? [first] : [])];
  const fits = (paid: Paid[], x: Paid) => least(d, [...paid, x], x.on) >= 0;
  // What they buy is one of the payments, and what falls due is paid beside it.
  const own = buys ? [buys] : [];
  const [pays, cant]: [(Paid & { x: Due })[], Due[]] = [[], []];
  for (const x of must) { const one = { x, on: onDay(d, x), amount: x.least ?? x.amount }; if (fits([...own, ...pays], one)) pays.push(one); else cant.push(x); }
  // What a card still wants, and whatever didn't fit, on the first day that has the money for it.
  const paid: Paid[] = [...own, ...pays];
  const when = (x: Paid) => [onDay(d, x), ...ins.filter((i) => i > x.on)].find((on) => fits(paid, { on, amount: x.amount }));
  const later = cant.map((x) => { const on = ins.filter((i) => i > onDay(d, x)).find((i) => fits(paid, { on: i, amount: x.amount })); if (on) paid.push({ on, amount: x.amount }); return { x, on }; });
  const steps: { on: Date; text: string }[] = later.map(({ x, on }) => ({ on: today, text: `${x.name} ${rupees(x.amount)} ${x.undated ? '(its day isn\'t known)' : x.on < today ? `that was due on ${day(x.on)}` : `on ${day(x.on)}`} doesn't fit${x.least ? `, and not even its minimum of ${rupees(x.least)}: ${rupees(add(Math.max(1, -least(d, [...own, ...pays, { on: onDay(d, x), amount: x.least }], onDay(d, x))), 'short'))} is missing for that` : ''}: ask now for ${on ? `time until ${+on === +first ? `the pay on ${day(on)}` : day(on)}, or to take a part of it` : 'time or smaller parts, because no money for it is known to come'}` }));
  for (const p of pays.sort((x, y) => +x.on - +y.on)) {
    const rest = p.x.amount - p.amount;
    const on = rest > 0 ? when({ on: p.on, amount: rest }) : undefined;
    if (on) paid.push({ on, amount: rest });
    const whole = !rest || +(on ?? 0) === +p.on;
    steps.push({ on: p.on, text: `${whole ? `${p.x.name} ${rupees(p.x.amount)}` : `at least the minimum of the ${p.x.name}, ${rupees(p.amount)}`}, ${p.x.undated ? 'its day isn\'t known' : p.x.on < today ? `today, because it was due on ${day(p.x.on)}` : `on ${day(p.x.on)}`}` });
    if (!whole) steps.push({ on: on ?? new Date(8.64e15), text: `the rest of the ${p.x.name}, ${rupees(add(rest, 'bill'))}, ${on ? `on ${day(on)}, when the ${+on === +(first ?? 0) ? 'pay' : 'money'} comes, because it costs interest until then` : 'has no money that is known to come: ask the bank to turn it into smaller parts, because it costs interest'}` });
  }
  const soon = paid.filter((x) => !first || x.on < first);
  if (buys && soon.includes(buys)) steps.push({ on: buys.on, text: `what they buy, ${rupees(buys.amount)}, on ${day(buys.on)}` });
  if (!cant.length && !steps.some((x) => x.text.startsWith('the rest'))) return `What can be done, in this order: ${there} covers what has to be paid (${rows(must.sort((x, y) => +x.on - +y.on))})${soon.some((x) => x === buys) ? ` and the ${rupees(buys!.amount)} they spend` : ''}. Put that aside first. Then ${left(soon)}${first ? ` until the pay on ${day(first)}` : ''}, so everything they choose themselves waits.${end}`;
  return `What can be done with ${there}, in this order: ${steps.map((x, i) => ({ ...x, i })).sort((x, y) => +x.on - +y.on || (+x.on === +today ? Number(/^ask|doesn't fit/.test(x.text)) - Number(/doesn't fit/.test(y.text)) : 0) || x.i - y.i).map((x, i) => `${i + 1}. ${x.text}`).join('; ')}. After the payments that fit, ${left(soon)}.${end}`;
}
export const ahead: Tool = { working: (_, lang) => agentCopy[lang].working.bank, run: async (a: AheadArgs, ctx) => aheadText(a, ctx) };

export type MonthArgs = { pay?: number; everyday?: number; /** A budget with another limit than it has: "groceries at 9,000 only". */ budget?: string; limit?: number; save?: number; extra?: number; what?: string; months?: number };
const CALLED: Record<string, string> = { plan: 'subscriptions', loan: 'loans and EMIs', rent: 'rent', insurance: 'insurance', invest: 'investing', bills: 'phone, internet and other bills', person: 'to people, every month', other: 'other regular payments' };
const EVERY_MONTH = /\b(?:(?:per|a|each|every) month|monthly|emis?|rent|subscriptions?|sips?)\b/i;
const ONE_TIME = /\b(?:one[- ]?(?:time|off)|once(?! (?:a|per|each|every) month)|single)\b/i;
/** Whether the extra comes back every month, by its own words: its name and what stands beside its amount. Beside something saved every month the rest of the question speaks of that. */
function everyMonth({ extra, save, what = '' }: MonthArgs, heard: string): boolean {
  const beside = heard.split(/[;?!]|[.,](?!\d)|\b(?:and|plus|then|but|aur)\b/i).filter((x) => { const said = saidPrices(x); return said.includes(extra ?? 0) && !(save && said.includes(save)); }).join(' ');
  const own = `${what} ${beside || save ? beside : heard}`;
  return EVERY_MONTH.test(own) && !ONE_TIME.test(own);
}
export function monthText(a: MonthArgs, ctx: ToolCtx): Made {
  const { l, now } = ctx;
  const own = usualPay(l.told ?? [], l.profile?.monthlyPay ?? 0, now) || undefined;
  const pay = a.pay ?? own;
  const facts: Fact[] = [];
  const add = (amount: number, is: Fact['is'], of = 'month') => { facts.push({ amount: Math.round(Math.abs(amount)), is, of }); return amount; };
  const lines: string[] = [];
  const { paid, varies } = payMoves(ctx);
  // Whatever comes back every month leaves by itself, also when a budget holds it, such as rent. Everyday spending is all the rest.
  const all: { is: RepeatIs; cost: number; name: string }[] = running(l.spends, now, l.choices).map((u) => ({ is: repeatIs(u, l), cost: monthlyCost([u]), name: payee(u, ctx) }));
  const rent = rentUnseen(l, now);
  if (rent) all.push({ is: 'rent', cost: rent, name: 'as they told it' });
  const regular = Math.round(all.reduce((n, x) => n + x.cost, 0));
  const parts = everyday(l, now) ?? [];
  const usually = everyday(l, now) && parts.reduce((n, p) => n + p.usual, 0);
  const c = a.budget && a.limit ? l.categories.find((x) => x.id === a.budget || partOf(x.id, ctx).toLowerCase() === a.budget!.toLowerCase()) : undefined;
  if (a.budget && a.limit && !c) return failed(`There is no budget "${a.budget}". There are ${l.categories.map((x) => x.id).join(', ')}.`);
  const its = c && parts.find((p) => p.id === c.id)?.usual;
  const live = a.everyday ?? (c && usually !== undefined ? usually - (its ?? 0) + a.limit! : usually);
  const [save, extra] = [a.save ?? 0, a.extra ?? 0];
  const before = regular + save + extra;
  const leaves = [regular ? `${rupees(regular)} leaves by itself` : 'nothing is known to leave by itself', save && `${rupees(save)} is put aside`, extra && `${rupees(extra)} goes for ${a.what ?? 'the extra'}`].filter(Boolean) as string[];
  const unknown = 'What everyday spending takes isn\'t known, because no whole month was seen';
  if (a.pay && own && Math.round(own) !== a.pay) { add(a.pay - own, 'diff'); lines.push(`${a.save || a.everyday ? '' : 'RESULT: '}${rupees(a.pay)} a month is ${rupees(Math.abs(a.pay - own))} ${a.pay > own ? 'more' : 'less'} than their pay now, ${rupees(own)}.`); }
  if (c) {
    const limit = add(a.limit!, 'limit', c.id), less = c.limit - limit, spent = Math.round(categoryState(c, l.spends, now).spent);
    add(c.limit, 'limit', c.id); add(less, 'diff', c.id); add(spent, 'spent', c.id); if (its !== undefined) { add(its, 'usual', c.id); add(its - limit, 'diff', c.id); }
    lines.push(`RESULT: with ${partOf(c.id, ctx)} at ${rupees(limit)}, ${less === 0 ? 'nothing changes, that is its limit now' : `its limit is ${rupees(Math.abs(less))} a month ${less > 0 ? 'lower' : 'higher'} than the ${rupees(c.limit)} it has now`}. ${its === undefined ? '' : `It usually takes ${rupees(its)}, so ${its > limit ? `${rupees(its - limit)} less has to be spent on it, and that much more stays in the month` : 'it fits what they usually spend'}. `}This month ${rupees(spent)} went on it so far.`);
  }
  const rest = pay === undefined || live === undefined ? undefined : pay - before - live;
  if (pay === undefined) lines.push(live === undefined ? `RESULT: what a month needs can't be told yet. ${unknown}. By what is known ${listed(leaves)}. They can say what they live on and how much comes in.` : `RESULT: ${rupees(before + live)} is needed for the month. Their pay isn't known, so what stays can't be told. They can say how much comes in.`);
  else {
    const there = pay - before;
    add(pay, 'pay'); add(there, there < 0 ? 'short' : 'stays'); add(there, 'free');
    lines.push(`RESULT: ${a.everyday !== undefined && rest !== undefined && !c ? (rest < 0 ? 'no, it doesn\'t fit: ' : 'yes, it fits: ') : ''}${rupees(pay)} comes in${!a.pay && varies ? `, if it is like the middle one of the last (${listed(paid.map((x) => rupees(add(x.amount, 'pay'))))})` : ''}. ${listed(leaves).replace(/^n/, 'N')}, so ${there < 0 ? `${rupees(-there)} is missing before any everyday spending` : `${rupees(there)} is there to live on`}.`);
    if (rest === undefined) lines.push(`${unknown}, so what stays can't be told. They can say what they live on.`);
    else {
      add(rest, rest < 0 ? 'short' : 'stays');
      const own_ = a.everyday !== undefined && !c ? lines.pop() : undefined;
      if (there >= 0 || save) lines.push(`${own_ ? `${own_} ` : ''}${a.everyday || c ? `With ${rupees(live!)} for everyday spending${c ? ` in all, ${partOf(c.id, ctx)} at ${rupees(a.limit!)} in it,` : ''}` : `Everyday spending is usually ${rupees(live!)}, so with that`} ${rest < 0 ? `${rupees(-rest)} is missing` : `${rupees(rest)} stays${save ? ' on top of what is put aside' : ', and that is the most that can be saved in the month'}`}.`);
      if (a.months) {
        const again = everyMonth(a, ctx.heard);
        const over = add(rest * a.months + (again ? 0 : extra * (a.months - 1)), rest < 0 ? 'short' : 'stays', 'months');
        if (save) add(save * a.months, 'saved', 'months');
        lines.push(`Over ${a.months} months${extra ? `, with the ${rupees(extra)} paid ${again ? 'in each' : 'once'}` : ''}: ${over < 0 ? `${rupees(-over)} is missing` : `${rupees(over)} stays`}${save ? `, and ${rupees(save * a.months)} is put aside` : ''}.`);
      }
    }
  }
  // What they would put aside goes to the goal that is needed first, and what that one doesn't need to the next.
  let pot = save;
  const goals = save && hasGoal(l.goal) ? goalsNow(l, now).filter(({ goal, g }) => g.left > 0 && !goal.paused) : [];
  goals.forEach(({ goal, g }, i) => {
    const each = i === goals.length - 1 ? pot : Math.min(pot, g.monthly);
    pot -= each;
    add(g.left, 'to_go');
    const by = `Its day is ${day(g.by)} ${g.by.getFullYear()}`;
    if (!each) { lines.push(`Nothing of it is left for ${goal.name}, where ${rupees(g.left)} is still to go${g.fed ? ` and a regular payment brings ${rupees(add(g.fed, 'monthly'))} a month` : ''}.`); return; }
    const on = reachedWith({ ...l, goal }, g.left, each + (g.fed ?? 0), now, Math.min(each, g.now ?? 0));
    const intime = dayKey(on) <= dayKey(g.by);
    add(each, 'monthly'); add(g.monthly, 'monthly'); if (g.fed) add(g.fed, 'monthly');
    lines.push(`${rupees(each)} of it a month${g.fed ? `, with the ${rupees(g.fed)} a regular payment brings already,` : ''} brings the ${rupees(g.left)} still to go for ${goal.name} ${paid.length || l.payday ? 'by the pay of' : 'around'} ${day(on)} ${on.getFullYear()}. ${by}, so ${rest === undefined || rest < 0 ? `it would be ${intime ? 'on time, but' : 'late, and'} ${rest === undefined ? 'whether the month has that much isn\'t known' : 'the month doesn\'t have that much'}` : intime ? 'it is on time' : `${rupees(add(Math.max(1, g.monthly - each), 'monthly'))} a month is missing for that`}.`);
  });
  add(regular, 'monthly', 'regular'); if (live !== undefined) { add(live, 'usual', 'everyday'); add(before + live, 'monthly', 'month'); } if (usually !== undefined) add(usually, 'usual', 'everyday');
  const kinds = [...new Set(all.map((x) => x.is))].map((is) => { const of = all.filter((x) => x.is === is); return { is, of, cost: Math.round(of.reduce((n, x) => n + x.cost, 0)) }; }).sort((x, y) => y.cost - x.cost);
  if (kinds.length) lines.push(`Leaves by itself: ${kinds.map((k) => { add(k.cost, 'monthly', k.is); return `${CALLED[k.is]} ${rupees(k.cost)}${k.of.length > 1 ? ` (${k.of.slice(0, 5).map((x) => { add(x.cost, 'monthly', k.is); return `${x.name} ${rupees(x.cost)}`; }).join(', ')})` : ` (${k.of[0].name})`}`; }).join('; ')}.`);
  if (parts.length) lines.push(`Usual everyday spending by part, for limits: ${parts.slice(0, 8).map((p) => { add(p.usual, 'usual', p.id); const c = l.categories.find((x) => x.id === p.id); if (c) add(c.limit, 'limit', p.id); return `${partOf(p.id, ctx)} ${rupees(p.usual)}${c ? ` (its limit is ${rupees(c.limit)})` : ''}`; }).join('; ')}.`);
  return { text: lines.join('\n'), facts, ...(rest !== undefined && { value: Math.round(rest) }) };
}
export const month: Tool = { working: (_, lang) => agentCopy[lang].working.bank, run: async (a: MonthArgs, ctx) => monthText(a, ctx) };
