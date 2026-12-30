import { insightsOf } from '../../brain/insights/index.ts';
import { chargesOf } from '../../brain/insights/look.ts';
import { nextMonth, repeatIs, tillPayday, type RepeatIs } from '../../brain/nextMonth.ts';
import { CHOSEN, chosenIn, isOneOff, middleOf } from '../../brain/habits.ts';
import { asOf } from '../../core/days.ts';
import { waysFor, waysOf, waysTotal, YOUNG, type Way } from '../../brain/ways.ts';
import { minimumAdds } from '../../core/accounts.ts';
import { bankOf, isCard } from '../../core/banks.ts';
import { accountsNow, FRESH_BALANCE } from '../../core/accounts.ts';
import { bookOf, groupOf, isSpent, monthOf, type Entry } from '../../core/book.ts';
import { longDate, monthName, rupees, shortDate } from '../../core/format.ts';
import { cardFor, cardOf, cardsRest } from '../../core/cards.ts';
import { placeOf, type Kind } from '../../core/merchants.ts';
import { canAdd, goalsNow, goalState, type GoalState } from '../../core/goal.ts';
import { categoryState, dayKey, hasGoal, monthState, validLimits } from '../../core/money.ts';
import { moneyNow, rentWaits } from '../../core/moneyNow.ts';
import { monthsOf } from '../../core/months.ts';
import type { MonthPlan } from '../../core/plan.ts';
import { nthPayday, paydays, usualPay } from '../../core/pay.ts';
import { reachedOn, withMore } from '../../core/whatIf.ts';
import { monthlyCost, monthlyTotal, running, type Every, type Upcoming } from '../../core/repeats.ts';
import { insightWords } from '../../i18n/insights.ts';
import { partName } from '../../i18n/screen.ts';
import { spelled } from '../../core/when.ts';
import { wayWords } from '../../i18n/ways.ts';
import { agentCopy } from '../../i18n/agent.ts';
import { asksSave } from '../../services/asked.ts';
import { guessCategory, saidPrices } from '../../services/parse.ts';
import { namesIn, payeeOf, type ToolCtx } from './context.ts';
import { outsideBudgets, type Fact } from './meaning.ts';

/**
 * What the model reads about their money, beyond single payments. It never does sums, so everything a good answer would say is
 * here in words: what is left, what comes first, what a usual month leaves and what a change would keep.
 */

const EN = 'en-IN';
export const day = (d: Date | string) => shortDate(typeof d === 'string' ? new Date(d.length === 10 ? `${d}T00:00:00` : d) : d, EN);
const sum = (all: number[]) => all.reduce((n, x) => n + x, 0);
const tens = (n: number) => Math.round(n / 10) * 10;
export const joined = (all: (string | false | undefined)[]) => all.filter(Boolean).join('\n');
export const listed = (all: string[]) => (all.length < 2 ? all.join('') : `${all.slice(0, -1).join(', ')} and ${all.at(-1)}`);
/** A bank by its name alone: the digits of an account stay on the phone. */
export const bank = (account: string) => bankOf(account).replace(/[^\p{L}]*\d[\d\s]*$/u, '').trim() || 'The bank';
export const partOf = (id: string, ctx: ToolCtx) => partName({ key: id, name: '', amount: 0, count: 0, ids: [] }, 'budget', ctx.l, namesIn(ctx));

const IS: Record<RepeatIs, string> = {
  plan: 'a plan they can stop', loan: 'a loan, has to be paid', invest: 'investing, their own money growing', insurance: 'insurance, better kept',
  bills: 'a bill, has to be paid', rent: 'rent, has to be paid', person: 'money to a person', other: 'a regular payment, nobody knows what for',
};
const EVERY: Record<Every, string> = { week: 'a week', month: 'a month', quarter: 'every three months', year: 'a year' };
export const payee = (u: Upcoming, ctx: ToolCtx) => { const last = chargesOf(u, ctx.l.spends).at(-1); return last ? payeeOf(ctx, last.id) : u.merchant; };

/** The one worth thinking about first. */
function costly(plans: Upcoming[], ctx: ToolCtx): string {
  const [top] = [...plans].sort((a, b) => monthlyCost([b]) - monthlyCost([a]));
  return `Stopping ${payee(top, ctx)} keeps the most: ${rupees(monthlyCost([top]))} a month, so ${rupees(monthlyCost([top]) * 12)} a year. Decide before it renews on ${day(top.on)}.`;
}
/** Every regular payment by what it is for. Plans come first, because only those are a choice. */
export function repeatsText(ctx: ToolCtx): string {
  const { l, now } = ctx;
  const all = running(l.spends, now, l.choices).map((u) => ({ u, is: repeatIs(u, l) }));
  if (!all.length) return 'Nothing comes back by itself every month, as far as their payments show.';
  const line = ({ u, is }: (typeof all)[number]) => `${payee(u, ctx)}, ${rupees(u.amount)} ${EVERY[u.every]}, next on ${day(u.on)}${is === 'plan' ? '' : ` (${IS[is]})`}`;
  const [plans, rest] = [all.filter((x) => x.is === 'plan'), all.filter((x) => x.is !== 'plan')];
  return joined([
    `${rupees(monthlyTotal(all.map((x) => x.u)))}: what all ${all.length} regular payments take in a usual month.`,
    plans.length ? `Subscriptions, ${plans.length} of them, ${rupees(monthlyTotal(plans.map((x) => x.u)))} a month together, each can be stopped: ${plans.map(line).join('; ')}. Whether they still use one is not known, only they can say. ${costly(plans.map((x) => x.u), ctx)}` : 'None of them is a subscription.',
    rest.length > 0 && `Not subscriptions: ${rest.map(line).join('; ')}.`,
  ]);
}

export function billsText(ctx: ToolCtx): { text: string; value: number } {
  const { l, now } = ctx;
  const all = running(l.spends, now, l.choices);
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  const line = (u: Upcoming) => `${payee(u, ctx)}, ${rupees(u.amount)}, on ${day(u.on)} (${IS[repeatIs(u, l)]})`;
  const [soon, later] = [all.filter((u) => u.on < end), all.filter((u) => u.on >= end && u.inDays <= 45)];
  const value = sum(soon.map((u) => u.amount));
  const accounts = accountsNow(l.told ?? [], l.spends, now);
  const cards = cardLines(ctx);
  return { value, text: joined([
    soon.length ? `${rupees(value)}: regular payments still due this month. ${soon.map(line).join('; ')}.` : 'No regular payment is due any more this month.',
    later.length > 0 && `${rupees(sum(later.map((u) => u.amount)))} after that: ${later.map(line).join('; ')}.`,
    accounts.reading && READING, accounts.uncertainCard && 'The card bill is unknown and excluded.',
    cards.length > 0 && `Cards are not in those sums. ${cards.join(' ')}`,
  ]) };
}

/** What the budgets still allow this month. What is spare in the bank after them is another question. */
export const STILL = /\bhow much (?:room|space)\b|\bhow much more can (?:i|we)\b|\bkitni jagah\b|\b(?:aur|abhi) kitn\w* (?:\w+ ){0,4}(?:kar|le|kharch|mangwa|kha) ?sak\w*|(?:और|अब) कितन.*(?:कर|ले|मँगवा|खा) सक|कितनी जगह|किती जागा|(?:अजून|आणखी) किती.*(?:करू|घेऊ|मागवू|खाऊ) शक|\bkitn\w* (?:\w+ ){0,2}(?:use|istemal) kar sak\w*|कितन.*इस्तेमाल कर सक|किती.*वापरू शक|\bhow much (?:more |else |money |of (?:that|it|this) )?(?:can|could|may|should) (?:i|we) (?:(?:still|safely|actually|really) )*spend\b|\b(?:left|remaining|safe) to spend\b|\bkitn[aei]\b.*\bkharch kar\w* sakt[aei]\b|\bkiti\b.*\bkharch kar\w* shak\w*|कितन.*खर्च कर सक|किती.*खर्च कर(?:ू|ु) शक/i;

/** Every budget, those that are over first, and what no budget covers. */
export function budgetsText(ctx: ToolCtx): string {
  const { l, now } = ctx;
  if (!validLimits(l.categories)) return 'A budget limit is invalid, so the remaining allowance is unknown.';
  const all = l.categories.map((c) => ({ c, ...categoryState(c, l.spends, now) })).sort((a, b) => a.left - b.left);
  const over = all.filter((x) => x.left < 0);
  const near = all.find((x) => x.left >= 0);
  const m = monthState(l.categories, l.spends, now);
  const outside = outsideBudgets(l, now);
  if (!all.length) return 'They have no budgets yet, so no limit or remaining allowance is known.';
  const extra = STILL.test(ctx.heard) ? moneyNow({ ...l, told: l.told ?? [] }, now, l.choices).free?.free : undefined;
  return joined([
    STILL.test(ctx.heard) && extra !== undefined && extra >= 0 && m.left > 0 && `${rupees(m.left)}: what they can still spend this month, after the bills. Say this first.${extra > 0 ? ` The ${rupees(extra)} that is extra in the bank comes on top of it and is there to save. Neither one includes the other.` : ''}`,
    over.length ? `${over.length} of ${all.length} budgets ${over.length === 1 ? 'is' : 'are'} over, by ${rupees(-sum(over.map((x) => x.left)))}${over.length > 1 ? ' together' : ''}.` : `${rupees(0)} over budget: none of the ${all.length} budgets is over. ${rupees(m.left)} is left in all of them together.`,
    `${all.map((x) => `${partOf(x.c.id, ctx)}: ${rupees(x.spent - (x.planned ?? 0))} spent of ${rupees(x.c.limit)}, ${x.planned ? `${rupees(x.planned)} planned, ` : ''}${rupees(Math.abs(x.left))} ${x.left < 0 ? 'over' : 'left'}`).join('; ')}.`,
    near && all.length > 1 && `Closest to its limit without being over: ${partOf(near.c.id, ctx)}, with ${rupees(near.left)} left.`,
    outside > 0 && `${rupees(outside)} went on things that have no budget at all. That is not over any budget.`,
  ]);
}

export const cardName = (account: string) => { const name = bank(account); return /card$/i.test(name) ? name : `${name} card`; };
/** What they spend on, whether or not it has a budget: food, health, money to people. By its id, with the name it has in the app. */
export function groupsOf(ctx: ToolCtx): Map<string, string> {
  const ids = [...ctx.l.categories.map((c) => c.id), ...bookOf(ctx.l.spends).rows.flatMap((e) => (isSpent(e) ? [groupOf(e, ctx.l.categories)] : []))];
  return new Map([...new Set(ids)].map((id) => [id, partOf(id, ctx)]));
}
/** A bank and its card share a name, so each is always said with what it is. */
export const accountName = (account: string) => (isCard(account) ? cardName(account) : /bank/i.test(bank(account)) ? bank(account) : `${bank(account)} bank account`);
/** A bill whose day has passed. Whether it was paid some other way nobody can see, so both are said. */
export const lateBill = (b: { left: number; due: string; least?: number }, now: Date) => `of ${rupees(b.left)}${b.least ? `, minimum ${rupees(b.least)},` : ''} was due on ${day(b.due)}, ${Math.round((Date.parse(dayKey(now)) - Date.parse(b.due)) / 86_400_000)} days ago, and no payment for it was seen. If it isn't paid, it is paid today, because a late fee and interest are added. If it is, nothing more is needed`;
/** Why a bank's balance isn't known, so that nobody has to make up a reason. */
export function whyQuiet({ l, now }: Pick<ToolCtx, 'l' | 'now'>, accounts: string[]): string {
  const why = accounts.map((account) => {
    const last = (l.told ?? []).filter((r) => r.kind === 'balance' && r.account === account && Date.parse(r.at) <= +now).sort((a, b) => b.at.localeCompare(a.at))[0];
    return `${bank(account)}: ${!last ? 'its messages come, for payments and pay, but none of them says a balance' : +now - Date.parse(last.at) > FRESH_BALANCE ? `the last one it told is from ${day(last.at)}, too old to count on` : 'its last messages don\'t add up to one balance'}`;
  });
  return `Why it isn't known: ${why.join('; ')}. Nothing is being read now, and waiting changes nothing. The bank's own app, an ATM or the passbook shows today's balance. They tap "Your bank" on Home and add it once, and it is counted on from there.`;
}
export function cardLines({ l, now }: ToolCtx, cards = moneyNow({ ...l, told: l.told ?? [] }, now, l.choices).accounts.cards): string[] {
  return cards.map((k) => {
    if (!k.billed) return `${cardName(k.account)}: ${rupees(k.since)} bought this month. No bill for it was seen in their messages, so what is due on it isn't known. The card's own app shows it.`;
    const since = k.bill ? k.owed - k.bill.left : 0;
    const next = since > 0 ? `. ${rupees(since)} was bought after that bill and comes in the next one, so ${rupees(k.owed)} is owed on it in all` : '';
    if (k.bill && k.bill.due < dayKey(now)) return `${cardName(k.account)}: a bill ${lateBill(k.bill, now)}${next}.`;
    const more = k.bill && minimumAdds(k.bill);
    return `${cardName(k.account)}: ${k.bill ? `a bill of ${rupees(k.bill.left)} is due on ${day(k.bill.due)}${k.bill.least ? `, minimum ${rupees(k.bill.least)}${more ? `. Paying all of it by then adds no interest. Paying only the minimum leaves ${rupees(k.bill.left - k.bill.least)} of the bill to pay and adds about ${rupees(more)} of interest a month. Paid after that and by ${day(dayKey(new Date(+new Date(`${k.bill.due}T00:00:00`) + GRACE * 86_400_000)))}, it only takes interest. Paid later still, a late fee comes on top and it is reported as late` : ''}` : ''}${next}` : k.owed > 0 ? `no bill is waiting now. ${rupees(k.owed)} was bought since the last one and comes in the next` : 'nothing is owed on it, no bill is waiting'}.`;
  });
}
/** What the bank has against what leaves before the next pay. */
function tillPayText(ctx: ToolCtx): string | undefined {
  const { l, now } = ctx;
  const t = tillPayday(l, now);
  if (!t) return undefined;
  const due = [...t.bills.map((b) => `${bank(b.account)} card bill ${rupees(b.left)} on ${day(b.due)}`), ...t.repeats.map((u) => `${payee(u, ctx)} ${rupees(u.amount)} on ${day(u.on)}`)];
  return `Until payday, ${longDate(t.on, EN)}: ${due.length ? due.join('; ') : 'no bill and no regular payment is due before it'}. ${t.there < 0 ? `It doesn't last till payday: ${rupees(-t.there)} is missing after the ${rupees(t.budgets)} the budgets still need` : `It lasts till payday, and after everything that has a job ${rupees(t.there)} is free`}.`;
}
const WHEN_SHORT = 'When spending less can\'t close the gap: food, rent and bills come first, ask the lender for a smaller EMI or more time before the due date, pay at least the minimum on a card, and take no new loan.';
/** What a bank holds, in words. A minus is easily lost on the way to an answer, and then a debt sounds like money. */
export const held = (n: number) => (n < 0 ? `${rupees(-n)} overdrawn, so there is no money in it` : rupees(n));
const READING = 'Their bank emails are still being read from the beginning, so what the bank has and what the cards owe is not known yet, and an amount said earlier in this conversation may be wrong. Say so plainly, give no amount for either, and ask them to try again in a few minutes.';
/** What the banks and cards said, with every step of a sum, so that nothing in it has to be guessed. */
export function moneyText(of: 'bank' | 'card' | 'free', ctx: ToolCtx): string {
  const { l, now } = ctx;
  const { accounts: a, free: f } = moneyNow({ ...l, told: l.told ?? [] }, now, l.choices);
  if (a.reading) return READING;
  const cards = cardLines(ctx);
  const missing = a.quiet.length ? ` Not counted, because the current balance is unknown: ${a.quiet.map(bank).join(', ')}. ${whyQuiet(ctx, a.quiet)}` : '';
  const old = a.stale ? `A balance from ${day(a.stale)} ${new Date(a.stale).getFullYear()} is too old to use today. ` : '';
  const balance = (n: number) => n < 0 ? `The bank is below zero: ${held(n)}. Say "overdrawn" or "below zero" with that amount` : `${rupees(n)} in the bank now`;
  const banks = a.inBank === undefined
    ? `${old}${a.banks.map((b) => `${bank(b.account)}: ${balance(b.amount)}.`).join(' ')} What all their banks hold together is not known.${missing}`
    : `${balance(a.inBank)}: ${a.banks.map((b) => `${bank(b.account)} ${held(b.amount)}${b.worked ? ` now, from its message of ${day(b.at)} and what came and went since` : `, as told on ${day(b.at)}`}`).join('; ')}.`;
  if (a.uncertainCard) return joined([of !== 'card' && banks, 'The card bill is out of date or inconsistent. What is owed and what is free are unknown. Ask for the latest statement.']);
  if (of === 'card' && a.settled) cards.push(...a.settled.map((k) => `${cardName(k.account)}: the bill is paid, nothing outstanding.`));
  if (of === 'card') return cards.length ? joined([...cards, a.inBank !== undefined && `In the bank now: ${held(a.inBank)}.`]) : 'No card balance is known from their messages.';
  if (!f || (a.inBank === undefined && of === 'bank')) return joined([banks, f && f.free >= 0 ? `Of what is known, at least ${rupees(f.free)} is free.` : 'So what is free is not known either.', !a.quiet.length && 'They can add today\'s balance once, under "Your bank" on Home.', ...cards, of === 'free' && !withoutPay(ctx.heard) && usualText(ctx)]);
  const till = tillPayText(ctx);
  if (of === 'bank') return joined([banks, HOW_LONG.test(ctx.heard) && lastsText(ctx), till, ...cards]);
  const next = monthName(new Date(now.getFullYear(), now.getMonth() + 1, 1), EN);
  const order = f.free < 0 ? orderText(ctx) : undefined;
  return joined([
    f.free === 0 ? '₹0 is free. Nothing is left to save after setting money aside.' : f.free < 0 ? `${rupees(-f.free)} short: the bank has less than what is owed on cards, what leaves before the next pay and the budgets need.${order?.fits ? '' : ` ${WHEN_SHORT}`}` : `${rupees(f.free)} is free to save now: it's what stays after their bills${[', the budgets', f.cushion && `the ${rupees(f.cushion)} they always keep`, f.goal && `their goal wallets`].filter(Boolean).join(', ')}, all taken out already. It is free to use: it can be saved, or carried into ${next} and spent.`,
    `How: ${held(f.bank)} in the bank, less ${rupees(f.card)} owed on cards, ${rupees(f.coming)} of regular payments that leave before the next pay, ${rupees(f.budgets)} the budgets still need${f.cushion ? `, ${rupees(f.cushion)} they always keep in the bank` : ''}${f.goal ? `, ${rupees(f.goal)} in the virtual wallets for their goals` : ''}.`,
    order?.text,
    a.inBank === undefined && `${missing.trim()} What is there comes on top.`,
    HOW_LONG.test(ctx.heard) && lastsText(ctx), till, ...cards, !withoutPay(ctx.heard) && usualText(ctx),
  ]);
}

/** "How long will my money last?" in any of their words. */
export const HOW_LONG = /\bhow (?:long|many (?:months|days|weeks))\b|\blasts?\b|\bkitn[ei] (?:din|mah?in\w*|der)\b|\bkab tak\b|\bkiti (?:divas|mahin\w*)\b|कितने (?:दिन|महीन)|कब तक|किती (?:दिवस|महिन)|कधीपर्यंत/i;
const WHOLE_MONTH = 30;
/** Worked out here, because a model that divides money by a month adds what is free to the bank it lies in. */
function lastsText({ l, now }: ToolCtx): string | undefined {
  const [n, { accounts: a, free: f }] = [nextMonth(l, now), moneyNow({ ...l, told: l.told ?? [] }, now, l.choices)];
  const usual = n && n.usual + n.apart;
  if (!usual || !f || a.reading || a.inBank === undefined) return undefined;
  const days = Math.floor(((a.inBank - f.card - f.coming) / usual) * WHOLE_MONTH);
  if (days < 1) return 'How long the bank lasts without pay: not at all, because what is owed on cards and what is due take all of it.';
  const [months, rest] = [Math.floor(days / WHOLE_MONTH), days % WHOLE_MONTH];
  const said = [months && `${months} month${months === 1 ? '' : 's'}`, rest && `${rest} day${rest === 1 ? '' : 's'}`].filter(Boolean).join(' and ');
  return `How long the bank lasts without pay: about ${said}, when a month takes what a usual one does, after what is owed on cards and what is due before the next pay.`;
}
/** One line on what a usual month leaves. */
function usualText({ l, now }: ToolCtx): string | undefined {
  const n = nextMonth(l, now);
  if (!n) return undefined;
  const name = monthName(n.at, EN);
  if (n.over === undefined) return `${name}, if it goes like a usual month: everyday spending ${rupees(n.usual)}${n.apart ? ` and ${rupees(n.apart)} of regular payments` : ''}. Their pay is not known, so nobody can say what stays over. Ask them for it.`;
  const how = `pay ${rupees(n.pay!)}, less ${rupees(n.usual)} of everyday spending${n.apart ? ` and ${rupees(n.apart)} of regular payments` : ''}`;
  return n.over < 0 ? `A usual month is ${rupees(-n.over)} short: ${how}. ${name} starts that way too, before anything new is added, and a new EMI makes it worse.` : `${name}, if it goes like a usual month: ${how}. ${rupees(n.over)} of that month's pay stays over.`;
}

type Change = { kind: Kind; text: string; /** The change alone, with what it keeps. */ step: string; keeps: number; amount: number; /** What one payment of it usually costs. */ each: number; what: string; budget: string };
/** What they choose most, the largest first, and what a little less of each would keep. A plan for a month its pay doesn't cover needs more than a little. */
export function changesOf(ctx: ToolCtx, plan?: { short: boolean }, most = 4): Change[] {
  const { l, now } = ctx;
  // A month that has just begun shows no habit yet, so the one before it speaks.
  const young = now.getDate() <= YOUNG;
  const at = young ? asOf(1, now) : now;
  const when = young ? `in ${monthName(at, EN)}` : 'so far this month';
  const ways = waysOf(l, now);
  const hard = plan?.short;
  return CHOSEN.flatMap((kind): Change[] => {
    const mine = chosenIn(l, at, kind);
    if (mine.length < 2) return [];
    const amount = Math.round(sum(mine.map((e) => e.s.amount)));
    const what = partName({ key: kind, name: '', kind, amount, count: 0, ids: [] }, 'reason', l, namesIn(ctx));
    const way = ways.find((w) => (w.kind === 'habit' && w.facts.of === kind) || (w.kind === 'cabs' && kind === 'cab'));
    const each = middleOf(mine.map((e) => e.s.amount));
    const half = tens(each * Math.floor(mine.length / 2));
    // Groceries left out of one order are bought in another, so nothing is promised for them.
    const halve = hard && kind !== 'quick' && way?.kind !== 'cabs' && half > (way?.saves ?? 0);
    const keeps = halve ? half : way?.saves ?? 0;
    const keep = plan ? (halve ? 'Try half as many' : way ? wayWords(way, EN).title : '')
      : kind === 'quick' ? 'These are things they need, so the change is fewer and larger orders. It saves the fee each order carries, and how much that is isn\'t known'
      : halve ? `Half as many keep about ${rupees(half)} a month`
        : way ? `${wayWords(way, EN).title} keeps about ${rupees(keeps)} a month${half > keeps ? `, half as many about ${rupees(half)}` : ''}` : '';
    return [{ kind, what, amount, keeps, each, step: halve ? `Half as many keep about ${rupees(half)} a month` : way ? `${wayWords(way, EN).title} keeps about ${rupees(keeps)} a month` : '', budget: groupOf(mine[0], l.categories), text: `${what}${kind === 'quick' ? ', groceries and small things, not meals' : kind === 'eating_out' ? ', delivery not counted' : ''}: ${rupees(amount)} ${when} in ${mine.length}, usually about ${rupees(Math.round(each))} each (${topOf(mine)})${keep && `. ${keep}`}` }];
  }).sort((a, b) => b.amount - a.amount).slice(0, most);
}
/** Single large purchases of this month, which explain it and don't come back by themselves. */
function largeOnes({ l, now }: ToolCtx): string | undefined {
  const rows = (bookOf(l.spends).months.get(monthOf(now)) ?? []).filter((e) => e.ts <= +now && isSpent(e) && e.kind && CHOSEN.includes(e.kind));
  const large = CHOSEN.flatMap((kind) => { const mine = rows.filter((e) => e.kind === kind); const usual = middleOf(mine.map((e) => e.s.amount)); return mine.length > 1 ? mine.filter((e) => isOneOff(e, usual)) : []; });
  return large.length ? `Single large purchases this month, not a habit: ${large.slice(0, 3).map((e) => `${e.name} ${rupees(e.s.amount)} on ${day(e.day)}`).join('; ')}.` : undefined;
}
function topOf(rows: Entry[]): string {
  const places = new Map<string, { name: string; n: number; count: number }>();
  for (const e of rows) { const p = places.get(e.key) ?? { name: e.name, n: 0, count: 0 }; p.n += e.s.amount; p.count++; places.set(e.key, p); }
  return [...places.values()].sort((a, b) => b.n - a.n).slice(0, 2).map((p) => `${p.name} ${rupees(p.n)} in ${p.count}`).join(', ');
}
/** "I want to save 10,000 a month": what a usual month leaves, what the changes add, and what is still to find. */
function targetText(want: number, ways: Way[], ctx: ToolCtx): string {
  const { l, now } = ctx;
  const n = nextMonth(l, now);
  const over = n?.over;
  const keeps = waysTotal(ways);
  const free = Math.max(0, moneyNow({ ...l, told: l.told ?? [] }, now, l.choices).free?.free ?? 0);
  const gap = want - keeps - (over ?? 0);
  return joined([
    !n ? `They want to save ${rupees(want)} a month. No whole month was seen, so what a usual month leaves is unknown.` : over === undefined ? `They want to save ${rupees(want)} a month. These changes keep ${rupees(keeps)} of it${keeps < want ? `, so ${rupees(want - keeps)} a month has to come from their pay, which is not known. Ask them for it` : ', which is enough'}.`
      : `They want to save ${rupees(want)} a month. A usual month leaves ${over === 0 ? 'nothing' : over > 0 ? `${rupees(over)} of their pay` : `nothing: it is ${rupees(-over)} short`}, and these changes keep ${rupees(keeps)}. ${gap > 0 ? `${rupees(gap)} a month is still to find` : 'Together that is enough'}.`,
    ...([...ways].sort((a, b) => b.saves - a.saves).slice(0, 1).filter((w) => w.saves < want).map((w) => `The largest of them alone keeps ${rupees(w.saves)} of the ${rupees(want)}, so one change by itself is not enough: ${rupees(want - w.saves)} would come from the pay.`)),
    free >= want && `What is extra in the bank would cover ${Math.floor(free / want) === 1 ? 'one month' : `${Math.floor(free / want)} months`} of ${rupees(want)} already.`,
  ]);
}
/** "1 lakh in a year" and "30,000 in 6 months" are amounts for that long. Without a time, it is a month's. */
function monthsFor(heard: string): number {
  const t = spelled(heard);
  const [, years] = /(?:(\d{1,2})\s+)?(?:years?\b|saal\b|varsh\w*|साल|वर्ष)/i.exec(t) ?? [];
  if (years !== undefined || /\byear\b|\bsaal\b|\bvarsh|साल|वर्ष/i.test(t)) return 12 * (Number(years) || 1);
  return Number(/(\d{1,2})\s*(?:months?\b|mahin\w*|महीन|महिन)/i.exec(t)?.[1]) || 1;
}
/** Everything the phone can stand behind when they ask how to save. */
export function waysText(ctx: ToolCtx): string {
  const { l, now, lang } = ctx;
  const changes = changesOf(ctx);
  const ways = waysFor(l, now, guessCategory(ctx.heard, l.categories));
  const seen = insightsOf(l, now).filter((x) => ['month', 'baskets', 'fees', 'priceUp', 'price_up', 'double'].includes(x.kind)).slice(0, 3).map((x) => insightWords(x, EN));
  const { free: f } = moneyNow({ ...l, told: l.told ?? [] }, now, l.choices);
  const whole = WANTS.test(ctx.heard) ? saidPrices(ctx.heard).find((x) => x >= 100) : undefined;
  const months = monthsFor(ctx.heard);
  const target = whole && Math.ceil(whole / months);
  return joined([
    f && f.free > 0 && `${rupees(f.free)} could go to savings today, because it is extra in the bank after everything that is due. That is once. The changes below keep money every month. Say both.`,
    ways.length > 0 && `${rupees(waysTotal(ways))}: what they could keep each month with all of these: ${ways.map((w) => { const { title, why } = wayWords(w, lang); return `"${title}" ${rupees(w.saves)} (${why.replace(/[.।]$/, '')})`; }).join('; ')}. ${asksSave(ctx.heard) ? 'They stand as rows under your words already, so write no list. Say the sum, then which one to start with and why, in two or three sentences.' : 'Say the sum, then every one of them as a row, with its name as it is written here: "a week" and "a month" belong to it.'}`,
    target !== undefined && months > 1 && `${rupees(whole!)} in ${months} months is ${rupees(target)} a month.`,
    target !== undefined && targetText(target, ways, ctx),
    changes.length ? `What they choose themselves, the largest first: ${changes.map((x) => x.text).join('. ')}.` : l.spends.length ? 'No habit stands out that could simply shrink.' : 'No payment is known here yet, so no habit can be named. Say that, and that it shows as soon as payments come in.',
    largeOnes(ctx),
    unplacedText(ctx),
    seen.length > 0 && `Noticed: ${seen.map((x) => [x.title, x.note].filter(Boolean).join('. ')).join(' ')}`,
  ]);
}

// Omitted means read the question. An explicitly unknown pay must never fall back to the usual salary.
type Pay = [] | [pay: number | undefined];
function proposal(ctx: ToolCtx, scenario: Pay) {
  const { l, now } = ctx;
  const usual = nextMonth(l, now);
  if (!usual) return undefined;
  const amount = scenario.length ? scenario[0] : withoutPay(ctx.heard) || ctx.talk?.noPay ? 0 : usual.pay;
  const pay = amount !== undefined && Number.isFinite(amount) && amount >= 0 ? amount : undefined;
  const over = pay === undefined ? undefined : pay - usual.usual - usual.apart;
  const n = { ...usual, pay, over };
  const best = changesOf(ctx, { short: over !== undefined && over < 0 }).filter((x) => x.keeps).sort((a, b) => b.keeps - a.keeps).slice(0, 2);
  const budgets = l.categories.flatMap((c) => {
    const usual = n.parts.find((x) => x.id === c.id)?.usual ?? 0;
    const limit = Math.floor((usual - sum(best.filter((x) => x.budget === c.id).map((x) => x.keeps))) / 100) * 100;
    return limit > 0 ? [{ id: c.id, usual, limit }] : [];
  }).sort((a, b) => b.limit - a.limit);
  const loose = n.parts.filter((x) => !budgets.some((b) => b.id === x.id));
  const anyway = n.apart + n.usual - sum(budgets.map((x) => x.usual));
  const plan: MonthPlan = {
    month: dayKey(n.at).slice(0, 7), budgets, anyway, anywayOf: [...n.apartOf.map((x) => ({ id: x.is as string, usual: x.amount })), ...loose].sort((a, b) => b.usual - a.usual).map((x) => x.id),
    ...(pay !== undefined && { pay, stays: pay - anyway - sum(budgets.map((x) => x.limit)) }),
  };
  return { n, plan, best: best.filter((x) => budgets.some((b) => b.id === x.budget)) };
}

/** The same month with half as many of their largest habits, beside the plan it makes stricter. */
export function stricterPlan(ctx: ToolCtx) {
  const one = proposal(ctx, []);
  if (one?.plan.stays === undefined || one.plan.pay === undefined) return undefined;
  const cuts = changesOf(ctx, { short: true }).filter((x) => x.keeps).sort((a, b) => b.keeps - a.keeps).slice(0, 3);
  const budgets = one.plan.budgets.map((b) => ({ id: b.id, was: b.limit, limit: Math.min(b.limit, Math.max(Math.ceil((b.usual * 0.4) / 100) * 100, Math.floor((b.usual - sum(cuts.filter((x) => x.budget === b.id).map((x) => x.keeps))) / 100) * 100)) }));
  const stays = one.plan.pay - one.plan.anyway - sum(budgets.map((b) => b.limit));
  return stays > one.plan.stays ? { first: one.plan.stays, plan: { budgets, stays }, cuts: cuts.filter((x) => budgets.some((b) => b.id === x.budget && b.limit < b.was)) } : undefined;
}
/** The limits on the card are also the limits the person can set. */
export function monthPlan(ctx: ToolCtx, ...scenario: Pay): MonthPlan | undefined {
  return proposal(ctx, scenario)?.plan;
}

/** "What if I earn nothing next month?" Their usual pay must not stand in the answer. */
const NO_PAY = /\b(?:got|get|getting|am|be) (?:fired|laid off|sacked|let go)\b|\blaid off\b|\blayoffs?\b|\b(?:naukri|job) (?:chali|chhoot|chhut|gayi|geli)\w*|\b(?:no|without|zero|lose|lost|losing)\b[^.?!]{0,20}\b(?:pay|salary|income|job|earnings?)\b|\b(?:don'?t|do not|didn'?t|won'?t|not|earn|get)\b[^.?!]{0,16}\b(?:earn|get paid|nothing)\b|\b(?:salary|pagaa?r|income|kamai|tankhwah|naukri)\b[^.?!]{0,16}\b(?:nahi\w*|na(?!\W*$)|band|chali|nah?i)\b|\b(?:nahi\w*|na)\b[^.?!]{0,8}\bkama\w*|\bkama\w*[^.?!]{0,8}\bnahi\w*|(?:सैलरी|तनख़?्वाह|कमाई|पगार|नौकरी|नोकरी|इनकम)[^।.?!]{0,16}(?:नहीं|नाही|बंद|न )|(?:नहीं|नाही)[^।.?!]{0,8}कमा|कमा[^।.?!]{0,10}(?:नहीं|नाही)/i;
const ZERO_PAY = /\b(?:salary|income|pay|earn)\s+(?:(?:is|was|of|becomes?)\s+)?(?:zero\b|₹?0\b(?![.,]\d))/i;
export const withoutPay = (heard: string) => NO_PAY.test(heard) || ZERO_PAY.test(heard);
/** Next month as the last whole ones went, part by part, with the gap and what could close it. */
const WANTS = /\bsav(?:e|ing)\b|\bbacha\w*|\bvacha?v\w*|बचा|बचत|वाचव/i;
export function nextMonthText(ctx: ToolCtx, ...scenario: Pay): string {
  const { l, now } = ctx;
  const result = proposal(ctx, scenario);
  if (!result) return "No whole month was seen yet, so next month can't be told.";
  const { n, plan, best } = result;
  const none = n.pay === 0;
  const name = monthName(n.at, EN);
  // Rounding a limit down asks for a little more restraint. Quote that cut, never the unrounded suggestion.
  const kept = sum(plan.budgets.map((b) => b.usual - b.limit));
  const { accounts: a } = moneyNow({ ...l, told: l.told ?? [] }, now, l.choices);
  const least = a.cards.find((k) => k.bill?.due === a.next?.due)?.bill?.least;
  const stoppable = sum(n.apartOf.filter((x) => x.is === 'plan').map((x) => x.amount));
  const limits = validLimits(l.categories) && l.categories.map((c) => `${partOf(c.id, ctx)} ${rupees(c.limit)}`).join(', ');
  const want = WANTS.test(ctx.heard) ? saidPrices(ctx.heard).find((x) => x >= 100) : undefined;
  return joined([
    !none && plan.stays !== undefined && `${rupees(Math.abs(plan.stays))} ${plan.stays < 0 ? 'is still missing' : 'stays'} in ${name} with the plan drawn under your words. For a plan, say this first.`,
    !none && plan.stays !== undefined && `How the plan makes that: ${rupees(n.pay!)} of pay, less ${rupees(plan.anyway)} that goes anyway, less ${rupees(sum(plan.budgets.map((b) => b.limit)))} for the budgets.`,
    want !== undefined && plan.stays !== undefined && (plan.stays >= want ? `They want to save ${rupees(want)}, and this plan leaves that.` : `They want to save ${rupees(want)}. This plan is ${rupees(want - plan.stays)} away from it, so say that too.`),
    none ? `They ask about a ${name} with no pay at all. ${lastsText(ctx) ? `Say this first: ${lastsText(ctx)} ` : ''}${rupees(n.usual + n.apart)} goes out in a usual month, and all of it would have to come from the bank. ${lastsText(ctx) ? 'Never' : 'Say this amount first, and never'} count their usual pay.${a.reading || a.inBank === undefined ? ' What the bank has is not known yet, so say that too.' : ''}`
      : n.over === undefined ? `${rupees(n.usual + n.apart)}: what ${name} takes if it goes like a usual month. Their pay is not known, so nobody can say what stays over. Ask them for it.`
      : n.over < 0 ? `${rupees(-n.over)} is missing in ${name} if it goes like a usual month, without the plan: pay ${rupees(n.pay!)}, against ${rupees(n.usual)} of everyday spending${n.apart ? ` and ${rupees(n.apart)} that leaves by itself` : ''}.` : `${rupees(n.over)} stays over in ${name} if it goes like a usual month, without the plan: pay ${rupees(n.pay!)}, against ${rupees(n.usual + n.apart)} going out.`,
    !none && HOW_LONG.test(ctx.heard) && lastsText(ctx),
    none && plan.stays !== undefined && `With the smaller limits of the plan a month takes ${rupees(Math.abs(plan.stays))} instead, all of it from the bank.`,
    n.apartOf.length > 0 && `Leaves by itself: ${n.apartOf.map((x) => `${rupees(x.amount)} ${IS[x.is]}`).join('; ')}.`,
    `Everyday spending in a usual month, the average of ${n.of} whole month${n.of === 1 ? '' : 's'}: ${n.parts.map((x) => `${partOf(x.id, ctx)} ${rupees(x.usual)}`).join(', ')}. In all ${rupees(n.usual)}.`,
    plan.stays !== undefined && plan.stays < 0 && WHEN_SHORT,
    n.over !== undefined && n.over < 0 && unplacedText(ctx),
    a.next && `${rupees(a.next.left)} of card bill ${a.next.due < dayKey(now) ? 'was' : 'is'} due on ${day(a.next.due)}, for things already bought. ${a.inBank === undefined ? '' : `The bank has ${held(a.inBank)} now${a.inBank < a.next.left ? `, not enough to pay all of it${least && a.next.due >= dayKey(now) ? `. At least the minimum of ${rupees(least)} has to be paid by that day` : ''}` : ''}.`}`,
    best.length > 0 && `Ways to work towards those limits: ${best.map((x) => x.text).join('. ')}.`,
    plan.budgets.length > 0 && `The limits below mean ${rupees(kept)} less than a usual month in all, including the rounding down to whole hundreds. Count only these cuts.`,
    !(n.over !== undefined && n.over < 0) && unplacedText(ctx),
    plan.budgets.length > 0 && `The plan, with a button that starts it on 1 ${name}: ${rupees(plan.anyway)} goes anyway, then ${plan.budgets.map((x) => `${partOf(x.id, ctx)} ${rupees(x.limit)}, where a usual month takes ${rupees(x.usual)}, cut ${rupees(x.usual - x.limit)}`).join('; ')}.`,
    limits && `Their budgets now: ${limits}.`,
    none && !!lastsText(ctx) && !HOW_LONG.test(ctx.heard) && `Four short sentences: how long the bank lasts, then the first step today${stoppable ? `, which is to stop the subscriptions, ${rupees(stoppable)} a month` : ''}${a.next ? `, then the card bill of ${rupees(a.next.left)} kept aside` : ''}, then what they can cut. Don't compare one amount with another.`,
  ]);
}

/** The largest payees nobody has told us about. They can hide most of a month. */
function unplacedText(ctx: ToolCtx): string | undefined {
  const { l, now } = ctx;
  const rows = (bookOf(l.spends).months.get(monthOf(now)) ?? []).filter((e) => e.ts <= +now && isSpent(e) && groupOf(e, l.categories) === 'unsorted');
  const all = sum(rows.map((e) => e.s.amount));
  if (all < 1000) return undefined;
  const top = [...rows].sort((a, b) => b.s.amount - a.s.amount).slice(0, 2);
  return `${rupees(all)} this month went to payees the app can't place, the largest ${top.map((e) => `${rupees(e.s.amount)} on ${day(e.day)}${e.name === 'Unknown payee' ? ', where the bank named nobody' : ` to ${payeeOf(ctx, e.s.id)}`}`).join(' and ')}. Only they know what it was for, so it is worth asking them.`;
}

export const SMALL = 200;
/** The payments nobody notices one by one. */
export function smallText(ctx: ToolCtx): string {
  const { l, now } = ctx;
  const rows = (bookOf(l.spends).months.get(monthOf(now)) ?? []).filter((e) => isSpent(e) && e.ts <= +now);
  const small = rows.filter((e) => e.s.amount < SMALL);
  if (!small.length) return `No everyday payment under ${rupees(SMALL)} this month.`;
  const by = new Map<string, { id: string; n: number; count: number }>();
  for (const e of small) { const p = by.get(e.key) ?? { id: e.s.id, n: 0, count: 0 }; p.n += e.s.amount; p.count++; by.set(e.key, p); }
  const top = [...by.values()].sort((a, b) => b.n - a.n).slice(0, 4);
  return joined([
    `${rupees(sum(small.map((e) => e.s.amount)))}: what ${small.length} small everyday payments, each under ${rupees(SMALL)}, add up to from 1 to ${day(now)}. All ${rows.length} everyday payments together are ${rupees(sum(rows.map((e) => e.s.amount)))}.`,
    `Most of the small ones: ${top.map((p) => `${payeeOf(ctx, p.id)} ${rupees(p.n)} in ${p.count}`).join('; ')}.`,
  ]);
}

const KIND_OF: Record<string, Kind> = { food: 'food_app', groceries: 'grocery', shopping: 'online', travel: 'travel' };
/** Which of their own cards gives most back, by its name. Its digits stay on the phone. */
export function whichCard({ l, now, heard, lang }: ToolCtx, place = ''): { text: string; say: string } {
  const say = agentCopy[lang].whichCard;
  const amount = saidPrices(heard)[0];
  const at = placeOf(place) ? { place } : { kind: KIND_OF[guessCategory(place || heard, l.categories) ?? ''] };
  const pick = cardFor(l, now, { ...at, ...(amount && { amount }) });
  if (pick) return { text: pick.line, say: say.best(pick.name, pick.percent, pick.cap) };
  const rests = cardsRest(l, now, amount);
  if (rests === 'unknown') return { text: 'The current balance or card bill is unverified. Do not recommend a card.', say: say.none };
  if (rests === 'overdue') return { text: 'No card for this now: a card bill is past its day. Paying that comes first, because interest is more than any card gives back.', say: say.bill };
  if (rests === 'part_paid') return { text: 'No card for this now: a card bill is only partly paid, so every new purchase is charged interest from its first day. UPI or cash is better until it is paid.', say: say.bill };
  if (rests === 'bank') return { text: 'No card for this now: what the bank has is needed for what is owed on cards and for the payments that leave before the next pay. Buying on a card would only move it to the next bill.', say: say.bill };
  const cards = moneyNow({ ...l, told: l.told ?? [] }, now, l.choices).accounts.cards.map((k) => k.account);
  const unnamed = cards.filter((x) => !cardOf(l, x, now)).map(bank);
  if (unnamed.length) return { text: `They have a card from ${[...new Set(unnamed)].join(' and ')}, but which one it is isn't known, so nobody can say what it gives back. They can pick it once on the card page of the app.${cards.length > unnamed.length ? ' None of their other cards gives anything back there.' : ''}`, say: say.none };
  return { text: cards.length ? 'None of their own cards gives anything back there, so UPI is as good.' : 'No card of theirs was seen, so UPI is fine.', say: say.none };
}

const EXTRA = 5000;
/** How sure the wallet is, for the model. An old balance is never told as today's. */
const checkedText = (g: GoalState) => ({
  now: '', none: 'No bank balance is known, so nobody can say whether the bank still has it. They can add their balance once in the app.',
  old: `The last balance is from ${g.told ? longDate(new Date(g.told), EN) : 'some time ago'}, so what is there today is not known.`,
  part: `${rupees(g.away ?? 0)} went to another account of theirs whose balance is not known, so only a part can be checked.`,
})[g.checked];
const WHEN = /\bwhen\b|\bhow (?:long|soon|many (?:months|weeks))\b|\bkab\b|कब|कधी|कितने (?:दिन|महीने)/i;
const ON_TIME = /\b(?:on|in) time\b|\bwill i (?:reach|make|get|manage)\b|\bon track\b|\btime (?:pe|par|se)\b|\bpah?unch\w*|\bho (?:paa?yega|jaa?yega)\b|समय पर|वक़्त पर|टाइम पर|पहुँच|पूरा हो|वेळेत|वेळेवर|पोहोच|पूर्ण होईल/i;
/** The goal: what is really there, what gets them to it, and what putting in more would change. */
export function goalText({ l, now, heard }: ToolCtx): string {
  if (!hasGoal(l.goal)) return 'They have no goal yet. They can set one with a name, an amount and a date.';
  const g = goalState(l, now);
  const name = l.goal.name || 'the goal';
  const there = g.checked !== 'now' ? `For ${name}, ${rupees(g.paid)} paid and ${rupees(g.promised)} recorded in the virtual wallet. The wallet is unverified.` : `${rupees(g.saved)} of ${rupees(l.goal.target)} for ${name} is there: ${g.paid ? `${rupees(g.paid)} already paid for it and ` : ''}${rupees(g.wallet)} in its virtual wallet. That money stays in their bank and SpendIQ only keeps count of it.`;
  const from = ([['on paydays', g.from.pay], ['from what they skipped', g.from.skip], ['from free money', g.from.free], ['left over from a month', g.from.left], ['from before', g.from.had]] as const).filter(([, n]) => n > 0).map(([what, n]) => `${rupees(n)} ${what}`);
  const others = goalsNow(l, now).filter((x) => x.goal !== l.goal).map(({ goal, g }) => {
    const label = `Another goal of theirs, ${goal.name}`;
    if (g.checked !== 'now') return `${label}: ${rupees(g.paid)} paid, ${rupees(g.promised)} recorded in an unverified wallet.`;
    return `${label}: ${rupees(g.saved)} saved, ${rupees(g.left)} to go${goal.paused ? ', paused' : g.left && g.arrivesOn ? `, reached on ${longDate(g.arrivesOn, EN)} ${g.arrivesOn.getFullYear()}` : ''}.`;
  });
  const fed = !!g.fed && `A regular payment of theirs brings it ${rupees(g.fed)} every month by itself, besides what they put aside.`;
  if (l.goal.paused) return joined([`${name} is paused, so its money counts as free.`, there, ...others]);
  const short = g.short > 0 && g.checked === 'now' && `They put in ${rupees(g.promised)}, and ${rupees(g.short)} of it is needed for other things this month${g.took ? `, mostly ${'card' in g.took ? `the ${rupees(g.took.card)} on their card` : 'cushion' in g.took ? `the ${rupees(g.took.cushion)} they always want to keep in the bank` : 'budget' in g.took ? `the ${g.took.budget} budget, ${rupees(g.took.amount)} over` : `a payment of ${rupees(g.took.amount)}`}` : ''}. It fills again by itself when the bank has room.`;
  if (g.checked !== 'now') return joined([there, checkedText(g), 'Do not promise a finish date or say the goal is reached without a verified balance.', ...others]);
  if (!g.left) return joined([there, `${name} is reached.`, ...others]);
  const can = Math.min(canAdd(l, now), g.left);
  const said = saidPrices(heard).find((n) => n >= 100 && n < l.goal.target);
  const extra = said ?? Math.min(EXTRA, g.left);
  const on = g.arrivesOn;
  const date = (d: Date) => longDate(d, EN) + (d.getFullYear() === now.getFullYear() ? '' : ' ' + d.getFullYear());
  const passed = dayKey(g.by) < dayKey(now);
  const sooner = (d: Date) => { const n = on ? Math.round((+on - +d) / 86_400_000) : 0; return `${n} days sooner${n >= 14 ? `, about ${Math.round(n / 7)} weeks` : ''}`; };
  const [once, monthly] = on ? [reachedOn(g.left - extra, g.perDay, now), reachedOn(g.left, withMore(g.perDay, extra), now)] : [];
  return joined([
    there,
    from.length > 0 && `Of the ${rupees(sum(Object.values(g.from)))} originally set aside: ${from.join(', ')}.`,
    short,
    checkedText(g),
    ON_TIME.test(heard) && (g.fits && !passed ? `Say this first: yes, on time, because it takes ${rupees(g.monthly)} a month${g.leaves === undefined ? '' : ` and a usual month leaves ${rupees(Math.max(0, g.leaves))}`}.` : `Say this first: not on time as things are${on ? `, on ${date(on)}` : ''}.`),
    passed ? `Their target date, ${date(g.by)}, has passed. ${rupees(g.left)} is still to save.` : `${rupees(g.left)} is still to save, by ${date(g.by)}.`,
    passed ? (on ? `At ${rupees(g.each)} a month the new estimate is ${date(on)}.` : 'No new date is known.') : g.fits ? `${rupees(g.monthly)} a month gets them there on time, on ${date(g.by)}. That day is the answer to when.` : `That day needs ${rupees(g.monthly)} a month${g.leaves === undefined ? '' : `, and a usual month leaves ${rupees(Math.max(0, g.leaves))}`}. ${on ? `${WHEN.test(heard) && !ON_TIME.test(heard) ? 'Say this first' : 'So'}: at what a month leaves it is reached on ${date(on)}${g.leaves ? `, with ${rupees(g.leaves)} a month and not ${rupees(g.monthly)}` : ''}.` : 'At what a month leaves it is never reached.'}${g.smaller ? ` By their day ${rupees(g.smaller)} would fit.` : ''}`,
    can >= g.left ? `They can finish it today with all of it, and not with a part: ${rupees(Math.max(can, Math.floor(moneyNow({ ...l, told: l.told ?? [] }, now, l.choices).free?.free ?? can)))} is free in the bank now, and ${rupees(g.left)} is all that is still to save.` : can > 0 ? `${rupees(can)} is free now and can go in the virtual wallet, with one tap on the goal page.` : g.checked === 'now' && 'Nothing is free to add now.',
    // What isn't free is never offered, only worked out when they named it. "Will I make it?" needs a yes, and no second plan.
    !!once && (!!said || (can >= extra && !(ON_TIME.test(heard) && g.fits && !passed))) && extra < g.left && `${can >= g.left ? 'Or only a part of it: ' : ''}${rupees(extra)} put in only once, now, with the monthly saving as it is: ${rupees(g.left - extra)} left to save, reached on ${date(once)}, ${sooner(once)}.`,
    monthly && !!said && (g.leaves !== undefined && g.leaves < g.perDay * 30 + extra - 50 ? `${rupees(extra)} more every month, on top of that, is more than a usual month leaves. Give no day for it.` : `${rupees(extra)} more every month: reached on ${date(monthly)}, ${sooner(monthly)}.`),
    fed, ...others,
  ]);
}

/** The day the next pay comes, though how much it is may not be known. */
export const nextPayday = ({ l, now, heard, talk }: ToolCtx): Date | undefined => (talk?.noPay || withoutPay(heard) || (!l.payday && !paydays(l.told ?? [], now).length) ? undefined : nthPayday(1, l, now));
/** The pay that comes next, when they were really paid before or told us the day. */
export function nextPay(ctx: ToolCtx): { on: Date; amount: number } | undefined {
  const { l, now } = ctx;
  const on = nextPayday(ctx);
  const amount = on && usualPay(l.told ?? [], l.profile?.monthlyPay ?? 0, now);
  return on && amount ? { on, amount } : undefined;
}

/** RBI: a card is past due, and a late fee is due, only after more than three days. */
const GRACE = 3;
const asEmi = (name: string) => (/\bEMI$/i.test(name) ? name : `${name} EMI`);
/** What has to be paid, by its day, a late bill first, and whether the bank and the next pay reach. Undefined when the bank or a card isn't known. */
type Order = { text: string; fits: boolean; facts: Fact[]; /** What is due out of the next pay, and what the bank has to give before it. */ out: { what: string; amount: number }[]; least: number; /** The same in one breath, for an answer that is about more than this. */ short: string };
export function orderText(ctx: ToolCtx): Order | undefined {
  const { l, now } = ctx;
  const { accounts: a } = moneyNow({ ...l, told: l.told ?? [] }, now, l.choices);
  if (a.reading || a.inBank === undefined || a.uncertainCard) return undefined;
  const today = dayKey(now);
  const regular = running(l.spends, now, l.choices);
  const name = (u: (typeof regular)[number]) => payee(u, ctx);
  const isEmi = (u: (typeof regular)[number]) => repeatIs(u, l) === 'loan';
  const due = [
    ...a.cards.flatMap((k) => (k.bill ? [{ on: k.bill.due, what: `the ${bank(k.account).replace(/ card$/i, '')} card bill`, amount: k.bill.left, least: k.bill.least }] : [])),
    ...regular.filter(isEmi).map((u) => ({ on: dayKey(u.on), what: `the ${asEmi(name(u))}`, amount: u.amount, least: undefined })),
  ].sort((x, y) => x.on.localeCompare(y.on));
  if (!due.length) return undefined;
  const line = (x: (typeof due)[number]) => `${x.what}, ${rupees(x.amount)} ${x.on < today ? `that was due on ${day(x.on)}` : `on ${day(x.on)}`}`;
  const by = (x: (typeof due)[number]) => (x.on < today ? 'today' : `by ${day(x.on)}`);
  const pay = nextPay(ctx);
  const before = due.filter((x) => !pay || x.on < dayKey(pay.on));
  const after = due.filter((x) => !before.includes(x));
  // Rent and what else can't wait has the same money, and its day may come first.
  const home = [...regular.filter((u) => ['rent', 'insurance', 'bills', 'person'].includes(repeatIs(u, l)) && (!pay || dayKey(u.on) < dayKey(pay.on))).map((u) => ({ on: dayKey(u.on), what: `${name(u)}, ${rupees(u.amount)} on ${day(u.on)}`, amount: u.amount })), ...[rentWaits(l, now)].filter(Boolean).map((amount) => ({ on: today, what: `rent, ${rupees(amount)}`, amount }))];
  const everything = listed([...due.map((x) => ({ on: x.on, what: line(x) })), ...home].sort((x, y) => x.on.localeCompare(y.on)).map((x) => x.what));
  const kept = sum(home.map((x) => x.amount));
  const has = a.inBank - kept - sum(before.map((x) => x.amount));
  const early = !(before.length + home.length) || has >= 0;
  const fits = early && (!after.length || (!!pay && has + pay.amount >= sum(after.map((x) => x.amount))));
  const loose = regular.filter((u) => ['invest', 'plan'].includes(repeatIs(u, l))).slice(0, 3);
  const waits = loose.length > 0 && `Can wait or stop: ${loose.map((u) => `${name(u)} ${rupees(u.amount)}${repeatIs(u, l) === 'invest' ? ', which may skip a month' : ''}`).join('; ')}.`;
  const facts: Fact[] = [{ amount: sum(after.map((x) => x.amount)), is: 'bill', of: 'due' }, { amount: sum(due.map((x) => x.amount)), is: 'bill', of: 'due' }];
  const out = after.map((x) => ({ what: line(x), amount: x.amount }));
  const least = kept + sum(before.map((x) => x.amount));
  const also = home.length > 0 && `${rupees(kept)} of the bank is for what can't wait before that: ${listed(home.map((x) => x.what))}.`;
  const same = !!pay && after.some((x) => x.on === dayKey(pay.on));
  if (kept) facts.push({ amount: kept, is: 'bill', of: 'home' });
  const aside = pay && after.length ? `on ${day(pay.on)}, when pay comes, ${rupees(sum(after.map((x) => x.amount)))} aside for ${listed(after.map((x) => x.what))}` : '';
  if (fits && pay && after.length) return { fits, facts, out, least, short: aside, text: joined([
    `Say this first: ${after[0].what} first, ${rupees(after[0].amount)} on ${day(after[0].on)}${after.length > 1 ? `, then ${listed(after.slice(1).map(line))}` : ''}. Their pay, usually ${rupees(pay.amount)}, comes ${same ? 'on the very day of the first' : `before ${after.length > 1 ? 'all of these' : 'it'}`}, on ${day(pay.on)}, so ${after.length > 1 ? 'all of it' : 'the whole of it'} can be paid from that pay. Nobody needs more time or a minimum payment then.`,
    before.length > 0 && `Before that day the bank pays ${listed(before.map(line))}.`,
    also,
    `Until ${day(pay.on)} ${a.inBank > 0 ? `the ${rupees(a.inBank)} in the bank is for food, travel and what leaves by itself` : 'nothing is there to spend, so only food and what can\'t wait'}. The step: on ${day(pay.on)}, put ${rupees(sum(after.map((x) => x.amount)))} aside for these before anything else.`,
    waits,
  ]) };
  if (fits) return { fits, facts, out, least, short: `the bank covers ${everything}`, text: `The bank covers what has to be paid: ${everything}.` };
  // The card falls before the pay that covers it: the least on its day, and the rest as soon as pay is there.
  const cardsNow = before.filter((x) => x.least);
  const leastNow = kept + sum(cardsNow.map((x) => x.least!)) + sum(before.filter((x) => !x.least).map((x) => x.amount));
  if (pay && !early && cardsNow.length && a.inBank >= leastNow && has + pay.amount >= sum(after.map((x) => x.amount))) {
    const rest = sum(cardsNow.map((x) => x.amount - x.least!));
    const [onPay, all] = [sum(after.map((x) => x.amount)), rest + sum(after.map((x) => x.amount))];
    const late = Math.round((+new Date(`${dayKey(pay.on)}T00:00:00`) - Math.min(...cardsNow.map((x) => +new Date(`${x.on}T00:00:00`)))) / 86_400_000);
    return { fits: true, least: leastNow, short: `${by(cardsNow[0])} the minimum, ${listed(cardsNow.map((x) => `${rupees(x.least!)} of ${x.what}`))}, and on ${day(pay.on)}, when pay comes, the rest of it, ${rupees(rest)}${onPay ? `, and ${rupees(onPay)} aside for ${listed(after.map((x) => x.what))}` : ''}`, out: [{ what: `the rest of ${listed(cardsNow.map((x) => x.what))}, ${rupees(rest)}`, amount: rest }, ...out], facts: [{ amount: all, is: 'bill', of: 'payday' }, { amount: rest, is: 'bill', of: 'card:rest' }, { amount: rest, is: 'owed', of: 'card:rest' }, ...facts, { amount: leastNow, is: 'minimum' }], text: joined([
      `Say this first: their pay, usually ${rupees(pay.amount)}, comes on ${day(pay.on)} and covers what is due. Only ${listed(before.map(line))} ${before.length > 1 ? 'fall' : 'falls'} before it, and the bank has ${rupees(a.inBank)}.`,
      also,
      `The plan, in this order: 1. ${by(cardsNow[0])} at least the minimum, ${listed(cardsNow.map((x) => `${rupees(x.least!)} of ${x.what}`))}, from what is in the bank; 2. on ${day(pay.on)} the rest of it, ${rupees(rest)}, as soon as pay is there${late <= GRACE ? `. That is ${late} day${late === 1 ? '' : 's'} after its day, and a card is reported late or charged a late fee only after more than three, so what it costs is some interest` : ', because it costs interest until then'}${after.length ? `; 3. ${rupees(onPay)} of that pay aside for ${listed(after.map(line))}. No EMI needs more time, because that pay comes before ${after.length > 1 ? 'them' : 'it'}` : ''}.`,
      `Never tell them to put ${rupees(sum(before.map((x) => x.amount)))} aside now: the bank doesn't have it.`,
      waits,
    ]) };
  }
  const cards = due.filter((x) => x.least);
  const onCard = (x: (typeof due)[number]) => `at least the minimum of ${x.what}, ${rupees(x.least!)} ${by(x)}, and the rest of it ${pay ? `when pay comes on ${day(pay.on)}` : 'as soon as money comes'}, because it costs interest until then`;
  return { fits, facts, out, least, short: '', text: joined([
    !early && `The bank has ${a.inBank < 0 ? `nothing, it is ${rupees(-a.inBank)} below zero` : rupees(a.inBank)}, and ${rupees(least)} is due ${pay ? `before the pay on ${day(pay.on)}` : 'by then'}.`,
    `What to pay first when it doesn't reach for all: ${[
      ...cards.filter((x) => x.on < today).map(onCard),
      `food and rent${home.length ? `, with ${listed(home.map((x) => x.what))}` : ''}`,
      ...due.filter((x) => !x.least).map((x) => `${line(x)}, because a missed EMI stays on the credit record`),
      ...cards.filter((x) => x.on >= today).map(onCard),
    ].map((x, i) => `${i + 1}. ${x}`).join('; ')}.`,
    'Before a day that can\'t be kept, call and ask for more time. Take no new loan for it.',
    waits,
  ]) };
}

/** What they owe and in which order it goes: the answer to "a plan to get out of my loans", which is no plan of the budgets. */
export function loansOf({ l, now }: Pick<ToolCtx, 'l' | 'now'>) {
  const loans = running(l.spends, now, l.choices).filter((u) => repeatIs(u, l) === 'loan').sort((a, b) => +a.on - +b.on);
  const { accounts, free } = moneyNow({ ...l, told: l.told ?? [] }, now, l.choices);
  const bills = accounts.cards.flatMap((k) => (k.bill ? [k.bill] : [])).sort((a, b) => +new Date(a.due) - +new Date(b.due));
  return { loans, emi: sum(loans.map((u) => u.amount)), card: sum(bills.map((b) => b.left)), due: bills[0]?.due, free: free?.free };
}
export function loansText(ctx: ToolCtx): string {
  const { l, now } = ctx;
  const { loans, emi, free } = loansOf(ctx);
  const order = orderText(ctx);
  const cards = moneyNow({ ...l, told: l.told ?? [] }, now, l.choices).accounts.cards.flatMap((k) => (k.bill ? [{ on: k.bill.due, text: `${cardName(k.account)}, the whole bill, ${rupees(k.bill.left)} ${k.bill.due < dayKey(now) ? 'was due on' : 'by'} ${day(k.bill.due)}: a card costs the most in interest` }] : []));
  const steps = [...cards, ...loans.map((u) => ({ on: dayKey(u.on), text: `${asEmi(payee(u, ctx))}, ${rupees(u.amount)} on ${day(u.on)}, and every month on its day` }))].sort((a, b) => a.on.localeCompare(b.on)).map((x) => x.text);
  const [top] = changesOf(ctx).filter((x) => x.keeps).sort((a, b) => b.keeps - a.keeps);
  // When the month is short, the days before and after pay are the plan, and the way out comes after them.
  if (free !== undefined && free < 0 && order?.fits) return joined([
    `Say this first: ${loans.length > 1 ? 'one loan at a time, and no new one until they are gone' : 'no new loan, and what is extra goes to this one'}. ${loans.length ? `${rupees(emi)} a month goes to ${loans.length} loan${loans.length > 1 ? 's' : ''}: ${listed(loans.map((u) => `${payee(u, ctx)} ${rupees(u.amount)}`))}.` : ''}`,
    'Then the steps, as short rows:',
    `1. Now: ${order.short}.`,
    loans.length > 1 ? '2. Every EMI on its day, and whatever is extra to the loan with the highest rate. When one ends, its EMI goes onto the next, so each ends sooner than the one before.' : '2. Every EMI on its day, and whatever is extra goes to the loan.',
    top && `3. Where something extra comes from: ${top.text}.`,
    loans.length > 0 && 'How much of each loan is left and its rate are in no payment, and nor is any interest. After the steps, ask for those two in one short question.',
  ]);
  if (free !== undefined && free > 0 && steps.length) steps.push(`what is extra, ${rupees(free)} now after the card, the bills, the budgets and the goal: to the loan with the highest rate`);
  return joined([
    loans.length ? `EMIs: ${loans.length}, ${rupees(emi)} a month in all. ${loans.map((u) => `${payee(u, ctx)} ${rupees(u.amount)}, next on ${day(u.on)}`).join('; ')}.${cards.length ? ' A card bill is no EMI and isn\'t in that sum.' : ''}` : 'No loan payment is seen in their payments.',
    // A list of whole amounts is no plan for a bank that can't pay them.
    steps.length > 0 && !(order && !order.fits && free !== undefined && free < 0) && `When they ask for a plan to get out of them, in the order of the days, each as a row: ${steps.map((x, i) => `${i + 1}. ${x}`).join('; ')}.`,
    free === undefined ? 'What is in the bank is not known, so what is extra is not known.' : free === 0 ? 'Nothing is extra now.' : free < 0 && `Nothing is extra now: ${rupees(-free)} is missing.${order ? ` ${order.text}` : ` ${WHEN_SHORT}`}`,
    loans.length > 0 && 'How much of each loan is left and its rate are in no payment, and nor is any interest. After a plan, ask for those two in one short question.',
  ]);
}
const GIFTS = [101, 251, 501, 1100, 2100, 3100, 5100, 11_000];
export function giftRange({ l, now }: Pick<ToolCtx, 'l' | 'now'>): { from: number; to: number; fits: boolean } {
  const free = moneyNow({ ...l, told: l.told ?? [] }, now, l.choices).free?.free;
  const at = Math.max(1, GIFTS.findLastIndex((n) => n <= Math.max(0, free ?? 0) / 10));
  return { from: GIFTS[at - 1], to: GIFTS[at], fits: GIFTS[at] <= (free ?? 0) / 10 };
}
/** A present has no price of its own, so what is free now says how much is comfortable. */
export function giftText(ctx: ToolCtx): string {
  const free = moneyNow({ ...ctx.l, told: ctx.l.told ?? [] }, ctx.now, ctx.l.choices).free?.free;
  const { from, to, fits } = giftRange(ctx);
  if (free === undefined) return 'What is free in the bank is unknown. Do not suggest an amount as affordable.';
  if (free < to) return 'There is too little free to recommend a gift range. Do not suggest spending money that is already needed.';
  return joined([
    `A present that suits their month: ${rupees(from)} to ${rupees(to)}, the higher one for somebody close. ${rupees(free)} is free now${fits ? ', and even the higher one is at most about a tenth of it' : ''}.`,
    'Say this range as the answer, with no other amount for a present, then why it suits them. Nothing about the goal.',
  ]);
}
/** Crisil's Roti Rice Rate for November 2026: a vegetable thali ₹31.40, one with chicken ₹59.90. */
export const AT_HOME_COST = 'A plain meal cooked at home costs roughly ₹30 to ₹60 a plate. Name two or three simple dishes, such as dal and rice, vegetable khichdi, or egg bhurji with roti, then say that rough cost beside what one of their orders usually costs. Nothing about what they have at home.';

/** What a budget got in the last whole months, to say what is usual. */
export function usualFor(id: string, { l, now }: ToolCtx): string | undefined {
  const whole = monthsOf(l.spends, now, (s) => s.categoryId === id).filter((m) => m.whole).slice(0, 3);
  if (!whole.length) return undefined;
  return `A usual whole month: ${rupees(Math.round(sum(whole.map((m) => m.spent)) / whole.length))}.`;
}
/** The changes a worked answer tells of, with the names the check knows them by. */
export const stepFacts = (ctx: ToolCtx, text: string): Fact[] => changesOf(ctx).filter((c) => c.keeps > 0 && text.includes(c.text)).map((c) => ({ amount: c.keeps, is: 'keeps', of: c.kind === 'food_app' ? 'orders' : `habit:${c.kind}` }));
