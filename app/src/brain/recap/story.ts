import { bookOf } from '../../core/book.ts';
import { missingStart } from '../../core/money.ts';
import { draw } from '../../core/screen.ts';
import { boughtOf, monthAsked, type When } from './look.ts';
import type { Ledger } from '../now.ts';
import type { StoryPage } from './types.ts';

/** Closer than this, two months were the same to anybody living them. */
const SAME = 300;

export function story(l: Ledger, when: When): StoryPage | undefined {
  if (missingStart(l, when.at)) return undefined;
  const d = draw({ as: 'versus', of: monthAsked(when), than: 'last_month' }, l, when.now);
  if (d?.as !== 'versus' || !d.whole) return undefined;
  const { byId } = bookOf(l.spends);
  const rows = d.slices.map((x) => x.ids.map((id) => byId.get(id)!.s));
  const big = rows[1].reduce<(typeof rows)[1][number] | undefined>((a, b) => (!a || b.amount > a.amount ? b : a), undefined);
  if (!big) return undefined;
  const [now, before] = d.slices.map((x) => x.amount);
  const less = before - now;
  const more = now - (before - big.amount);
  if (less <= 0 || more < SAME) return undefined;
  const till = Math.min(d.till, when.at.getDate());
  const line = (of: { at: string; amount: number }[]) => {
    const days = Array.from({ length: till }, () => 0);
    // A longer month before this one ends on the last day drawn.
    for (const s of of) days[Math.min(new Date(s.at).getDate(), till) - 1] += s.amount;
    let sum = 0;
    return days.map((n) => (sum += n));
  };
  return {
    is: 'story', till, now, before, less, big: boughtOf(big), without: { before: before - big.amount, more },
    lines: { now: line(rows[0]), before: line(rows[1]), without: line(rows[1].filter((s) => s !== big)) },
  };
}
