import { leavingTomorrow, nowCards, type CardAction, type Ledger, type NowCard } from '../brain/now.ts';
import { learn } from '../brain/traits.ts';
import { categoryState, dayKey, goalName } from '../core/money.ts';
import { mustPay } from '../core/repeats.ts';
import type { Category } from '../core/types.ts';
import { nudgeCopy } from '../i18n/nudges.ts';
import { categoryWords } from '../i18n/words.ts';

/** The most the phone may say in one day. */
export const NUDGES_A_DAY = 1;
const DAYS_AHEAD = 7;
/** Silent from 10 pm to 8 am. Anything due in those hours waits for the morning. */
const QUIET = { from: 22, to: 8 };
const MORNING = 9;
/** Late enough to be on the phone, early enough to stop tomorrow's charge. */
const AFTERNOON = 16;
/** Before the shops fill up, on the days a weekend shopper buys. */
const BEFORE_SHOPS = 11;
const MINUTES_BEFORE_ORDERING = 30;

export type Nudge = {
  id: string;
  /** What it is about. The same subject never comes up on two days in a row. */
  about: string;
  when: Date;
  title: string;
  body: string;
  route: string;
};

/** A nudge that was handed to the phone, kept so that a new plan remembers what was already said. */
export type NudgeLog = { id: string; about: string; at: string };
export type NudgeLedger = Ledger & { forgotten: string[] };

const isQuiet = (d: Date) => d.getHours() >= QUIET.from || d.getHours() < QUIET.to;
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const at = (day: Date, hour: number, minute = 0) => new Date(day.getFullYear(), day.getMonth(), day.getDate(), hour, minute);

function routeFor(a: CardAction | undefined): string {
  if (a?.kind === 'open') return a.route;
  if (a?.kind === 'talk') return `/moment?categoryId=${encodeURIComponent(a.categoryId)}`;
  if (a?.kind === 'open_category') return `/category/${encodeURIComponent(a.categoryId)}`;
  return '/';
}

/**
 * Everything worth saying on one day, most perishable first: a charge can only be stopped before it
 * leaves, while a tight budget is still tight tomorrow. Each one needs a card from `nowCards()`. It is
 * asked about one subject at a time, because it shows only the tightest budget and the nearest charge.
 */
function candidates(l: NudgeLedger, day: Date, isToday: boolean): Nudge[] {
  const t = nudgeCopy(l.profile.lang);
  const words = (c: Category) => categoryWords(l.profile.lang, c);
  const out: Nudge[] = [];
  const add = (about: string, when: Date, card: NowCard, line: { title: string; body: string }) =>
    out.push({ id: `${dayKey(when)}:${about}`, about, when, ...line, route: routeFor(card.action?.do) });

  const afternoon = at(day, AFTERNOON);
  // A loan or a bill has nothing to stop, and that is all this line offers.
  const due = leavingTomorrow(l, afternoon).filter((u) => !mustPay(u, l.profile.rent));
  for (const u of due) {
    const card = nowCards(l, afternoon).find((k) => k.kind === 'debit');
    if (card) add(`debit-${u.merchant}-${dayKey(u.on)}`, afternoon, card, t.debit(u.merchant, u.amount));
  }

  for (const w of [...l.wishes].sort((a, b) => a.readyAt.localeCompare(b.readyAt))) {
    const ready = new Date(new Date(w.readyAt).getTime() + 60_000);
    const when = isQuiet(ready) ? at(day, MORNING) : at(day, ready.getHours(), ready.getMinutes());
    const card = nowCards(l, when).find((k) => k.id === `wish-${w.id}`);
    if (card) add(card.id, when, card, t.wish(w.item, w.amount, goalName(l.goal)));
  }

  // Budgets come up only at a time the person's own habits point to, and never from a trait they removed.
  const traits = learn(l.spends, l.skips, l.categories, l.profile.lang).filter((x) => !l.forgotten.includes(x.id));
  for (const trait of traits) {
    const late = trait.id === 'late_orders' && trait.hour !== undefined;
    if (!late && !(trait.id === 'weekend_shopper' && [0, 6].includes(day.getDay()))) continue;
    const c = l.categories.find((k) => k.id === trait.categoryId);
    if (!c) continue;
    const when = late ? at(day, trait.hour!, -MINUTES_BEFORE_ORDERING) : at(day, BEFORE_SHOPS);
    const others = l.categories.filter((k) => k.id === c.id || categoryState(k, l.spends, when).tone === 'ok');
    const card = nowCards({ ...l, categories: others }, when).find((k) => k.kind === 'tight' || k.kind === 'risk_hour');
    if (!card) continue;
    const s = categoryState(c, l.spends, when);
    const state = s.left < 0 ? 'over' : s.perDay === 0 ? 'used' : 'tight';
    const line = () => {
      if (!isToday) return { title: t.later[state](words(c)), body: t.later.body };
      if (state === 'over') {
        const move = card.action?.do.kind === 'move' ? card.action.do : undefined;
        const from = l.categories.find((k) => k.id === move?.from);
        return { title: t.today.over(words(c), -s.left), body: move && from ? t.today.cover(words(from), move.amount) : t.today.room };
      }
      if (state === 'used') return { title: t.today.used(words(c)), body: t.today.room };
      const tomorrow = categoryState(c, l.spends, addDays(when, 1)).perDay;
      const body = !late ? t.today.weekend(s.perDay) : s.daysToGo === 1 ? t.today.lastNight : t.today.skipTonight(tomorrow);
      return { title: t.today.left(words(c), s.left), body };
    };
    add(`budget-${c.id}`, when, card, line());
  }
  return out;
}

/** The nudges for the next 7 days. `sent` is what the phone has already said. Most days have none. */
export function planNudges(l: NudgeLedger, now: Date, sent: NudgeLog[] = []): Nudge[] {
  const said = sent.map((n) => ({ about: n.about, day: dayKey(new Date(n.at)) }));
  const out: Nudge[] = [];
  for (let i = 0; i < DAYS_AHEAD; i++) {
    const day = addDays(now, i);
    const yesterday = dayKey(addDays(day, -1));
    for (const n of candidates(l, day, i === 0)) {
      if (said.filter((x) => x.day === dayKey(day)).length >= NUDGES_A_DAY) break;
      // A budget can come up again after a day's rest. A charge or a wish is raised once.
      const again = said.some((x) => x.about === n.about && (!n.about.startsWith('budget-') || x.day === yesterday || x.day === dayKey(day)));
      if (n.when <= now || isQuiet(n.when) || again) continue;
      said.push({ about: n.about, day: dayKey(day) });
      out.push(n);
    }
  }
  return out;
}

/** The nudge that fits this moment best, for "Show me a nudge". It ignores the clock but not the facts. */
export function nudgeForNow(l: NudgeLedger, now: Date): Nudge | undefined {
  const wishes = l.wishes.filter((w) => new Date(w.readyAt) <= now);
  const away = (n: Nudge) => Math.abs(n.when.getTime() - now.getTime());
  return candidates({ ...l, wishes }, now, true).sort((a, b) => away(a) - away(b))[0];
}
