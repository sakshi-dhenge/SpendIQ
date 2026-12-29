import { groupOf } from '../../core/book.ts';
import type { Ledger } from '../now.ts';
import { spentIn, total, type When } from './look.ts';
import type { DangerPage } from './types.ts';

const BUDGETS = ['food', 'shopping'];
const HOURS = [0, 12, 17, 20, 24];
const LEAST = 8;
const LEAST_IN = 3;
const MOST_OF_DAY = 0.8;
const PART = 0.25;
const hour = (ts: number) => new Date(ts).getHours();

export function danger(l: Ledger, when: When): DangerPage | undefined {
  const all = spentIn(l, when).filter((e) => BUDGETS.includes(groupOf(e, l.categories)));
  const timed = all.filter((e) => e.part !== 'no_time');
  if (timed.length < LEAST) return undefined;
  const day = [0, 1, 2, 3, 4, 5, 6].map((w) => timed.filter((e) => e.weekday === w)).reduce((a, b) => (total(b) > total(a) ? b : a));
  const runs = HOURS.slice(0, -1).flatMap((from, i) => HOURS.slice(i + 1).map((to, n) => ({ from, to, bands: n + 1, rows: day.filter((e) => hour(e.ts) >= from && hour(e.ts) < to) })));
  const { from, to, rows } = runs.filter((x) => total(x.rows) >= total(day) * MOST_OF_DAY).sort((a, b) => a.bands - b.bands || total(b.rows) - total(a.rows))[0];
  const [spent, of] = [total(rows), total(all)];
  if (rows.length < LEAST_IN || spent < of * PART) return undefined;
  return { is: 'danger', weekday: day[0].weekday, from, to, spent, count: rows.length, of, percent: Math.round((spent / of) * 100) };
}
