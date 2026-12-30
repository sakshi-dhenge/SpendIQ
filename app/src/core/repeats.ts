import { isFinance, placeFor, placeOf, possibleLender } from './merchants.ts';
import { plain, serviceFor, type Service } from './subscriptions.ts';
import { asPaid } from './share.ts';
import type { Spend } from './types.ts';

export type Every = 'week' | 'month' | 'quarter' | 'year';

export type Upcoming = {
  /** The payee in a form that stays the same between a message and a statement. */
  key: string;
  merchant: string;
  amount: number;
  on: Date;
  inDays: number;
  every: Every;
  last: Date;
  service?: Service;
  /** A loan, insurance, investment or bill. Offering to cancel it could do harm. */
  owed: boolean;
  /** The bank called the last charge a mandate, so it can be stopped in a UPI or card app. */
  mandate: boolean;
  /** The account or card it left last time. */
  account?: string;
};

type Charge = { day: Date; dayNum: number; account?: string; amount: number; flagged: boolean; owed: boolean; merchant: string; source: Spend['source'] };
type Rhythm = { every: Every; months: number; days: number; slip: number; late: number; perMonth: number };

/** `slip` is how many days a charge may move from its usual day. After `late` days without one, the plan has stopped. */
const RHYTHMS: Rhythm[] = [
  { every: 'month', months: 1, days: 0, slip: 3, late: 5, perMonth: 1 },
  { every: 'quarter', months: 3, days: 0, slip: 4, late: 5, perMonth: 1 / 3 },
  { every: 'year', months: 12, days: 0, slip: 5, late: 5, perMonth: 1 / 12 },
  { every: 'week', months: 0, days: 7, slip: 1, late: 2, perMonth: 52 / 12 },
];
const rhythmOf = (every: Every) => RHYTHMS.find((r) => r.every === every)!;

const DAY = 86_400_000;
const midnight = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const utcDay = (d: Date) => Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY);
const daysBetween = (a: Date, b: Date) => utcDay(b) - utcDay(a);
const monthEnd = (d: Date) => new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();

/** One step along a rhythm. `anchor` is the usual day of the month, so a charge on the 31st returns to it after February. */
function step(d: Date, r: Rhythm, way: 1 | -1, anchor = d.getDate()): Date {
  if (r.days) return new Date(d.getFullYear(), d.getMonth(), d.getDate() + way * r.days);
  const first = new Date(d.getFullYear(), d.getMonth() + way * r.months, 1);
  return new Date(first.getFullYear(), first.getMonth(), Math.min(anchor, monthEnd(first)));
}

function stepDayNum(c: Charge, r: Rhythm): number {
  if (r.days) return c.dayNum - r.days;
  const d = c.day;
  const y = d.getFullYear();
  const m = d.getMonth() - r.months;
  const end = new Date(y, m + 1, 0).getDate();
  return Math.round(Date.UTC(y, m, Math.min(d.getDate(), end)) / DAY);
}

/** First index in sorted `list` with `dayNum >= target`. */
function lowerBound(list: Charge[], target: number): number {
  let lo = 0, hi = list.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (list[mid].dayNum < target) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/** A plan billed in dollars moves by a rupee or two. A shop's bills move by more. */
const close = (a: number, b: number) => Math.abs(a - b) <= Math.max(1, Math.max(a, b) * 0.03);
const RISE = 1.6;

/** Steps back from the latest charge for as long as the rhythm holds. A plan may raise its price once along the way. */
function chainFrom(last: Charge, earlier: Charge[], r: Rhythm, store: boolean): Charge[] {
  const chain = [last];
  let rose = false;
  for (;;) {
    const next = chain[0];
    const dueNum = stepDayNum(next, r);
    const minDay = dueNum - r.slip;
    const maxDay = Math.min(dueNum + r.slip, next.dayNum - 1);
    let best: Charge | undefined;
    let bestAmt = Infinity;
    let bestDay = Infinity;
    for (let i = lowerBound(earlier, minDay); i < earlier.length; i++) {
      const c = earlier[i];
      if (c.dayNum > maxDay) break;
      if (!(close(c.amount, next.amount) || (c.flagged && next.flagged && !store) || (!rose && c.amount < next.amount && next.amount <= c.amount * RISE))) continue;
      const amtDiff = Math.abs(c.amount - next.amount);
      const dayDiff = Math.abs(dueNum - c.dayNum);
      if (amtDiff < bestAmt || (amtDiff === bestAmt && dayDiff < bestDay)) {
        best = c;
        bestAmt = amtDiff;
        bestDay = dayDiff;
      }
    }
    if (!best) return chain;
    if (!close(best.amount, next.amount)) rose = true;
    chain.unshift(best);
  }
}

/** How many charges it takes to be sure. A bank that calls it a mandate has already said so. */
function enough(chain: Charge[], every: Every, service?: Service) {
  if (chain.at(-1)!.flagged) return 1;
  if (service && !service.store) return every === 'week' ? 3 : 2;
  return every === 'week' ? 6 : 3;
}

type Plan = { chain: Charge[]; every: Every };
/** Longest rhythm (year = 366d) plus its late grace (5d); anything older than `from - MAX_STALE` can never be upcoming for `today >= from`. */
const MAX_STALE = 372;

function plansIn(charges: Charge[], service: Service | undefined, minLastDay: number): Plan[] {
  const plans: Plan[] = [];
  let free = charges.slice();
  while (free.length) {
    const last = free[free.length - 1];
    if (last.dayNum < minLastDay) break;
    let best: Plan = { every: RHYTHMS[0].every, chain: chainFrom(last, free, RHYTHMS[0], !!service?.store) };
    for (let i = 1; i < RHYTHMS.length; i++) {
      const r = RHYTHMS[i];
      const chain = chainFrom(last, free, r, !!service?.store);
      if (chain.length > best.chain.length) best = { every: r.every, chain };
    }
    const steady = best.chain.length >= enough(best.chain, best.every, service);
    let found = false;
    if (steady) {
      let alone = !!service || last.flagged;
      if (!alone) {
        const startDay = best.chain[0].dayNum;
        const inChain = new Set(best.chain);
        alone = true;
        for (let i = lowerBound(charges, startDay + 1); i < charges.length; i++) {
          if (!inChain.has(charges[i])) { alone = false; break; }
        }
      }
      if (alone && !plans.some((p) => close(p.chain.at(-1)!.amount, last.amount))) found = true;
    }
    if (found) {
      plans.push(best);
      if (service && !service.store) break;
      const used = new Set(best.chain);
      free = free.filter((c) => !used.has(c));
    } else {
      free.pop();
    }
  }
  return plans;
}

const FILLER = new Set(['pvt', 'private', 'ltd', 'limited', 'llp', 'inc', 'india', 'com', 'www', 'in', 'upi', 'autopay', 'mandate', 'payment', 'payments']);
/** What a bank message is called when it names nobody. Two of these may be two different payees. */
const NOBODY = new Set(['unknown payee', 'atm cash', 'upi lite top up']);

const nameCache = new Map<string, string>();
function nameOf(merchant: string): string {
  const cached = nameCache.get(merchant);
  if (cached !== undefined) return cached;
  const words = plain(merchant).split(' ');
  const out = words.filter((w) => !FILLER.has(w)).join('') || words.join('');
  if (nameCache.size > 2000) nameCache.clear();
  nameCache.set(merchant, out);
  return out;
}

/** As in `mergeSpends`, one name may hold the other: "Cult Fit" and "CULTFIT HEALTHCARE PVT LTD". */
const samePayee = (a: string, b: string) => a === b || (Math.min(a.length, b.length) >= 5 && (a.includes(b) || b.includes(a)));

const OWED = /\b(?:emi|loans?|finance|finserv|fincorp|insurance|assurance|lic|mutual funds?|sip|rent|credit card|cred|electricity|mahavitaran|msedcl|bescom|bses|tata power)\b/i;
function isOwed(s: Spend, service = serviceFor(s.merchant)) {
  const kind = placeFor(s)?.kind;
  return isFinance(kind) || kind === 'bills' || (!service && OWED.test(plain(s.merchant)));
}
/** Money that has to be paid. Rent sent by hand each month is a fixed sum too. */
export const mustPay = (u: Upcoming, rent?: number) => u.owed || u.amount === rent;
/** The only repeats we may offer to stop: subscriptions we recognise. A person or an unknown payee may be a landlord or house help. */
export const mayStop = (u: Upcoming, rent?: number) => !mustPay(u, rent) && placeOf(u.merchant)?.kind === 'subscription';
/** What they can stop when they ask for it themselves, such as a gym the bank collects for. */
export const canStop = (u: Upcoming, rent?: number) => mayStop(u, rent) || (u.mandate && !mustPay(u, rent));

type Group = { key: string; service?: Service; charges: Charge[]; byAmount: Map<number, Charge[]> };

function groups(spends: Spend[]) {
  const named: { s: Spend; service?: Service; name: string }[] = [];
  for (const s of spends) {
    if (!s.repeats && !((s.source === 'sms' || s.source === 'statement') && !NOBODY.has(plain(s.merchant)))) continue;
    const service = serviceFor(s.merchant);
    named.push({ s, service, name: service?.id ?? nameOf(s.merchant) });
  }
  named.sort((a, b) => a.name.length - b.name.length || a.s.at.localeCompare(b.s.at));

  const out: Group[] = [];
  const byService = new Map<string, Group>();
  const byKey = new Map<string, Group>();
  const longKeys: Group[] = [];

  for (const { s, service, name } of named) {
    let g: Group | undefined;
    if (service) {
      g = byService.get(name);
      if (!g) { g = { key: name, service, charges: [], byAmount: new Map() }; byService.set(name, g); out.push(g); }
    } else {
      g = byKey.get(name);
      if (!g && name.length >= 5) {
        for (let i = 0; i < longKeys.length; i++) {
          if (name.includes(longKeys[i].key)) { g = longKeys[i]; break; }
        }
      }
      if (!g) {
        g = { key: name, service: undefined, charges: [], byAmount: new Map() };
        byKey.set(name, g);
        if (name.length >= 5) longKeys.push(g);
        out.push(g);
      }
    }
    const day = midnight(new Date(s.at));
    const dayNum = utcDay(day);
    // A statement may post the payment a day after the message.
    const sameAmt = g.byAmount.get(s.amount);
    const twin = sameAmt?.find((c) => c.source !== s.source && Math.abs(dayNum - c.dayNum) <= 2);
    if (twin) {
      twin.flagged ||= !!s.repeats;
      twin.owed ||= isOwed(s, service);
      twin.account ??= s.account;
      if (dayNum < twin.dayNum) { twin.day = day; twin.dayNum = dayNum; }
    } else {
      const charge: Charge = { day, dayNum, account: s.account, amount: s.amount, flagged: !!s.repeats, owed: isOwed(s, service), merchant: s.merchant, source: s.source };
      g.charges.push(charge);
      if (sameAmt) sameAmt.push(charge);
      else g.byAmount.set(s.amount, [charge]);
    }
  }
  for (const g of out) g.charges.sort((a, b) => a.dayNum - b.dayNum);
  return out;
}

type Detected = { key: string; service?: Service; plans: Plan[]; /** Paid only twice so far. */ two?: Charge[] };
/** A loan, insurance or an investment paid twice, the same and a month apart. Two don't prove that it goes on. */
const twice = (all: Charge[]) => (all.length === 2 && all.every((c) => c.owed) && all[0].amount === all[1].amount && Math.abs(stepDayNum(all[1], RHYTHMS[0]) - all[0].dayNum) <= RHYTHMS[0].slip ? all : undefined);
const detected = new WeakMap<Spend[], { from: number; until: number; charges: Detected[]; byDay: Map<number, Upcoming[]> }>();

function recurring(spends: Spend[], today: Date) {
  const todayMs = +today;
  const saved = detected.get(spends);
  if (saved && saved.from <= todayMs && todayMs < saved.until) return saved;
  let from = -Infinity, until = Infinity;
  const past: Spend[] = [];
  for (const s of spends) {
    if (s.source === 'plan') continue;
    const day = +midnight(new Date(s.at));
    if (day > todayMs) { if (day < until) until = day; continue; }
    if (day > from) from = day;
    past.push(asPaid(s));
  }
  const minLastDay = Number.isFinite(from) ? utcDay(new Date(from)) - MAX_STALE : -Infinity;
  const charges = groups(past).map(({ key, service, charges }) => { const plans = plansIn(charges, service, minLastDay); const two = plans.length ? undefined : twice(charges); return { key, service, plans, ...(two && { two }) }; });
  const entry = { from, until, charges, byDay: new Map<number, Upcoming[]>() };
  detected.set(spends, entry);
  return entry;
}

const lenderCache = new Map<string, boolean>();
function isPossibleLender(merchant: string): boolean {
  const hit = lenderCache.get(merchant);
  if (hit !== undefined) return hit;
  const res = possibleLender(merchant);
  if (lenderCache.size > 2000) lenderCache.clear();
  lenderCache.set(merchant, res);
  return res;
}

/** “Finance” alone is ambiguous. Require three consecutive matching instalments before using it. */
export function monthlyLoans(rows: Spend[]): Spend[] {
  const candidates = new Map<string, Spend[]>();
  for (const s of rows) {
    if ((s.source !== 'sms' && s.source !== 'statement') || s.amount <= 0 || s.planned || s.needsReview === false || s.place?.by === 'you' || s.purpose && s.purpose !== 'loan') continue;
    if (!isPossibleLender(s.merchant) || !['local', 'loan'].includes(placeFor(s)?.kind ?? 'local')) continue;
    const key = nameOf(s.merchant);
    const group = candidates.get(key) ?? [];
    group.push(s);
    candidates.set(key, group);
  }
  const loans = new Set<Spend>();
  const month = rhythmOf('month');
  for (const group of candidates.values()) {
    if (group.length < 3) continue;
    group.sort((a, b) => a.at.localeCompare(b.at));
    for (let i = 2; i < group.length; i++) {
      const three = group.slice(i - 2, i + 1);
      const anchor = midnight(new Date(three[0].at));
      if (three.every((s, j) => close(s.amount, three[0].amount) && Math.abs(daysBetween(midnight(new Date(s.at)), step(anchor, { ...month, months: j }, 1))) <= month.slip)) {
        three.filter((s) => !s.purpose).forEach((s) => loans.add(s));
      }
    }
  }
  return loans.size ? rows.map((s) => (loans.has(s) ? { ...s, purpose: 'loan' as const, categoryId: 'other', needsReview: undefined, place: undefined } : s)) : rows;
}

/** The next charge of every plan still running, soonest first. */
export function upcoming(spends: Spend[], now: Date): Upcoming[] {
  const today = midnight(now);
  const entry = recurring(spends, today);
  const todayNum = utcDay(today);
  const hit = entry.byDay.get(todayNum);
  if (hit) return hit;
  const out = entry.charges
    .flatMap(({ key, service, plans }) => {
      return plans.flatMap(({ chain, every }): Upcoming[] => {
        const r = rhythmOf(every);
        const last = chain.at(-1)!;
        const anchor = last.day.getDate() === monthEnd(last.day) ? Math.max(...chain.map((c) => c.day.getDate())) : last.day.getDate();
        let on = step(last.day, r, 1, anchor);
        if (daysBetween(on, today) > r.late) return [];
        if (on < today) on = step(on, r, 1, anchor);
        const merchant = service?.name ?? last.merchant;
        return [{ key: service?.store || plans.length > 1 ? `${key}:${last.amount}` : key, merchant, amount: last.amount, on, inDays: daysBetween(today, on), every, last: last.day, service, account: last.account, mandate: last.flagged, owed: chain.some((c) => c.owed) }];
      });
    })
    .sort((a, b) => a.inDays - b.inDays);
  if (entry.byDay.size >= 16) entry.byDay.clear();
  entry.byDay.set(todayNum, out);
  return out;
}

/** What may go on, because it was paid in the last two months: the day it would leave next. */
export function mayRepeat(spends: Spend[], now: Date): Upcoming[] {
  const today = midnight(now);
  return recurring(spends, today).charges.flatMap(({ key, two }) => {
    if (!two) return [];
    const { day: last, merchant, amount, account } = two[1];
    const on = step(last, RHYTHMS[0], 1);
    return on < today ? [] : [{ key, merchant, amount, on, inDays: daysBetween(today, on), every: 'month' as const, last, account, mandate: false, owed: true }];
  });
}
/** Every day it is charged, from the next one on and before `until`. */
export function chargeDays(u: Upcoming, until: Date): Date[] {
  // The 28 February of what is paid on the 31st leads to 31 March.
  const anchor = Math.max(u.on.getDate(), u.last.getDate());
  const out: Date[] = [];
  for (let on = u.on; on < until; on = step(on, rhythmOf(u.every), 1, anchor)) out.push(on);
  return out;
}

/** What all of them cost in an average month, in whole rupees. */
export const monthlyTotal = (list: Upcoming[]) => Math.round(monthlyCost(list));
export const monthlyCost = (list: Upcoming[]) => list.reduce((n, u) => n + u.amount * rhythmOf(u.every).perMonth, 0);

/** What the person decided about one charge. `kept` and `went` hold the day it was due, `cancelled` the day they said so. */
export type Choice = { kept?: string; went?: string; cancelled?: string };
export type Choices = Record<string, Choice>;

/** The key a choice is saved under, which may be a longer or shorter form of the same name. */
export function choiceKey(u: Upcoming, choices: Choices): string {
  if (choices[u.key]) return u.key;
  const [name, amount] = u.key.split(':');
  const same = (k: string) => { const [n, a] = k.split(':'); return a === amount && !u.service && samePayee(n, name); };
  return Object.keys(choices).find(same) ?? u.key;
}

/** The expected day can move a little when a statement arrives, but not to the next charge. */
const NEAR_DAYS = 3;
const near = (day: string | undefined, on: Date) => !!day && Math.abs(daysBetween(new Date(`${day}T00:00:00`), on)) <= NEAR_DAYS;

export type Standing = 'open' | 'kept' | 'asking' | 'cancelled';

export function standing(u: Upcoming, choices: Choices = {}): Standing {
  const c = choices[choiceKey(u, choices)];
  // A charge well after they cancelled means the plan is still running, so it counts again.
  if (c?.cancelled && daysBetween(new Date(`${c.cancelled}T00:00:00`), u.last) <= NEAR_DAYS) return 'cancelled';
  if (near(c?.went, u.on)) return 'asking';
  return near(c?.kept, u.on) ? 'kept' : 'open';
}

/** Everything still expected to be charged, which leaves out what the person said they cancelled. */
export const running = (spends: Spend[], now: Date, choices?: Choices) => upcoming(spends, now).filter((u) => standing(u, choices) !== 'cancelled');
