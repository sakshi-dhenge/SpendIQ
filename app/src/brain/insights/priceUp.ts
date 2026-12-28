import { dayKey } from '../../core/money.ts';
import { running, type Every } from '../../core/repeats.ts';
import { chargesOf, DAY, isPlan, planName } from './look.ts';
import type { Rule } from './types.ts';

/** News for about a month. The next charge is then the price they know. */
const DAYS = 32;
const LEAST = 10;
/** Days from one charge to the next, how far that may move, and how many there are in a year. A weekly plan changes too often to call it a price. */
const GAP: Partial<Record<Every, [days: number, slip: number, times: number]>> = { month: [30, 5, 12], quarter: [91, 7, 4], year: [365, 8, 1] };

/** The latest charge of a plan was higher than the one before it. */
export const priceUp: Rule = {
  kind: 'price_up',
  look(l, now) {
    return running(l.spends, now, l.choices).flatMap((u) => {
      const gap = GAP[u.every];
      // A key with an amount in it means several plans from one payee, and which one rose can't be told.
      if (!gap || u.key.includes(':') || +now - +u.last > DAYS * DAY || !isPlan(u, l)) return [];
      const [days, slip, times] = gap;
      const charges = chargesOf(u, l.spends);
      const last = charges.findLast((s) => s.amount === u.amount);
      const before = last && charges.findLast((s) => Math.abs((Date.parse(last.at) - Date.parse(s.at)) / DAY - days) <= slip);
      const more = before ? last.amount - before.amount : 0;
      if (!before || more < LEAST) return [];
      return [{ id: `price_up:${u.key}:${u.amount}`, kind: 'price_up', about: u.key, facts: { name: planName(u), was: before.amount, now: last.amount, more, year: more * times }, proof: [before.id, last.id], on: dayKey(new Date(last.at)), go: '/repeats' }];
    });
  },
};
