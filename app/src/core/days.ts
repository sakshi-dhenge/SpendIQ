import { countable } from './money.ts';
import type { Upcoming } from './repeats.ts';
import { isSkip } from './skips.ts';
import type { Skip, Spend } from './types.ts';

/** One day of the calendar. `paid` leaves out money set aside for it, which nobody has spent yet. */
export type Day = { paid: number; aside: number; coming: number; rows: Spend[]; kept: Skip[]; due: Upcoming[] };

/** The month of `on`, sorted into its days in one pass. The 1st is at 1. */
export function daysOf(l: { spends: Spend[]; skips: Skip[]; due: Upcoming[] }, on: Date): Day[] {
  const [y, m] = [on.getFullYear(), on.getMonth()];
  const days: Day[] = Array.from({ length: new Date(y, m + 1, 0).getDate() + 1 }, () => ({ paid: 0, aside: 0, coming: 0, rows: [], kept: [], due: [] }));
  const here = (d: Date) => (d.getFullYear() === y && d.getMonth() === m ? days[d.getDate()] : undefined);
  for (const s of countable(l.spends, on)) {
    if (s.source !== 'plan' && Date.parse(s.at) > +on) continue;
    const day = days[new Date(s.at).getDate()];
    day.rows.push(s);
    if (s.source === 'plan') day.aside += s.amount;
    else day.paid += s.amount;
  }
  for (const s of l.skips) if (isSkip(s)) here(new Date(s.at))?.kept.push(s);
  for (const u of l.due) { const day = here(u.on); if (day) { day.due.push(u); day.coming += u.amount; } }
  days.forEach((d) => d.rows.sort((a, b) => b.at.localeCompare(a.at)));
  return days;
}

/** The last moment of a month that is over, or now. Everything about a month is worked out as of then. */
export const asOf = (back: number, now: Date) => (back ? new Date(now.getFullYear(), now.getMonth() - back + 1, 0, 23, 59, 59, 999) : now);
