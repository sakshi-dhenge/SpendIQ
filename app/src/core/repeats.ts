import { isFinance, placeFor, possibleLender } from './merchants.ts';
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
  /** The account or card it left last time. */
  account?: string;
};

type Charge = { day: Date; account?: string; amount: number; flagged: boolean; owed: boolean; merchant: string; source: Spend['source'] };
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
const daysBetween = (a: Date, b: Date) => Math.round((b.getTime() - a.getTime()) / DAY);
const monthEnd = (d: Date) => new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();

/** One step along a rhythm. `anchor` is the usual day of the month, so a charge on the 31st returns to it after February. */
function step(d: Date, r: Rhythm, way: 1 | -1, anchor = d.getDate()): Date {
  if (r.days) return new Date(d.getFullYear(), d.getMonth(), d.getDate() + way * r.days);
  const first = new Date(d.getFullYear(), d.getMonth() + way * r.months, 1);
  return new Date(first.getFullYear(), first.getMonth(), Math.min(anchor, monthEnd(first)));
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
    const due = step(next.day, r, -1);
    const fits = (c: Charge) => close(c.amount, next.amount) || (c.flagged && next.flagged && !store) || (!rose && c.amount < next.amount && next.amount <= c.amount * RISE);
    const before = earlier
      .filter((c) => c.day < next.day && Math.abs(daysBetween(c.day, due)) <= r.slip && fits(c))
      .sort((a, b) => Math.abs(a.amount - next.amount) - Math.abs(b.amount - next.amount) || Math.abs(daysBetween(a.day, due)) - Math.abs(daysBetween(b.day, due)))[0];
    if (!before) return chain;
    if (!close(before.amount, next.amount)) rose = true;
    chain.unshift(before);
  }
}

/** How many charges it takes to be sure. A bank that calls it a mandate has already said so. */
function enough(chain: Charge[], every: Every, service?: Service) {
  if (chain.at(-1)!.flagged) return 1;
  if (service && !service.store) return every === 'week' ? 3 : 2;
  return every === 'week' ? 6 : 3;
}

type Plan = { chain: Charge[]; every: Every };

function plansIn(charges: Charge[], service?: Service): Plan[] {
  const plans: Plan[] = [];
  let free = charges;
  while (free.length) {
    const last = free.at(-1)!;
    const best = RHYTHMS.map((r) => ({ every: r.every, chain: chainFrom(last, free, r, !!service?.store) })).reduce((a, b) => (b.chain.length > a.chain.length ? b : a));
    const steady = best.chain.length >= enough(best.chain, best.every, service);
    // Anything else bought there since it began means a shop or a restaurant, not a plan.
    const alone = !!service || last.flagged || charges.every((c) => c.day <= best.chain[0].day || best.chain.includes(c));
    const again = plans.some((p) => close(p.chain.at(-1)!.amount, last.amount));
    const found = steady && alone && !again;
    if (found) plans.push(best);
    if (found && service && !service.store) break;
    free = free.filter((c) => (found ? !best.chain.includes(c) : c !== last));
  }
  return plans;
}

const FILLER = new Set(['pvt', 'private', 'ltd', 'limited', 'llp', 'inc', 'india', 'com', 'www', 'in', 'upi', 'autopay', 'mandate', 'payment', 'payments']);
/** What a bank message is called when it names nobody. Two of these may be two different payees. */
const NOBODY = new Set(['unknown payee', 'atm cash', 'upi lite top up']);

function nameOf(merchant: string): string {
  const words = plain(merchant).split(' ');
  return words.filter((w) => !FILLER.has(w)).join('') || words.join('');
}

/** As in `mergeSpends`, one name may hold the other: "Cult Fit" and "CULTFIT HEALTHCARE PVT LTD". */
const samePayee = (a: string, b: string) => a === b || (Math.min(a.length, b.length) >= 5 && (a.includes(b) || b.includes(a)));

const OWED = /\b(?:emi|loans?|finance|finserv|fincorp|insurance|assurance|lic|mutual funds?|sip|rent|credit card|cred|electricity|mahavitaran|msedcl|bescom|bses|tata power)\b/i;
function isOwed(s: Spend) {
  const kind = placeFor(s)?.kind;
  return isFinance(kind) || kind === 'bills' || (!serviceFor(s.merchant) && OWED.test(plain(s.merchant)));
}
/** Money that has to be paid. Rent sent by hand each month is a fixed sum too. */
export const mustPay = (u: Upcoming, rent?: number) => u.owed || u.amount === rent;

function groups(spends: Spend[]) {
  const usable = spends.filter((s) => s.repeats || ((s.source === 'sms' || s.source === 'statement') && !NOBODY.has(plain(s.merchant))));
  const out: { key: string; service?: Service; charges: Charge[] }[] = [];
  const named = usable
    .map((s) => { const service = serviceFor(s.merchant); return { s, service, name: service?.id ?? nameOf(s.merchant) }; })
    .sort((a, b) => a.name.length - b.name.length || a.s.at.localeCompare(b.s.at));
  for (const { s, service, name } of named) {
    let g = out.find((x) => (service || x.service ? x.key === name && x.service === service : samePayee(x.key, name)));
    if (!g) out.push((g = { key: name, service, charges: [] }));
    const day = midnight(new Date(s.at));
    // A statement may post the payment a day after the message.
    const twin = g.charges.find((c) => c.amount === s.amount && c.source !== s.source && Math.abs(daysBetween(c.day, day)) <= 2);
    if (twin) {
      twin.flagged ||= !!s.repeats;
      twin.owed ||= isOwed(s);
      twin.account ??= s.account;
      if (day < twin.day) twin.day = day;
    } else g.charges.push({ day, account: s.account, amount: s.amount, flagged: !!s.repeats, owed: isOwed(s), merchant: s.merchant, source: s.source });
  }
  for (const g of out) g.charges.sort((a, b) => a.day.getTime() - b.day.getTime());
  return out;
}

type Detected = { key: string; service?: Service; plans: Plan[] };
const detected = new WeakMap<Spend[], { from: number; until: number; charges: Detected[] }>();

function recurring(spends: Spend[], today: Date) {
  const saved = detected.get(spends);
  if (saved && saved.from <= +today && +today < saved.until) return saved.charges;
  let from = -Infinity, until = Infinity;
  const past = spends.filter(s => {
    if (s.source === 'plan') return false;
    const day = +midnight(new Date(s.at));
    if (day > +today) { until = Math.min(until, day); return false; }
    from = Math.max(from, day);
    return true;
  });
  const charges = groups(past.map(asPaid)).map(({ key, service, charges }) => ({ key, service, plans: plansIn(charges, service) }));
  detected.set(spends, { from, until, charges });
  return charges;
}

/** “Finance” alone is ambiguous. Require three consecutive matching instalments before using it. */
export function monthlyLoans(rows: Spend[]): Spend[] {
  const candidates = new Map<string, Spend[]>();
  for (const s of rows) {
    if ((s.source !== 'sms' && s.source !== 'statement') || s.amount <= 0 || s.planned || s.needsReview === false || s.place?.by === 'you' || s.purpose && s.purpose !== 'loan') continue;
    if (!possibleLender(s.merchant) || !['local', 'loan'].includes(placeFor(s)?.kind ?? 'local')) continue;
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
  return loans.size ? rows.map((s) => loans.has(s) ? { ...s, purpose: 'loan', categoryId: 'other', needsReview: undefined, place: undefined } : s) : rows;
}

/** The next charge of every plan still running, soonest first. */
export function upcoming(spends: Spend[], now: Date): Upcoming[] {
  const today = midnight(now);
  return recurring(spends, today)
    .flatMap(({ key, service, plans }) => {
      return plans.flatMap(({ chain, every }): Upcoming[] => {
        const r = rhythmOf(every);
        const last = chain.at(-1)!;
        const anchor = last.day.getDate() === monthEnd(last.day) ? Math.max(...chain.map((c) => c.day.getDate())) : last.day.getDate();
        let on = step(last.day, r, 1, anchor);
        if (daysBetween(on, today) > r.late) return [];
        if (on < today) on = step(on, r, 1, anchor);
        const merchant = service?.name ?? last.merchant;
        return [{ key: service?.store || plans.length > 1 ? `${key}:${last.amount}` : key, merchant, amount: last.amount, on, inDays: daysBetween(today, on), every, last: last.day, service, account: last.account, owed: chain.some((c) => c.owed) }];
      });
    })
    .sort((a, b) => a.inDays - b.inDays);
}

/** What all of them cost in an average month, in whole rupees. */
export const monthlyTotal = (list: Upcoming[]) => Math.round(list.reduce((n, u) => n + u.amount * rhythmOf(u.every).perMonth, 0));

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
