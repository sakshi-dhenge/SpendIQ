import type { Entry } from '../../core/book.ts';
import { dayKey } from '../../core/money.ts';
import type { Insight } from '../insights/types.ts';
import type { Ledger } from '../now.ts';
import { during, groupsOf, stats, type Group } from './tables.ts';
import { CHOSEN, SHAPES, WHEN, type Claim, type Subject } from './types.ts';

const family: Record<Subject, string> = {
  food_app: 'food', eating_out: 'food', quick: 'groceries', grocery: 'groceries',
  cab: 'travel', travel: 'travel', fuel: 'travel', online: 'shopping', store: 'shopping', fun: 'fun',
};

/** What is kept on the phone may be from an older version. */
function valid(x: unknown): x is Claim {
  if (!x || typeof x !== 'object' || Object.keys(x).length !== 4) return false;
  const { shape, subject, other, when } = x as Claim;
  return SHAPES.includes(shape) && typeof subject === 'string' && !!subject && typeof other === 'string' &&
    (shape === 'shift' ? !!other && other !== subject : other === '') &&
    (shape === 'cluster' ? when !== 'all' && WHEN.includes(when) : when === 'all');
}

const amount = (rows: Entry[]) => rows.reduce((n, e) => n + e.s.amount, 0);
const largest = (r: Entry[]) => Math.max(...r.map(e => e.s.amount));
const MIN = 300;
const moved = (by: number, base: number) => by >= Math.max(MIN, base * 0.2);

/** The full change must be material. Even removing the largest payment on the high side must leave the same story. */
function strength(c: Claim, rows: Entry[][], down = false): number {
  const [a, b, d] = rows;
  const [now, last, earlier] = rows.map(amount);
  const [n, m, k] = rows.map(r => r.length);
  if (c.shape === 'cluster') {
    if (c.when === 'all' || n < 5) return 0;
    const when = c.when;
    const enough = when === 'weekdays' ? 0.9 : 0.6;
    const parts = rows.map(r => r.filter(e => during(e, when)));
    if (parts.some((p, i) => p.length < 2 || amount(p) < amount(rows[i]) * enough || amount(p) - largest(p) <= amount(rows[i]) - amount(p))) return 0;
    const part = amount(parts[0]);
    if (new Set(parts[0].map(e => e.day)).size < 3) return 0;
    return moved(part - (now - part), now) ? part : 0;
  }
  if (Math.min(n, m, k) < 2) return 0;
  if (c.shape === 'creep') {
    const was = Math.max(last / m, earlier / k);
    const extra = now - n * was;
    return n >= 5 && moved(extra, n * was) && (now - largest(a)) / (n - 1) > was ? extra : 0;
  }
  if (c.shape === 'win') {
    return moved(earlier - Math.max(last, now), earlier) && earlier - largest(d) > last && now <= last && last - largest(b) >= now ? earlier - now : 0;
  }
  if (down || c.shape === 'more_for_less') {
    if (!down && n - 1 <= Math.max(m, k)) return 0;
    return [b, d].every(r => moved(amount(r) - now, amount(r)) && amount(r) - largest(r) > now) ? Math.min(last, earlier) - now : 0;
  }
  const before = Math.max(last, earlier);
  return moved(now - before, before) && now - largest(a) > before ? now - before : 0;
}

// More frequent orders can still be small. Compare the other shop per payment only if its total also fell.
function frequencyShift(first: Group, second: Group) {
  const [a, b, c] = first.rows;
  const before = Math.max(b.length, c.length);
  if (a.length < 5 || a.length - 1 <= before || a.length < 1.2 * before) return 0;
  const rise = amount(a) - Math.max(amount(b), amount(c));
  if (!moved(rise, amount(a) - rise)) return 0;
  const [now, ...past] = second.rows;
  const average = amount(now) / now.length;
  for (const r of past) {
    const total = amount(r);
    const atOldRate = total / r.length * now.length;
    if (total <= amount(now) || !moved(atOldRate - amount(now), atOldRate) ||
      (total - largest(r)) / (r.length - 1) <= average) return 0;
  }
  return Math.min(rise, Math.min(...past.map(amount)) - amount(now));
}

export type Facts = Claim & { through: number; day: string; count: number; lastCount: number; total: number; last: number; earlier: number;
  average: number; lastAverage: number; partCount: number; part: number; otherTotal: number; otherLast: number; perPayment: number };

function prove(c: Claim, groups: Map<string, Group>, day: string, through: number) {
  if (!valid(c)) return;
  const first = groups.get(c.subject);
  if (!first) return;
  const second = groups.get(c.other);
  let weight = strength(c, first.rows);
  let perPayment = 0;
  if (c.shape === 'shift') {
    if (!second || family[first.kind] !== family[second.kind]) return;
    const ids = new Set(first.rows.flat());
    if (second.rows.flat().some(e => ids.has(e))) return;
    const down = strength(c, second.rows, true);
    weight = Math.min(weight, down);
    if (!weight) {
      weight = frequencyShift(first, second);
      perPayment = 1;
    }
  }
  if (!weight) return;
  const [[count, total, average], [lastCount, last, lastAverage], [, earlier]] = first.rows.map(stats);
  const when = c.when;
  const slice = when === 'all' ? [] : first.rows[0].filter(e => during(e, when));
  const [partCount, part] = stats(slice);
  const measure = perPayment ? 2 : 1;
  const facts: Facts = { ...c, day, through, count, total, average, lastCount, last, lastAverage, earlier, partCount, part,
    perPayment, otherTotal: stats(second?.rows[0] ?? [])[measure], otherLast: stats(second?.rows[1] ?? [])[measure] };
  // The exact payments to open in chat come first, with the rest of the proof after them.
  const proof = [...new Set([...slice, ...first.rows.flat(), ...(second?.rows.flat() ?? [])])].map(e => e.s.id);
  const insight: Insight = { kind: 'found', id: `found:${day}`, on: day, about: family[first.kind], facts, proof };
  return { claim: c, insight, weight };
}

/** Two places that changed together say more than one, and a time of day says the least. */
const RANK: Partial<Record<Claim['shape'], number>> = { shift: 0, cluster: 2 };
const rankOf = (c: Claim) => RANK[c.shape] ?? 1;
/** The claims that hold, the ones that say most first, and then the one that moved more. */
export function verified(l: Ledger, now: Date, rules: Insight[], claims: Claim[], muted: string[] = []) {
  const day = dayKey(now);
  if (!claims.length || l.quiet?.includes('found') || l.quiet?.includes(`found:${day}`)) return [];
  const data = groupsOf(l, now, rules, muted);
  return data ? proved(l, claims, data.groups, day, data.through) : [];
}
const proved = (l: Ledger, claims: Claim[], groups: Map<string, Group>, day: string, through: number) =>
  claims.flatMap((c) => {
    const result = prove(c, groups, day, through);
    return !result || l.quiet?.includes(result.insight.about!) ? [] : [result];
  }).sort((a, b) => rankOf(a.claim) - rankOf(b.claim) || b.weight - a.weight);

/** "Mostly on weekdays" is where five of seven days are. */
const SLICES = WHEN.filter((w) => w !== 'weekdays');
const PATTERNS = 3;

/** Every pattern the payments prove today, one for each kind of spending. There are few enough claims to try all of them. */
export function patternsOf(l: Ledger, now: Date, rules: Insight[], muted: string[] = []) {
  const data = l.quiet?.includes('found') ? undefined : groupsOf(l, now, rules, muted);
  if (!data) return [];
  const all = [...data.groups.values()];
  const claims = all.flatMap(({ subject, kind }): Claim[] => [
    ...(['win', 'more_for_less', 'creep'] as const).map((shape): Claim => ({ shape, subject, other: '', when: 'all' })),
    ...(CHOSEN.includes(kind) ? SLICES.map((when): Claim => ({ shape: 'cluster', subject, other: '', when })) : []),
    ...all.filter((x) => x.subject !== subject && family[x.kind] === family[kind]).map((x): Claim => ({ shape: 'shift', subject, other: x.subject, when: 'all' })),
  ]);
  const kinds = new Set<Subject | undefined>();
  const kindOf = (subject: string) => data.groups.get(subject)?.kind;
  return proved(l, claims, data.groups, dayKey(now), data.through).filter(({ claim: c }) => {
    const its = [kindOf(c.subject), ...(c.other ? [kindOf(c.other)] : [])];
    if (its.some((k) => kinds.has(k))) return false;
    its.forEach((k) => kinds.add(k));
    return true;
  }).slice(0, PATTERNS);
}
