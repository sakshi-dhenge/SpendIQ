import { placeFor } from '../../core/merchants.ts';
import { dayKey } from '../../core/money.ts';
import { paidOf } from '../../core/share.ts';
import { nameOf, named, recentAll } from './look.ts';
import type { Rule } from './types.ts';

const MINUTES = 5;
/** After this long a shop can hardly look it up, and they have seen it themselves. */
const DAYS = 14;
/** Two teas or two bus tickets are meant to be two. */
const LEAST = 100;

/** The same shop took the same amount twice within minutes, and the bank gave each its own reference. */
export const double: Rule = {
  kind: 'double',
  look(l, now) {
    const rows = recentAll(l.spends, now, DAYS).filter(({ s }) =>
      // Noon exactly is what a message gets that names a day and no time.
      s.source === 'sms' && s.ref && paidOf(s) >= LEAST && !s.refunded && !s.at.includes('T12:00:00')
      && named(s) && !['person', 'cash'].includes(placeFor(s)?.kind ?? '')
    ).sort((a, b) => a.ts - b.ts);
    return rows.flatMap(({ s: b, ts: bTs }, i) => {
      const a = rows.slice(0, i).findLast(({ s: x }) => x.ref !== b.ref && paidOf(x) === paidOf(b) && nameOf(x) === nameOf(b));
      const gap = a ? (bTs - a.ts) / 60_000 : Infinity;
      if (!a || gap > MINUTES) return [];
      const on = dayKey(new Date(b.at));
      return [{ id: `double:${b.id}`, kind: 'double', facts: { place: nameOf(b), amount: paidOf(b), minutes: Math.max(1, Math.round(gap)), on }, proof: [a.s.id, b.id], on, go: `/payment?id=${encodeURIComponent(b.id)}` }];
    }).slice(-1);
  },
};
