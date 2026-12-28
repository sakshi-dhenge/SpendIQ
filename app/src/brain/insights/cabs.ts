import { placeFor } from '../../core/merchants.ts';
import { matching } from '../../core/things.ts';
import type { Spend } from '../../core/types.ts';
import { easing, ids, nameOf, tens, thisMonth, total } from './look.ts';
import type { Rule } from './types.ts';

const RIDES = 5;
const METRO = 4;
const SWAPS = 2;
/** Porter moves boxes, and nobody takes those on the metro. */
const isRide = (s: Spend) => placeFor(s)?.kind === 'cab' && nameOf(s) !== 'Porter';

/** They take the metro anyway, and cabs at twice its price or more. Only they know which ride it could replace. */
export const cabs: Rule = {
  kind: 'cabs',
  look(l, now) {
    const month = thisMonth(l, now);
    const rides = month.filter(isRide);
    if (rides.length < RIDES || easing(l, now, isRide, rides.length)) return [];
    const metro = matching('metro', month);
    if (metro.length < METRO) return [];
    const [each, fare] = [tens(total(rides) / rides.length), Math.round(total(metro) / metro.length)];
    if (each < fare * 2) return [];
    return [{ id: 'cabs', kind: 'cabs', about: 'travel', facts: { count: rides.length, all: total(rides), each, fare, swaps: SWAPS, keeps: (each - fare) * SWAPS }, proof: ids([...rides, ...metro]), go: '/category/travel' }];
  },
};
