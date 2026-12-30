import { nextMonth, repeatIs } from '../../brain/nextMonth.ts';
import { waysOf, waysTotal } from '../../brain/ways.ts';
import { minimumAdds } from '../../core/accounts.ts';
import { bankOf } from '../../core/banks.ts';
import { bookOf, groupOf, isSpent, monthOf as monthNo, type Entry } from '../../core/book.ts';
import { goalsNow } from '../../core/goal.ts';
import { rupees } from '../../core/format.ts';
import { categoryState, missingStart, monthState } from '../../core/money.ts';
import { isFresh, moneyNow } from '../../core/moneyNow.ts';
import { usualPay } from '../../core/pay.ts';
import { monthlyTotal, running } from '../../core/repeats.ts';
import { range } from '../../core/ask.ts';
import { monthsBack, REST, sizeOf, type Drawn, type Money } from '../../core/screen.ts';
import { skipsIn } from '../../core/skips.ts';
import { partName } from '../../i18n/screen.ts';
import { categoryWords } from '../../i18n/words.ts';
import type { Month } from '../outbound.ts';
import type { World } from './context.ts';
import { bare, monthKey, type Is } from './reader.ts';

/**
 * What an amount means, tagged where the figure is taken from `core/`: in the bank or below zero, spent or a limit, whose it is and
 * of which month. An answer is held against these in `proof.ts`, so a new figure is given its meaning here, or beside its text in
 * `Made.facts`. `meaning.test.ts` fails when a tool gives the model an amount that nobody said the meaning of.
 */
export type Fact = {
  amount: number; is: Is;
  /** A budget's id, a place, a bank or a goal. "all" is every budget or every bank together, and "cards:HDFC" is one of "cards". */
  of?: string;
  /** What it is called, the first as the model reads it. */
  names?: string[];
  /** The budget itself, so that it can be named in any language. */
  budget?: { id: string; name: string };
  /** "2026-12", for what belongs to one month. */
  month?: string;
  /** 0 for what belongs to this week, and 1 for the week before it. */
  week?: 0 | 1;
  /** Only what the budgets took, everything with loans and investing, all but cash, what one bank or card paid, or one payment out of several. The sentence has to say which. */
  part?: 'budgets' | 'everything' | 'cash' | 'account' | 'one';
  /** It is for twelve months, and never for one. */
  year?: true;
  /** The day a bank said it, when that is too long ago to be today's. */
  since?: string;
};
/** What went this month on things that no budget holds. */
export const outsideBudgets = (l: Pick<World, 'spends' | 'categories'>, now: Date) => Math.round((bookOf(l.spends).months.get(monthNo(now)) ?? []).filter((e) => e.ts <= +now && isSpent(e) && !l.categories.some((c) => c.id === groupOf(e, l.categories))).reduce((n, e) => n + e.s.amount, 0));
/** What can't be told now, why, and what would settle it. */
export type Unknown = { is: Is[]; of?: string; why: string; settles: string };
/** What is so at this moment, whatever was looked at. */
export type Standing = { facts: Fact[]; unknown: Unknown[] };

const DAY = 86_400_000;
export const ALL = 'all';
/** A usual month's spending without its regular payments. */
export const EVERYDAY = 'everyday';
/** The same figure at two moments, though its sign may have turned. */
const SAME: Partial<Record<Is, Is>> = { overdrawn: 'bank', over: 'left', short: 'free' };
export const familyOf = (is: Is): Is => SAME[is] ?? is;
export const keyOf = (f: Pick<Fact, 'is' | 'of' | 'month'>) => [familyOf(f.is), f.of ?? '', f.month ?? ''].join('|');
/** An account by its bank alone. Its digits stay on the phone. */
const bankName = (account: string) => bankOf(account).replace(/[^\p{L}]*\d[\d\s]*$/u, '').trim() || 'bank';

function budgetNames(c: World['categories'][number]): string[] {
  const [en, hi, mr] = (['en-IN', 'hi-IN', 'mr-IN'] as const).map((x) => categoryWords(x, c));
  // "खाने पर" and "खाण्यासाठी" bend the name. "Other" in any language is a word of its own.
  return [...new Set([en.name, c.name, hi.name, hi.owner, mr.name, mr.for.replace(/\s*साठी$/, '')])].filter((x) => c.id !== 'other' && x.trim().length > 2);
}
const aboutBudget = (c: World['categories'][number]) => ({ of: c.id, names: budgetNames(c), budget: { id: c.id, name: c.name } });

export function standing(l: World, now: Date): Standing {
  const facts: Fact[] = [];
  const unknown: Unknown[] = [];
  const add = (amount: number | undefined, is: Is, more: Partial<Fact> = {}) => { if (amount !== undefined && Number.isFinite(amount)) facts.push({ amount: Math.round(amount), is, ...more }); };
  const signed = (amount: number, up: Is, down: Is, more: Partial<Fact> = {}) => add(Math.abs(amount), amount < 0 ? down : up, more);
  const month = monthKey(now);

  const late = missingStart(l, now);
  if (late) unknown.push({ is: ['left', 'over'], why: 'they joined in the middle of the month, so what they spent before that is not counted', settles: 'adding it once in the app' });
  for (const c of l.categories) {
    const { spent, limit, left } = categoryState(c, l.spends, now);
    const about = aboutBudget(c);
    add(limit, 'limit', about);
    add(spent, 'spent', { ...about, month });
    signed(left, 'left', 'over', { ...about, month });
  }
  const m = monthState(l.categories, l.spends, now);
  add(m.limit, 'limit', { of: ALL });
  const outside = outsideBudgets(l, now);
  if (outside) add(m.spent + outside, 'spent', { of: ALL, month });
  add(m.spent, 'spent', { of: ALL, month, ...(outside > 0 && { part: 'budgets' as const }) });
  signed(m.left, 'left', 'over', { of: ALL, month });

  const { accounts: a, free, promised } = moneyNow({ ...l, told: l.told ?? [] }, now, l.choices);
  if (a.reading) unknown.push({ is: ['bank', 'overdrawn', 'free', 'owed'], why: 'their bank emails are still being read', settles: 'asking again in a few minutes' });
  else if (a.inBank === undefined) unknown.push({ is: ['bank', 'overdrawn', ...(free ? [] : ['free' as const])], why: a.known ? 'the balance of one of their banks is missing or old' : 'no balance was told by their bank', settles: 'adding it once in the app' });
  if (!a.reading) {
    const old = a.banks.filter((b) => !isFresh(b, now)).map((b) => b.at).sort()[0];
    if (a.inBank !== undefined) signed(a.inBank, 'bank', 'overdrawn', { of: a.banks.length === 1 ? a.banks[0].account : ALL, names: a.banks.length === 1 ? [bankName(a.banks[0].account)] : [], ...(old && { since: old }) });
    // One bank is missing or silent. What the others hold is still so, under their own names.
    else if (a.known) signed(a.known.amount, 'bank', 'overdrawn', { of: a.known.banks === 1 ? a.known.account : ALL, names: a.known.banks === 1 ? [bankName(a.known.account)] : [], ...(a.known.at && { since: a.known.at }) });
    if (a.banks.length > 1) for (const b of a.banks) signed(b.amount, 'bank', 'overdrawn', { of: b.account, names: [bankName(b.account)], ...(!isFresh(b, now) && { since: b.at }) });
    for (const account of a.quiet) unknown.push({ is: ['bank'], of: account, why: `the balance of ${bankName(account)} is not known, and nothing is being read now`, settles: 'adding it once in the app' });
    if (a.cards.length) add(a.onCards, 'owed', { of: 'cards' });
    for (const account of a.unsure ?? []) unknown.push({ is: ['owed', 'bill', 'minimum'], of: `cards:${account}`, why: `the last bill of ${bankName(account)} is old, and nothing was seen paid for it`, settles: 'looking in the card\'s own app' });
    for (const k of a.sure ?? a.cards) {
      const name = bankName(k.account);
      const about = { of: `cards:${k.account}`, names: [/card$/i.test(name) ? name : `${name} card`] };
      add(k.owed, 'owed', about);
      if (!k.bill) continue;
      add(k.bill.left, 'bill', about);
      add(k.bill.least, 'minimum', about);
      add(minimumAdds(k.bill), 'interest', about);
      if (k.owed > k.bill.left) add(k.owed - k.bill.left, 'spent', about);
    }
    if (free) {
      signed(free.free, 'free', 'short');
      add(free.card, 'owed', { of: 'cards' });
      add(free.coming, 'bill');
      add(free.budgets, 'need');
      if (free.cushion) add(free.cushion, 'need', { of: 'cushion' });
      if (free.goal) add(free.goal, 'saved', { of: 'wallets' });
    }
  }

  for (const { id, goal, g } of goalsNow(l, now)) {
    const about = { of: id, names: [goal.name] };
    // Only a part of what is saved, so it doesn't carry the goal's name.
    const part = (of: string) => ({ of: `${id} ${of}` });
    add(goal.target, 'target', about);
    add(g.saved, 'saved', about);
    if (g.wallet !== g.saved) add(g.wallet, 'saved', part('wallet'));
    if (g.paid) add(g.paid, 'spent', part('paid'));
    if (g.promised !== g.wallet) add(g.promised, 'keeps', about);
    add(g.left, 'to_go', about);
    for (const n of [g.monthly, g.each, g.fed, g.smaller]) add(n, 'monthly', about);
    if (g.short) add(g.short, 'short', part('wallet'));
    if (g.away) add(g.away, 'keeps', part('away'));
    if (g.leaves !== undefined) signed(g.leaves, 'stays', 'short', part('leaves'));
    for (const n of Object.values(g.from)) if (n) add(n, 'saved', part('from'));
  }
  if (promised) add(promised, 'saved', { of: 'promised' });

  const pay = usualPay(l.told ?? [], l.profile?.monthlyPay ?? 0, now);
  for (const n of new Set([pay, l.profile?.monthlyPay ?? 0])) if (n) add(n, 'pay');
  if (!pay) unknown.push({ is: ['pay', 'stays'], why: 'their pay is not known', settles: 'telling you what they earn' });
  const n = nextMonth(l, now);
  if (n) {
    const usual = { of: 'usual month' };
    add(n.usual + n.apart, 'usual', usual);
    // Without what leaves by itself it isn't what a month takes, so it has to be called what it is.
    if (n.apart) { add(n.apart, 'bill', usual); add(n.usual, 'usual', { of: EVERYDAY, names: ['everyday spending', 'everyday', 'rozmarra', 'roz ke kharch', 'रोज़मर्रा', 'रोज के खर्च', 'रोजच्या खर्चा', 'रोजचा खर्च'] }); }
    const over = n.over ?? goalsNow(l, now)[0]?.g.leaves;
    if (over !== undefined) signed(over, 'stays', 'short', usual);
    for (const p of n.parts) { const c = l.categories.find((x) => x.id === p.id); add(p.usual, 'usual', c ? aboutBudget(c) : { of: p.id }); }
    for (const x of n.apartOf) add(x.amount, 'bill', { of: x.is });
  }
  const regular = running(l.spends, now, l.choices);
  if (regular.length) add(monthlyTotal(regular), 'bill', { of: 'regular' });
  for (const u of regular) { const about = { of: `${repeatIs(u, l)}:${u.key}`, names: [u.merchant] }; add(u.amount, 'bill', about); if (monthlyTotal([u]) !== u.amount) add(monthlyTotal([u]), 'monthly', about); }
  const skipped = skipsIn(l.skips ?? [], now).filter((x) => x.amount > 0);
  if (skipped.length) add(skipped.reduce((n, x) => n + x.amount, 0), 'keeps', { of: 'skipped' });
  for (const x of skipped) add(x.amount, 'keeps', { of: `skipped ${bare(x.item)}`, names: [x.item] });
  const ways = waysOf(l, now);
  if (ways.length) add(waysTotal(ways), 'keeps', { of: 'ways' });
  for (const w of ways) add(w.saves, 'keeps', { of: w.id });
  return { facts, unknown };
}

/** The month at a glance that the model is given, with its places, this month's and the last. */
export function monthFacts({ budgets, places, months }: Month, now: Date): Fact[] {
  const [month, last] = [monthKey(now), monthKey(now, 1)];
  return [
    ...budgets.filter((b) => b.last).map((b): Fact => ({ amount: b.last, is: 'spent', of: b.id, names: [b.name], month: last })),
    ...places.flatMap((p): Fact[] => [{ amount: p.now, is: 'spent', of: placeKey(p.who), names: [p.who], month }, { amount: p.last, is: 'spent', of: placeKey(p.who), names: [p.who], month: last }]).filter((f) => f.amount > 0),
    ...months.map((m): Fact => ({ amount: m.spent, is: 'spent', of: ALL, month: m.month })),
  ];
}

export const placeKey = (name: string) => `at ${bare(name)}`;
/** The month a look is about, when it is about one. */
const monthOf = (of: Money, now: Date) => { const back = monthsBack(of, now); return back === undefined ? {} : { month: monthKey(now, back) }; };
/** The same for a week, or for its days so far. */
const weekOf = (of: Money, now: Date): Pick<Fact, 'week'> => {
  const [from, end] = range(of.period, of.span, now);
  const back = range('this_week', undefined, now)[0].getTime() - from.getTime();
  return of.span?.days || end.getTime() - from.getTime() > 7.1 * DAY || end.getTime() - from.getTime() <= 1.1 * DAY ? {} : Math.abs(back) < DAY / 2 ? { week: 0 } : Math.abs(back - 7 * DAY) < DAY / 2 ? { week: 1 } : {};
};
/** `called` gives a payment's payee as the model reads it, and `named` a part of a split. */
export function lookFacts(d: Drawn, l: World, now: Date, called: (id: string) => string, named: (name: string, id?: string) => string): Fact[] {
  const out: Fact[] = [];
  const add = (amount: number, is: Is, more: Partial<Fact> = {}) => { if (Number.isFinite(amount) && amount > 0) out.push({ amount: Math.round(amount), is, ...more }); };
  const { byId } = bookOf(l.spends);
  const place = (name: string, id?: string): Partial<Fact> => ({ of: placeKey(name), names: [...new Set([named(name, id), name])] });
  const budget = (id: string): Partial<Fact> => { const c = l.categories.find((x) => x.id === id); return c ? aboutBudget(c) : {}; };
  /** Only a slice of a budget, such as its weekends, isn't what the budget took. */
  const about = (of: Money): Partial<Fact> => {
    const whole = !of.without && !of.above && !of.below && !of.days && !of.time;
    return { ...(of.names?.length === 1 ? place(of.names[0]) : of.budget && whole && !of.names ? budget(of.budget) : {}), ...monthOf(of, now), ...weekOf(of, now) };
  };
  const payment = (id: string, month: Partial<Fact> = {}) => { const e = byId.get(id); if (e) add(e.s.amount, 'spent', { ...place(e.name, id), names: [...new Set([called(id), e.name])], ...month }); };
  const parts = (all: { key: string; name: string; amount: number; count: number; ids: string[]; kind?: unknown }[], by: string, month: Partial<Fact>) => {
    for (const p of all) add(p.amount, 'spent', { ...(p.key === REST ? {} : p.name ? place(p.name, p.ids[0]) : by === 'budget' ? budget(p.key) : {}), ...(by === 'month' ? { month: p.key } : month) });
  };
  /** "Eating out ₹2,429": a look also tells what sort of things were bought. */
  const sort = (kind?: Entry['kind']): Partial<Fact> => (kind ? { of: `kind ${kind}`, names: [partName({ key: kind, name: '', kind, amount: 0, count: 0, ids: [] }, 'reason', l, 'en-IN')] } : {});
  const kinds = (ids: string[], month: Partial<Fact>) => { const all = new Map<Entry['kind'], number>(); for (const id of ids) { const e = byId.get(id); if (e?.kind) all.set(e.kind, (all.get(e.kind) ?? 0) + e.s.amount); } for (const [kind, amount] of all) add(amount, 'spent', { ...sort(kind), ...month }); };
  if (d.as === 'sum') return [];
  if (d.as === 'odd') { for (const x of d.found) { add(x.amount, 'spent', place(x.name, x.ids[0])); if (x.was) add(x.was, 'usual', place(x.name, x.ids[0])); } return out; }
  if (d.as === 'repeats') { add(d.amount, 'bill', { of: 'regular' }); for (const x of d.list) add(x.amount, 'bill', place(x.name, x.ids[0])); return out; }
  if (d.as === 'months') { add(d.amount, d.months.some((m) => m.whole) ? 'usual' : 'spent', about({ ...d.of, period: 'this_week', span: undefined })); for (const m of d.months) add(m.amount, 'spent', { ...about(d.of), month: m.key }); for (const n of [2, 3]) { const whole = d.months.filter((m) => m.back).slice(-n); if (whole.length === n) add(whole.reduce((sum, m) => sum + m.amount, 0), 'spent', { ...about(d.of), month: `the last ${n} months` }); } return out; }
  if (d.as === 'forecast') { add(d.amount, 'spent', about(d.of)); for (const n of [d.low, d.middle, d.high]) add(n, 'heading'); add(d.due, 'bill'); return out; }
  if (d.as === 'versus') {
    const [a, b] = d.slices;
    const than = d.than === 'last_month' ? { ...about(d.of), ...(monthsBack(d.of, now) === undefined ? { month: undefined } : { month: monthKey(now, monthsBack(d.of, now)! + 1) }) } : about(b.of);
    add(a.amount, 'spent', about(a.of)); add(b.amount, 'spent', than);
    add(Math.abs(a.amount - b.amount), 'diff');
    if (d.show === 'average') { add(sizeOf(a, d.show), 'each'); add(sizeOf(b, d.show), 'each'); add(Math.abs(sizeOf(a, d.show) - sizeOf(b, d.show)), 'diff'); }
    parts(a.parts, d.by, monthOf(a.of, now)); parts(b.parts, d.by, { month: than.month });
    for (const x of d.movers) { const who = x.name ? place(x.name, x.ids[0]) : sort(x.kind); add(x.now, 'spent', { ...who, ...monthOf(a.of, now) }); add(x.before, 'spent', { ...who, month: than.month }); add(Math.abs(x.now - x.before), 'diff'); }
    return out;
  }
  add(d.amount, 'spent', { ...(d.as === 'list' && d.title ? {} : about(d.of)) });
  if (d.as === 'list') { for (const id of d.ids) payment(id); return out; }
  if (d.count) add(d.amount / d.count, 'each');
  if (d.as === 'split') { parts(d.parts, d.by, monthOf(d.of, now)); kinds(d.parts.flatMap((p) => p.ids), monthOf(d.of, now)); for (const p of d.parts) for (const id of p.ids) payment(id, monthOf(d.of, now)); return out; }
  if (d.top) payment(d.top, monthOf(d.of, now));
  return out;
}

const whose = (f: Fact) => (f.of === ALL ? 'all of them together' : f.names?.[0]);
/** A figure in words, for the model to put a sentence right with. */
export const told = (f: Fact): string => `${meant(f)}${f.year ? ', for a whole year' : ''}`;
function meant(f: Fact): string {
  const [n, who] = [rupees(f.amount), whose(f)];
  const on = who ? ` ${f.of?.startsWith('at ') ? 'at' : 'on'} ${who}` : '';
  switch (f.is) {
    case 'bank': return `${n} is in ${who ? `their ${who} account` : 'the bank'}`;
    case 'overdrawn': return `${n} is how far below zero ${who ? `their ${who} account` : 'the bank'} is`;
    case 'owed': return `${n} is owed on ${who ?? 'their cards'}`;
    case 'bill': return `${n} is a bill or a regular payment${who ? `, ${who}` : ''}`;
    case 'minimum': return `${n} is only the minimum of the ${who ?? 'card'} bill`;
    case 'interest': return `${n} is interest`;
    case 'pay': return `${n} is their pay`;
    case 'free': return `${n} is free to save`;
    case 'short': return `${n} is missing`;
    case 'need': return f.of === 'cushion' ? `${n} is what they always keep` : `${n} is what the budgets still need`;
    case 'limit': return `${n} is the limit${who ? ` of ${who}` : ''}`;
    case 'spent': return `${n} was spent${on}${f.month ? ` in ${f.month}` : f.week === undefined ? '' : f.week ? ' in the week before this one' : ' this week'}`;
    case 'left': return `${n} is left${who ? ` in ${who}` : ''}`;
    case 'over': return `${n} is how much ${who ?? 'it'} is over its limit`;
    case 'usual': return `${n} is what a usual month takes${who ? ` for ${who}` : ''}`;
    case 'each': return `${n} is one payment on average`;
    case 'diff': return `${n} is only the difference between two amounts`;
    case 'suggested': return `${n} is only what the app suggests`;
    case 'heading': return `${n} is where the month may end`;
    case 'target': return `${n} is the whole goal${who ? `, ${who}` : ''}`;
    case 'saved': return `${n} is saved${who ? ` for ${who}` : ''}`;
    case 'to_go': return `${n} is still to save${who ? ` for ${who}` : ''}`;
    case 'monthly': return `${n} is for one month${who ? `, ${who}` : ''}`;
    case 'keeps': return `${n} is what a change keeps or what they put by`;
    case 'stays': return `${n} is what stays of a month's pay`;
  }
}
