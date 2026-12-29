import { missingStart } from '../../core/money.ts';
import { draw } from '../../core/screen.ts';
import type { Ledger } from '../now.ts';
import { monthAsked, spentIn, total, type When } from './look.ts';
import type { HeadlinePage } from './types.ts';

function beforeOf(l: Ledger, when: When): HeadlinePage['before'] {
  if (missingStart(l, when.at)) return undefined;
  const d = draw({ as: 'versus', of: monthAsked(when), than: 'last_month' }, l, when.now);
  if (d?.as !== 'versus' || !d.whole || d.slices[1].amount <= 0) return undefined;
  const [now, before] = d.slices.map((x) => x.amount);
  const percent = Math.round((Math.abs(now - before) / before) * 100);
  return { total: before, percent, way: !percent ? 'same' : now < before ? 'less' : 'more' };
}

export function headline(l: Ledger, when: When): HeadlinePage {
  const rows = spentIn(l, when);
  const before = beforeOf(l, when);
  return { is: 'headline', total: total(rows), count: rows.length, till: when.at.getDate(), ...(before && { before }) };
}
