import type { Insight } from '../src/brain/insights/index.ts';
import { dayKey } from '../src/core/money.ts';
import type { Category, Lang } from '../src/core/types.ts';
import { insightWords } from '../src/i18n/insights.ts';
import { accountKey, FIRST, type Bill, type Paid, type Person, type Plant } from './life.ts';
import type { Account } from './messages.ts';
import { budgetOf, goesBy, shops } from './shops.ts';

/**
 * Whether what an insight says is so. Everything is worked out again from what really happened, with none of the app's sums.
 * A payment counts from the moment its text came, because nobody can know of it sooner.
 */
const DAY = 86_400_000;
const ORDERS = ['Swiggy', 'Zomato', 'Behrouz Biryani'];
/** A meal ordered from their app or eaten there. The bank doesn't say which, so either count is right. */
const OR_ORDERS = ['Domino’s', 'KFC', 'McDonald’s', 'Burger King'];
const QUICK = ['Blinkit', 'Zepto', 'Swiggy Instamart'];
const OR_QUICK = ['BigBasket', 'Licious', 'Country Delight'];
const RIDES = ['Uber', 'Ola', 'Rapido'];
const METRO = ['Namma Metro', 'Delhi Metro', 'Mumbai Metro'];
const PLANS = ['Netflix', 'Spotify', 'YouTube', 'JioHotstar', 'JioSaavn', 'ChatGPT', 'Claude', 'Google One'];
/** By the names the app gives them. */
const BANK: Record<Account['bank'], string> = { HDFC: 'HDFC', ICICI: 'ICICI', SBI: 'SBI', AXIS: 'Axis', KOTAK: 'Kotak', IDFC: 'IDFC First', PNB: 'PNB', BOB: 'Bank of Baroda', CANARA: 'Canara', UNION: 'Union Bank', FEDERAL: 'Federal', INDUSIND: 'IndusInd', INDIAN: 'Indian Bank', YES: 'Yes Bank', SBICARD: 'SBI Card' };

export type Said = { id: string; kind: string; first: number; last: number; facts: Insight['facts']; /** In their language, and in English. */ words: string; plain: string; wrong?: string };
export type Then = { person: Person; t: number; known: Paid[]; moves: Map<string, string>; categories: Category[] };

const sum = (ns: number[]) => ns.reduce((a, b) => a + b, 0);
/** Within 3%, or ₹20: each payment is rounded, and some words round again. */
const near = (said: unknown, real: number, part = 0.03) => Math.abs(Number(said) - real) <= Math.max(20, Math.abs(real) * part);
const rs = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`;
const sayDay = (d: number) => new Date(+new Date(`${FIRST}T00:00:00`) + d * DAY);

export function wrongWith(x: Insight, now: Then): string | undefined {
  const { person, t } = now;
  const f = x.facts;
  /** Left, and not back yet. Until it is, nobody can tell it from a payment. */
  const away = person.moved.filter((m) => m.why === 'reversed' && m.messages[0].at <= t && m.messages[1].at > t)
    .map((m): Paid => { const part = shops.get(m.place!)?.part ?? 'people'; return { id: '', at: m.at, paid: m.amount, mine: m.amount, place: m.place!, named: true, part, budget: budgetOf(part), seen: 'message', by: 'upi', messages: m.messages, from: person.main }; });
  const known = [...now.known.filter((p) => !p.messages.length || p.messages[0].at <= t), ...away];
  const cost = (p: Paid) => {
    const net = Math.round(p.paid) - sum((p.backs ?? []).filter((b) => b.message.at <= t).map((b) => Math.round(b.amount)));
    return net / (p.people && person.acts.some((a) => a.do === 'share' && a.of === p && a.at <= t) ? p.people : 1);
  };
  const today = new Date(t);
  const inMonth = (ago: number) => {
    const [from, end] = [new Date(today.getFullYear(), today.getMonth() - ago, 1), new Date(today.getFullYear(), today.getMonth() - ago + 1, 0)];
    const until = ago ? +new Date(end.getFullYear(), end.getMonth(), Math.min(today.getDate(), end.getDate()), 23, 59, 59) : t;
    return known.filter((p) => p.at >= +from && p.at <= until);
  };
  const month = inMonth(0);
  const at = (names: string[], rows = month) => rows.filter((p) => names.includes(p.place));
  const budget = (p: Paid) => now.moves.get(p.place) ?? p.budget;
  const spentOn = (id: string, ago = 0) => sum(inMonth(ago).filter((p) => budget(p) === id).map(cost));
  const between = (n: unknown, least: number, most: number) => Number(n) >= least && Number(n) <= most;
  const counted = (sure: Paid[], maybe: Paid[], what: string) => {
    const all = [...sure, ...maybe];
    if (!between(f.count, sure.length, all.length)) return `there were ${sure.length === all.length ? all.length : `${sure.length} to ${all.length}`} ${what}`;
    if (!between(f.all, sum(sure.map(cost)) * 0.97 - 20, sum(all.map(cost)) * 1.03 + 20)) return `they came to ${rs(sum(all.map(cost)))}`;
  };
  const inBank = (a: Account) => sum(person.books.filter((e) => e.at <= t && e.account === accountKey(a)).map((e) => e.change));
  const left = (b: Bill) => b.amount - sum(b.paid.filter((p) => p.at <= t).map((p) => p.amount));
  const newest = (a: Account) => person.bills.findLast((b) => b.card === a && b.at <= t);
  /** What takes itself from one bank account, up to a day. */
  const fixed = (a: Account, until: number) => [
    ...person.paid.filter((p) => p.from === a && (p.by === 'auto' || p.by === 'standing') && p.part !== 'fees' && p.at > t && p.at <= until).map((p) => Math.round(p.paid)),
    ...person.moved.filter((m) => (m.apart || m.why === 'bounced') && a === person.main && m.at > t && m.at <= until).map((m) => m.amount),
  ];
  switch (x.kind) {
    case 'orders': return counted(at(ORDERS), at(OR_ORDERS), 'orders');
    case 'baskets': { const small = (p: Paid) => Math.round(p.paid) <= 400; return counted(at(QUICK).filter(small), at(OR_QUICK).filter(small), 'small baskets'); }
    case 'cabs': {
      const metro = at(METRO).map(cost);
      return counted(at(RIDES), [], 'rides') ?? (metro.length && Math.abs(Number(f.fare) - sum(metro) / metro.length) <= 3 ? undefined : `a metro trip was ${metro.length ? rs(sum(metro) / metro.length) : 'never taken'}`);
    }
    case 'double': {
      const twins = known.filter((p) => Math.round(p.paid) === f.amount && goesBy(String(f.place), p.place) && dayKey(new Date(p.at)) === f.on);
      return twins.some((a) => twins.some((b) => a !== b && Math.abs(a.at - b.at) <= 6 * 60_000)) ? undefined : 'there was one payment, or they were far apart';
    }
    case 'fees': {
      const all = known.filter((p) => p.part === 'fees' && t - p.at <= 30 * DAY).map(cost);
      return all.length === f.count && near(f.all, sum(all), 0) ? undefined : `${all.length} fees came to ${rs(sum(all))}`;
    }
    case 'twice': {
      const names = String(f.names).split(', ');
      const plans = names.map((n) => known.filter((p) => PLANS.includes(p.place) && goesBy(n, p.place) && t - p.at < 40 * DAY).at(-1));
      const gone = names.filter((_, i) => !plans[i]);
      if (gone.length) return `${gone.join(', ')} isn’t running`;
      const costs = plans.map((p) => Math.round(p!.paid));
      return near(f.all, sum(costs), 0) && near(f.saves, Math.min(...costs), 0) ? undefined : `they cost ${costs.map(rs).join(' and ')}`;
    }
    case 'price_up': {
      const [was, is] = known.filter((p) => goesBy(String(f.name), p.place)).slice(-2).map((p) => Math.round(p.paid));
      return was === f.was && is === f.now ? undefined : `it went from ${rs(was)} to ${rs(is)}`;
    }
    case 'big_one': {
      const p = month.find((y) => goesBy(String(f.place), y.place) && near(f.amount, cost(y), 0));
      if (!p) return 'there was no such payment';
      const limit = now.categories.find((c) => c.id === f.budget)!.limit;
      const without = limit - (spentOn(String(f.budget)) - cost(p));
      return near(f.without, without) ? undefined : `without it ${rs(without)} would be left`;
    }
    case 'month': {
      const [spent, one, two] = [0, 1, 2].map((ago) => spentOn(String(f.budget), ago));
      const usual = (one + two) / 2;
      if ((f.way === 'less') !== (spent < usual)) return `it was ${rs(spent)}, and ${rs(usual)} before`;
      return near(f.spent, spent) && near(f.usual, usual) && near(f.by, Math.abs(usual - spent), 0.1) ? undefined : `it was ${rs(spent)}, and ${rs(usual)} before`;
    }
    case 'refund': return person.moved.some((m) => m.why === 'reversed' && m.amount === f.amount && goesBy(String(f.place), m.place!) && m.messages[1].at <= t && t - m.messages[1].at <= 8 * DAY) || known.some((p) => goesBy(String(f.place), p.place) && p.backs?.some((b) => Math.round(b.amount) === f.amount && b.message.at <= t && t - b.message.at <= 8 * DAY)) ? undefined : 'nothing like that came back from there';
    case 'part_paid': {
      const card = person.accounts.find((a) => String(f.card).startsWith(BANK[a.bank]) && a.card && String(f.card).endsWith(a.card.slice(-2)));
      const bill = card && newest(card);
      if (!bill) return 'there is no such bill';
      if (left(bill) === bill.amount) return 'nothing of it was paid';
      return near(f.left, left(bill)) ? undefined : `${rs(left(bill))} is left`;
    }
    case 'short': {
      const a = person.accounts.find((y) => BANK[y.bank] === f.bank && y !== person.credit)!;
      const until = +new Date(`${f.by}T23:59:59`);
      const bills = person.accounts.map(newest).filter((b) => b && b.due <= until + DAY && b.due > t).map((b) => left(b!));
      const [has, leaves] = [inBank(a), sum([...fixed(a, until), ...bills])];
      if (!near(f.has, has)) return `it has ${rs(has)}`;
      if (!near(f.leaves, leaves)) return `${rs(leaves)} leaves`;
      const pay = person.moved.find((m) => m.why === 'salary' && a === person.main && m.at > t && m.at <= until);
      return pay && has + pay.amount >= leaves ? `pay of ${rs(pay.amount)} comes in before that, and covers it` : undefined;
    }
    case 'free': {
      const ends = +new Date(today.getFullYear(), today.getMonth() + 1, 0, 23, 59, 59);
      const cards = person.accounts.filter((a) => person.bills.some((b) => b.card === a) || a === person.credit);
      const banks = person.accounts.filter((a) => !cards.includes(a));
      const owed = sum(cards.map((a) => -sum(person.books.filter((e) => e.at > 0 && e.at <= t && e.account === accountKey(a)).map((e) => e.change))));
      const budgets = sum(now.categories.map((c) => Math.max(0, c.limit - spentOn(c.id))));
      const free = sum(banks.map(inBank)) - owed - sum(banks.flatMap((a) => fixed(a, ends))) - budgets;
      return Number(f.amount) <= free * 1.03 + 100 ? undefined : `${rs(free)} was free`;
    }
    default: return 'nobody checks this rule yet';
  }
}

/** What the app says is in each bank and owed on each card, beside what the books say. An account it says nothing about is left out. */
export type Held = { account: string; app: number; real: number };
export function heldBy(person: Person, t: number, now: { banks: { account: string; amount: number }[]; cards: { account: string; owed: number }[] }): Held[] {
  return person.accounts.flatMap((a) => {
    const entries = person.books.filter((e) => e.account === accountKey(a) && e.at <= t);
    const card = a === person.credit || a.bank === 'SBICARD';
    // The first six people's bills are only about right, so there is nothing exact to hold a card against.
    if (card && !person.bills.length) return [];
    const name = BANK[a.bank] + (card ? ` ${a.card!.slice(-2)}` : '');
    const app = card ? now.cards.find((c) => c.account === name)?.owed : now.banks.find((b) => b.account === name)?.amount;
    return app === undefined ? [] : [{ account: name, app, real: Math.round(sum((card ? entries.slice(1) : entries).map((e) => e.change)) * (card ? -1 : 1)) }];
  });
}

export class Listener {
  readonly said = new Map<string, Said>();
  private readonly lang: Lang;
  constructor(lang: Lang) { this.lang = lang; }
  hear(all: Insight[], now: Then) {
    for (const x of all) {
      const key = x.id + JSON.stringify(x.facts);
      const old = this.said.get(key);
      if (old) { old.last = now.t; continue; }
      const [mine, en] = [this.lang, 'en-IN' as const].map((lang) => { const w = insightWords(x, lang); return `${w.title}${/[?!]$/.test(w.title) ? '' : '.'} ${w.note}`; });
      const broken = /undefined|NaN|null/.test(mine + en) ? 'the words have a hole in them' : undefined;
      this.said.set(key, { id: x.id, kind: x.kind, first: now.t, last: now.t, facts: x.facts, words: mine, plain: en, wrong: broken ?? wrongWith(x, now) });
    }
  }
}

/** What was planted and never said between its two days, with its numbers. */
export function unsaid(plants: Plant[], said: Said[]): string[] {
  return plants.flatMap((p) => {
    const mine = said.filter((s) => s.kind === p.kind && s.last >= +sayDay(p.from) && s.first < +sayDay(p.to + 1));
    const fits = (s: Said) => Object.entries(p.facts).every(([k, v]) => (typeof v === 'number' ? Math.abs(Number(s.facts[k]) - v) <= 1 : s.facts[k] === v || goesBy(String(s.facts[k]), v)));
    if (mine.some(fits)) return [];
    return [`${p.kind}: ${p.about}, ${dayKey(sayDay(p.from))} to ${dayKey(sayDay(p.to))}, ${JSON.stringify(p.facts)}. ${mine.length ? `It said ${JSON.stringify(mine[0].facts)}` : 'Nothing was said'}`];
  });
}
