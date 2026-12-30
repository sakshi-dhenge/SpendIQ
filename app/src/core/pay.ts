import type { Told } from './types.ts';

/** One time their pay really came, from any of their banks. */
export type Paid = { at: string; amount: number };

const DAY = 86_400_000;
/** A credit is pay when the bank says so, when a company sends one like it every month, or when the same sum came three months running. Its size alone never makes it pay: it can be a loan. */
const LIKE = 0.2;
const MONTH = [20, 40] as const;
/** Two pays this close are one payday. */
const TOGETHER = 1.5 * DAY;
/** Pay this late in a month is for the next one. */
export const FOR_NEXT = 25;
/** After this many days without it, pay isn't only late. */
const LATE = 4;

const near = (a: number, b: number) => Math.abs(a - b) <= Math.max(a, b) * LIKE;
const middle = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor((xs.length - 1) / 2)];

const seen = new WeakMap<Told[], Paid[]>();
/** Every payday we were told of, oldest first. A small sum from the same company, such as a claim, isn't one. */
export function paydays(told: Told[], now: Date): Paid[] {
  // A later instalment must not change today's pay or qualify an earlier credit as salary.
  if (told.some((r) => r.early || Date.parse(r.at) > +now)) told = told.filter((r) => !r.early && Date.parse(r.at) <= +now);
  let all = seen.get(told);
  if (!all) {
    const came = told.filter((r) => r.kind === 'came' && knownPay(r.amount)).sort((a, b) => a.at.localeCompare(b.at));
    // What they moved between their own accounts, or got back the same day, isn't money that came.
    const own = came.filter((r) => !told.some((o) => (o.kind === 'own' || o.kind === 'out') && o.account !== r.account && o.amount === r.amount && Math.abs(Date.parse(o.at) - Date.parse(r.at)) <= 2 * DAY));
    const said = own.filter((r) => r.pay === 'said');
    const company = own.filter((r) => r.pay === 'company');
    const like = (a: Told, b: Told) => { const days = (Date.parse(b.at) - Date.parse(a.at)) / DAY; return days >= MONTH[0] && days <= MONTH[1] && near(a.amount, b.amount); };
    const monthly = company.filter((r) => company.some((x) => like(x, r) || like(r, x)));
    // Money from home, or from a small employer who pays by UPI: the same sum three times, a month apart.
    const same = () => { const next = (r: Told) => own.find((x) => x.amount === r.amount && like(r, x)); return own.filter((r) => { const b = next(r); return !!b && !!next(b); }).flatMap((r) => own.filter((x) => x.amount === r.amount && x.at >= r.at)).filter((r, i, all) => all.indexOf(r) === i).sort((a, b) => a.at.localeCompare(b.at)); };
    const kind = said.length ? said : monthly.length ? monthly : same();
    const usual = kind.length ? middle(kind.map((r) => r.amount)) : 0;
    all = [];
    for (const r of kind) {
      if (r.amount < usual * 0.4) continue;
      const last = all.at(-1);
      if (last && Date.parse(r.at) - Date.parse(last.at) <= TOGETHER) last.amount += r.amount;
      else all.push({ at: r.at, amount: r.amount });
    }
    seen.set(told, all);
  }
  return all.filter((p) => Date.parse(p.at) <= +now);
}

// Zero in the stored profile means no answer yet. A scenario can separately specify zero pay.
export const knownPay = (amount?: number) => amount && amount > 0 && Number.isFinite(amount) ? amount : undefined;

/** What comes in in a usual month: the middle one of the last three, so a bonus isn't counted on. Falls back to what they told us. */
export function usualPay(told: Told[], said: number, now: Date): number {
  const paid = paydays(told, now);
  const months = [1, 2, 3].map((k) => { const m = new Date(now.getFullYear(), now.getMonth() - k + 1, 1); return paid.filter((p) => { const d = monthFor(new Date(p.at)); return d.getFullYear() === m.getFullYear() && d.getMonth() === m.getMonth(); }).reduce((n, p) => n + p.amount, 0); }).filter((n) => n > 0);
  return months.length > 1 || (months.length && !knownPay(said)) ? middle(months) : knownPay(said) ?? 0;
}
/** The month a pay is spent in. */
const monthFor = (d: Date) => new Date(d.getFullYear(), d.getMonth() + (d.getDate() >= FOR_NEXT ? 1 : 0), 1);

const midnight = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const on = (year: number, month: number, day: number) => new Date(year, month, Math.min(day, new Date(year, month + 1, 0).getDate()));

/** The day their pay usually comes, counted from the start of the month it is for: 1 is the 1st, and 0 the last day of the month before. One late pay doesn't move it. */
function usualDay(paid: Paid[]): number {
  return middle(paid.slice(-4).map((p) => { const d = new Date(p.at); return d.getDate() < FOR_NEXT ? d.getDate() : d.getDate() - new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(); }));
}
/** The day of the month they are paid: when it usually came, else as they said, else the 1st, when a month begins. */
function dayOfPay(told: Told[], said: number | 'last' | undefined, now: Date): number {
  const seen = paydays(told, now);
  // The 30th three times is the 30th, also in a month that has a 31st.
  const days = seen.slice(-4).map((p) => new Date(p.at));
  if (days.length > 1 && days.every((d) => d.getDate() === days[0].getDate()) && days.some((d) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getDate() !== 1)) return days[0].getDate();
  if (seen.length) { const d = usualDay(seen); return d > 0 ? d : d >= -1 ? 31 : 31 + d; }
  return said === 'last' ? 31 : said ?? 1;
}

/** A pay can come this many days before its usual one, for a weekend or a holiday. Then that day brings nothing more. */
const AHEAD = 5;
type PayLedger = { told?: Told[]; payday?: number | 'last' };
/**
 * The usual paydays after today and up to `by`. A pay is for the month `monthFor` says, so the day it stands for brings nothing more.
 * With `maybe` it came so much earlier that it can also be another income, and nobody knows which.
 */
function schedule(by: Date, l: PayLedger, now: Date): { on: Date; paid?: 'early' | 'maybe' }[] {
  const day = l.payday === 'last' ? 31 : dayOfPay(l.told ?? [], l.payday, now);
  const today = midnight(now);
  const last = paydays(l.told ?? [], now).at(-1);
  const here = last && midnight(new Date(last.at));
  const out: { on: Date; paid?: 'early' | 'maybe' }[] = [];
  for (let k = 0; out.length < 600; k++) {
    const d = on(now.getFullYear(), now.getMonth() + k, day);
    if (l.payday === 'last') while (d.getDay() % 6 === 0) d.setDate(d.getDate() - 1);
    if (+d > +by) return out;
    if (+d <= +today) continue;
    const early = here && +d > +here ? +d - +here : Infinity;
    const nearest = here && +monthFor(here) === +monthFor(d) && early < +here - +on(now.getFullYear(), now.getMonth() + k - 1, day);
    out.push({ on: d, ...(early <= AHEAD * DAY ? { paid: 'early' } : nearest && { paid: 'maybe' }) });
  }
  return out;
}
/** The paydays after today and up to `by`. */
export const paydaysTo = (by: Date, l: PayLedger, now: Date): Date[] => schedule(by, l, now).flatMap((x) => (x.paid ? [] : [x.on]));
/** The next usual payday, when a pay that is here already may have been for it. */
export const maybePaid = (l: PayLedger, now: Date): Date | undefined => schedule(new Date(now.getFullYear(), now.getMonth() + 2, 1), l, now).find((x) => x.paid === 'maybe')?.on;
/** The `n`th payday from now. */
export function nthPayday(n: number, l: { told?: Told[]; payday?: number | 'last' }, now: Date): Date {
  return paydaysTo(new Date(now.getFullYear(), now.getMonth() + n + 1, 1), l, now)[Math.max(0, n - 1)];
}

/** Without a payday to go by, what leaves in the next days counts, even when a new month has begun by then. */
const NEXT_DAYS = 7;
/**
 * How far today's money has to reach. `bills` is the day before which every known bill counts: the end of this month, or the next pay
 * when that comes later. `days` is set while this month's pay is still to come: the budgets then need money only for those days, and
 * the rest of the month is paid from it. With `next`, the pay for next month is here already, so all of that month counts too.
 */
export function moneyLasts(told: Told[], now: Date, said?: number | 'last'): { bills: Date; days?: number; next?: true } {
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  const seen = paydays(told, now);
  const last = seen.at(-1);
  const later = said === undefined ? new Date(now.getFullYear(), now.getMonth(), now.getDate() + NEXT_DAYS + 1) : nthPayday(1, { payday: said }, now);
  const unknown = { bills: +later > +end ? later : end };
  if (!last || +now - Date.parse(last.at) > 45 * DAY) return unknown;
  const came = new Date(last.at);
  const early = came.getDate() >= FOR_NEXT;
  const sameMonth = came.getFullYear() === now.getFullYear() && came.getMonth() === now.getMonth();
  if (sameMonth && early) return { bills: new Date(now.getFullYear(), now.getMonth() + 2, 1), next: true };
  const usual = usualDay(seen);
  const following = usual > 0 ? on(now.getFullYear(), now.getMonth() + 1, usual) : end;
  // Pay from the end of last month was for this one.
  if (sameMonth || early) return { bills: early || +following < +end ? end : following };
  const due = usual > 0 ? on(now.getFullYear(), now.getMonth(), usual) : new Date(now.getFullYear(), now.getMonth(), usual);
  const wait = Math.round((+due - +midnight(now)) / DAY);
  if (wait > 0) return { bills: due, days: wait };
  // It should be here. No bill is left out for money that hasn't come.
  return -wait <= LATE ? { bills: end, days: 1 } : unknown;
}
