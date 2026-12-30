import { agentCopy } from '../../../i18n/agent.ts';
import type { Made, Tool, ToolCtx } from '../context.ts';
import { goalsNow } from '../../../core/goal.ts';
import { rupees } from '../../../core/format.ts';
import { dayKey, hasGoal } from '../../../core/money.ts';
import { bookOf, groupOf, isSpent } from '../../../core/book.ts';
import { moneyNow } from '../../../core/moneyNow.ts';
import { monthlyCost, running } from '../../../core/repeats.ts';
import { repeatIs } from '../../../brain/nextMonth.ts';
import { waysFor, waysTotal } from '../../../brain/ways.ts';
import { wayWords } from '../../../i18n/ways.ts';
import { isCard } from '../../../core/banks.ts';
import { cardOf } from '../../../core/cards.ts';
import { bank, budgetsText, cardName, day, held, listed, partOf, payee } from '../facts.ts';
import type { Fact } from '../meaning.ts';
import { drawnFor, lookCard } from './look.ts';
import { dueRow, duesOf, sheetOf } from '../sheet.ts';
import type { TOPICS } from '../tools.ts';
import { status } from './status.ts';

/** How they stand at this moment, one matter at a time. Every figure comes from `sheet.ts`, so no two answers differ. */
export type ReadArgs = { topic: (typeof TOPICS)[number]; place?: string };
const LINES: Partial<Record<ReadArgs['topic'], RegExp>> = {
  bank: /^(?:bank|free|short)\b/, cards: /^cards?\b/, bills: /^(?:late|due|rent)\b/, pay: /^pay:/,
  regular: /^(?:subscriptions|loans and EMIs|rent|insurance|investing|phone, internet|to people|other regular)\b/, budgets: /^budgets:/, goals: /^goal\b/,
};
const FROM = { cut_back: 'ways', loans: 'loans', small_payments: 'small', best_card: 'which_card' } as const;

/** Each goal in a line: what is there, what is to go, what it takes a month and whether a usual month has that. */
export function goalLines(ctx: ToolCtx, facts: Fact[]): string[] {
  const { l, now } = ctx;
  if (!hasGoal(l.goal)) return ['They have no goal yet. They can set one with a name, an amount and a date.'];
  return named(goalsNow(l, now).map(({ goal, g }) => {
    const parts = [g.payments.length > 0 && `${rupees(g.paid)} they put in themselves (${g.payments.slice(-4).map((s) => { facts.push({ amount: Math.round(s.amount), is: 'saved', of: 'goal' }); return `${rupees(s.amount)} on ${day(s.at)}`; }).join(', ')}${g.payments.length > 4 ? ' and before' : ''})`, g.wallet > 0 && `${rupees(g.wallet)} from what they skipped or set aside in the app`].filter((x): x is string => !!x);
    if (parts.length) facts.push({ amount: Math.round(g.paid), is: 'saved', of: 'goal' }, { amount: Math.round(g.wallet), is: 'saved', of: 'goal' });
    const saved = `goal ${goal.name}: ${rupees(g.saved)} of ${rupees(goal.target)} is saved, ${Math.floor((g.saved / goal.target) * 100)}%${parts.length > 1 || /\b(?:how|why|only|made|from|twice)\b/i.test(ctx.heard) && parts.length ? `, made of ${listed(parts)}` : ''}`;
    if (g.left <= 0) return `${saved}. It is reached.`;
    const on = (d: Date) => `${day(d)} ${d.getFullYear()}`;
    if (goal.paused) return `${saved}, ${rupees(g.left)} to go. It is paused.`;
    if (g.checked !== 'now') return `${saved}, ${rupees(g.left)} to go by ${on(g.by)}. The bank can't be checked now, so give no day for it.`;
    const fed = g.fed ?? 0;
    const first = g.now && g.now < g.monthly ? g.now : 0;
    const months = Math.max(1, Math.ceil((g.left - first) / Math.max(1, g.monthly + fed)));
    facts.push({ amount: g.monthly, is: 'monthly', of: 'goal' }, ...(fed ? [{ amount: fed, is: 'monthly', of: 'goal' } as Fact] : []), ...(first ? [{ amount: first, is: 'free', of: 'goal' } as Fact] : []));
    return `${saved}, ${rupees(g.left)} to go by ${on(g.by)}. That takes ${first ? `${rupees(first)} today, which is all that is free, and then ` : ''}${rupees(g.monthly)} a month${fed ? ` on top of the ${rupees(fed)} a regular payment of theirs brings it` : ''}, ${months} more ${months === 1 ? 'month' : 'months'}.${g.leaves === undefined ? '' : ` A usual month leaves ${rupees(Math.max(0, g.leaves))}, so ${g.fits ? 'it is on time' : `that is ${rupees(g.monthly - Math.max(0, g.leaves))} a month too little${g.arrivesOn ? `, and with what a month leaves it is reached around ${on(g.arrivesOn)}` : ''}`}.`}`;
  }), /^goal /, (x) => (/(?<=^goal )[^:]+/.exec(x)?.[0] ?? '').toLowerCase().split(/\W+/).some((w) => w.length > 3 && ctx.heard.toLowerCase().includes(w)));
}

/** "The Regalia" is the name on the card, and the bank's messages only say HDFC. */
function called({ l, now }: ToolCtx): string {
  const cards = [...new Set(l.spends.flatMap((s) => (s.account && isCard(s.account) ? [s.account] : [])))];
  const names = cards.flatMap((a) => { const k = cardOf(l, a, now); return k ? [`${cardName(a)} is the ${k.name}`] : []; });
  return names.length ? `The names of their cards: ${names.join('; ')}.` : cards.length === 1 ? 'It is the only card they have, so when they call it by another name, such as Regalia or Millennia, they mean this one.' : '';
}
/** What the banks call their cards. People say "my Regalia", and the messages only say HDFC. */
const CARDS_OF: [RegExp, RegExp][] = [
  [/\b(?:regalia|millennia|infinia|diners|moneyback|tata neu)\b/i, /hdfc/i], [/\b(?:magnus|atlas|my ?zone|ace)\b/i, /axis/i],
  [/\b(?:coral|rubyx|sapphiro|amazon pay)\b/i, /icici/i], [/\b(?:simply ?(?:click|save)|cashback)\b/i, /sbi/i],
];
/** The one they ask about stands first and as the answer. In a list of two bills the first is taken, whichever they named. */
function named(lines: string[], start: RegExp, isIt: (line: string) => boolean): string[] {
  const all = lines.filter((x) => start.test(x));
  const mine = all.filter(isIt);
  if (all.length < 2 || mine.length !== 1) return lines;
  return [`RESULT, the one they ask about: ${mine[0]}`, ...lines.filter((x) => x !== mine[0]).map((x) => (start.test(x) ? `Not asked about: ${x}` : x))];
}
/** "Anything urgent?" is answered by the first thing that has to be paid, and not by a sum of all. */
function nextDue(ctx: ToolCtx): string {
  const { late, soon, then } = duesOf(ctx);
  const [first] = [...late, ...soon, ...then];
  if (!first) return '';
  const days = Math.round((+new Date(`${dayKey(first.on)}T00:00:00`) - +new Date(`${dayKey(ctx.now)}T00:00:00`)) / 86_400_000);
  const { accounts: a } = moneyNow({ ...ctx.l, told: ctx.l.told ?? [] }, ctx.now, ctx.l.choices);
  const least = first.is === 'card' ? (a.sure ?? a.cards).find((k) => first.of === `cards:${k.account}`)?.bill?.least : undefined;
  return `RESULT: ${late.length ? 'late already' : 'the next to be paid'}: ${dueRow(first)}, ${days < 0 ? `${-days} ${days === -1 ? 'day' : 'days'} ago, and no payment for it was seen` : days === 0 ? 'today' : days === 1 ? 'tomorrow' : `in ${days} days`}${least ? `, its minimum is ${rupees(least)}` : ''}.`;
}
/** One bank that isn't known makes the whole unknown, and that is easily left out when it stands last. */
function allBanks({ l, now }: ToolCtx): string {
  const { accounts: a } = moneyNow({ ...l, told: l.told ?? [] }, now, l.choices);
  const has = a.banks.map((b) => `${held(b.amount)} in ${bank(b.account)}`);
  if (a.reading || a.banks.length + a.quiet.length < 2 || !has.length) return '';
  return a.quiet.length ? `RESULT: ${listed(has)}. What ${listed(a.quiet.map(bank))} has isn't known, so what they have in all can't be told.` : a.inBank === undefined ? '' : `RESULT: ${held(a.inBank)} in all their banks together: ${listed(has)}.`;
}
function theCard(ctx: ToolCtx, lines: string[], facts: Fact[]): string[] {
  const { accounts: a } = moneyNow({ ...ctx.l, told: ctx.l.told ?? [] }, ctx.now, ctx.l.choices);
  const own = CARDS_OF.find(([name]) => name.test(ctx.heard))?.[1];
  const has = a.inBank === undefined || a.reading ? undefined : Math.round(a.inBank);
  // All bills have the same money, so one that fits by itself says nothing of two.
  const bills = (a.sure ?? a.cards).flatMap((k) => (k.bill ? [{ name: `${cardName(k.account)} bill`, ...k.bill, least: k.bill.least ?? k.bill.left }] : []));
  const [all, least] = [bills.reduce((n, b) => n + b.left, 0), bills.reduce((n, b) => n + b.least, 0)];
  const [money, both] = [has === undefined ? '' : has > 0 ? `The ${rupees(has)} in the bank` : 'What is in the bank', bills.length > 1];
  const short = has === undefined || all <= has ? [] : [`${money} isn't enough for ${both ? `the whole bills of all cards, ${rupees(all)}` : `the whole ${bills[0].name} now`}. ${least <= has ? `It is enough for ${both ? `their minimums, ${rupees(least)} in all` : `its minimum, ${rupees(least)}`}. The minimum now and the rest when the pay comes costs some interest, and no more late fee` : `${both ? `Their minimums, ${rupees(least)} in all, are` : `Its minimum, ${rupees(least)}, is`} ${rupees(least - has)} more than is there`}.`];
  if (short.length) facts.push({ amount: all, is: 'bill', of: 'cards' }, { amount: least, is: 'minimum', of: 'cards' }, { amount: Math.max(0, least - has!), is: 'short', of: 'cards' });
  return [...named(lines, /^card:/, (x) => { const [bank] = /(?<=^card: )\S+/.exec(x) ?? ['']; return own ? own.test(bank) : new RegExp(`\\b${bank.replace(/\W/g, '')}\\b`, 'i').test(ctx.heard); }), ...short];
}
export function alsoSubscribed(ctx: ToolCtx, facts: Fact[], includeOthers = false): string {
  const repeats = running(ctx.l.spends, ctx.now, ctx.l.choices);
  const plans = repeats.filter((u) => repeatIs(u, ctx.l) === 'plan');
  const others = repeats.filter((u) => repeatIs(u, ctx.l) === 'other');
  const list = (all: typeof plans, of: string) => {
    const n = Math.round(monthlyCost(all));
    facts.push({ amount: n, is: 'monthly', of });
    const rows = all.map((u) => {
      facts.push({ amount: Math.round(u.amount), is: 'bill', of });
      return `${payee(u, ctx)}${all.length === 1 && u.every === 'month' ? '' : ` ${rupees(u.amount)} a ${u.every}`}, next on ${day(u.on)}`;
    });
    return `${rupees(n)} a month in all: ${rows.join('; ')}.`;
  };
  const known = plans.length ? `RESULT: ${plans.length === 1 ? '1 subscription' : `${plans.length} subscriptions`}, ${list(plans, 'plan')}` : includeOthers ? 'No current subscription was identified.' : '';
  return [known, includeOthers && others.length && `Not counted as subscriptions, because what they are for isn't known: ${list(others, 'other')}`].filter(Boolean).join('\n');
}

/** What could shrink, beside what everything took, so that "where do I spend most" and "what can I cut" are two answers. */
function cutBack(ctx: ToolCtx, facts: Fact[], budget?: string): string {
  const { l, now, lang } = ctx;
  const ways = [...waysFor(l, now, budget)].sort((a, b) => b.saves - a.saves), narrow = !!budget && ways.length > 0 && ways.every((w) => w.budget === budget);
  // Asked about food, a subscription or an online order is no answer.
  if (narrow) return `RESULT: ${ways.map((w) => { const { title, why } = wayWords(w, lang); return `"${title}" keeps ${rupees(w.saves)} a month (${why.replace(/[.।]$/, '')})`; }).join('; ')}.${ways.length > 1 ? ` In all ${rupees(waysTotal(ways))} a month.` : ''} That is what could shrink of ${partOf(budget, ctx)}.`;
  const { free } = moneyNow({ ...l, told: l.told ?? [] }, now, l.choices);
  const first = `${dayKey(now).slice(0, 7)}-01`;
  const month = bookOf(l.spends).rows.filter((e) => isSpent(e) && e.day >= first && e.day <= dayKey(now));
  const parts = new Map<string, number>();
  for (const e of month) { const k = groupOf(e, l.categories); parts.set(k, (parts.get(k) ?? 0) + e.s.amount); }
  return [
    ways.length ? `RESULT: ${rupees(waysTotal(ways))} a month can be kept with all of these, the largest first: ${ways.map((w) => { const { title, why } = wayWords(w, lang); return `"${title}" keeps ${rupees(w.saves)} (${why.replace(/[.।]$/, '')})`; }).join('; ')}.` : l.spends.length ? 'RESULT: no habit stands out that could simply shrink.' : 'No payment is known yet, so no habit can be named. It shows as soon as payments come in.',
    alsoSubscribed(ctx, facts).replace(/^RESULT: /, 'Beside that: '),
    parts.size > 0 && `What took the most this month, whether or not it can shrink: ${[...parts].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, n]) => `${partOf(k, ctx)} ${rupees(n)}`).join('; ')}. Nothing in the payments says that any of it was a waste.`,
    free && free.free > 0 && `Another thing, and only once: ${rupees(free.free)} is free in the bank after everything that is due, and could be put aside.`,
  ].filter(Boolean).join('\n');
}

export const read: Tool = {
  working: (a: ReadArgs, lang) => { const say = agentCopy[lang].working; return a.topic === 'bills' || a.topic === 'regular' ? say.bills : ['bank', 'cards', 'pay', 'best_card'].includes(a.topic) ? say.bank : say.status; },
  async run(a: ReadArgs, ctx): Promise<Made> {
    const { topic } = a;
    if (topic in FROM) {
      const made = await status.run({ of: FROM[topic as keyof typeof FROM], ...(a.place && (topic === 'cut_back' ? { budget: a.place } : { place: a.place })) } as never, ctx);
      if (topic === 'loans' && /\b(?:when|until|till|how (?:long|many)|end|over|finish\w*|left|remaining|close[ds]?|closing)\b/i.test(ctx.heard)) return { ...made, text: `RESULT: when a loan ends, and how many EMIs or how much of it is left, isn't known: no message of the bank says it. The lender's own app or the loan statement does.\n${made.text}` };
      if (topic !== 'cut_back') return made;
      const facts = made.facts ?? [];
      return { ...made, facts, text: cutBack(ctx, facts, a.place) };
    }
    const sheet = sheetOf(ctx);
    const own_ = topic === 'goals' ? goalLines(ctx, sheet.facts) : sheet.lines.filter((x) => LINES[topic]!.test(x));
    const lines = topic === 'cards' ? theCard(ctx, own_, sheet.facts) : topic === 'bank' ? [allBanks(ctx), ...own_].filter(Boolean) : topic === 'bills' ? [nextDue(ctx), ...own_].filter(Boolean) : own_;
    // The picture and the phone's own sentence are the ones the app has for it.
    const of = topic === 'bank' ? 'bank' : topic === 'cards' ? 'card' : topic === 'bills' || topic === 'regular' ? 'bills' : topic === 'budgets' ? 'left' : topic === 'goals' ? 'goal' : undefined;
    // Bills and investing under "how many subscriptions" are another picture.
    const drawn = topic === 'regular' && /\bsubscri|\bauto-?(?:pay|debit)|\brenew/i.test(ctx.heard) ? drawnFor({ as: 'repeats', only: 'plans' }, ctx) : undefined;
    const own = drawn ? lookCard({ as: 'repeats', only: 'plans' }, drawn, ctx) as Partial<Made> : of && await status.run({ of } as never, ctx);
    const facts = topic === 'regular' ? sheet.facts.filter((f) => f.of !== 'plan' && f.of !== 'other') : sheet.facts;
    const more = topic === 'budgets' ? budgetsText(ctx) : topic === 'regular' ? alsoSubscribed(ctx, facts, true) : topic === 'cards' ? called(ctx) : '';
    return { text: (topic === 'regular' && more ? [more, ...lines.filter((x) => !/^(?:subscriptions|other regular)/.test(x))] : [...lines, more]).filter(Boolean).join('\n') || 'Nothing is known of it yet.', facts: [...facts, ...(own?.facts ?? [])], ...(own?.card && { card: own.card, say: own.say }) };
  },
};
