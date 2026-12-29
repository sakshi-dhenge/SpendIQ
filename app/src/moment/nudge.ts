import { choiceNow } from '../brain/found/choice.ts';
import type { Line } from '../brain/found/types.ts';
import type { Ledger } from '../brain/now.ts';
import { byThisDay, named, nameOf, planName, tens, thisMonth, total } from '../brain/insights/look.ts';
import { accountsNow } from '../core/accountsMath.ts';
import { appOn, everyApp, names } from '../core/apps.ts';
import { longDate, monthName, rupees } from '../core/format.ts';
import { placeFor } from '../core/merchants.ts';
import { goalState } from '../core/goal.ts';
import { budgetState, dayTotals, hasGoal, type BudgetState, type Payment } from '../core/money.ts';
import { standing, upcoming } from '../core/repeats.ts';
import { paidOf } from '../core/share.ts';
import type { Category } from '../core/types.ts';
import { isUnsorted } from '../core/where.ts';
import type { Nudge, PaidNudge } from '../guard/types.ts';
import { momentCopy } from '../i18n/moment.ts';
import { categoryWords } from '../i18n/words.ts';
import { paidIn, pillFor } from './pillData.ts';

/**
 * What is said over another app when a budget is low or over: as the shop opens, as a payment app opens, and once the money
 * has left. Nobody has to answer any of it. The amount spent is already beside the camera, so none of these repeat it there.
 * In English, like that amount, in every language of the app.
 */

const DAY = 86_400_000;
/** One line of the banner. */
const LINE = 46;
/** Less than this between two months is no news. */
const WORTH = 200;
const FROM_DAY = 5;
const FEW = 4;
const SOON = 3;
/** A small renewal can take its turn with the other facts. */
const LARGE = 1000;

const dayNumber = (d: Date) => Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY);
const daysLeft = (s: BudgetState) => momentCopy['en-IN'].daysToGo(s.daysToGo);

/** Money that leaves very soon whatever they do now, so it comes before any other fact. */
function leaving(l: Ledger, now: Date): string | undefined {
  const line = leavingLine(l, now);
  return line && line.length <= LINE ? line : undefined;
}
function leavingLine(l: Ledger, now: Date): string | undefined {
  const today = dayNumber(now);
  const when = (on: Date) => ['today', 'tomorrow'][dayNumber(on) - today] ?? `on ${longDate(on, 'en-IN')}`;
  const bill = accountsNow(l.told ?? [], l.spends, now).cards.flatMap(({ bill: b }) => (b && b.left > 0 ? [{ left: b.left, on: new Date(`${b.due}T00:00:00`) }] : []))
    .filter((b) => dayNumber(b.on) >= today && dayNumber(b.on) - today <= SOON).sort((a, b) => +a.on - +b.on)[0];
  if (bill) return `Card bill of ${rupees(bill.left)} is due ${when(bill.on)}`;
  const next = upcoming(l.spends, now).filter((u) => u.inDays === 1 && u.amount >= LARGE && standing(u, l.choices) === 'open').sort((a, b) => b.amount - a.amount)[0];
  return next && `${rupees(next.amount)} leaves for ${planName(next)} tomorrow`;
}

function goalLine(l: Ledger, now: Date): string | undefined {
  if (!hasGoal(l.goal) || l.quiet?.includes('goal')) return undefined;
  const { left } = goalState(l, now);
  return left > 0 ? `${l.goal.name} needs ${rupees(left)} more` : undefined;
}

/** Everything true and worth a line about this budget today, from their own payments. */
function facts(l: Ledger, c: Category, now: Date): Line[] {
  const mine = (rows: Payment[]) => rows.filter((s) => s.categoryId === c.id);
  const rows = mine(thisMonth(l, now));
  const last = byThisDay(l, now, 1);
  const out: Line[] = [];
  const add = (id: string, line?: string) => { if (line && line.length <= LINE) out.push({ id, line }); };
  if (last && rows.length && now.getDate() >= FROM_DAY) {
    const more = total(rows) - total(mine(last));
    if (Math.abs(more) >= WORTH) add('change', `${rupees(Math.abs(more))} ${more > 0 ? 'more' : 'less'} than by this day in ${monthName(new Date(now.getFullYear(), now.getMonth() - 1, 1), 'en-IN')}`);
  }
  if (rows.length >= FEW) {
    const at = new Map<string, number>();
    for (const s of rows) if (placeFor(s)?.sure && named(s)) at.set(nameOf(s), (at.get(nameOf(s)) ?? 0) + s.amount);
    const [top] = [...at].sort((a, b) => b[1] - a[1]);
    if (top && at.size > 1) add('top', `${rupees(top[1])} went to ${top[0]} this month`);
    const orders = rows.filter((s) => placeFor(s)?.kind === 'food_app');
    const [n, of] = orders.length >= FEW ? ['orders', orders] as const : ['payments', rows] as const;
    add('count', `${of.length} ${n} this month, about ${rupees(tens(total(of) / of.length))} each`);
  }
  add('goal', goalLine(l, now));
  return out;
}

/** What the banners could say today, for the budgets that have one. Money about to leave comes first by itself, so nothing is asked then. */
export function bannersOf(l: Ledger, now: Date): { budget: string; lines: Line[] }[] {
  if (leaving(l, now)) return [];
  return l.categories.filter((c) => nudgeFor(l, c, now)).map((c) => ({ budget: c.id, lines: facts(l, c, now) }));
}

/**
 * The line under the difference: the one chosen for this budget today, and otherwise the next in turn, because a banner that says
 * the same thing is soon not seen.
 */
export function factOf(l: Ledger, c: Category, now: Date, s: BudgetState): string {
  const first = leaving(l, now);
  if (first) return first;
  const all = facts(l, c, now);
  // A shorter list would bring yesterday's line around again.
  const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, now.getHours(), now.getMinutes());
  const before = facts(l, c, day);
  const turn = dayNumber(now);
  const again = all.length > 1 && all[turn % all.length].id === before[(turn - 1) % (before.length || 1)]?.id;
  const chosen = all.find((x) => x.id === choiceNow(l, now)?.banner?.[c.id]);
  return chosen ? chosen.line : all.length ? all[(turn + (again ? 1 : 0)) % all.length].line : s.daysToGo === 1 ? 'Last day of the month' : `${daysLeft(s)} this month`;
}

/** What is left, or how far over. Never a number that is already beside the camera. */
export function gapOf(c: Category, s: BudgetState): string {
  const w = categoryWords('en-IN', c);
  return s.left < 0 ? `${rupees(-s.left)} over your ${w.budgetOf}` : s.left ? `${rupees(s.left)} left ${w.for}` : `Your ${w.budgetOf} is used up`;
}

/** Nothing while the budget has room, or when today was planned: green never interrupts. */
export function nudgeFor(l: Ledger, c: Category, now: Date): Nudge | undefined {
  const { month: s, today } = dayTotals(c, l.spends, now);
  if (today.plan || s.limit <= 0 || s.tone === 'ok') return undefined;
  const detail = factOf(l, c, now, s);
  return { title: gapOf(c, s), detail, before: `Before you pay: ${rupees(paidIn(s))} spent this month`, days: daysLeft(s), pause: goalLine(l, now) ?? detail };
}

/** A payment read later than this is old news. */
const FRESH = 15 * 60_000;

/** The shops whose apps are on, and on this phone where it has said: a burger paid at the counter isn't an app they opened. */
const watched = (l: Ledger) => {
  const theirs = (l.apps ?? everyApp()).filter((a) => appOn(l.profile.apps, a)).map((a) => names(a.name));
  return (s: Payment) => theirs.some((its) => its(nameOf(s)));
};

/**
 * Once a payment has left: where the month stands now. The bank has just said the amount, so this leads with what it changed.
 * `rows` are the payments just read. Silent while the budget has room.
 */
export function paidNudge(l: Ledger, rows: Payment[], now: Date, asked = watched(l)): PaidNudge | undefined {
  const s = rows.filter((x) => x.source === 'sms' && x.amount > 0 && +now - Date.parse(x.at) <= FRESH && !isUnsorted(x)).sort((a, b) => Date.parse(b.at) - Date.parse(a.at))[0];
  const c = s && l.categories.find((x) => x.id === s.categoryId);
  if (!c) return undefined;
  const { month, today } = dayTotals(c, l.spends, now);
  if (month.limit <= 0 || month.tone === 'ok' || today.plan) return undefined;
  // Every small payment would be noise. It speaks for a shop whose app is on, or when this one changed the colour.
  if (!asked(s) && budgetState(month.limit, month.spent - s.amount, now).tone === month.tone) return undefined;
  const paid = `After ${rupees(paidOf(s))}${named(s) ? ` to ${nameOf(s)}` : ''}`;
  const days = `${paid}, with ${daysLeft(month).toLowerCase()}`;
  const { fraction, over, tone, icon } = pillFor(c, month, today);
  return { title: gapOf(c, month), detail: days.length <= LINE ? days : paid, fraction, over, tone, icon, categoryId: c.id };
}
