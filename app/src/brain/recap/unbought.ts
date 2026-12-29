import { bookOf, monthOf } from '../../core/book.ts';
import { daysOf } from '../../core/days.ts';
import { inMonth, missingStart } from '../../core/money.ts';
import type { Ledger } from '../now.ts';
import type { Skip } from '../../core/types.ts';
import { total } from '../insights/look.ts';
import type { When } from './look.ts';
import { namedAs } from './things.ts';
import type { Refused, UnboughtPage } from './types.ts';

const LEAST = 2;
const refused = (s: Skip): Refused => ({ id: s.id, amount: s.amount, on: new Date(s.at), budget: s.categoryId, ...namedAs(s.item) });

export function unbought(l: Ledger, { at, back }: When): UnboughtPage | undefined {
  const skips = l.skips.filter((s) => s.amount > 0 && inMonth(s.at, at) && new Date(s.at) <= at).sort((a, b) => a.at.localeCompare(b.at)).map(refused);
  if (!skips.length) return undefined;
  // Outside the days we have payments for, an empty day only means that nothing was read. Today isn't over yet either.
  const seen = (bookOf(l.spends).months.get(monthOf(at)) ?? []).filter((e) => e.ts <= +at).map((e) => new Date(e.ts).getDate());
  const joined = missingStart(l, at) ? Number((l.joinedOn ?? l.goal.startedOn).slice(8, 10)) : 1;
  const older = l.spends.some((s) => new Date(s.at) < new Date(at.getFullYear(), at.getMonth(), 1));
  const from = Math.max(joined, older ? 1 : Math.min(...seen, 32));
  const to = Math.min(Math.max(...seen, 0), back ? 31 : at.getDate() - 1);
  const quiet = daysOf({ spends: l.spends, skips: l.skips, due: [] }, at)
    .map((d, n) => ({ n, d })).filter(({ n, d }) => n >= from && n <= to && !d.paid && d.kept.length)
    .map(({ n, d }) => ({ on: new Date(at.getFullYear(), at.getMonth(), n), skips: d.kept.map(refused) }));
  const enough = quiet.length >= LEAST ? quiet : [];
  const from_ = enough.length ? enough.flatMap((d) => d.skips) : skips;
  return { is: 'unbought', quiet: enough, skips, count: skips.length, amount: total(skips), largest: from_.reduce((a, b) => (b.amount > a.amount ? b : a)) };
}
