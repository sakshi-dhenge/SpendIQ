import type { Brief } from '../../app/src/ai/wire.ts';

/** An invented month, for the tests and the smoke check. */
export const brief: Brief = {
  today: '2026-12-26',
  budgets: [
    { ref: 'b1', id: 'food', name: 'Food', limit: 6000, spent: 5160, left: 840, last: 4330 },
    { ref: 'b2', id: 'shopping', name: 'Shopping', limit: 4000, spent: 2000, left: 2000, last: 2900 },
    { ref: 'b3', id: 'groceries', name: 'Groceries', limit: 7000, spent: 4350, left: 2650, last: 3900 },
    { ref: 'b4', id: 'travel', name: 'Travel', limit: 3000, spent: 2800, left: 200, last: 1200 },
  ],
  places: [
    { ref: 'p1', who: 'Uber', kind: 'cab', budget: 'travel', now: 2300, times: 10, last: 800, lastTimes: 4 },
    { ref: 'p2', who: 'Swiggy', kind: 'food_app', budget: 'food', now: 2100, times: 7, last: 2200, lastTimes: 8 },
    { ref: 'p3', who: 'Blinkit', kind: 'quick', budget: 'groceries', now: 1780, times: 5, last: 1540, lastTimes: 4 },
    { ref: 'p4', who: 'Cafe', kind: 'eating_out', budget: 'food', now: 1700, times: 8, last: 0, lastTimes: 0 },
    { ref: 'p5', who: 'Zepto', kind: 'quick', budget: 'groceries', now: 1400, times: 5, last: 1200, lastTimes: 5 },
    { ref: 'p6', who: 'Zomato', kind: 'food_app', budget: 'food', now: 900, times: 3, last: 820, lastTimes: 4 },
    { ref: 'p7', who: 'Ola', kind: 'cab', budget: 'travel', now: 500, times: 3, last: 400, lastTimes: 2 },
    { ref: 'p8', who: 'Store', kind: 'store', budget: 'shopping', now: 0, times: 0, last: 620, lastTimes: 3 },
  ],
  months: [{ month: '2026-11', spent: 15390 }, { month: '2026-10', spent: 14600 }, { month: '2026-09', spent: 12480 }],
  goal: { target: 22000, saved: 14000, by: '2027-02-28' },
  knows: ['keeps the gym', 'shares groceries with three'],
};
