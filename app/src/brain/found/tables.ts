import { hasForeignSpend } from '../../core/accounts.ts';
import { bookOf, isSpent, monthOf, type Entry } from '../../core/book.ts';
import { fromMail, missingStart, type Payment } from '../../core/money.ts';
import { monthsOf } from '../../core/months.ts';
import type { Insight } from '../insights/types.ts';
import type { Ledger } from '../now.ts';
import { brands, CHOSEN, KINDS, MAX_ROWS, WHEN, type Stats, type Subject, type Table, type When } from './types.ts';

export type Group = { subject: string; kind: Subject; rows: Entry[][] };
export const during = (e: Entry, when: When) => when === 'weekends' ? e.weekday === 0 || e.weekday === 6 :
  when === 'weekdays' ? e.weekday > 0 && e.weekday < 6 : e.part === when;
export function stats(rows: Entry[]): Stats {
  const amount = rows.reduce((n, e) => n + e.s.amount, 0);
  return [rows.length, Math.round(amount), Math.round(amount / (rows.length || 1))];
}

/** Never compare the 31st with the 28th. Count through the last date all three months have. */
export function groupsOf(l: Ledger, now: Date, rules: Insight[], muted: string[] = []) {
  if (now.getDate() < 5 || missingStart(l, now)) return;
  const months = monthsOf(l.spends, now);
  if (!months[1]?.whole || !months[2]?.whole || !months[0]?.from || months[0].from > 4 ||
    months.slice(0, 3).some(m => hasForeignSpend(l.told ?? [], m.at))) return;
  const through = Math.min(now.getDate(), months[1].at.getDate(), months[2].at.getDate());
  const book = bookOf(l.spends);
  const groups = new Map<string, Group>();
  const blocked = new Set([...muted, ...(l.quiet ?? [])]);
  const used = new Set(rules.flatMap(x => x.proof));
  const named = new Set<string>();
  const containsMuted = new Set<Subject>();
  const add = (subject: string, kind: Subject, back: number, e: Entry) => {
    const g = groups.get(subject) ?? { subject, kind, rows: [[], [], []] };
    g.rows[back].push(e);
    groups.set(subject, g);
    // Drop a whole subject if one of its payments is uncertain, silenced or already explained.
    if (e.s.needsReview || (e.s as Payment).possibleDuplicateOf || used.has(e.s.id) || l.quiet?.includes(e.s.categoryId)) blocked.add(subject);
  };
  for (const back of [0, 1, 2]) {
    for (const e of book.months.get(monthOf(now) - back) ?? []) {
      if (!isSpent(e) || e.ts > +now || Number(e.day.slice(8)) > through) continue;
      const kind = KINDS.find(k => k === e.kind);
      if (!kind) continue;
      add(kind, kind, back, e);
      if (brands.get(e.name) === kind) {
        if (muted.includes(e.name)) containsMuted.add(kind);
        add(e.name, kind, back, e);
        if (!fromMail(e.s)) named.add(e.name);
      }
    }
  }
  for (const [key, g] of groups) {
    if (blocked.has(key) || blocked.has(g.kind) || (key === g.kind ? containsMuted.has(g.kind) : !named.has(key)) ||
      g.rows.some(r => r.length < 2)) groups.delete(key);
  }
  return { through, groups };
}

/** All subjects first. Then the time and day splits with most evidence, within the same small packet. */
export function tablesOf(groups: Map<string, Group>): Table[] {
  const tables: Table[] = [];
  for (const { subject, kind, rows } of groups.values()) {
    const [a, b, c] = rows.map(stats);
    tables.push([subject, kind, 'all', a, b, c]);
    // A time pattern needs five current payments, for something they chose. Smaller groups can still explain a shift.
    if (a[0] < 5 || !CHOSEN.includes(kind)) continue;
    for (const when of WHEN) {
      const [x, y, z] = rows.map(r => stats(r.filter(e => during(e, when))));
      if (x[0] || y[0] || z[0]) tables.push([subject, kind, when, x, y, z]);
    }
  }
  const weight = (r: Table) => (r[2] === 'all' ? 10000 : 0) + r[3][0] * 2 + r[4][0] + r[5][0];
  return tables.sort((a, b) => weight(b) - weight(a)).slice(0, MAX_ROWS);
}
