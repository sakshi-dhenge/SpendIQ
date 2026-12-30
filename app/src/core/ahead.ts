import { everyday, groupIn } from '../brain/nextMonth.ts';
import { cardBills, freeToSave, type Free } from './accounts.ts';
import { categoryState } from './money.ts';
import { budgetsNeed, chargesTo, moneyNow, rentUnseen, rentWaits, type Held } from './moneyNow.ts';
import { FOR_NEXT, maybePaid, moneyLasts, paydays, paydaysTo, usualPay } from './pay.ts';
import { running, type Choices, type Upcoming } from './repeats.ts';
import type { Profile, Told } from './types.ts';

/**
 * The days to come as one dated list: what the bank has now, then every payment in and out with its day. Whatever is said of a day is
 * read from this list, so what they suppose changes the list and never a sum. With nothing supposed, today's `free` is that of
 * `moneyNow`, and a later day's is what `moneyNow` will say then, if all goes as usual.
 */
export type Suppose = {
  /** The day they ask about. */
  day?: Date;
  gets?: { amount: number; on: Date };
  /** The day the next pay comes instead. */
  pay?: Date | 'never';
  /** A pay on this day too. */
  also?: Date;
  /** Regular payments that end now, and budgets nothing more is spent of. */
  stops?: Upcoming[]; stopsRent?: boolean; skip?: string[];
  /** `saved` was set aside for this very thing. */
  buys?: { amount: number; on: Date; budget?: string; saved?: number };
};
/** Something to be paid on a day. */
export type Out = { is: 'card' | 'repeat' | 'rent'; amount: number; on: Date; u?: Upcoming; account?: string; /** The least the card takes. */ least?: number; /** A budget keeps money for it already. */ held?: true; /** Its day isn't known. */ undated?: true };
/** Everyday spending from one day until another. */
type Living = { from: Date; to: Date; amount: number };
export type Then = {
  free: Free; /** What is over when every promise to a goal is kept whole. Below 0 it is what is missing for that. */ room: number; /** Pays that came by then. */ pays: number; /** Everything that leaves before this day is kept aside. */ end: Date;
  /** What can't be told then: how much a pay brings, or what a month takes. */ unknown?: 'pay' | 'month';
};
export type Days = ReturnType<typeof daysAhead>;

const midnight = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
/** A month after 31 January is the end of February. */
const later = (d: Date, months: number, days = 0) => new Date(d.getFullYear(), d.getMonth() + months, Math.min(d.getDate(), new Date(d.getFullYear(), d.getMonth() + months + 1, 0).getDate()) + days);
const last = (...all: Date[]) => new Date(Math.max(...all.map(Number)));
const sum = (all: { amount: number }[]) => all.reduce((n, x) => n + x.amount, 0);
/** How many months lie between two days: from one payday to the next is one, however long it is. */
function monthsIn(from: Date, to: Date): number {
  let n = 0;
  while (later(from, n + 1) <= to) n++;
  const [start, end] = [later(from, n), later(from, n + 1)];
  return n + (+to - +start) / (+end - +start);
}
const part = (x: Living, end: Date) => x.amount * Math.min(1, Math.max(0, (+end - +x.from) / (+x.to - +x.from)));

export function daysAhead(l: Omit<Held, 'told' | 'profile'> & { told?: Told[]; choices?: Choices; profile?: Partial<Profile> }, now: Date, s: Suppose = {}) {
  const today = midnight(now);
  const held = { ...l, told: l.told ?? [] };
  const day = s.day && s.day > today ? s.day : today;
  const far = later(day, 26);
  const home = moneyNow(held, now, l.choices);
  const { accounts, promised } = home;
  const skip = l.categories.filter((c) => s.skip?.includes(c.id));
  // Of a budget that is left alone only its room goes to nobody. What was spent stays spent, and later it needs nothing.
  const trimmed = skip.length ? { ...held, categories: l.categories.map((c) => (skip.includes(c) ? { ...c, limit: Math.min(c.limit, categoryState(c, l.spends, now).spent) } : c)) } : held;
  const { free } = moneyNow(trimmed, now, l.choices);

  // The pays, and until when the money of each has to last.
  const known = [...(s.also ? [s.also] : []), ...(paydays(held.told, now).length || l.payday ? paydaysTo(far, l, now) : [])];
  const pays = s.pay === 'never' ? [] : s.pay ? [s.pay, ...known.slice(1).filter((d) => d > (s.pay as Date))] : known;
  const pay = usualPay(held.told, l.profile?.monthlyPay ?? 0, now) || undefined;
  const month = moneyLasts(held.told, now, l.payday).bills;
  const ends = [!pays.length ? last(month, ...(s.pay ? [later(today, 1)] : []), ...(s.day ? [later(day, 0, 1)] : [])) : s.pay && (pays[0] >= month || +month === +known[0]) ? pays[0] : month];
  pays.forEach((p, i) => { const next = new Date(p.getFullYear(), p.getMonth() + 1, 1); ends.push(last(ends[i], p.getDate() >= FOR_NEXT ? later(next, 1) : last(next, pays[i + 1] ?? next))); });
  // Before a pay the budgets say what everyday spending needs, as on Home. After it, a month takes what it usually does.
  const budgeted = pays.length ? last(ends[0], month) : far;

  const gone = (u: Upcoming) => !!s.stops?.includes(u) || (skip.length > 0 && skip.some((c) => c.id === groupIn(u, l)));
  const charges = chargesTo(far, l, now, new Set(l.categories.filter((c) => c.limit > 0).map((c) => c.id))).map(({ u, on, held }): Out => ({ is: 'repeat', amount: u.amount, on, u, ...(held && on < budgeted && { held: true }) }));
  const rent: Out[] = s.stopsRent ? [] : [{ amount: rentWaits(l, now), on: today, undated: true as const }, ...Array.from({ length: 26 }, (_, i) => ({ amount: rentUnseen(l, now), on: new Date(now.getFullYear(), now.getMonth() + i + 1, 1) }))].filter((x) => x.amount > 0).map((x) => ({ ...x, is: 'rent' as const }));
  const cards = accounts.sure ?? accounts.cards;
  const outs: Out[] = [
    ...cardBills({ ...accounts, cards }, now).map((b): Out => ({ is: 'card', amount: b.amount, on: b.on, account: b.name, least: cards.find((k) => k.account === b.name)?.bill?.least })),
    ...charges.filter((x) => !gone(x.u!)), ...rent,
  ].sort((a, b) => +a.on - +b.on);

  const usual = everyday(l, now)?.filter((p) => !skip.some((c) => c.id === p.id));
  const monthly = usual && usual.reduce((n, p) => n + p.usual, 0);
  const limits = l.categories.reduce((n, c) => n + (skip.includes(c) ? 0 : c.limit), 0);
  const needs = l.categories.some((c) => c.limit > 0) ? limits : monthly;
  const living: Living[] = [{ from: today, to: month, amount: free ? budgetsNeed(trimmed, now, l.categories.filter((c) => !skip.includes(c))) : 0 }];
  // Month by month, so that a day's share is the same however far they ask.
  const live = (from: Date, to: Date, each = 0) => {
    for (let [i, at] = [1, from]; at < to; i++) { const next = later(from, i); living.push({ from: at, to: next < to ? next : to, amount: each * Math.min(1, (+to - +at) / (+next - +at)) }); at = next; }
  };
  live(month, ends[0], needs);
  if (pays.length) pays.forEach((_, i) => live(last(ends[i], budgeted), ends[i + 1], monthly));
  else live(last(ends[0], month), far, needs);

  /** How many pays came by a day. */
  const stretch = (d: Date) => pays.filter((p) => p <= d).length;
  const gets = (d: Date) => (s.gets && s.gets.on <= d ? s.gets.amount : 0);
  /** The part of a purchase that its budget, or a usual month of it, keeps already. Only what is above that is new. */
  const { buys } = s;
  const covered = ((): number => {
    const c = buys && l.categories.find((x) => x.id === buys.budget && !skip.includes(x));
    if (!c || !buys || !free) return 0;
    const [i, same] = [stretch(buys.on), buys.on < new Date(now.getFullYear(), now.getMonth() + 1, 1)];
    const has = same ? Math.max(0, categoryState(c, l.spends, now).left) : c.limit;
    const kept = i ? (usual?.find((p) => p.id === c.id)?.usual ?? 0) * Math.min(1, monthsIn(ends[i - 1], ends[i])) : sum(living.map((x) => ({ amount: part(x, ends[0]) })));
    return Math.round(Math.min(buys.amount - (buys.saved ?? 0), has, kept));
  })();
  const fresh = buys ? buys.amount - (buys.saved ?? 0) - covered : 0;
  const cost = buys?.amount ?? 0;

  /** What is free on a day, once everything is kept aside that leaves before the pay after it. With `bought`, the purchase is paid. */
  function on(d: Date, bought = false): Then | undefined {
    if (!free) return undefined;
    const [i, paid] = [stretch(d), bought && !!buys];
    const end = ends[i];
    const unknown = i && pay === undefined ? 'pay' : i && monthly === undefined ? 'month' : undefined;
    const coming = sum(outs.filter((x) => x.is !== 'card' && !x.held && x.on < end));
    const need = Math.round(sum(living.map((x) => ({ amount: part(x, end) }))));
    const [has, needs, goals, keeps] = [free.bank + gets(d) + (pay ?? 0) * i - (paid ? cost : 0), need - (paid ? covered : 0), promised - (paid ? buys?.saved ?? 0 : 0), l.profile?.cushion ?? 0];
    return { free: freeToSave(has, free.card, coming, needs, goals, keeps), room: has - free.card - coming - needs - goals - keeps, pays: i, end, ...(unknown && { unknown }) };
  }
  /** The last day the bank reaches when nothing more comes in, with all that is owed on the cards off. */
  function lasts(bought: boolean): Date | undefined {
    for (let d = today; free && d < far; d = later(d, 0, 1)) {
      const next = later(d, 0, 1);
      if (free.bank + gets(d) - free.card - (bought && buys && buys.on <= d ? cost : 0) < sum(outs.filter((x) => x.is !== 'card' && !x.held && x.on < next)) + sum(living.map((x) => ({ amount: part(x, next) })))) return later(d, 0, -1);
    }
    return undefined;
  }
  // All that is owed on a card leaves with its bill. What no bill shows yet comes in a later one.
  const onCards = cards.map((k) => ({ amount: k.owed, on: k.bill ? new Date(`${k.bill.due}T00:00:00`) : later(today, 1) }));
  /** The first day of these on which the bank can't pay what falls due, though money comes after it: how much is missing until then. */
  function dry(to: Date, bought: boolean): { from: Date; until: Date; short: number } | undefined {
    const paid = bought && buys ? buys : undefined;
    const left = (d: Date) => { const next = later(d, 0, 1); return !free ? 0 : free.bank + gets(d) + (pay ?? 0) * stretch(d) - (paid && paid.on <= d ? cost - covered : 0) - sum(onCards.filter((x) => x.on < next)) - sum(outs.filter((x) => x.is !== 'card' && !x.held && x.on < next)) - sum(living.map((x) => ({ amount: part(x, next) }))); };
    const comes = [...(s.gets ? [s.gets.on] : []), ...pays].filter((d) => d > today && d <= to).sort((a, b) => +a - +b);
    for (let d = today; comes.length && d < comes.at(-1)!; d = later(d, 0, 1)) if (left(d) < 0) { const until = comes.find((x) => x > d)!; return { from: d, until, short: Math.round(-left(later(until, 0, -1))) }; }
    return undefined;
  }
  return {
    /** Whether anything says what everyday spending needs. */
    live: needs !== undefined,
    accounts, home: home.free, today, day, pays, pay, ends, outs, gets: s.gets, fresh, covered, promised, on, lasts, dry,
    /** The next usual payday, when a pay that is here already may have been for it. No pay is counted on it. */
    maybe: s.pay || s.also ? undefined : maybePaid(l, now),
    /** All that has to be paid before a day, a late bill too. */
    due: (end: Date) => outs.filter((x) => x.on < end),
    /** What stopping keeps before a day. */
    spared: (end: Date) => sum(charges.filter((x) => !x.held && x.on < end && s.stops?.includes(x.u!))) + (s.stopsRent ? rentWaits(l, now) : 0),
    /** What the known banks have on a day, with what came in by then. */
    bank: (d: Date) => sum(accounts.banks) + gets(d) + (pay ?? 0) * stretch(d),
    regular: running(l.spends, now, l.choices),
  };
}
